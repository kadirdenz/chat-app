import { Injectable, OnModuleInit, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { CircuitBreaker } from './circuit-breaker.js';

export interface AiMessage {
  role: string;
  content: string;
}

export interface AiCompletionResult {
  content: string;
  toolCall?: {
    tool: string;
    params: Record<string, any>;
  };
}

@Injectable()
export class AiService implements OnModuleInit {
  private readonly logger = new Logger(AiService.name);
  private model: any = null;
  private circuitBreaker: CircuitBreaker;

  constructor(private configService: ConfigService) {
    this.circuitBreaker = new CircuitBreaker({
      failureThreshold: 3,
      recoveryTimeout: 30_000, // 30 seconds
      name: 'GeminiAI',
    });
  }

  onModuleInit() {
    const apiKey = this.configService.get<string>('GEMINI_API_KEY');
    if (!apiKey) {
      this.logger.warn('GEMINI_API_KEY not set — using mock responses');
      return;
    }

    try {
      const genAI = new GoogleGenerativeAI(apiKey);
      this.model = genAI.getGenerativeModel({ model: 'gemini-2.0-flash' });
      this.logger.log('Gemini AI initialized (gemini-2.0-flash)');
    } catch (error) {
      this.logger.error('Gemini initialization failed', error);
    }
  }

  async generateCompletion(messages: AiMessage[]): Promise<AiCompletionResult> {
    const lastMessage = messages[messages.length - 1];
    const toolCall = this.detectToolCall(lastMessage?.content ?? '');

    const content = await this.circuitBreaker.execute(
      () => this.callGemini(messages),
      () => this.generateFallbackResponse(lastMessage?.content ?? ''),
    );

    return { content, toolCall: toolCall ?? undefined };
  }

  async *streamCompletion(
    messages: AiMessage[],
  ): AsyncGenerator<{ type: string; content: string }> {
    const lastMessage = messages[messages.length - 1];
    const toolCall = this.detectToolCall(lastMessage?.content ?? '');

    if (toolCall) {
      yield { type: 'tool_call', content: JSON.stringify(toolCall) };
    }

    if (this.model && this.circuitBreaker.getState() !== 'OPEN') {
      yield* this.streamFromGemini(messages);
    } else {
      yield* this.streamFallback(lastMessage?.content ?? '');
    }
  }

  private toGeminiHistory(messages: AiMessage[]) {
    const history = messages.slice(0, -1).map((m) => ({
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: m.content }],
    }));

    // Gemini requires: first message must be 'user', no consecutive same roles
    const filtered: typeof history = [];
    for (const msg of history) {
      if (filtered.length === 0 && msg.role !== 'user') continue;
      if (filtered.length > 0 && filtered[filtered.length - 1].role === msg.role) continue;
      filtered.push(msg);
    }
    // Must end with 'model' role if not empty (next message will be 'user')
    if (filtered.length > 0 && filtered[filtered.length - 1].role === 'user') {
      filtered.pop();
    }

    return filtered;
  }

  private async callGemini(messages: AiMessage[]): Promise<string> {
    if (!this.model) {
      throw new Error('Gemini not initialized');
    }

    const history = this.toGeminiHistory(messages);
    const lastMessage = messages[messages.length - 1];
    const chat = this.model.startChat({ history });
    const result = await chat.sendMessage(lastMessage.content);

    return result.response.text();
  }

  private async *streamFromGemini(
    messages: AiMessage[],
  ): AsyncGenerator<{ type: string; content: string }> {
    try {
      const history = this.toGeminiHistory(messages);

      const lastMessage = messages[messages.length - 1];
      const chat = this.model.startChat({ history });
      const result = await chat.sendMessageStream(lastMessage.content);

      for await (const chunk of result.stream) {
        const text = chunk.text();
        if (text) {
          yield { type: 'content_delta', content: text };
        }
      }
    } catch (error) {
      this.logger.error(`Gemini stream failed: ${(error as Error).message}`);
      // Fallback to mock
      yield* this.streamFallback(messages[messages.length - 1]?.content ?? '');
    }
  }

  private async *streamFallback(
    userMessage: string,
  ): AsyncGenerator<{ type: string; content: string }> {
    const content = this.generateFallbackResponse(userMessage);
    const words = content.split(' ');
    for (const word of words) {
      await new Promise((r) => setTimeout(r, 50));
      yield { type: 'content_delta', content: word + ' ' };
    }
  }

  private generateFallbackResponse(userMessage: string): string {
    const lower = userMessage.toLowerCase();

    if (lower.includes('weather')) {
      return 'Based on the current weather data, it looks like a nice day outside. The temperature is comfortable and conditions are favorable.';
    }
    if (lower.includes('help')) {
      return 'I am happy to help! Please let me know what you need assistance with and I will do my best to provide useful information.';
    }
    if (lower.includes('code') || lower.includes('programming')) {
      return 'I can help with coding questions. Please share the specific code or problem you are working on and I will provide guidance.';
    }

    return 'Thank you for your message. I have processed your request. How can I help you further?';
  }

  private detectToolCall(
    userMessage: string,
  ): { tool: string; params: Record<string, any> } | null {
    const lower = userMessage.toLowerCase();
    const weatherMatch = lower.match(/weather.*(?:in|at|for)\s+(\w+)/);
    if (weatherMatch) {
      return {
        tool: 'getCurrentWeather',
        params: { city: weatherMatch[1] },
      };
    }
    return null;
  }
}
