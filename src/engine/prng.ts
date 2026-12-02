export const DEFAULT_BOOTH_SEED = 'C9-EXPO-2026';

/**
 * Deterministic FNV-1a 32-bit hash for tournament booth seeds.
 */
export function hashSeedString(seed: string): number {
  const normalized = seed.trim() || DEFAULT_BOOTH_SEED;
  let hash = 0x811c9dc5;
  for (let i = 0; i < normalized.length; i += 1) {
    hash ^= normalized.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  const unsigned = hash >>> 0;
  return unsigned === 0 ? 0x6d2b79f5 : unsigned;
}

/**
 * Pure functional Mulberry32 step returning [0, 1) and the next 32-bit state.
 */
export function mulberry32Step(state: number): { value: number; nextState: number } {
  const nextState = (state + 0x6d2b79f5) | 0;
  let t = Math.imul(nextState ^ (nextState >>> 15), 1 | nextState);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  const value = ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  return {
    value,
    nextState: nextState >>> 0,
  };
}

export interface DeterministicPrng {
  next: () => number;
  range: (min: number, max: number) => number;
  int: (min: number, maxInclusive: number) => number;
  state: () => number;
}

/**
 * Stateful convenience wrapper around mulberry32Step for seed generation and tests.
 */
export function createPrng(seed: string | number): DeterministicPrng {
  let current = typeof seed === 'number' ? seed >>> 0 : hashSeedString(seed);
  if (current === 0) current = 0x6d2b79f5;

  const next = (): number => {
    const step = mulberry32Step(current);
    current = step.nextState;
    return step.value;
  };

  const range = (min: number, max: number): number => min + next() * (max - min);

  const int = (min: number, maxInclusive: number): number =>
    Math.floor(range(min, maxInclusive + 1));

  return {
    next,
    range,
    int,
    state: () => current,
  };
}
