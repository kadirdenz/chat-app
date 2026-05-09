import { Test, TestingModule } from '@nestjs/testing';
import { AppCheckService } from './app-check.service.js';
import { FirebaseService } from './firebase.service.js';
import { AppConfigService } from '../config/app-config.service.js';
import type { AppConfig } from '../config/app-config.types.js';

describe('AppCheckService', () => {
  let service: AppCheckService;
  let firebaseService: { getApp: jest.Mock };

  beforeEach(async () => {
    firebaseService = { getApp: jest.fn().mockReturnValue(null) };
    const mockConfig: Pick<AppConfig, 'appCheck'> = {
      appCheck: { debugToken: 'test-debug-token' },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AppCheckService,
        { provide: FirebaseService, useValue: firebaseService },
        { provide: AppConfigService, useValue: mockConfig },
      ],
    }).compile();

    service = module.get<AppCheckService>(AppCheckService);
  });

  it('should return false for empty token', async () => {
    expect(await service.verify('')).toBe(false);
  });

  it('should return true for valid debug token', async () => {
    expect(await service.verify('test-debug-token')).toBe(true);
  });

  it('should return true when Firebase is not initialized', async () => {
    expect(await service.verify('any-token')).toBe(true);
  });

  it('should verify token via Firebase when initialized', async () => {
    const mockVerifyToken = jest.fn().mockResolvedValue({});
    firebaseService.getApp.mockReturnValue({
      appCheck: () => ({ verifyToken: mockVerifyToken }),
    });

    expect(await service.verify('real-token')).toBe(true);
    expect(mockVerifyToken).toHaveBeenCalledWith('real-token');
  });

  it('should return false when Firebase verification fails', async () => {
    const mockVerifyToken = jest.fn().mockRejectedValue(new Error('Invalid'));
    firebaseService.getApp.mockReturnValue({
      appCheck: () => ({ verifyToken: mockVerifyToken }),
    });

    expect(await service.verify('bad-token')).toBe(false);
  });
});
