import { Test, TestingModule } from '@nestjs/testing';
import { UsersRepository } from './users.repository.js';
import { PrismaService } from '../prisma/prisma.service.js';

describe('UsersRepository', () => {
  let repository: UsersRepository;
  let prisma: { user: { findUnique: jest.Mock } };

  beforeEach(async () => {
    prisma = {
      user: {
        findUnique: jest.fn(),
      },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UsersRepository,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();

    repository = module.get<UsersRepository>(UsersRepository);
  });

  describe('findByEmail', () => {
    it('should call prisma.user.findUnique with email', async () => {
      const mockUser = { id: '1', email: 'test@test.com', name: 'Test', tier: 'FREE' };
      prisma.user.findUnique.mockResolvedValue(mockUser);

      const result = await repository.findByEmail('test@test.com');

      expect(prisma.user.findUnique).toHaveBeenCalledWith({
        where: { email: 'test@test.com' },
      });
      expect(result).toEqual(mockUser);
    });

    it('should return null when user not found', async () => {
      prisma.user.findUnique.mockResolvedValue(null);

      const result = await repository.findByEmail('nonexistent@test.com');

      expect(result).toBeNull();
    });
  });

  describe('findById', () => {
    it('should call prisma.user.findUnique with id', async () => {
      const mockUser = { id: '1', email: 'test@test.com', name: 'Test', tier: 'FREE' };
      prisma.user.findUnique.mockResolvedValue(mockUser);

      const result = await repository.findById('1');

      expect(prisma.user.findUnique).toHaveBeenCalledWith({
        where: { id: '1' },
      });
      expect(result).toEqual(mockUser);
    });
  });
});
