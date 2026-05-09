import { Test, TestingModule } from '@nestjs/testing';
import { FeatureFlagsService } from './feature-flags.service.js';
import { FirebaseService } from '../firebase/firebase.service.js';
import { AppConfigService } from '../config/app-config.service.js';
import type { FeatureFlagsConfig } from '../config/app-config.types.js';

describe('FeatureFlagsService', () => {
  let service: FeatureFlagsService;
  let firebaseService: { getApp: jest.Mock };
  let featureFlags: FeatureFlagsConfig;

  beforeEach(async () => {
    firebaseService = { getApp: jest.fn().mockReturnValue(null) };
    featureFlags = {
      streamingEnabled: true,
      paginationLimit: 20,
      aiToolsEnabled: true,
      chatHistoryEnabled: true,
      rateLimitPerMinute: 60,
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        FeatureFlagsService,
        { provide: FirebaseService, useValue: firebaseService },
        { provide: AppConfigService, useValue: { featureFlags } },
      ],
    }).compile();

    service = module.get<FeatureFlagsService>(FeatureFlagsService);
  });

  afterEach(() => {
    service.onModuleDestroy();
  });

  it('should keep ENV defaults when Firebase is not initialized', async () => {
    await service.onModuleInit();

    expect(featureFlags.streamingEnabled).toBe(true);
    expect(featureFlags.paginationLimit).toBe(20);
  });

  it('should update config.featureFlags from Firebase', async () => {
    const mockServerConfig = {
      getString: jest.fn().mockImplementation((key: string) => {
        if (key === 'STREAMING_ENABLED') return 'false';
        if (key === 'PAGINATION_LIMIT') return '100';
        return '';
      }),
    };
    firebaseService.getApp.mockReturnValue({
      remoteConfig: () => ({
        getServerTemplate: jest.fn().mockResolvedValue({
          evaluate: jest.fn().mockReturnValue(mockServerConfig),
        }),
      }),
    });

    await service.onModuleInit();

    expect(featureFlags.streamingEnabled).toBe(false);
    expect(featureFlags.paginationLimit).toBe(100);
  });

  it('should keep current values when Remote Config fails', async () => {
    firebaseService.getApp.mockReturnValue({
      remoteConfig: () => ({
        getServerTemplate: jest.fn().mockRejectedValue(new Error('Network error')),
      }),
    });

    await service.onModuleInit();

    expect(featureFlags.streamingEnabled).toBe(true);
    expect(featureFlags.paginationLimit).toBe(20);
  });
});
