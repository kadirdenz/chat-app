import { Test, TestingModule } from '@nestjs/testing';
import { AuthController } from './auth.controller.js';
import { AuthService } from './auth.service.js';

describe('AuthController', () => {
  let controller: AuthController;
  let authService: { login: jest.Mock };

  beforeEach(async () => {
    authService = {
      login: jest.fn().mockResolvedValue({
        accessToken: 'mock-token',
        user: { id: '1', email: 'test@test.com', name: 'Test', tier: 'FREE' },
      }),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [AuthController],
      providers: [{ provide: AuthService, useValue: authService }],
    }).compile();

    controller = module.get<AuthController>(AuthController);
  });

  describe('POST /auth/login', () => {
    it('should call authService.login with email', async () => {
      const dto = { email: 'test@test.com', name: 'Test User' };

      const result = await controller.login(dto);

      expect(authService.login).toHaveBeenCalledWith('test@test.com');
      expect(result.accessToken).toBe('mock-token');
      expect(result.user.email).toBe('test@test.com');
    });
  });
});
