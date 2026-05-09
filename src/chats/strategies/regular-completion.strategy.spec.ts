import { RegularCompletionStrategy } from './regular-completion.strategy.js';
import { AppConfigService } from '../../config/app-config.service.js';
import type { FeatureFlagsConfig } from '../../config/app-config.types.js';

describe('RegularCompletionStrategy', () => {
  let strategy: RegularCompletionStrategy;
  let featureFlags: FeatureFlagsConfig;
  let aiService: any;
  let toolsService: any;
  let chatsRepository: any;

  beforeEach(() => {
    aiService = {
      generateCompletion: jest.fn().mockResolvedValue({ content: 'Mock response', toolCall: undefined }),
    };
    toolsService = { executeTool: jest.fn() };
    featureFlags = { aiToolsEnabled: false } as FeatureFlagsConfig;
    chatsRepository = {
      createMessage: jest.fn().mockResolvedValue({
        id: 'msg-1', role: 'assistant', content: 'Mock response', createdAt: new Date('2026-01-01'),
      }),
    };

    strategy = new RegularCompletionStrategy(
      aiService, toolsService, { featureFlags } as AppConfigService, chatsRepository,
    );
  });

  it('should return message with empty toolExecutions', async () => {
    const result = await strategy.execute('chat-1', [], {} as any);
    expect(result!.message.role).toBe('assistant');
    expect(result!.toolExecutions).toEqual([]);
  });

  it('should execute tools when aiToolsEnabled and toolCall present', async () => {
    featureFlags.aiToolsEnabled = true;
    aiService.generateCompletion.mockResolvedValue({
      content: 'Weather', toolCall: { tool: 'getCurrentWeather', params: { city: 'Istanbul' } },
    });
    toolsService.executeTool.mockResolvedValue({ temp: 22 });

    const result = await strategy.execute('chat-1', [], {} as any);
    expect(result!.toolExecutions).toHaveLength(1);
  });

  it('should skip tools when aiToolsEnabled is false', async () => {
    aiService.generateCompletion.mockResolvedValue({
      content: 'Response', toolCall: { tool: 'getCurrentWeather', params: {} },
    });

    const result = await strategy.execute('chat-1', [], {} as any);
    expect(toolsService.executeTool).not.toHaveBeenCalled();
    expect(result!.toolExecutions).toEqual([]);
  });
});
