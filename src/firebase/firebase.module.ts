import { Global, Module } from '@nestjs/common';
import { FirebaseService } from './firebase.service.js';
import { AppCheckService } from './app-check.service.js';

@Global()
@Module({
  providers: [FirebaseService, AppCheckService],
  exports: [FirebaseService, AppCheckService],
})
export class FirebaseModule {}
