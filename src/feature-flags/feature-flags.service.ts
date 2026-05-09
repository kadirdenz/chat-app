import { Injectable, OnModuleInit, Logger } from '@nestjs/common';
import { AppConfigService } from '../config/app-config.service.js';
import { FirebaseService } from '../firebase/firebase.service.js';

@Injectable()
export class FeatureFlagsService implements OnModuleInit {
  private readonly logger = new Logger(FeatureFlagsService.name);
  private refreshInterval: ReturnType<typeof setInterval> | null = null;

  constructor(
    private firebaseService: FirebaseService,
    private config: AppConfigService,
  ) {}

  async onModuleInit() {
    await this.refreshFromRemoteConfig();

    this.refreshInterval = setInterval(() => {
      this.refreshFromRemoteConfig().catch((err) => {
        this.logger.warn(`Scheduled refresh failed: ${err.message}`);
      });
    }, 60_000);
  }

  onModuleDestroy() {
    if (this.refreshInterval) {
      clearInterval(this.refreshInterval);
    }
  }

  private async refreshFromRemoteConfig(): Promise<void> {
    const app = this.firebaseService.getApp();
    if (!app) {
      this.logger.debug('Firebase not initialized — using ENV/defaults');
      return;
    }

    try {
      const remoteConfig = app.remoteConfig();
      const template = await remoteConfig.getServerTemplate();
      const serverConfig = template.evaluate();

      const flags = this.config.featureFlags;
      let count = 0;

      const streaming = serverConfig.getString('STREAMING_ENABLED');
      if (streaming) { flags.streamingEnabled = streaming === 'true'; count++; }

      const pagination = serverConfig.getString('PAGINATION_LIMIT');
      if (pagination) { flags.paginationLimit = parseInt(pagination, 10); count++; }

      const aiTools = serverConfig.getString('AI_TOOLS_ENABLED');
      if (aiTools) { flags.aiToolsEnabled = aiTools === 'true'; count++; }

      const chatHistory = serverConfig.getString('CHAT_HISTORY_ENABLED');
      if (chatHistory) { flags.chatHistoryEnabled = chatHistory === 'true'; count++; }

      const rateLimit = serverConfig.getString('RATE_LIMIT_PER_MINUTE');
      if (rateLimit) { flags.rateLimitPerMinute = parseInt(rateLimit, 10); count++; }

      this.logger.log(`Firebase Remote Config loaded: ${count} parameters`);
    } catch (error) {
      this.logger.warn(
        `Remote Config fetch failed: ${(error as Error).message} — keeping current values`,
      );
    }
  }
}
