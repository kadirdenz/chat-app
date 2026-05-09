import { JwtStrategy } from './jwt.strategy.js';
import { AppConfigService } from '../../config/app-config.service.js';

describe('JwtStrategy', () => {
  let strategy: JwtStrategy;

  beforeEach(() => {
    const mockConfig = {
      jwt: { secret: 'test-secret', expiresIn: '24h' },
    } as AppConfigService;

    strategy = new JwtStrategy(mockConfig);
  });

  describe('validate', () => {
    it('should return RequestUser from JWT payload', () => {
      const payload = {
        sub: 'user-123',
        email: 'free@test.com',
        name: 'Free User',
        tier: 'FREE',
      };

      const result = strategy.validate(payload);

      expect(result).toEqual({
        id: 'user-123',
        email: 'free@test.com',
        name: 'Free User',
        tier: 'FREE',
      });
    });

    it('should map sub to id', () => {
      const payload = {
        sub: 'abc-456',
        email: 'test@test.com',
        name: 'Test',
        tier: 'ENTERPRISE',
      };

      const result = strategy.validate(payload);

      expect(result.id).toBe('abc-456');
      expect(result.tier).toBe('ENTERPRISE');
    });
  });
});
