import { Test, TestingModule } from '@nestjs/testing';
import { ChatsService } from './chats.service.js';
import { ChatsRepository } from './chats.repository.js';
import { AppConfigService } from '../config/app-config.service.js';
import { StreamingCompletionStrategy } from './strategies/streaming-completion.strategy.js';
import { RegularCompletionStrategy } from './strategies/regular-completion.strategy.js';
import type { FeatureFlagsConfig } from '../config/app-config.types.js';

describe('ChatsService', () => {
  let service: ChatsService;
  let chatsRepository: any;
  let featureFlags: FeatureFlagsConfig;
  let streamingStrategy: { execute: jest.Mock };
  let regularStrategy: { execute: jest.Mock };

  beforeEach(async () => {
    chatsRepository = {
      findByUserId: jest.fn().mockResolvedValue({ data: [], meta: { hasNextPage: false, nextCursor: null } }),
      findMessages: jest.fn().mockResolvedValue({ data: [], meta: { hasNextPage: false, nextCursor: null } }),
      verifyChatOwnership: jest.fn().mockResolvedValue(undefined),
      createMessage: jest.fn().mockResolvedValue({ id: 'msg-1', role: 'user', content: 'hello', createdAt: new Date() }),
    };

    featureFlags = {
      streamingEnabled: false,
      paginationLimit: 20,
      aiToolsEnabled: true,
      chatHistoryEnabled: true,
      rateLimitPerMinute: 60,
    };

    streamingStrategy = { execute: jest.fn().mockResolvedValue(undefined) };
    regularStrategy = {
      execute: jest.fn().mockResolvedValue({
        message: { id: 'msg-2', role: 'assistant', content: 'mock', createdAt: new Date() },
        toolExecutions: [],
      }),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ChatsService,
        { provide: ChatsRepository, useValue: chatsRepository },
        { provide: AppConfigService, useValue: { featureFlags } },
        { provide: StreamingCompletionStrategy, useValue: streamingStrategy },
        { provide: RegularCompletionStrategy, useValue: regularStrategy },
      ],
    }).compile();

    service = module.get<ChatsService>(ChatsService);
  });

  describe('listChats', () => {
    it('should use paginationLimit from config', async () => {
      await service.listChats('user-1', {});
      expect(chatsRepository.findByUserId).toHaveBeenCalledWith('user-1', expect.objectContaining({ limit: 20 }));
    });

    it('should clamp limit to 10-100', async () => {
      await service.listChats('user-1', { limit: 5 });
      expect(chatsRepository.findByUserId).toHaveBeenCalledWith('user-1', expect.objectContaining({ limit: 10 }));
    });
  });

  describe('getChatHistory', () => {
    it('should return full history when chatHistoryEnabled', async () => {
      await service.getChatHistory('user-1', 'chat-1', {});
      expect(chatsRepository.findMessages).toHaveBeenCalledWith('chat-1', expect.objectContaining({ limit: 50 }));
    });

    it('should return last 10 when chatHistoryEnabled is false', async () => {
      featureFlags.chatHistoryEnabled = false;
      await service.getChatHistory('user-1', 'chat-1', {});
      expect(chatsRepository.findMessages).toHaveBeenCalledWith('chat-1', expect.objectContaining({ limit: 10, truncated: true }));
    });
  });

  describe('completion', () => {
    const mockUser = { id: 'user-1', email: 'test@test.com', name: 'Test', tier: 'FREE' as const };
    const res = {} as any;

    it('should use RegularStrategy when streaming disabled', async () => {
      featureFlags.streamingEnabled = false;
      await service.completion(mockUser, 'chat-1', { message: 'hello' }, res);
      expect(regularStrategy.execute).toHaveBeenCalled();
    });

    it('should use StreamingStrategy when streaming enabled', async () => {
      featureFlags.streamingEnabled = true;
      await service.completion(mockUser, 'chat-1', { message: 'hello' }, res);
      expect(streamingStrategy.execute).toHaveBeenCalled();
    });
  });
});
