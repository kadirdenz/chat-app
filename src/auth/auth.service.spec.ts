import { Test, TestingModule } from '@nestjs/testing';
import { UnauthorizedException, NotFoundException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { AuthService } from './auth.service.js';
import { UsersService } from '../users/users.service.js';

describe('AuthService', () => {
  let service: AuthService;
  let usersService: { findByEmail: jest.Mock };
  let jwtService: { sign: jest.Mock };

  beforeEach(async () => {
    usersService = { findByEmail: jest.fn() };
    jwtService = { sign: jest.fn().mockReturnValue('mock-jwt-token') };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: UsersService, useValue: usersService },
        { provide: JwtService, useValue: jwtService },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
  });

  describe('login', () => {
    it('should return accessToken and user for valid email', async () => {
      const mockUser = {
        id: 'user-123',
        email: 'free@test.com',
        name: 'Free User',
        tier: 'FREE',
      };
      usersService.findByEmail.mockResolvedValue(mockUser);

      const result = await service.login('free@test.com');

      expect(usersService.findByEmail).toHaveBeenCalledWith('free@test.com');
      expect(jwtService.sign).toHaveBeenCalledWith({
        sub: 'user-123',
        email: 'free@test.com',
        name: 'Free User',
        tier: 'FREE',
      });
      expect(result.accessToken).toBe('mock-jwt-token');
      expect(result.user.id).toBe('user-123');
      expect(result.user.tier).toBe('FREE');
    });

    it('should throw UnauthorizedException when user not found', async () => {
      usersService.findByEmail.mockRejectedValue(new NotFoundException('User not found'));

      await expect(service.login('nonexistent@test.com')).rejects.toThrow(
        UnauthorizedException,
      );
    });
  });
});
