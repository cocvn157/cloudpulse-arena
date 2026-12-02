import { describe, expect, it } from 'vitest';
import { createPrng, DEFAULT_BOOTH_SEED, hashSeedString, mulberry32Step } from '../engine/prng';

describe('Deterministic PRNG & Booth Seeds', () => {
  it('hashes identical seed strings deterministically', () => {
    expect(hashSeedString('C9-EXPO-2026')).toBe(hashSeedString('C9-EXPO-2026'));
    expect(hashSeedString('  C9-EXPO-2026  ')).toBe(hashSeedString(DEFAULT_BOOTH_SEED));
  });

  it('produces distinct hashes for distinct booth seeds and avoids zero state', () => {
    const h1 = hashSeedString('C9-EXPO-2026');
    const h2 = hashSeedString('C9-FINALS-01');
    const empty = hashSeedString('');
    expect(h1).not.toBe(h2);
    expect(empty).toBe(h1);
    expect(h1).toBeGreaterThan(0);
  });

  it('steps mulberry32 deterministically within [0, 1)', () => {
    const s1 = mulberry32Step(123456);
    const s2 = mulberry32Step(123456);
    expect(s1).toEqual(s2);
    expect(s1.value).toBeGreaterThanOrEqual(0);
    expect(s1.value).toBeLessThan(1);
    expect(s1.nextState).not.toBe(123456);
  });

  it('produces identical float sequences from createPrng with same seed', () => {
    const a = createPrng('BOOTH-ALPHA');
    const b = createPrng('BOOTH-ALPHA');
    const seqA = Array.from({ length: 12 }, () => a.next());
    const seqB = Array.from({ length: 12 }, () => b.next());
    expect(seqA).toEqual(seqB);
  });

  it('produces different sequences for different seeds', () => {
    const a = createPrng('BOOTH-ALPHA');
    const b = createPrng('BOOTH-BETA');
    const seqA = Array.from({ length: 6 }, () => a.next());
    const seqB = Array.from({ length: 6 }, () => b.next());
    expect(seqA).not.toEqual(seqB);
  });

  it('respects range and int inclusive bounds', () => {
    const prng = createPrng(9999);
    for (let i = 0; i < 50; i += 1) {
      const r = prng.range(10, 20);
      expect(r).toBeGreaterThanOrEqual(10);
      expect(r).toBeLessThan(20);
      const k = prng.int(1, 6);
      expect(k).toBeGreaterThanOrEqual(1);
      expect(k).toBeLessThanOrEqual(6);
      expect(Number.isInteger(k)).toBe(true);
    }
  });
});
