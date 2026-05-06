import { Controller, Get, Post, Param, Query, Body, Res } from '@nestjs/common';
import type { Response } from 'express';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import { ChatListQueryDto } from './dto/chat-list-query.dto.js';
import { ChatHistoryQueryDto } from './dto/chat-history-query.dto.js';
import { CompletionRequestDto } from './dto/completion-request.dto.js';

@Controller('chats')
export class ChatsController {
  @Get()
  listChats(
    @CurrentUser() user: any,
    @Query() query: ChatListQueryDto,
  ) {
    // TODO: ChatsService.listChats(user.id, query)
    return { data: [], meta: { hasNextPage: false, nextCursor: null } };
  }

  @Get(':chatId/history')
  getChatHistory(
    @CurrentUser() user: any,
    @Param('chatId') chatId: string,
    @Query() query: ChatHistoryQueryDto,
  ) {
    // TODO: ChatsService.getChatHistory(user.id, chatId, query)
    return { data: [], meta: { hasNextPage: false, nextCursor: null } };
  }

  @Post(':chatId/completion')
  completion(
    @CurrentUser() user: any,
    @Param('chatId') chatId: string,
    @Body() dto: CompletionRequestDto,
    @Res({ passthrough: true }) res: Response,
  ) {
    // TODO: ChatsService.completion(user.id, chatId, dto, res)
    return { message: { id: 'todo', role: 'assistant', content: 'todo', createdAt: new Date() } };
  }
}
