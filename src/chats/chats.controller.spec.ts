import { Test, TestingModule } from '@nestjs/testing';
import { ThrottlerModule } from '@nestjs/throttler';
import { ChatsController } from './chats.controller.js';
import { ChatsService } from './chats.service.js';
import { AppConfigService } from '../config/app-config.service.js';
import type { AppConfig } from '../config/app-config.types.js';

describe('ChatsController', () => {
  let controller: ChatsController;
  let chatsService: any;

  beforeEach(async () => {
    chatsService = {
      listChats: jest.fn().mockResolvedValue({ data: [], meta: { hasNextPage: false, nextCursor: null } }),
      getChatHistory: jest.fn().mockResolvedValue({ data: [], meta: { hasNextPage: false, nextCursor: null } }),
      completion: jest.fn().mockResolvedValue({ message: { id: '1', role: 'assistant', content: 'mock', createdAt: new Date() } }),
    };

    const mockConfig: Pick<AppConfig, 'featureFlags'> = {
      featureFlags: { streamingEnabled: true, paginationLimit: 20, aiToolsEnabled: true, chatHistoryEnabled: true, rateLimitPerMinute: 60 },
    };

    const module: TestingModule = await Test.createTestingModule({
      imports: [ThrottlerModule.forRoot([{ ttl: 60000, limit: 60 }])],
      controllers: [ChatsController],
      providers: [
        { provide: ChatsService, useValue: chatsService },
        { provide: AppConfigService, useValue: mockConfig },
      ],
    }).compile();

    controller = module.get<ChatsController>(ChatsController);
  });

  const mockUser = { id: 'user-1', email: 'test@test.com', name: 'Test', tier: 'FREE' as const };

  it('should delegate listChats', async () => {
    await controller.listChats(mockUser, { limit: 10 });
    expect(chatsService.listChats).toHaveBeenCalledWith('user-1', { limit: 10 });
  });

  it('should delegate getChatHistory', async () => {
    await controller.getChatHistory(mockUser, 'chat-123', {});
    expect(chatsService.getChatHistory).toHaveBeenCalledWith('user-1', 'chat-123', {});
  });

  it('should delegate completion', async () => {
    const res = {} as any;
    await controller.completion(mockUser, 'chat-123', { message: 'hello' }, res);
    expect(chatsService.completion).toHaveBeenCalledWith(mockUser, 'chat-123', { message: 'hello' }, res);
  });
});
