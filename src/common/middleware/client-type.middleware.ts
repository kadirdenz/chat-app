import { Injectable, NestMiddleware } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';

const VALID_CLIENT_TYPES = ['web', 'mobile', 'desktop'] as const;
export type ClientTypeValue = (typeof VALID_CLIENT_TYPES)[number];

@Injectable()
export class ClientTypeMiddleware implements NestMiddleware {
  use(req: Request, _res: Response, next: NextFunction) {
    const header = req.headers['x-client-type'] as string | undefined;
    const clientType = VALID_CLIENT_TYPES.includes(header as any)
      ? (header as ClientTypeValue)
      : 'web';

    (req as any).clientType = clientType;
    next();
  }
}
