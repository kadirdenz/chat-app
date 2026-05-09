import { Test, TestingModule } from '@nestjs/testing';
import { FirebaseService } from './firebase.service.js';
import { AppConfigService } from '../config/app-config.service.js';
import type { AppConfig } from '../config/app-config.types.js';

describe('FirebaseService', () => {
  let service: FirebaseService;

  beforeEach(async () => {
    const mockConfig: Pick<AppConfig, 'firebase'> = {
      firebase: { projectId: '', serviceAccountPath: '' },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        FirebaseService,
        { provide: AppConfigService, useValue: mockConfig },
      ],
    }).compile();

    service = module.get<FirebaseService>(FirebaseService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should not initialize when projectId is empty', () => {
    service.onModuleInit();

    expect(service.isInitialized()).toBe(false);
    expect(service.getApp()).toBeNull();
  });
});
