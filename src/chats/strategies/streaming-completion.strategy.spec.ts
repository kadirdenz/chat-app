import { StreamingCompletionStrategy } from './streaming-completion.strategy.js';
import { AppConfigService } from '../../config/app-config.service.js';
import type { FeatureFlagsConfig } from '../../config/app-config.types.js';

describe('StreamingCompletionStrategy', () => {
  let strategy: StreamingCompletionStrategy;
  let featureFlags: FeatureFlagsConfig;
  let aiService: any;
  let toolsService: any;
  let chatsRepository: any;
  let res: any;

  beforeEach(() => {
    aiService = {
      streamCompletion: jest.fn().mockImplementation(async function* () {
        yield { type: 'content_delta', content: 'Hello ' };
        yield { type: 'content_delta', content: 'world' };
      }),
    };
    toolsService = { executeTool: jest.fn() };
    featureFlags = { aiToolsEnabled: false } as FeatureFlagsConfig;
    chatsRepository = { createMessage: jest.fn().mockResolvedValue({ id: 'msg-1' }) };
    res = { setHeader: jest.fn(), write: jest.fn(), end: jest.fn() };

    strategy = new StreamingCompletionStrategy(
      aiService, toolsService, { featureFlags } as AppConfigService, chatsRepository,
    );
  });

  it('should set SSE headers', async () => {
    await strategy.execute('chat-1', [], res);
    expect(res.setHeader).toHaveBeenCalledWith('Content-Type', 'text/event-stream');
  });

  it('should emit thinking, content_delta, done', async () => {
    await strategy.execute('chat-1', [], res);
    const writes = res.write.mock.calls.map((c: any[]) => JSON.parse(c[0].replace('data: ', '').trim()));
    expect(writes[0].type).toBe('thinking');
    expect(writes[3].type).toBe('done');
    expect(writes[3].content).toBe('Hello world');
  });

  it('should execute tools when aiToolsEnabled', async () => {
    featureFlags.aiToolsEnabled = true;
    aiService.streamCompletion.mockImplementation(async function* () {
      yield { type: 'tool_call', content: JSON.stringify({ tool: 'getCurrentWeather', params: { city: 'Istanbul' } }) };
      yield { type: 'content_delta', content: 'Result' };
    });
    toolsService.executeTool.mockResolvedValue({ temp: 22 });

    await strategy.execute('chat-1', [], res);
    expect(toolsService.executeTool).toHaveBeenCalled();
  });
});
