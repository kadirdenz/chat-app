import { FeatureThrottlerGuard } from './feature-throttler.guard.js';

describe('FeatureThrottlerGuard', () => {
  it('should be defined', () => {
    // FeatureThrottlerGuard extends ThrottlerGuard which requires DI
    // Full integration tested via e2e - unit test verifies class exists
    expect(FeatureThrottlerGuard).toBeDefined();
  });
});
