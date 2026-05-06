import { Injectable, ExecutionContext } from '@nestjs/common';
import { ThrottlerGuard, ThrottlerModuleOptions, ThrottlerStorage } from '@nestjs/throttler';
import { Reflector } from '@nestjs/core';
import { Inject } from '@nestjs/common';
import { THROTTLER_OPTIONS } from '@nestjs/throttler/dist/throttler.constants.js';
import { FeatureFlagsService } from '../../feature-flags/feature-flags.service.js';

@Injectable()
export class FeatureThrottlerGuard extends ThrottlerGuard {
  @Inject()
  private featureFlags!: FeatureFlagsService;

  protected async handleRequest(
    requestProps: Parameters<ThrottlerGuard['handleRequest']>[0],
  ): Promise<boolean> {
    const limit = this.featureFlags.getFlag<number>('RATE_LIMIT_PER_MINUTE');
    return super.handleRequest({
      ...requestProps,
      limit,
      ttl: 60000,
    });
  }
}
