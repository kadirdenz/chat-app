import { Test, TestingModule } from '@nestjs/testing';
import { ThrottlerModule } from '@nestjs/throttler';
import { ChatsController } from './chats.controller.js';
import { ChatsService } from './chats.service.js';
import { FeatureFlagsService } from '../feature-flags/feature-flags.service.js';

describe('ChatsController', () => {
  let controller: ChatsController;
  let chatsService: any;

  beforeEach(async () => {
    chatsService = {
      listChats: jest.fn().mockResolvedValue({ data: [], meta: { hasNextPage: false, nextCursor: null } }),
      getChatHistory: jest.fn().mockResolvedValue({ data: [], meta: { hasNextPage: false, nextCursor: null } }),
      completion: jest.fn().mockResolvedValue({ message: { id: '1', role: 'assistant', content: 'mock', createdAt: new Date() } }),
    };

    const module: TestingModule = await Test.createTestingModule({
      imports: [ThrottlerModule.forRoot([{ ttl: 60000, limit: 60 }])],
      controllers: [ChatsController],
      providers: [
        { provide: ChatsService, useValue: chatsService },
        { provide: FeatureFlagsService, useValue: { getFlag: jest.fn().mockReturnValue(60) } },
      ],
    }).compile();

    controller = module.get<ChatsController>(ChatsController);
  });

  const mockUser = { id: 'user-1', email: 'test@test.com', name: 'Test', tier: 'FREE' as const };

  describe('GET /chats', () => {
    it('should delegate to chatsService.listChats', async () => {
      const query = { limit: 10 };

      await controller.listChats(mockUser, query);

      expect(chatsService.listChats).toHaveBeenCalledWith('user-1', query);
    });
  });

  describe('GET /chats/:chatId/history', () => {
    it('should delegate to chatsService.getChatHistory', async () => {
      const query = {};

      await controller.getChatHistory(mockUser, 'chat-123', query);

      expect(chatsService.getChatHistory).toHaveBeenCalledWith('user-1', 'chat-123', query);
    });
  });

  describe('POST /chats/:chatId/completion', () => {
    it('should delegate to chatsService.completion', async () => {
      const dto = { message: 'hello' };
      const res = {} as any;

      await controller.completion(mockUser, 'chat-123', dto, res);

      expect(chatsService.completion).toHaveBeenCalledWith(mockUser, 'chat-123', dto, res);
    });
  });
});
