import { Test, TestingModule } from '@nestjs/testing';
import { AiService } from './ai.service.js';
import { AppConfigService } from '../config/app-config.service.js';
import type { AppConfig } from '../config/app-config.types.js';

describe('AiService', () => {
  let service: AiService;

  beforeEach(async () => {
    const mockConfig: Pick<AppConfig, 'ai'> = { ai: { geminiApiKey: '' } };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AiService,
        { provide: AppConfigService, useValue: mockConfig },
      ],
    }).compile();

    service = module.get<AiService>(AiService);
    service.onModuleInit();
  });

  describe('generateCompletion', () => {
    it('should return fallback response when Gemini not initialized', async () => {
      const result = await service.generateCompletion([{ role: 'user', content: 'Hello' }]);
      expect(result.content).toBeTruthy();
    });

    it('should detect weather tool call', async () => {
      const result = await service.generateCompletion([{ role: 'user', content: 'What is the weather in Istanbul?' }]);
      expect(result.toolCall).toBeDefined();
      expect(result.toolCall!.tool).toBe('getCurrentWeather');
    });
  });

  describe('streamCompletion', () => {
    it('should yield content_delta events', async () => {
      const events: Array<{ type: string }> = [];
      for await (const event of service.streamCompletion([{ role: 'user', content: 'Hello' }])) {
        events.push(event);
      }
      expect(events.filter((e) => e.type === 'content_delta').length).toBeGreaterThan(0);
    });

    it('should yield tool_call for weather questions', async () => {
      const events: Array<{ type: string }> = [];
      for await (const event of service.streamCompletion([{ role: 'user', content: 'Weather in Tokyo' }])) {
        events.push(event);
      }
      expect(events.filter((e) => e.type === 'tool_call')).toHaveLength(1);
    });
  });
});
