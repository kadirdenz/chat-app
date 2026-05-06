import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from './../src/app.module.js';
import { GlobalExceptionFilter } from './../src/common/filters/global-exception.filter.js';
import { LoggingInterceptor } from './../src/common/interceptors/logging.interceptor.js';

describe('App (e2e)', () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.setGlobalPrefix('api');
    app.useGlobalPipes(new ValidationPipe({ transform: true, whitelist: true }));
    app.useGlobalFilters(new GlobalExceptionFilter());
    app.useGlobalInterceptors(new LoggingInterceptor());
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  describe('POST /api/auth/login', () => {
    it('should return accessToken and user', () => {
      return request(app.getHttpServer())
        .post('/api/auth/login')
        .send({ email: 'test@test.com', name: 'Test' })
        .expect(201)
        .expect((res) => {
          expect(res.body).toHaveProperty('accessToken');
          expect(res.body.user.email).toBe('test@test.com');
        });
    });

    it('should reject invalid email', () => {
      return request(app.getHttpServer())
        .post('/api/auth/login')
        .send({ email: 'not-an-email', name: 'Test' })
        .expect(400);
    });

    it('should reject missing name', () => {
      return request(app.getHttpServer())
        .post('/api/auth/login')
        .send({ email: 'test@test.com' })
        .expect(400);
    });
  });

  describe('GET /api/chats', () => {
    it('should return paginated result', () => {
      return request(app.getHttpServer())
        .get('/api/chats')
        .expect(200)
        .expect((res) => {
          expect(res.body).toHaveProperty('data');
          expect(res.body).toHaveProperty('meta');
        });
    });
  });

  describe('GET /api/chats/:chatId/history', () => {
    it('should return paginated result', () => {
      return request(app.getHttpServer())
        .get('/api/chats/some-chat-id/history')
        .expect(200)
        .expect((res) => {
          expect(res.body).toHaveProperty('data');
          expect(res.body).toHaveProperty('meta');
        });
    });
  });

  describe('POST /api/chats/:chatId/completion', () => {
    it('should return message', () => {
      return request(app.getHttpServer())
        .post('/api/chats/some-chat-id/completion')
        .send({ message: 'hello' })
        .expect(201)
        .expect((res) => {
          expect(res.body.message).toHaveProperty('role', 'assistant');
        });
    });

    it('should reject empty message', () => {
      return request(app.getHttpServer())
        .post('/api/chats/some-chat-id/completion')
        .send({ message: '' })
        .expect(400);
    });
  });
});
