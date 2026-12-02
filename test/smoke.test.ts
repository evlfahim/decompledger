import { describe, it, expect } from 'vitest';
import { createLedger } from '../src/core/index';

describe('smoke', () => {
  it('exposes a createLedger factory', () => {
    expect(typeof createLedger).toBe('function');
  });
});
