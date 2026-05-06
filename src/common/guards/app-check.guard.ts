import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ConfigService } from '@nestjs/config';
import { IS_PUBLIC_KEY } from '../decorators/public.decorator.js';
import { AppCheckService } from '../../firebase/app-check.service.js';

@Injectable()
export class AppCheckGuard implements CanActivate {
  private readonly isDev: boolean;

  constructor(
    private reflector: Reflector,
    private appCheckService: AppCheckService,
    private configService: ConfigService,
  ) {
    this.isDev = this.configService.get('NODE_ENV') !== 'production';
  }

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) return true;

    // Development mode: bypass App Check
    if (this.isDev) return true;

    const request = context.switchToHttp().getRequest();
    const token = request.headers['x-firebase-appcheck'] as string;

    const isValid = await this.appCheckService.verify(token);
    if (!isValid) {
      throw new ForbiddenException('App Check verification failed');
    }

    return true;
  }
}
