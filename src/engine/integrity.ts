import type { GameMode, GameState, MatchGrade, ScoreReceipt } from '../types/game';
import { computeRunGrade } from './simulation';

const K = new Uint32Array([
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
]);

function rotr(value: number, bits: number): number {
  return (value >>> bits) | (value << (32 - bits));
}

function utf8Bytes(input: string): Uint8Array {
  if (typeof TextEncoder !== 'undefined') {
    return new TextEncoder().encode(input);
  }
  const encoded = unescape(encodeURIComponent(input));
  const out = new Uint8Array(encoded.length);
  for (let i = 0; i < encoded.length; i += 1) {
    out[i] = encoded.charCodeAt(i);
  }
  return out;
}

/**
 * Pure-TypeScript FIPS 180-4 SHA-256 returning lowercase 64-character hex.
 */
export function sha256Hex(input: string): string {
  const bytes = utf8Bytes(input);
  const bitLen = bytes.length * 8;
  const paddedLen = Math.ceil((bytes.length + 9) / 64) * 64;
  const padded = new Uint8Array(paddedLen);
  padded.set(bytes);
  padded[bytes.length] = 0x80;

  const view = new DataView(padded.buffer);
  const highBits = Math.floor(bitLen / 0x100000000);
  const lowBits = bitLen >>> 0;
  view.setUint32(paddedLen - 8, highBits, false);
  view.setUint32(paddedLen - 4, lowBits, false);

  let h0 = 0x6a09e667;
  let h1 = 0xbb67ae85;
  let h2 = 0x3c6ef372;
  let h3 = 0xa54ff53a;
  let h4 = 0x510e527f;
  let h5 = 0x9b05688c;
  let h6 = 0x1f83d9ab;
  let h7 = 0x5be0cd19;

  const w = new Uint32Array(64);

  for (let offset = 0; offset < paddedLen; offset += 64) {
    for (let i = 0; i < 16; i += 1) {
      w[i] = view.getUint32(offset + i * 4, false);
    }
    for (let i = 16; i < 64; i += 1) {
      const s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3);
      const s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
    }

    let a = h0;
    let b = h1;
    let c = h2;
    let d = h3;
    let e = h4;
    let f = h5;
    let g = h6;
    let h = h7;

    for (let i = 0; i < 64; i += 1) {
      const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
      const ch = (e & f) ^ (~e & g);
      const temp1 = (h + S1 + ch + K[i] + w[i]) >>> 0;
      const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (S0 + maj) >>> 0;

      h = g;
      g = f;
      f = e;
      e = (d + temp1) >>> 0;
      d = c;
      c = b;
      b = a;
      a = (temp1 + temp2) >>> 0;
    }

    h0 = (h0 + a) >>> 0;
    h1 = (h1 + b) >>> 0;
    h2 = (h2 + c) >>> 0;
    h3 = (h3 + d) >>> 0;
    h4 = (h4 + e) >>> 0;
    h5 = (h5 + f) >>> 0;
    h6 = (h6 + g) >>> 0;
    h7 = (h7 + h) >>> 0;
  }

  return [h0, h1, h2, h3, h4, h5, h6, h7]
    .map((val) => val.toString(16).padStart(8, '0'))
    .join('');
}

export function sanitizeInitials(raw: string): string {
  const cleaned = raw.toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (!cleaned) return 'C9P';
  return cleaned.slice(0, 3).padEnd(3, 'X');
}

export function buildCanonicalReceiptPayload(fields: {
  receiptId: string;
  mode: GameMode;
  seed: string;
  initials: string;
  score: number;
  p2Score: number | null;
  grade: MatchGrade;
  accuracyPct: number;
  perfectHits: number;
  avgReactionMs: number;
  maxCombo: number;
  issuedAtIso: string;
}): string {
  return [
    'CLOUDPULSE-RECEIPT-V1',
    fields.receiptId,
    fields.mode,
    fields.seed,
    fields.initials,
    String(fields.score),
    fields.p2Score === null ? 'NONE' : String(fields.p2Score),
    fields.grade,
    String(fields.accuracyPct),
    String(fields.perfectHits),
    String(fields.avgReactionMs),
    String(fields.maxCombo),
    fields.issuedAtIso,
  ].join('|');
}

