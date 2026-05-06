import { Test, TestingModule } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { FeatureFlagsService } from './feature-flags.service.js';
import { FirebaseService } from '../firebase/firebase.service.js';

describe('FeatureFlagsService', () => {
  let service: FeatureFlagsService;
  let firebaseService: { getApp: jest.Mock };
  let configService: { get: jest.Mock };

  beforeEach(async () => {
    firebaseService = { getApp: jest.fn().mockReturnValue(null) };
    configService = { get: jest.fn().mockReturnValue(undefined) };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        FeatureFlagsService,
        { provide: FirebaseService, useValue: firebaseService },
        { provide: ConfigService, useValue: configService },
      ],
    }).compile();

    service = module.get<FeatureFlagsService>(FeatureFlagsService);
  });

  afterEach(() => {
    service.onModuleDestroy();
  });

  describe('fallback chain', () => {
    it('should return hardcoded default when no Firebase and no ENV', () => {
      expect(service.getFlag<boolean>('STREAMING_ENABLED')).toBe(true);
      expect(service.getFlag<number>('PAGINATION_LIMIT')).toBe(20);
      expect(service.getFlag<boolean>('AI_TOOLS_ENABLED')).toBe(true);
      expect(service.getFlag<boolean>('CHAT_HISTORY_ENABLED')).toBe(true);
      expect(service.getFlag<number>('RATE_LIMIT_PER_MINUTE')).toBe(60);
    });

    it('should return ENV value over default', () => {
      configService.get.mockImplementation((key: string) => {
        if (key === 'STREAMING_ENABLED') return 'false';
        if (key === 'PAGINATION_LIMIT') return '50';
        return undefined;
      });

      expect(service.getFlag<boolean>('STREAMING_ENABLED')).toBe(false);
      expect(service.getFlag<number>('PAGINATION_LIMIT')).toBe(50);
    });

    it('should return undefined for unknown flags', () => {
      expect(service.getFlag('UNKNOWN_FLAG')).toBeUndefined();
    });
  });

  describe('Remote Config integration', () => {
    it('should load flags from Firebase on init', async () => {
      const mockServerConfig = {
        getString: jest.fn().mockImplementation((key: string) => {
          if (key === 'STREAMING_ENABLED') return 'false';
          if (key === 'PAGINATION_LIMIT') return '100';
          return '';
        }),
      };
      const mockTemplate = { evaluate: jest.fn().mockReturnValue(mockServerConfig) };
      const mockRemoteConfig = {
        getServerTemplate: jest.fn().mockResolvedValue(mockTemplate),
      };
      firebaseService.getApp.mockReturnValue({
        remoteConfig: () => mockRemoteConfig,
      });

      await service.onModuleInit();

      expect(service.getFlag<boolean>('STREAMING_ENABLED')).toBe(false);
      expect(service.getFlag<number>('PAGINATION_LIMIT')).toBe(100);
    });

    it('should keep defaults when Remote Config fetch fails', async () => {
      const mockRemoteConfig = {
        getServerTemplate: jest.fn().mockRejectedValue(new Error('Network error')),
      };
      firebaseService.getApp.mockReturnValue({
        remoteConfig: () => mockRemoteConfig,
      });

      await service.onModuleInit();

      // Should still return defaults
      expect(service.getFlag<boolean>('STREAMING_ENABLED')).toBe(true);
      expect(service.getFlag<number>('PAGINATION_LIMIT')).toBe(20);
    });
  });
});
