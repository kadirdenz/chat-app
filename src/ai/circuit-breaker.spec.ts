import { CircuitBreaker, CircuitState } from './circuit-breaker.js';

describe('CircuitBreaker', () => {
  let breaker: CircuitBreaker;

  beforeEach(() => {
    breaker = new CircuitBreaker({
      failureThreshold: 3,
      recoveryTimeout: 1000,
      name: 'test',
    });
  });

  it('should start in CLOSED state', () => {
    expect(breaker.getState()).toBe(CircuitState.CLOSED);
  });

  it('should remain CLOSED on success', async () => {
    const result = await breaker.execute(
      () => Promise.resolve('ok'),
      () => 'fallback',
    );

    expect(result).toBe('ok');
    expect(breaker.getState()).toBe(CircuitState.CLOSED);
  });

  it('should return fallback on failure but stay CLOSED under threshold', async () => {
    const result = await breaker.execute(
      () => Promise.reject(new Error('fail')),
      () => 'fallback',
    );

    expect(result).toBe('fallback');
    expect(breaker.getFailureCount()).toBe(1);
    expect(breaker.getState()).toBe(CircuitState.CLOSED);
  });

  it('should OPEN after reaching failure threshold', async () => {
    for (let i = 0; i < 3; i++) {
      await breaker.execute(
        () => Promise.reject(new Error('fail')),
        () => 'fallback',
      );
    }

    expect(breaker.getState()).toBe(CircuitState.OPEN);
    expect(breaker.getFailureCount()).toBe(3);
  });

  it('should return fallback immediately when OPEN', async () => {
    // Open the circuit
    for (let i = 0; i < 3; i++) {
      await breaker.execute(
        () => Promise.reject(new Error('fail')),
        () => 'fallback',
      );
    }

    const fn = jest.fn().mockResolvedValue('ok');
    const result = await breaker.execute(fn, () => 'fallback');

    expect(result).toBe('fallback');
    expect(fn).not.toHaveBeenCalled(); // Never called — circuit is open
  });

  it('should transition to HALF_OPEN after recovery timeout', async () => {
    const fastBreaker = new CircuitBreaker({
      failureThreshold: 1,
      recoveryTimeout: 50,
      name: 'fast-test',
    });

    await fastBreaker.execute(
      () => Promise.reject(new Error('fail')),
      () => 'fallback',
    );
    expect(fastBreaker.getState()).toBe(CircuitState.OPEN);

    await new Promise((r) => setTimeout(r, 60));

    const result = await fastBreaker.execute(
      () => Promise.resolve('recovered'),
      () => 'fallback',
    );

    expect(result).toBe('recovered');
    expect(fastBreaker.getState()).toBe(CircuitState.CLOSED);
  });

  it('should re-OPEN if HALF_OPEN request fails', async () => {
    const fastBreaker = new CircuitBreaker({
      failureThreshold: 1,
      recoveryTimeout: 50,
      name: 'fast-test-2',
    });

    await fastBreaker.execute(
      () => Promise.reject(new Error('fail')),
      () => 'fallback',
    );

    await new Promise((r) => setTimeout(r, 60));

    await fastBreaker.execute(
      () => Promise.reject(new Error('still failing')),
      () => 'fallback',
    );

    expect(fastBreaker.getState()).toBe(CircuitState.OPEN);
  });

  it('should reset failure count on success', async () => {
    await breaker.execute(
      () => Promise.reject(new Error('fail')),
      () => 'fallback',
    );
    await breaker.execute(
      () => Promise.reject(new Error('fail')),
      () => 'fallback',
    );
    expect(breaker.getFailureCount()).toBe(2);

    await breaker.execute(
      () => Promise.resolve('ok'),
      () => 'fallback',
    );
    expect(breaker.getFailureCount()).toBe(0);
    expect(breaker.getState()).toBe(CircuitState.CLOSED);
  });
});
