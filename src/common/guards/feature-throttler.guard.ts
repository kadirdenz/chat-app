import { Injectable } from '@nestjs/common';
import { ThrottlerGuard } from '@nestjs/throttler';
import { Inject } from '@nestjs/common';
import { AppConfigService } from '../../config/app-config.service.js';

@Injectable()
export class FeatureThrottlerGuard extends ThrottlerGuard {
  @Inject()
  private config!: AppConfigService;

  protected async handleRequest(
    requestProps: Parameters<ThrottlerGuard['handleRequest']>[0],
  ): Promise<boolean> {
    return super.handleRequest({
      ...requestProps,
      limit: this.config.featureFlags.rateLimitPerMinute,
      ttl: 60000,
    });
  }
}
