import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
  Logger,
} from '@nestjs/common';
import { Observable, tap } from 'rxjs';
import { Request, Response } from 'express';

@Injectable()
export class LoggingInterceptor implements NestInterceptor {
  private readonly logger = new Logger('HTTP');

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const ctx = context.switchToHttp();
    const req = ctx.getRequest<Request>();
    const res = ctx.getResponse<Response>();

    const { method, originalUrl } = req;
    const userId = (req as any).user?.id ?? 'anonymous';
    const clientType = (req as any).clientType ?? 'unknown';
    const startTime = Date.now();

    this.logger.log(
      `→ [REQ] ${method} ${originalUrl} | user: ${userId} | client: ${clientType}`,
    );

    return next.handle().pipe(
      tap({
        next: () => {
          const duration = Date.now() - startTime;
          this.logger.log(
            `← [RES] ${method} ${originalUrl} | ${res.statusCode} | ${duration}ms`,
          );
        },
        error: (err) => {
          const duration = Date.now() - startTime;
          const status = err.status ?? 500;
          this.logger.error(
            `← [RES] ${method} ${originalUrl} | ${status} | ${duration}ms | ${err.message}`,
          );
        },
      }),
    );
  }
}
