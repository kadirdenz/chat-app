import { FLAG_DEFAULTS, FLAG_TYPES } from './feature-flags.constants.js';

describe('FeatureFlags Constants', () => {
  it('should have defaults for all flags', () => {
    expect(FLAG_DEFAULTS.STREAMING_ENABLED).toBe(true);
    expect(FLAG_DEFAULTS.PAGINATION_LIMIT).toBe(20);
    expect(FLAG_DEFAULTS.AI_TOOLS_ENABLED).toBe(true);
    expect(FLAG_DEFAULTS.CHAT_HISTORY_ENABLED).toBe(true);
    expect(FLAG_DEFAULTS.RATE_LIMIT_PER_MINUTE).toBe(60);
  });

  it('should have types for all flags', () => {
    expect(FLAG_TYPES.STREAMING_ENABLED).toBe('boolean');
    expect(FLAG_TYPES.PAGINATION_LIMIT).toBe('number');
    expect(FLAG_TYPES.AI_TOOLS_ENABLED).toBe('boolean');
    expect(FLAG_TYPES.CHAT_HISTORY_ENABLED).toBe('boolean');
    expect(FLAG_TYPES.RATE_LIMIT_PER_MINUTE).toBe('number');
  });

  it('should have matching keys between defaults and types', () => {
    const defaultKeys = Object.keys(FLAG_DEFAULTS).sort();
    const typeKeys = Object.keys(FLAG_TYPES).sort();
    expect(defaultKeys).toEqual(typeKeys);
  });
});
