import { Test, TestingModule } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { FirebaseService } from './firebase.service.js';

describe('FirebaseService', () => {
  let service: FirebaseService;
  let configService: { get: jest.Mock };

  beforeEach(async () => {
    configService = {
      get: jest.fn().mockReturnValue(undefined),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        FirebaseService,
        { provide: ConfigService, useValue: configService },
      ],
    }).compile();

    service = module.get<FirebaseService>(FirebaseService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should not initialize when FIREBASE_PROJECT_ID is missing', () => {
    configService.get.mockReturnValue(undefined);

    service.onModuleInit();

    expect(service.isInitialized()).toBe(false);
    expect(service.getApp()).toBeNull();
  });
});
