import { Test, TestingModule } from '@nestjs/testing';
import { ChatsController } from './chats.controller.js';

describe('ChatsController', () => {
  let controller: ChatsController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [ChatsController],
    }).compile();

    controller = module.get<ChatsController>(ChatsController);
  });

  describe('GET /chats', () => {
    it('should return empty paginated result (stub)', () => {
      const user = { id: 'user-1', email: 'test@test.com', name: 'Test', tier: 'FREE' };
      const query = {};

      const result = controller.listChats(user, query);

      expect(result).toHaveProperty('data');
      expect(result).toHaveProperty('meta');
      expect(result.data).toEqual([]);
      expect(result.meta.hasNextPage).toBe(false);
    });
  });

  describe('GET /chats/:chatId/history', () => {
    it('should return empty paginated result (stub)', () => {
      const user = { id: 'user-1' };
      const query = {};

      const result = controller.getChatHistory(user, 'chat-123', query);

      expect(result).toHaveProperty('data');
      expect(result).toHaveProperty('meta');
    });
  });

  describe('POST /chats/:chatId/completion', () => {
    it('should return message (stub)', () => {
      const user = { id: 'user-1' };
      const dto = { message: 'hello' };
      const res = {} as any;

      const result = controller.completion(user, 'chat-123', dto, res);

      expect(result).toHaveProperty('message');
      expect(result.message.role).toBe('assistant');
    });
  });
});
