import { Module } from '@nestjs/common';
import { AiModule } from '../ai/ai.module.js';
import { ChatsController } from './chats.controller.js';
import { ChatsService } from './chats.service.js';
import { ChatsRepository } from './chats.repository.js';
import { StreamingCompletionStrategy } from './strategies/streaming-completion.strategy.js';
import { RegularCompletionStrategy } from './strategies/regular-completion.strategy.js';

@Module({
  imports: [AiModule],
  controllers: [ChatsController],
  providers: [
    ChatsService,
    ChatsRepository,
    StreamingCompletionStrategy,
    RegularCompletionStrategy,
  ],
})
export class ChatsModule {}
