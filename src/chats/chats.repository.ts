import { Injectable, ForbiddenException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { MessageRole } from '@prisma/client';
import type { PaginatedResult } from '../common/interfaces/pagination.interface.js';

interface PaginationOptions {
  limit: number;
  cursor?: string;
  order?: 'asc' | 'desc';
}

@Injectable()
export class ChatsRepository {
  constructor(private prisma: PrismaService) {}

  async findByUserId(
    userId: string,
    options: PaginationOptions,
  ): Promise<PaginatedResult<any>> {
    const { limit, cursor, order = 'desc' } = options;

    const results = await this.prisma.chat.findMany({
      where: { userId },
      orderBy: { lastMessageAt: order },
      take: limit + 1,
      ...(cursor && { cursor: { id: cursor }, skip: 1 }),
      include: { _count: { select: { messages: true } } },
    });

    const hasNextPage = results.length > limit;
    const data = results.slice(0, limit).map((chat) => ({
      id: chat.id,
      title: chat.title,
      createdAt: chat.createdAt,
      updatedAt: chat.updatedAt,
      lastMessageAt: chat.lastMessageAt,
      messageCount: chat._count.messages,
    }));
    const nextCursor = hasNextPage ? data[data.length - 1].id : null;

    return { data, meta: { hasNextPage, nextCursor } };
  }

  async findMessages(
    chatId: string,
    options: PaginationOptions & { truncated?: boolean },
  ): Promise<PaginatedResult<any>> {
    const { limit, cursor, order = 'asc', truncated = false } = options;

    const results = await this.prisma.message.findMany({
      where: { chatId },
      orderBy: { createdAt: order },
      take: limit + 1,
      ...(cursor && { cursor: { id: cursor }, skip: 1 }),
    });

    const hasNextPage = results.length > limit;
    const data = results.slice(0, limit).map((msg) => ({
      id: msg.id,
      role: msg.role,
      content: msg.content,
      metadata: msg.metadata,
      createdAt: msg.createdAt,
    }));
    const nextCursor = hasNextPage ? data[data.length - 1].id : null;

    return {
      data,
      meta: { hasNextPage, nextCursor, ...(truncated && { truncated: true }) },
    };
  }

  async verifyChatOwnership(chatId: string, userId: string): Promise<void> {
    const chat = await this.prisma.chat.findFirst({
      where: { id: chatId, userId },
    });

    if (!chat) {
      const exists = await this.prisma.chat.findUnique({ where: { id: chatId } });
      if (!exists) {
        throw new NotFoundException('Chat not found');
      }
      throw new ForbiddenException('You do not have access to this chat');
    }
  }

  async createMessage(
    chatId: string,
    role: MessageRole,
    content: string,
    metadata?: Record<string, any>,
  ) {
    const [message] = await this.prisma.$transaction([
      this.prisma.message.create({
        data: { chatId, role, content, metadata: metadata ?? undefined },
      }),
      this.prisma.chat.update({
        where: { id: chatId },
        data: { lastMessageAt: new Date() },
      }),
    ]);

    return message;
  }
}
