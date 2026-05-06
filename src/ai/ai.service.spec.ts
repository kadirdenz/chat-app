import { Test, TestingModule } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { AiService } from './ai.service.js';

describe('AiService', () => {
  let service: AiService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AiService,
        {
          provide: ConfigService,
          useValue: { get: jest.fn().mockReturnValue(undefined) },
        },
      ],
    }).compile();

    service = module.get<AiService>(AiService);
    service.onModuleInit(); // No API key → mock mode
  });

  describe('generateCompletion', () => {
    it('should return fallback response when Gemini not initialized', async () => {
      const result = await service.generateCompletion([
        { role: 'user', content: 'Hello' },
      ]);

      expect(result.content).toBeTruthy();
      expect(result.toolCall).toBeUndefined();
    });

    it('should detect weather tool call', async () => {
      const result = await service.generateCompletion([
        { role: 'user', content: 'What is the weather in Istanbul?' },
      ]);

      expect(result.content).toContain('weather');
      expect(result.toolCall).toBeDefined();
      expect(result.toolCall!.tool).toBe('getCurrentWeather');
      expect(result.toolCall!.params.city.toLowerCase()).toBe('istanbul');
    });

    it('should return help response for help messages', async () => {
      const result = await service.generateCompletion([
        { role: 'user', content: 'Can you help me?' },
      ]);

      expect(result.content).toContain('help');
    });
  });

  describe('streamCompletion', () => {
    it('should yield content_delta events', async () => {
      const events: Array<{ type: string; content: string }> = [];

      for await (const event of service.streamCompletion([
        { role: 'user', content: 'Hello' },
      ])) {
        events.push(event);
      }

      const deltas = events.filter((e) => e.type === 'content_delta');
      expect(deltas.length).toBeGreaterThan(0);
    });

    it('should yield tool_call for weather questions', async () => {
      const events: Array<{ type: string; content: string }> = [];

      for await (const event of service.streamCompletion([
        { role: 'user', content: 'Weather in Tokyo' },
      ])) {
        events.push(event);
      }

      const toolCalls = events.filter((e) => e.type === 'tool_call');
      expect(toolCalls).toHaveLength(1);
    });
  });
});
