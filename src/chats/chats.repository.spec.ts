import { Test, TestingModule } from '@nestjs/testing';
import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { ChatsRepository } from './chats.repository.js';
import { PrismaService } from '../prisma/prisma.service.js';

describe('ChatsRepository', () => {
  let repository: ChatsRepository;
  let prisma: any;

  beforeEach(async () => {
    prisma = {
      chat: {
        findMany: jest.fn().mockResolvedValue([]),
        findFirst: jest.fn(),
        findUnique: jest.fn(),
        update: jest.fn(),
      },
      message: {
        findMany: jest.fn().mockResolvedValue([]),
        create: jest.fn(),
      },
      $transaction: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ChatsRepository,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();

    repository = module.get<ChatsRepository>(ChatsRepository);
  });

  describe('findByUserId', () => {
    it('should return paginated chats', async () => {
      const mockChats = [
        { id: 'c1', title: 'Chat 1', createdAt: new Date(), updatedAt: new Date(), lastMessageAt: new Date(), _count: { messages: 5 } },
        { id: 'c2', title: 'Chat 2', createdAt: new Date(), updatedAt: new Date(), lastMessageAt: new Date(), _count: { messages: 3 } },
      ];
      prisma.chat.findMany.mockResolvedValue(mockChats);

      const result = await repository.findByUserId('user-1', { limit: 10 });

      expect(result.data).toHaveLength(2);
      expect(result.data[0].messageCount).toBe(5);
      expect(result.meta.hasNextPage).toBe(false);
    });

    it('should detect hasNextPage when more results exist', async () => {
      const mockChats = Array.from({ length: 3 }, (_, i) => ({
        id: `c${i}`, title: `Chat ${i}`, createdAt: new Date(), updatedAt: new Date(), lastMessageAt: new Date(), _count: { messages: 1 },
      }));
      prisma.chat.findMany.mockResolvedValue(mockChats);

      const result = await repository.findByUserId('user-1', { limit: 2 });

      expect(result.data).toHaveLength(2);
      expect(result.meta.hasNextPage).toBe(true);
      expect(result.meta.nextCursor).toBe('c1');
    });
  });

  describe('verifyChatOwnership', () => {
    it('should pass when user owns the chat', async () => {
      prisma.chat.findFirst.mockResolvedValue({ id: 'c1', userId: 'user-1' });

      await expect(
        repository.verifyChatOwnership('c1', 'user-1'),
      ).resolves.toBeUndefined();
    });

    it('should throw ForbiddenException when user does not own the chat', async () => {
      prisma.chat.findFirst.mockResolvedValue(null);
      prisma.chat.findUnique.mockResolvedValue({ id: 'c1', userId: 'other-user' });

      await expect(
        repository.verifyChatOwnership('c1', 'user-1'),
      ).rejects.toThrow(ForbiddenException);
    });

    it('should throw NotFoundException when chat does not exist', async () => {
      prisma.chat.findFirst.mockResolvedValue(null);
      prisma.chat.findUnique.mockResolvedValue(null);

      await expect(
        repository.verifyChatOwnership('nonexistent', 'user-1'),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('createMessage', () => {
    it('should create message and update lastMessageAt in transaction', async () => {
      const mockMessage = { id: 'msg-1', chatId: 'c1', role: 'user', content: 'hello', createdAt: new Date() };
      prisma.$transaction.mockResolvedValue([mockMessage, {}]);

      const result = await repository.createMessage('c1', 'user' as any, 'hello');

      expect(prisma.$transaction).toHaveBeenCalled();
      expect(result).toEqual(mockMessage);
    });
  });

  describe('findMessages', () => {
    it('should return paginated messages', async () => {
      const mockMessages = [
        { id: 'm1', role: 'user', content: 'hi', metadata: null, createdAt: new Date() },
        { id: 'm2', role: 'assistant', content: 'hello', metadata: null, createdAt: new Date() },
      ];
      prisma.message.findMany.mockResolvedValue(mockMessages);

      const result = await repository.findMessages('c1', { limit: 50 });

      expect(result.data).toHaveLength(2);
      expect(result.meta.hasNextPage).toBe(false);
    });

    it('should include truncated flag when specified', async () => {
      prisma.message.findMany.mockResolvedValue([]);

      const result = await repository.findMessages('c1', { limit: 10, truncated: true });

      expect(result.meta.truncated).toBe(true);
    });
  });
});
