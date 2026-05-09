import { AppConfigService } from './app-config.service.js';
import type { AppConfig } from './app-config.types.js';

describe('AppConfigService', () => {
  const originalEnv = process.env;

  beforeEach(() => {
    process.env = { ...originalEnv };
  });

  afterAll(() => {
    process.env = originalEnv;
  });

  it('should use defaults when ENV is empty', () => {
    delete process.env.PORT;
    delete process.env.JWT_SECRET;
    delete process.env.PAGINATION_LIMIT;

    const config = new AppConfigService();

    expect(config.port).toBe(3000);
    expect(config.jwt.secret).toBe('dev-secret');
    expect(config.featureFlags.paginationLimit).toBe(20);
    expect(config.featureFlags.streamingEnabled).toBe(true);
    expect(config.isDev).toBe(true);
  });

  it('should read from ENV', () => {
    process.env.PORT = '4000';
    process.env.JWT_SECRET = 'my-secret';
    process.env.PAGINATION_LIMIT = '50';
    process.env.STREAMING_ENABLED = 'false';
    process.env.NODE_ENV = 'production';

    const config = new AppConfigService();

    expect(config.port).toBe(4000);
    expect(config.jwt.secret).toBe('my-secret');
    expect(config.featureFlags.paginationLimit).toBe(50);
    expect(config.featureFlags.streamingEnabled).toBe(false);
    expect(config.isDev).toBe(false);
  });

  it('should allow featureFlags mutation for Firebase refresh', () => {
    const config = new AppConfigService();

    config.featureFlags.streamingEnabled = false;
    config.featureFlags.paginationLimit = 100;

    expect(config.featureFlags.streamingEnabled).toBe(false);
    expect(config.featureFlags.paginationLimit).toBe(100);
  });
});
