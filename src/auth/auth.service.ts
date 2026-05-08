import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { UsersService } from '../users/users.service.js';

@Injectable()
export class AuthService {
  constructor(
    private usersService: UsersService,
    private jwtService: JwtService,
  ) {}

  async login(email: string) {
    try {
      const user = await this.usersService.findByEmail(email);

      const payload = {
        sub: user.id,
        email: user.email,
        name: user.name,
        tier: user.tier,
      };

      return {
        accessToken: this.jwtService.sign(payload),
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
          tier: user.tier,
        },
      };
    } catch {
      throw new UnauthorizedException('User not found');
    }
  }
}
