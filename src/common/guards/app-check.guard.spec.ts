import { AppCheckGuard } from './app-check.guard.js';
import { Reflector } from '@nestjs/core';
import { ConfigService } from '@nestjs/config';
import { ExecutionContext, ForbiddenException } from '@nestjs/common';
import { AppCheckService } from '../../firebase/app-check.service.js';

describe('AppCheckGuard', () => {
  let guard: AppCheckGuard;
  let reflector: Reflector;
  let appCheckService: { verify: jest.Mock };
  let configService: { get: jest.Mock };

  function createGuard(nodeEnv = 'development') {
    configService = {
      get: jest.fn().mockImplementation((key: string) => {
        if (key === 'NODE_ENV') return nodeEnv;
        return undefined;
      }),
    };
    reflector = new Reflector();
    appCheckService = { verify: jest.fn() };

    guard = new AppCheckGuard(
      reflector,
      appCheckService as unknown as AppCheckService,
      configService as unknown as ConfigService,
    );
  }

  function createMockContext(
    isPublic = false,
    headers: Record<string, string> = {},
  ): ExecutionContext {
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
    beforeEach(() => createGuard('development'));

    it('should allow all requests (bypass)', async () => {
      const context = createMockContext(false);

      expect(await guard.canActivate(context)).toBe(true);
      expect(appCheckService.verify).not.toHaveBeenCalled();
    });

    it('should allow public routes', async () => {
      const context = createMockContext(true);

      expect(await guard.canActivate(context)).toBe(true);
    });
  });

  describe('production mode', () => {
    beforeEach(() => createGuard('production'));

    it('should allow public routes', async () => {
      const context = createMockContext(true);

      expect(await guard.canActivate(context)).toBe(true);
    });

    it('should allow valid App Check token', async () => {
      appCheckService.verify.mockResolvedValue(true);
      const context = createMockContext(false, {
        'x-firebase-appcheck': 'valid-token',
      });

      expect(await guard.canActivate(context)).toBe(true);
      expect(appCheckService.verify).toHaveBeenCalledWith('valid-token');
    });

    it('should reject invalid App Check token', async () => {
      appCheckService.verify.mockResolvedValue(false);
      const context = createMockContext(false, {
        'x-firebase-appcheck': 'bad-token',
      });

      await expect(guard.canActivate(context)).rejects.toThrow(ForbiddenException);
    });

    it('should reject missing App Check token', async () => {
      appCheckService.verify.mockResolvedValue(false);
      const context = createMockContext(false);

      await expect(guard.canActivate(context)).rejects.toThrow(ForbiddenException);
    });
  });
});
