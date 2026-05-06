import { Injectable } from '@nestjs/common';
import type { Response } from 'express';
import type { CompletionStrategy } from './completion-strategy.interface.js';
import { AiService } from '../../ai/ai.service.js';
import { ToolsService } from '../../ai/tools/tools.service.js';
import { FeatureFlagsService } from '../../feature-flags/feature-flags.service.js';
import { ChatsRepository } from '../chats.repository.js';
import { MessageRole } from '@prisma/client';

@Injectable()
export class StreamingCompletionStrategy implements CompletionStrategy {
  constructor(
    private aiService: AiService,
    private toolsService: ToolsService,
    private featureFlags: FeatureFlagsService,
    private chatsRepository: ChatsRepository,
  ) {}

  async execute(
    chatId: string,
    messages: Array<{ role: string; content: string }>,
    res: Response,
  ): Promise<void> {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');

    this.emit(res, { type: 'thinking', content: 'Processing...' });

    const toolsEnabled = this.featureFlags.getFlag<boolean>('AI_TOOLS_ENABLED');
    let fullContent = '';
    const toolExecutions: Array<{ tool: string; params: any; result: any }> = [];

    for await (const event of this.aiService.streamCompletion(messages)) {
      if (event.type === 'tool_call' && toolsEnabled) {
        const toolCall = JSON.parse(event.content);
        const result = await this.toolsService.executeTool(toolCall.tool, toolCall.params);
        if (result) {
          toolExecutions.push({ tool: toolCall.tool, params: toolCall.params, result });
          this.emit(res, {
            type: 'tool_execution',
            tool: toolCall.tool,
            params: toolCall.params,
            result,
          });
        }
      } else if (event.type === 'content_delta') {
        fullContent += event.content;
        this.emit(res, { type: 'content_delta', content: event.content });
      }
    }

    const metadata = toolExecutions.length > 0 ? { toolExecutions } : undefined;
    const saved = await this.chatsRepository.createMessage(
      chatId,
      MessageRole.assistant,
      fullContent.trim(),
      metadata,
    );

    this.emit(res, { type: 'done', content: fullContent.trim(), messageId: saved.id });
    res.end();
  }

  private emit(res: Response, data: Record<string, any>) {
    res.write(`data: ${JSON.stringify(data)}\n\n`);
  }
}
