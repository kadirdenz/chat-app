import type { Response } from 'express';

export interface CompletionResult {
  message: {
    id: string;
    role: string;
    content: string;
    createdAt: Date;
  };
  toolExecutions: Array<{
    tool: string;
    params: Record<string, any>;
    result: Record<string, any>;
  }>;
}

export interface CompletionStrategy {
  execute(
    chatId: string,
    messages: Array<{ role: string; content: string }>,
    res: Response,
  ): Promise<CompletionResult | void>;
}
