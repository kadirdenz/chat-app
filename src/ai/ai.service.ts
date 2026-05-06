import { Injectable } from '@nestjs/common';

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
export class AiService {
  async generateCompletion(messages: AiMessage[]): Promise<AiCompletionResult> {
    const lastMessage = messages[messages.length - 1];
    const content = this.generateMockResponse(lastMessage?.content ?? '');

    // Detect if user is asking about weather
    const toolCall = this.detectToolCall(lastMessage?.content ?? '');

    return { content, toolCall: toolCall ?? undefined };
  }

  async *streamCompletion(
    messages: AiMessage[],
  ): AsyncGenerator<{ type: string; content: string }> {
    const lastMessage = messages[messages.length - 1];
    const content = this.generateMockResponse(lastMessage?.content ?? '');
    const toolCall = this.detectToolCall(lastMessage?.content ?? '');

    if (toolCall) {
      yield { type: 'tool_call', content: JSON.stringify(toolCall) };
    }

    const words = content.split(' ');
    for (const word of words) {
      await new Promise((r) => setTimeout(r, 50));
      yield { type: 'content_delta', content: word + ' ' };
    }
  }

  private generateMockResponse(userMessage: string): string {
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

    return 'Thank you for your message. I am a mock AI assistant and I have processed your request. How can I help you further?';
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
