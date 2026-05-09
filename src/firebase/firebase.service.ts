import { Injectable, OnModuleInit, Logger } from '@nestjs/common';
import { AppConfigService } from '../config/app-config.service.js';
import * as admin from 'firebase-admin';

@Injectable()
export class FirebaseService implements OnModuleInit {
  private app: admin.app.App | null = null;
  private readonly logger = new Logger(FirebaseService.name);

  constructor(private config: AppConfigService) {}

  onModuleInit() {
    const { projectId, serviceAccountPath } = this.config.firebase;

    if (!projectId) {
      this.logger.warn('FIREBASE_PROJECT_ID not set — Firebase disabled, using ENV fallbacks');
      return;
    }

    try {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const serviceAccount = serviceAccountPath
        ? require(require('path').resolve(serviceAccountPath))
        : undefined;

      this.app = admin.initializeApp({
        credential: serviceAccount
          ? admin.credential.cert(serviceAccount)
          : admin.credential.applicationDefault(),
        projectId,
      });

      this.logger.log(`Firebase initialized for project: ${projectId}`);
    } catch (error) {
      this.logger.error('Firebase initialization failed', error);
    }
  }

  getApp(): admin.app.App | null {
    return this.app;
  }

  isInitialized(): boolean {
    return this.app !== null;
  }
}
