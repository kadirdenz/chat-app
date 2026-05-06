import { LoggingInterceptor } from './logging.interceptor.js';
import { ExecutionContext, CallHandler } from '@nestjs/common';
import { of, throwError } from 'rxjs';

describe('LoggingInterceptor', () => {
  let interceptor: LoggingInterceptor;
  let logSpy: jest.SpyInstance;
  let errorSpy: jest.SpyInstance;

  beforeEach(() => {
    interceptor = new LoggingInterceptor();
    logSpy = jest.spyOn((interceptor as any).logger, 'log').mockImplementation();
    errorSpy = jest.spyOn((interceptor as any).logger, 'error').mockImplementation();
  });

  function createMockContext(overrides: Record<string, any> = {}): ExecutionContext {
    return {
      switchToHttp: jest.fn().mockReturnValue({
        getRequest: jest.fn().mockReturnValue({
          method: 'GET',
          originalUrl: '/api/chats',
          user: { id: 'user-123' },
          clientType: 'mobile',
          ...overrides,
        }),
        getResponse: jest.fn().mockReturnValue({
          statusCode: 200,
        }),
      }),
    } as unknown as ExecutionContext;
  }

  it('should log request and response', (done) => {
    const context = createMockContext();
    const handler: CallHandler = { handle: () => of({ data: [] }) };

    interceptor.intercept(context, handler).subscribe({
      complete: () => {
        expect(logSpy).toHaveBeenCalledTimes(2);
        expect(logSpy.mock.calls[0][0]).toContain('[REQ]');
        expect(logSpy.mock.calls[0][0]).toContain('GET /api/chats');
        expect(logSpy.mock.calls[0][0]).toContain('user-123');
        expect(logSpy.mock.calls[0][0]).toContain('mobile');
        expect(logSpy.mock.calls[1][0]).toContain('[RES]');
        expect(logSpy.mock.calls[1][0]).toContain('200');
        done();
      },
    });
  });

  it('should log "anonymous" when no user', (done) => {
    const context = createMockContext({ user: undefined });
    const handler: CallHandler = { handle: () => of({}) };

    interceptor.intercept(context, handler).subscribe({
      complete: () => {
        expect(logSpy.mock.calls[0][0]).toContain('anonymous');
        done();
      },
    });
  });

  it('should log error on exception', (done) => {
    const context = createMockContext();
    const error = { status: 403, message: 'Forbidden' };
    const handler: CallHandler = { handle: () => throwError(() => error) };

    interceptor.intercept(context, handler).subscribe({
      error: () => {
        expect(errorSpy).toHaveBeenCalledTimes(1);
        expect(errorSpy.mock.calls[0][0]).toContain('403');
        expect(errorSpy.mock.calls[0][0]).toContain('Forbidden');
        done();
      },
    });
  });
});
