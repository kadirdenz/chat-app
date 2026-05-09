import { AppCheckGuard } from './app-check.guard.js';
import { Reflector } from '@nestjs/core';
import { ExecutionContext, ForbiddenException } from '@nestjs/common';
import { AppCheckService } from '../../firebase/app-check.service.js';
import { AppConfigService } from '../../config/app-config.service.js';
import type { AppConfig } from '../../config/app-config.types.js';

describe('AppCheckGuard', () => {
  let guard: AppCheckGuard;
  let reflector: Reflector;
  let appCheckService: { verify: jest.Mock };

  function createGuard(isDev = true) {
    reflector = new Reflector();
    appCheckService = { verify: jest.fn() };
    const mockConfig: Pick<AppConfig, 'isDev'> = { isDev };

    guard = new AppCheckGuard(reflector, appCheckService as any, mockConfig as AppConfigService);
  }

  function createMockContext(isPublic = false, headers: Record<string, string> = {}): ExecutionContext {
    jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue(isPublic);
    return {
      getHandler: jest.fn(),
      getClass: jest.fn(),
      switchToHttp: jest.fn().mockReturnValue({
        getRequest: jest.fn().mockReturnValue({ headers }),
      }),
    } as unknown as ExecutionContext;
  }

  describe('development mode', () => {
    beforeEach(() => createGuard(true));

    it('should bypass in dev mode', async () => {
      expect(await guard.canActivate(createMockContext(false))).toBe(true);
      expect(appCheckService.verify).not.toHaveBeenCalled();
    });
  });

  describe('production mode', () => {
    beforeEach(() => createGuard(false));

    it('should allow valid token', async () => {
      appCheckService.verify.mockResolvedValue(true);
      expect(await guard.canActivate(createMockContext(false, { 'x-firebase-appcheck': 'valid' }))).toBe(true);
    });

    it('should reject invalid token', async () => {
      appCheckService.verify.mockResolvedValue(false);
      await expect(guard.canActivate(createMockContext(false, { 'x-firebase-appcheck': 'bad' }))).rejects.toThrow(ForbiddenException);
    });
  });
});
