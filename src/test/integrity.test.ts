import { describe, expect, it } from 'vitest';
import {
  createBoothReceipt,
  sanitizeInitials,
  sha256Hex,
  verifyBoothReceipt,
} from '../engine/integrity';
import { createInitialState } from '../engine/simulation';

describe('FIPS 180-4 SHA-256 & Booth Receipt Integrity', () => {
  it('computes exact NIST SHA-256 vector for empty string', () => {
    expect(sha256Hex('')).toBe(
      'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
    );
  });

  it('computes exact NIST SHA-256 vector for "abc"', () => {
    expect(sha256Hex('abc')).toBe(
      'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad',
    );
  });

  it('computes exact NIST SHA-256 vector for multi-block 448-bit input', () => {
    expect(
      sha256Hex('abcdbcdecdefdefgefghfghighijhijkijkljklmklmnlmnomnopnopq'),
    ).toBe('248d6a61d20638b8e5c026930c3e6039a33ce45964ff2167f6ecedd419db06c1');
  });

  it('sanitizes and pads arcade initials cleanly', () => {
    expect(sanitizeInitials('c9!')).toBe('C9X');
    expect(sanitizeInitials('ab')).toBe('ABX');
    expect(sanitizeInitials('cloud')).toBe('CLO');
    expect(sanitizeInitials('   ')).toBe('C9P');
  });

  it('generates a deterministic C9-ARENA-XXXX booth receipt', () => {
    const base = createInitialState('BLITZ_45', 'C9-EXPO-2026', 'FINISHED');
    const state = {
      ...base,
      p1: { ...base.p1, score: 14200, perfectHits: 11, hits: 14, maxCombo: 8 },
    };

    const receipt = createBoothReceipt(state, 'SKY', '2026-06-15T14:00:00.000Z');
    expect(receipt.receiptId).toMatch(/^C9-ARENA-[0-9A-F]{4}$/);
    expect(receipt.initials).toBe('SKY');
    expect(receipt.score).toBe(14200);
    expect(receipt.sha256).toHaveLength(64);
  });

  it('verifies an authentic Booth Receipt JSON and expected SHA-256', () => {
    const base = createInitialState('AIM_30', 'C9-EXPO-2026', 'FINISHED');
    const state = {
      ...base,
      p1: { ...base.p1, score: 8900, maxCombo: 7 },
      aimStats: { ...base.aimStats, accuracyPct: 91, avgReactionMs: 315 },
    };
    const receipt = createBoothReceipt(state, 'BLU', '2026-06-15T15:30:00.000Z');
    const result = verifyBoothReceipt(JSON.stringify(receipt), receipt.sha256);
    expect(result.valid).toBe(true);
    expect(result.computedSha256).toBe(receipt.sha256);
  });

  it('rejects a receipt when score is tampered', () => {
    const base = createInitialState('BLITZ_45', 'C9-EXPO-2026', 'FINISHED');
    const receipt = createBoothReceipt(base, 'KIO', '2026-06-15T15:30:00.000Z');
    const tampered = { ...receipt, score: receipt.score + 9999 };
    const result = verifyBoothReceipt(JSON.stringify(tampered), receipt.sha256);
    expect(result.valid).toBe(false);
    expect(result.reason).toContain('Canonical payload mismatch');
  });

  it('rejects a receipt when sha256 signature is forged', () => {
    const base = createInitialState('BLITZ_45', 'C9-EXPO-2026', 'FINISHED');
    const receipt = createBoothReceipt(base, 'KIO', '2026-06-15T15:30:00.000Z');
    const forged = { ...receipt, sha256: '0'.repeat(64) };
    const result = verifyBoothReceipt(JSON.stringify(forged));
    expect(result.valid).toBe(false);
    expect(result.reason).toContain('SHA-256 digest mismatch');
  });

  it('rejects when expected SHA-256 override mismatches', () => {
    const base = createInitialState('BLITZ_45', 'C9-EXPO-2026', 'FINISHED');
    const receipt = createBoothReceipt(base, 'C9P', '2026-06-15T15:30:00.000Z');
    const result = verifyBoothReceipt(JSON.stringify(receipt), 'f'.repeat(64));
    expect(result.valid).toBe(false);
    expect(result.reason).toContain('expected SHA-256');
  });

  it('rejects malformed JSON strings', () => {
    const result = verifyBoothReceipt('{not-valid-json');
    expect(result.valid).toBe(false);
    expect(result.reason).toContain('Invalid JSON');
  });
});
