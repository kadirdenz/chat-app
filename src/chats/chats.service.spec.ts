import { Test, TestingModule } from '@nestjs/testing';
import { ChatsService } from './chats.service.js';
import { ChatsRepository } from './chats.repository.js';
import { FeatureFlagsService } from '../feature-flags/feature-flags.service.js';

describe('ChatsService', () => {
  let service: ChatsService;
  let chatsRepository: any;
  let featureFlags: { getFlag: jest.Mock };

  beforeEach(async () => {
    chatsRepository = {
      findByUserId: jest.fn().mockResolvedValue({ data: [], meta: { hasNextPage: false, nextCursor: null } }),
      findMessages: jest.fn().mockResolvedValue({ data: [], meta: { hasNextPage: false, nextCursor: null } }),
      verifyChatOwnership: jest.fn().mockResolvedValue(undefined),
      createMessage: jest.fn().mockResolvedValue({ id: 'msg-1', role: 'assistant', content: 'mock', createdAt: new Date() }),
    };

    featureFlags = {
      getFlag: jest.fn().mockImplementation((key: string) => {
        const defaults: Record<string, any> = {
          PAGINATION_LIMIT: 20,
          CHAT_HISTORY_ENABLED: true,
          STREAMING_ENABLED: false,
          AI_TOOLS_ENABLED: true,
        };
        return defaults[key];
      }),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ChatsService,
        { provide: ChatsRepository, useValue: chatsRepository },
        { provide: FeatureFlagsService, useValue: featureFlags },
      ],
    }).compile();

    service = module.get<ChatsService>(ChatsService);
  });

  describe('listChats', () => {
    it('should use PAGINATION_LIMIT flag as default limit', async () => {
      await service.listChats('user-1', {});

      expect(featureFlags.getFlag).toHaveBeenCalledWith('PAGINATION_LIMIT');
      expect(chatsRepository.findByUserId).toHaveBeenCalledWith('user-1', {
        limit: 20,
        cursor: undefined,
        order: undefined,
      });
    });

    it('should clamp limit to range 10-100', async () => {
      await service.listChats('user-1', { limit: 5 });
      expect(chatsRepository.findByUserId).toHaveBeenCalledWith('user-1', expect.objectContaining({ limit: 10 }));

      await service.listChats('user-1', { limit: 200 });
      expect(chatsRepository.findByUserId).toHaveBeenCalledWith('user-1', expect.objectContaining({ limit: 100 }));
    });

    it('should pass cursor for pagination', async () => {
      await service.listChats('user-1', { cursor: 'chat-abc' });

      expect(chatsRepository.findByUserId).toHaveBeenCalledWith('user-1', expect.objectContaining({ cursor: 'chat-abc' }));
    });
  });

  describe('getChatHistory', () => {
    it('should verify ownership before returning messages', async () => {
      await service.getChatHistory('user-1', 'chat-1', {});

      expect(chatsRepository.verifyChatOwnership).toHaveBeenCalledWith('chat-1', 'user-1');
    });

    it('should return full history when CHAT_HISTORY_ENABLED is true', async () => {
      featureFlags.getFlag.mockImplementation((key: string) =>
        key === 'CHAT_HISTORY_ENABLED' ? true : 20,
      );

      await service.getChatHistory('user-1', 'chat-1', {});

      expect(chatsRepository.findMessages).toHaveBeenCalledWith('chat-1', expect.objectContaining({ limit: 50, order: 'asc' }));
    });

    it('should return last 10 messages when CHAT_HISTORY_ENABLED is false', async () => {
      featureFlags.getFlag.mockImplementation((key: string) =>
        key === 'CHAT_HISTORY_ENABLED' ? false : 20,
      );

      await service.getChatHistory('user-1', 'chat-1', {});

      expect(chatsRepository.findMessages).toHaveBeenCalledWith('chat-1', expect.objectContaining({ limit: 10, truncated: true }));
    });
  });

  describe('completion', () => {
    const mockUser = { id: 'user-1', email: 'test@test.com', name: 'Test', tier: 'FREE' as const };

    it('should verify ownership', async () => {
      const res = { setHeader: jest.fn(), write: jest.fn(), end: jest.fn() } as any;

      await service.completion(mockUser, 'chat-1', { message: 'hello' }, res);

      expect(chatsRepository.verifyChatOwnership).toHaveBeenCalledWith('chat-1', 'user-1');
    });

    it('should save user message', async () => {
      const res = { setHeader: jest.fn(), write: jest.fn(), end: jest.fn() } as any;

      await service.completion(mockUser, 'chat-1', { message: 'hello' }, res);

      expect(chatsRepository.createMessage).toHaveBeenCalledWith('chat-1', 'user', 'hello');
    });

    it('should return JSON when STREAMING_ENABLED is false', async () => {
      featureFlags.getFlag.mockImplementation((key: string) =>
        key === 'STREAMING_ENABLED' ? false : true,
      );
      const res = { setHeader: jest.fn(), write: jest.fn(), end: jest.fn() } as any;

      const result = await service.completion(mockUser, 'chat-1', { message: 'hello' }, res);

      expect(result).toHaveProperty('message');
      expect(result.message.role).toBe('assistant');
    });
  });
});
