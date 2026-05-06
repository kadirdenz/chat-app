import { Injectable } from '@nestjs/common';
import { MessageRole } from '@prisma/client';
import type { Response } from 'express';
import { ChatsRepository } from './chats.repository.js';
import { FeatureFlagsService } from '../feature-flags/feature-flags.service.js';
import { StreamingCompletionStrategy } from './strategies/streaming-completion.strategy.js';
import { RegularCompletionStrategy } from './strategies/regular-completion.strategy.js';
import type { ChatListQueryDto } from './dto/chat-list-query.dto.js';
import type { ChatHistoryQueryDto } from './dto/chat-history-query.dto.js';
import type { CompletionRequestDto } from './dto/completion-request.dto.js';
import type { RequestUser } from '../common/interfaces/request-user.interface.js';

@Injectable()
export class ChatsService {
  constructor(
    private chatsRepository: ChatsRepository,
    private featureFlags: FeatureFlagsService,
    private streamingStrategy: StreamingCompletionStrategy,
    private regularStrategy: RegularCompletionStrategy,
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

    await this.chatsRepository.createMessage(chatId, MessageRole.user, dto.message);

    const history = await this.chatsRepository.findMessages(chatId, {
      limit: 50,
      order: 'asc',
    });

    const streamingEnabled = this.featureFlags.getFlag<boolean>('STREAMING_ENABLED');
    const strategy = streamingEnabled ? this.streamingStrategy : this.regularStrategy;

    return strategy.execute(chatId, history.data, res);
  }
}
