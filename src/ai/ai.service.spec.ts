import { AiService } from './ai.service.js';

describe('AiService', () => {
  let service: AiService;

  beforeEach(() => {
    service = new AiService();
  });

  describe('generateCompletion', () => {
    it('should return weather-related response for weather questions', async () => {
      const result = await service.generateCompletion([
        { role: 'user', content: 'What is the weather in Istanbul?' },
      ]);

      expect(result.content).toContain('weather');
      expect(result.toolCall).toBeDefined();
      expect(result.toolCall!.tool).toBe('getCurrentWeather');
      expect(result.toolCall!.params.city.toLowerCase()).toBe('istanbul');
    });

    it('should return generic response for other messages', async () => {
      const result = await service.generateCompletion([
        { role: 'user', content: 'Hello there' },
      ]);

      expect(result.content).toBeTruthy();
      expect(result.toolCall).toBeUndefined();
    });

    it('should detect tool calls from message content', async () => {
      const result = await service.generateCompletion([
        { role: 'user', content: 'Tell me the weather in London' },
      ]);

      expect(result.toolCall).toBeDefined();
      expect(result.toolCall!.params.city.toLowerCase()).toBe('london');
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
