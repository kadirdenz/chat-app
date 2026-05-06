import { AppCheckGuard } from './app-check.guard.js';
import { Reflector } from '@nestjs/core';
import { ExecutionContext } from '@nestjs/common';

describe('AppCheckGuard', () => {
  let guard: AppCheckGuard;
  let reflector: Reflector;

  beforeEach(() => {
    reflector = new Reflector();
    guard = new AppCheckGuard(reflector);
  });

  function createMockContext(isPublic = false): ExecutionContext {
    jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue(isPublic);
    return {
      getHandler: jest.fn(),
      getClass: jest.fn(),
      switchToHttp: jest.fn().mockReturnValue({
        getRequest: jest.fn().mockReturnValue({ headers: {} }),
      }),
    } as unknown as ExecutionContext;
  }

  it('should allow public routes', () => {
    const context = createMockContext(true);

    expect(guard.canActivate(context)).toBe(true);
  });

  it('should allow requests (TODO: will verify AppCheck token)', () => {
    const context = createMockContext(false);

    // Currently returns true (stub). After implementation:
    // - Development: should bypass
    // - Production without valid token: should return false
    expect(guard.canActivate(context)).toBe(true);
  });
});
