import { Injectable } from '@nestjs/common';
import { MessageRole } from '@prisma/client';
import type { Response } from 'express';
import { ChatsRepository } from './chats.repository.js';
import { FeatureFlagsService } from '../feature-flags/feature-flags.service.js';
import type { ChatListQueryDto } from './dto/chat-list-query.dto.js';
import type { ChatHistoryQueryDto } from './dto/chat-history-query.dto.js';
import type { CompletionRequestDto } from './dto/completion-request.dto.js';
import type { RequestUser } from '../common/interfaces/request-user.interface.js';

@Injectable()
export class ChatsService {
  constructor(
    private chatsRepository: ChatsRepository,
    private featureFlags: FeatureFlagsService,
  ) {}

  async listChats(userId: string, query: ChatListQueryDto) {
    const flagLimit = this.featureFlags.getFlag<number>('PAGINATION_LIMIT');
    const limit = Math.min(Math.max(query.limit || flagLimit, 10), 100);

    return this.chatsRepository.findByUserId(userId, {
      limit,
      cursor: query.cursor,
      order: query.order,
    });
  }

  async getChatHistory(userId: string, chatId: string, query: ChatHistoryQueryDto) {
    await this.chatsRepository.verifyChatOwnership(chatId, userId);

    const historyEnabled = this.featureFlags.getFlag<boolean>('CHAT_HISTORY_ENABLED');

    if (!historyEnabled) {
      return this.chatsRepository.findMessages(chatId, {
        limit: 10,
        order: 'desc',
        truncated: true,
      });
    }

    return this.chatsRepository.findMessages(chatId, {
      limit: query.limit || 50,
      cursor: query.cursor,
      order: query.order || 'asc',
    });
  }

  async completion(user: RequestUser, chatId: string, dto: CompletionRequestDto, res: Response) {
    await this.chatsRepository.verifyChatOwnership(chatId, user.id);

    // Save user message
    await this.chatsRepository.createMessage(chatId, MessageRole.user, dto.message);

    // Fetch recent messages for AI context
    const history = await this.chatsRepository.findMessages(chatId, {
      limit: 50,
      order: 'asc',
    });

    const streamingEnabled = this.featureFlags.getFlag<boolean>('STREAMING_ENABLED');

    if (streamingEnabled) {
      // TODO: StreamingCompletionStrategy
      return this.mockStreamingResponse(chatId, history.data, res);
    }

    // TODO: RegularCompletionStrategy
    return this.mockRegularResponse(chatId, history.data);
  }

  private async mockStreamingResponse(chatId: string, _messages: any[], res: Response) {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');

    const chunks = ['This ', 'is ', 'a ', 'mock ', 'AI ', 'response.'];
    const fullContent = chunks.join('');

    res.write(`data: ${JSON.stringify({ type: 'thinking', content: 'Processing...' })}\n\n`);

    for (const chunk of chunks) {
      await new Promise((r) => setTimeout(r, 100));
      res.write(`data: ${JSON.stringify({ type: 'content_delta', content: chunk })}\n\n`);
    }

    const saved = await this.chatsRepository.createMessage(
      chatId,
      MessageRole.assistant,
      fullContent,
    );

    res.write(
      `data: ${JSON.stringify({ type: 'done', content: fullContent, messageId: saved.id })}\n\n`,
    );
    res.end();
  }

  private async mockRegularResponse(chatId: string, _messages: any[]) {
    const content = 'This is a mock AI response.';

    const saved = await this.chatsRepository.createMessage(
      chatId,
      MessageRole.assistant,
      content,
    );

    return {
      message: {
        id: saved.id,
        role: saved.role,
        content: saved.content,
        createdAt: saved.createdAt,
      },
      toolExecutions: [],
    };
  }
}