export function createBoothReceipt(
  state: GameState,
  initialsRaw: string,
  issuedAtIso: string = new Date().toISOString(),
): ScoreReceipt {
  const initials = sanitizeInitials(initialsRaw);
  const grade = computeRunGrade(state);
  const accuracyPct =
    state.mode === 'AIM_30'
      ? state.aimStats.accuracyPct
      : state.p1.hits > 0
        ? Math.round((state.p1.perfectHits / state.p1.hits) * 100)
        : 0;
  const p2Score = state.mode === 'DUEL_2P' ? (state.p2?.score ?? 0) : null;

  const baseSeed = `${state.mode}|${state.seed}|${initials}|${state.p1.score}|${issuedAtIso}`;
  const preHash = sha256Hex(baseSeed).slice(0, 4).toUpperCase();
  const receiptId = `C9-ARENA-${preHash}`;

  const canonicalPayload = buildCanonicalReceiptPayload({
    receiptId,
    mode: state.mode,
    seed: state.seed,
    initials,
    score: state.p1.score,
    p2Score,
    grade,
    accuracyPct,
    perfectHits: state.p1.perfectHits,
    avgReactionMs: state.aimStats.avgReactionMs,
    maxCombo: state.p1.maxCombo,
    issuedAtIso,
  });

  const sha256 = sha256Hex(canonicalPayload);

  return {
    receiptId,
    mode: state.mode,
    seed: state.seed,
    initials,
    score: state.p1.score,
    p2Score,
    grade,
    accuracyPct,
    perfectHits: state.p1.perfectHits,
    avgReactionMs: state.aimStats.avgReactionMs,
    maxCombo: state.p1.maxCombo,
    issuedAtIso,
    canonicalPayload,
    sha256,
  };
}

export interface ReceiptVerificationResult {
  valid: boolean;
  reason: string;
  computedSha256?: string;
  receipt?: ScoreReceipt;
}

export function verifyBoothReceipt(
  receiptJson: string,
  expectedSha256?: string,
): ReceiptVerificationResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(receiptJson);
  } catch {
    return { valid: false, reason: 'Invalid JSON syntax in receipt payload' };
  }

  if (!parsed || typeof parsed !== 'object') {
    return { valid: false, reason: 'Receipt must be a JSON object' };
  }

  const r = parsed as Partial<ScoreReceipt>;
  if (
    typeof r.receiptId !== 'string' ||
    typeof r.mode !== 'string' ||
    typeof r.seed !== 'string' ||
    typeof r.initials !== 'string' ||
    typeof r.score !== 'number' ||
    typeof r.grade !== 'string' ||
    typeof r.accuracyPct !== 'number' ||
    typeof r.perfectHits !== 'number' ||
    typeof r.avgReactionMs !== 'number' ||
    typeof r.maxCombo !== 'number' ||
    typeof r.issuedAtIso !== 'string' ||
    typeof r.canonicalPayload !== 'string' ||
    typeof r.sha256 !== 'string'
  ) {
    return { valid: false, reason: 'Missing required booth receipt fields' };
  }

  const expectedCanonical = buildCanonicalReceiptPayload({
    receiptId: r.receiptId,
    mode: r.mode as GameMode,
    seed: r.seed,
    initials: r.initials,
    score: r.score,
    p2Score: r.p2Score ?? null,
    grade: r.grade as MatchGrade,
    accuracyPct: r.accuracyPct,
    perfectHits: r.perfectHits,
    avgReactionMs: r.avgReactionMs,
    maxCombo: r.maxCombo,
    issuedAtIso: r.issuedAtIso,
  });

  if (r.canonicalPayload !== expectedCanonical) {
    return {
      valid: false,
      reason: 'Canonical payload mismatch — receipt fields were altered',
    };
  }

  const computedSha256 = sha256Hex(expectedCanonical);
  if (computedSha256 !== r.sha256.toLowerCase()) {
    return {
      valid: false,
      reason: 'SHA-256 digest mismatch — receipt signature is invalid',
      computedSha256,
    };
  }

  if (expectedSha256 && expectedSha256.trim().toLowerCase() !== computedSha256) {
    return {
      valid: false,
      reason: 'Provided expected SHA-256 does not match receipt digest',
      computedSha256,
    };
  }

  return {
    valid: true,
    reason: 'Verified authentic CloudPulse booth receipt',
    computedSha256,
    receipt: r as ScoreReceipt,
  };
}
