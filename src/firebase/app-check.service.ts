import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { FirebaseService } from './firebase.service.js';

@Injectable()
export class AppCheckService {
  private readonly logger = new Logger(AppCheckService.name);
  private readonly debugToken: string | undefined;

  constructor(
    private firebaseService: FirebaseService,
    private configService: ConfigService,
  ) {
    this.debugToken = this.configService.get<string>('APP_CHECK_DEBUG_TOKEN');
  }

  async verify(token: string): Promise<boolean> {
    if (!token) return false;

    // Debug token support (for Postman / testing)
    if (this.debugToken && token === this.debugToken) {
      this.logger.debug('App Check passed via debug token');
      return true;
    }

    const app = this.firebaseService.getApp();
    if (!app) {
      this.logger.warn('Firebase not initialized — skipping App Check verification');
      return true;
    }

    try {
      await app.appCheck().verifyToken(token);
      return true;
    } catch (error) {
      this.logger.warn(`App Check verification failed: ${(error as Error).message}`);
      return false;
    }
  }
}
