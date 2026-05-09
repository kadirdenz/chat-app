import { Injectable } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { AppConfigService } from '../../config/app-config.service.js';
import type { RequestUser } from '../../common/interfaces/request-user.interface.js';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(config: AppConfigService) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: config.jwt.secret,
    });
  }

  validate(payload: { sub: string; email: string; name: string; tier: string }): RequestUser {
    return {
      id: payload.sub,
      email: payload.email,
      name: payload.name,
      tier: payload.tier as RequestUser['tier'],
    };
  }
}
