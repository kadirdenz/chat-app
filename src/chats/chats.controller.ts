import { Controller, Get, Post, Param, Query, Body, Res, UseGuards } from '@nestjs/common';
import type { Response } from 'express';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import { FeatureThrottlerGuard } from '../common/guards/feature-throttler.guard.js';
import { ChatsService } from './chats.service.js';
import { ChatListQueryDto } from './dto/chat-list-query.dto.js';
import { ChatHistoryQueryDto } from './dto/chat-history-query.dto.js';
import { CompletionRequestDto } from './dto/completion-request.dto.js';
import type { RequestUser } from '../common/interfaces/request-user.interface.js';

@Controller('chats')
export class ChatsController {
  constructor(private chatsService: ChatsService) {}

  @Get()
  listChats(
    @CurrentUser() user: RequestUser,
    @Query() query: ChatListQueryDto,
  ) {
    return this.chatsService.listChats(user.id, query);
  }

  @Get(':chatId/history')
  getChatHistory(
    @CurrentUser() user: RequestUser,
    @Param('chatId') chatId: string,
    @Query() query: ChatHistoryQueryDto,
  ) {
    return this.chatsService.getChatHistory(user.id, chatId, query);
  }

  @Post(':chatId/completion')
  @UseGuards(FeatureThrottlerGuard)
  completion(
    @CurrentUser() user: RequestUser,
    @Param('chatId') chatId: string,
    @Body() dto: CompletionRequestDto,
    @Res({ passthrough: true }) res: Response,
  ) {
    return this.chatsService.completion(user, chatId, dto, res);
  }
}
