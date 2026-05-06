import { Injectable, OnModuleInit, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { FirebaseService } from '../firebase/firebase.service.js';
import { FLAG_DEFAULTS, FLAG_TYPES } from './feature-flags.constants.js';

@Injectable()
export class FeatureFlagsService implements OnModuleInit {
  private readonly logger = new Logger(FeatureFlagsService.name);
  private cache: Map<string, boolean | number | string> = new Map();
  private refreshInterval: ReturnType<typeof setInterval> | null = null;

  constructor(
    private firebaseService: FirebaseService,
    private configService: ConfigService,
  ) {}

  async onModuleInit() {
    await this.refreshFromRemoteConfig();

    // Refresh every 60 seconds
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

  getFlag<T extends boolean | number | string>(
    key: string,
    context?: { tier?: string },
  ): T {
    // 1. Firebase Remote Config (cached)
    const cacheKey = context?.tier ? `${key}__${context.tier}` : key;
    const cached = this.cache.get(cacheKey);
    if (cached !== undefined) return cached as T;

    // Also check base key without tier
    const baseCached = this.cache.get(key);
    if (baseCached !== undefined) return baseCached as T;

    // 2. ENV variable
    const envValue = this.configService.get<string>(key);
    if (envValue !== undefined) {
      return this.parseValue(key, envValue) as T;
    }

    // 3. Hardcoded default
    return (FLAG_DEFAULTS[key] as T) ?? (undefined as unknown as T);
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

      let count = 0;
      for (const key of Object.keys(FLAG_DEFAULTS)) {
        const value = serverConfig.getString(key);
        if (value) {
          this.cache.set(key, this.parseValue(key, value));
          count++;
        }
      }

      this.logger.log(`Firebase Remote Config loaded: ${count} parameters`);
    } catch (error) {
      this.logger.warn(
        `Remote Config fetch failed: ${(error as Error).message} — keeping existing cache`,
      );
    }
  }

  private parseValue(key: string, raw: string): boolean | number | string {
    const type = FLAG_TYPES[key] ?? 'string';

    switch (type) {
      case 'boolean':
        return raw === 'true';
      case 'number':
        return parseInt(raw, 10);
      default:
        return raw;
    }
  }
}
