import { StreamingCompletionStrategy } from './streaming-completion.strategy.js';

describe('StreamingCompletionStrategy', () => {
  let strategy: StreamingCompletionStrategy;
  let aiService: any;
  let toolsService: any;
  let featureFlags: any;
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
    featureFlags = { getFlag: jest.fn().mockReturnValue(false) };
    chatsRepository = {
      createMessage: jest.fn().mockResolvedValue({ id: 'msg-1' }),
    };
    res = {
      setHeader: jest.fn(),
      write: jest.fn(),
      end: jest.fn(),
    };

    strategy = new StreamingCompletionStrategy(
      aiService,
      toolsService,
      featureFlags,
      chatsRepository,
    );
  });

  it('should set SSE headers', async () => {
    await strategy.execute('chat-1', [], res);

    expect(res.setHeader).toHaveBeenCalledWith('Content-Type', 'text/event-stream');
    expect(res.setHeader).toHaveBeenCalledWith('Cache-Control', 'no-cache');
    expect(res.setHeader).toHaveBeenCalledWith('Connection', 'keep-alive');
  });

  it('should emit thinking, content_delta, and done events', async () => {
    await strategy.execute('chat-1', [], res);

    const writes = res.write.mock.calls.map((c: any[]) => JSON.parse(c[0].replace('data: ', '').trim()));

    expect(writes[0].type).toBe('thinking');
    expect(writes[1].type).toBe('content_delta');
    expect(writes[2].type).toBe('content_delta');
    expect(writes[3].type).toBe('done');
    expect(writes[3].content).toBe('Hello world');
  });

  it('should save assistant message to DB', async () => {
    await strategy.execute('chat-1', [], res);

    expect(chatsRepository.createMessage).toHaveBeenCalledWith(
      'chat-1',
      'assistant',
      'Hello world',
      undefined,
    );
  });

  it('should execute tools when AI_TOOLS_ENABLED and tool_call event', async () => {
    featureFlags.getFlag.mockReturnValue(true);
    aiService.streamCompletion.mockImplementation(async function* () {
      yield { type: 'tool_call', content: JSON.stringify({ tool: 'getCurrentWeather', params: { city: 'Istanbul' } }) };
      yield { type: 'content_delta', content: 'Result' };
    });
    toolsService.executeTool.mockResolvedValue({ temp: 22 });

    await strategy.execute('chat-1', [], res);

    expect(toolsService.executeTool).toHaveBeenCalledWith('getCurrentWeather', { city: 'Istanbul' });
  });

  it('should call res.end()', async () => {
    await strategy.execute('chat-1', [], res);

    expect(res.end).toHaveBeenCalled();
  });
});
