import { RegularCompletionStrategy } from './regular-completion.strategy.js';

describe('RegularCompletionStrategy', () => {
  let strategy: RegularCompletionStrategy;
  let aiService: any;
  let toolsService: any;
  let featureFlags: any;
  let chatsRepository: any;
  let res: any;

  beforeEach(() => {
    aiService = {
      generateCompletion: jest.fn().mockResolvedValue({
        content: 'Mock response',
        toolCall: undefined,
      }),
    };
    toolsService = { executeTool: jest.fn() };
    featureFlags = { getFlag: jest.fn().mockReturnValue(false) };
    chatsRepository = {
      createMessage: jest.fn().mockResolvedValue({
        id: 'msg-1',
        role: 'assistant',
        content: 'Mock response',
        createdAt: new Date('2026-01-01'),
      }),
    };
    res = {};

    strategy = new RegularCompletionStrategy(
      aiService,
      toolsService,
      featureFlags,
      chatsRepository,
    );
  });

  it('should return message and empty toolExecutions', async () => {
    const result = await strategy.execute('chat-1', [], res);

    expect(result).toBeDefined();
    expect(result!.message.role).toBe('assistant');
    expect(result!.message.content).toBe('Mock response');
    expect(result!.toolExecutions).toEqual([]);
  });

  it('should save assistant message to DB', async () => {
    await strategy.execute('chat-1', [], res);

    expect(chatsRepository.createMessage).toHaveBeenCalledWith(
      'chat-1',
      'assistant',
      'Mock response',
      undefined,
    );
  });

  it('should execute tools when AI_TOOLS_ENABLED and toolCall present', async () => {
    featureFlags.getFlag.mockReturnValue(true);
    aiService.generateCompletion.mockResolvedValue({
      content: 'Weather is nice',
      toolCall: { tool: 'getCurrentWeather', params: { city: 'Istanbul' } },
    });
    toolsService.executeTool.mockResolvedValue({ temp: 22, condition: 'sunny' });

    const result = await strategy.execute('chat-1', [], res);

    expect(toolsService.executeTool).toHaveBeenCalledWith('getCurrentWeather', { city: 'Istanbul' });
    expect(result!.toolExecutions).toHaveLength(1);
    expect(result!.toolExecutions[0].result.temp).toBe(22);
  });

  it('should skip tools when AI_TOOLS_ENABLED is false', async () => {
    featureFlags.getFlag.mockReturnValue(false);
    aiService.generateCompletion.mockResolvedValue({
      content: 'Response',
      toolCall: { tool: 'getCurrentWeather', params: { city: 'Istanbul' } },
    });

    const result = await strategy.execute('chat-1', [], res);

    expect(toolsService.executeTool).not.toHaveBeenCalled();
    expect(result!.toolExecutions).toEqual([]);
  });
});
