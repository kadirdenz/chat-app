import { Test, TestingModule } from '@nestjs/testing';
import { ChatsService } from './chats.service.js';
import { ChatsRepository } from './chats.repository.js';
import { FeatureFlagsService } from '../feature-flags/feature-flags.service.js';
import { StreamingCompletionStrategy } from './strategies/streaming-completion.strategy.js';
import { RegularCompletionStrategy } from './strategies/regular-completion.strategy.js';

describe('ChatsService', () => {
  let service: ChatsService;
  let chatsRepository: any;
  let featureFlags: { getFlag: jest.Mock };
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
      getFlag: jest.fn().mockImplementation((key: string) => {
        const defaults: Record<string, any> = {
          PAGINATION_LIMIT: 20,
          CHAT_HISTORY_ENABLED: true,
          STREAMING_ENABLED: false,
        };
        return defaults[key];
      }),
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
        { provide: FeatureFlagsService, useValue: featureFlags },
        { provide: StreamingCompletionStrategy, useValue: streamingStrategy },
        { provide: RegularCompletionStrategy, useValue: regularStrategy },
      ],
    }).compile();

    service = module.get<ChatsService>(ChatsService);
  });

  describe('listChats', () => {
    it('should use PAGINATION_LIMIT flag as default limit', async () => {
      await service.listChats('user-1', {});

      expect(featureFlags.getFlag).toHaveBeenCalledWith('PAGINATION_LIMIT');
      expect(chatsRepository.findByUserId).toHaveBeenCalledWith('user-1', {
        limit: 20, cursor: undefined, order: undefined,
      });
    });

    it('should clamp limit to range 10-100', async () => {
      await service.listChats('user-1', { limit: 5 });
      expect(chatsRepository.findByUserId).toHaveBeenCalledWith('user-1', expect.objectContaining({ limit: 10 }));

      await service.listChats('user-1', { limit: 200 });
      expect(chatsRepository.findByUserId).toHaveBeenCalledWith('user-1', expect.objectContaining({ limit: 100 }));
    });
  });

  describe('getChatHistory', () => {
    it('should verify ownership', async () => {
      await service.getChatHistory('user-1', 'chat-1', {});
      expect(chatsRepository.verifyChatOwnership).toHaveBeenCalledWith('chat-1', 'user-1');
    });

    it('should return full history when CHAT_HISTORY_ENABLED is true', async () => {
      await service.getChatHistory('user-1', 'chat-1', {});
      expect(chatsRepository.findMessages).toHaveBeenCalledWith('chat-1', expect.objectContaining({ limit: 50, order: 'asc' }));
    });

    it('should return last 10 messages when CHAT_HISTORY_ENABLED is false', async () => {
      featureFlags.getFlag.mockImplementation((key: string) => key === 'CHAT_HISTORY_ENABLED' ? false : 20);

      await service.getChatHistory('user-1', 'chat-1', {});
      expect(chatsRepository.findMessages).toHaveBeenCalledWith('chat-1', expect.objectContaining({ limit: 10, truncated: true }));
    });
  });

  describe('completion', () => {
    const mockUser = { id: 'user-1', email: 'test@test.com', name: 'Test', tier: 'FREE' as const };
    const res = {} as any;

    it('should use RegularCompletionStrategy when STREAMING_ENABLED is false', async () => {
      featureFlags.getFlag.mockImplementation((key: string) => key === 'STREAMING_ENABLED' ? false : true);

      await service.completion(mockUser, 'chat-1', { message: 'hello' }, res);

      expect(regularStrategy.execute).toHaveBeenCalled();
      expect(streamingStrategy.execute).not.toHaveBeenCalled();
    });

    it('should use StreamingCompletionStrategy when STREAMING_ENABLED is true', async () => {
      featureFlags.getFlag.mockImplementation((key: string) => key === 'STREAMING_ENABLED' ? true : true);

      await service.completion(mockUser, 'chat-1', { message: 'hello' }, res);

      expect(streamingStrategy.execute).toHaveBeenCalled();
      expect(regularStrategy.execute).not.toHaveBeenCalled();
    });

    it('should save user message before calling strategy', async () => {
      await service.completion(mockUser, 'chat-1', { message: 'hello' }, res);

      expect(chatsRepository.createMessage).toHaveBeenCalledWith('chat-1', 'user', 'hello');
    });
  });
});
