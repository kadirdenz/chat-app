import { JwtAuthGuard } from './jwt-auth.guard.js';
import { Reflector } from '@nestjs/core';
import { ExecutionContext, UnauthorizedException } from '@nestjs/common';

describe('JwtAuthGuard', () => {
  let guard: JwtAuthGuard;
  let reflector: Reflector;

  beforeEach(() => {
    reflector = new Reflector();
    guard = new JwtAuthGuard(reflector);
  });

  function createMockContext(isPublic = false): ExecutionContext {
    jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue(isPublic);
    return {
      getHandler: jest.fn(),
      getClass: jest.fn(),
      switchToHttp: jest.fn().mockReturnValue({
        getRequest: jest.fn().mockReturnValue({
          headers: { authorization: 'Bearer mock-token' },
        }),
      }),
    } as unknown as ExecutionContext;
  }

  it('should allow public routes without token', () => {
    const context = createMockContext(true);

    expect(guard.canActivate(context)).toBe(true);
  });

  describe('handleRequest', () => {
    it('should return user when valid', () => {
      const user = { id: '1', email: 'test@test.com', name: 'Test', tier: 'FREE' };

      expect(guard.handleRequest(null, user)).toEqual(user);
    });

    it('should throw UnauthorizedException when no user', () => {
      expect(() => guard.handleRequest(null, null)).toThrow(UnauthorizedException);
    });

    it('should throw UnauthorizedException on error', () => {
      expect(() => guard.handleRequest(new Error('bad token'), null)).toThrow(
        UnauthorizedException,
      );
    });
  });
});
