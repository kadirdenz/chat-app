import { Injectable } from '@nestjs/common';
import type { AppConfig } from './app-config.types.js';

@Injectable()
export class AppConfigService {
  private readonly _config: AppConfig;

  constructor() {
    this._config = {
      port: parseInt(process.env.PORT ?? '3000', 10),
      isDev: process.env.NODE_ENV !== 'production',
      database: {
        url: process.env.DATABASE_URL ?? '',
      },
      jwt: {
        secret: process.env.JWT_SECRET ?? 'dev-secret',
        expiresIn: '24h',
      },
      firebase: {
        projectId: process.env.FIREBASE_PROJECT_ID ?? '',
        serviceAccountPath: process.env.FIREBASE_SERVICE_ACCOUNT_PATH ?? '',
      },
      appCheck: {
        debugToken: process.env.APP_CHECK_DEBUG_TOKEN ?? '',
      },
      ai: {
        geminiApiKey: process.env.GEMINI_API_KEY ?? '',
      },
      featureFlags: {
        streamingEnabled: process.env.STREAMING_ENABLED !== 'false',
        paginationLimit: parseInt(process.env.PAGINATION_LIMIT ?? '20', 10),
        aiToolsEnabled: process.env.AI_TOOLS_ENABLED !== 'false',
        chatHistoryEnabled: process.env.CHAT_HISTORY_ENABLED !== 'false',
        rateLimitPerMinute: parseInt(process.env.RATE_LIMIT_PER_MINUTE ?? '60', 10),
      },
    };
  }

  get port() { return this._config.port; }
  get isDev() { return this._config.isDev; }
  get database() { return this._config.database; }
  get jwt() { return this._config.jwt; }
  get firebase() { return this._config.firebase; }
  get appCheck() { return this._config.appCheck; }
  get ai() { return this._config.ai; }
  get featureFlags() { return this._config.featureFlags; }
}
