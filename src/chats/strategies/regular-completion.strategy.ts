import { Injectable } from '@nestjs/common';
import type { Response } from 'express';
import type { CompletionStrategy, CompletionResult } from './completion-strategy.interface.js';
import { AiService } from '../../ai/ai.service.js';
import { ToolsService } from '../../ai/tools/tools.service.js';
import { FeatureFlagsService } from '../../feature-flags/feature-flags.service.js';
import { ChatsRepository } from '../chats.repository.js';
import { MessageRole } from '@prisma/client';

@Injectable()
export class RegularCompletionStrategy implements CompletionStrategy {
  constructor(
    private aiService: AiService,
    private toolsService: ToolsService,
    private featureFlags: FeatureFlagsService,
    private chatsRepository: ChatsRepository,
  ) {}

  async execute(
    chatId: string,
    messages: Array<{ role: string; content: string }>,
    _res: Response,
  ): Promise<CompletionResult> {
    const toolsEnabled = this.featureFlags.getFlag<boolean>('AI_TOOLS_ENABLED');
    const toolExecutions: Array<{ tool: string; params: any; result: any }> = [];

    const completion = await this.aiService.generateCompletion(messages);

    if (completion.toolCall && toolsEnabled) {
      const result = await this.toolsService.executeTool(
        completion.toolCall.tool,
        completion.toolCall.params,
      );
      if (result) {
        toolExecutions.push({
          tool: completion.toolCall.tool,
          params: completion.toolCall.params,
          result,
        });
      }
    }

    const metadata = toolExecutions.length > 0 ? { toolExecutions } : undefined;
    const saved = await this.chatsRepository.createMessage(
      chatId,
      MessageRole.assistant,
      completion.content,
      metadata,
    );

    return {
      message: {
        id: saved.id,
        role: saved.role,
        content: saved.content,
        createdAt: saved.createdAt,
      },
      toolExecutions,
    };
  }
}
