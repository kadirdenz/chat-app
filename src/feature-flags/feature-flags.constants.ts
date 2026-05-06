export const FLAG_DEFAULTS: Record<string, boolean | number | string> = {
  STREAMING_ENABLED: true,
  PAGINATION_LIMIT: 20,
  AI_TOOLS_ENABLED: true,
  CHAT_HISTORY_ENABLED: true,
  RATE_LIMIT_PER_MINUTE: 60,
};

export const FLAG_TYPES: Record<string, 'boolean' | 'number' | 'string'> = {
  STREAMING_ENABLED: 'boolean',
  PAGINATION_LIMIT: 'number',
  AI_TOOLS_ENABLED: 'boolean',
  CHAT_HISTORY_ENABLED: 'boolean',
  RATE_LIMIT_PER_MINUTE: 'number',
};
