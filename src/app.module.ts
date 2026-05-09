import { Module, NestModule, MiddlewareConsumer } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerModule } from '@nestjs/throttler';
import { AppConfigModule } from './config/config.module.js';
import { PrismaModule } from './prisma/prisma.module.js';
import { FirebaseModule } from './firebase/firebase.module.js';
import { FeatureFlagsModule } from './feature-flags/feature-flags.module.js';
import { AuthModule } from './auth/auth.module.js';
import { ChatsModule } from './chats/chats.module.js';
import { ClientTypeMiddleware } from './common/middleware/client-type.middleware.js';
import { AppCheckGuard } from './common/guards/app-check.guard.js';
import { JwtAuthGuard } from './common/guards/jwt-auth.guard.js';

@Module({
  imports: [
    AppConfigModule,
    ThrottlerModule.forRoot([{
      ttl: 60000,
      limit: 60,
    }]),
    PrismaModule,
    FirebaseModule,
    FeatureFlagsModule,
    AuthModule,
    ChatsModule,
  ],
  providers: [
    { provide: APP_GUARD, useClass: AppCheckGuard },
    { provide: APP_GUARD, useClass: JwtAuthGuard },
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(ClientTypeMiddleware).forRoutes('*path');
  }
}
