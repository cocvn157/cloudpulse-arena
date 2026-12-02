export type GameMode = 'BLITZ_45' | 'AIM_30' | 'DUEL_2P';

export type RunPhase = 'ATTRACT' | 'PLAYING' | 'FINISHED';

export type MatchGrade = 'S+' | 'S' | 'A' | 'B' | 'C';

export type GameEventType =
  | 'NONE'
  | 'PERFECT'
  | 'GOOD'
  | 'HIT_AIM'
  | 'MISS_AIM'
  | 'DASH'
  | 'OVERDRIVE'
  | 'SHIELD_HIT'
  | 'MATCH_END';

export interface Afterimage {
  x: number;
  y: number;
  alpha: number;
}

export interface PlayerEntity {
  id: 'P1' | 'P2';
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  facingAngle: number;
  score: number;
  combo: number;
  maxCombo: number;
  overdrive: number;
  overdriveTimer: number;
  dashTimer: number;
  dashCooldown: number;
  shield: number;
  maxShield: number;
  perfectHits: number;
  goodHits: number;
  hits: number;
  afterimages: Afterimage[];
}

export interface SkyCore {
  id: number;
  x: number;
  y: number;
  radius: number;
  ringProgress: number;
  ringSpeed: number;
  age: number;
  maxAge: number;
}

export interface Shockwave {
  id: number;
  x: number;
  y: number;
  currentRadius: number;
  maxRadius: number;
  warningTimer: number;
  active: boolean;
  speed: number;
  hitPlayerIds: Array<'P1' | 'P2'>;
}

export interface AimTarget {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  minRadius: number;
  shrinkRate: number;
  spawnedAtElapsed: number;
  maxLifetime: number;
}

export interface BurstEffect {
  id: number;
  x: number;
  y: number;
  color: string;
  label: string;
  age: number;
  maxAge: number;
}

export interface AimStats {
  clicks: number;
  hits: number;
  misses: number;
  streak: number;
  maxStreak: number;
  totalReactionMs: number;
  lastReactionMs: number;
  avgReactionMs: number;
  accuracyPct: number;
  targetsPerMinute: number;
}

export interface InputState {
  p1Up: boolean;
  p1Down: boolean;
  p1Left: boolean;
  p1Right: boolean;
  p1Dash: boolean;
  p1Overdrive: boolean;
  p1PointerX: number | null;
  p1PointerY: number | null;
  p1PointerActive: boolean;
  p2Up: boolean;
  p2Down: boolean;
  p2Left: boolean;
  p2Right: boolean;
  p2Dash: boolean;
}

export interface GameState {
  mode: GameMode;
  phase: RunPhase;
  seed: string;
  prngState: number;
  elapsedSec: number;
  durationSec: number;
  remainingSec: number;
  p1: PlayerEntity;
  p2: PlayerEntity | null;
  skyCores: SkyCore[];
  shockwaves: Shockwave[];
  aimTargets: AimTarget[];
  bursts: BurstEffect[];
  aimStats: AimStats;
  nextEntityId: number;
  spawnCoreTimer: number;
  spawnWaveTimer: number;
  spawnAimTimer: number;
  attractAimCooldown: number;
  winner: 'P1' | 'P2' | 'DRAW' | null;
  lastEvent: GameEventType;
}

export interface ScoreReceipt {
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
  canonicalPayload: string;
  sha256: string;
}

export interface LeaderboardEntry {
  id: string;
  mode: GameMode;
  initials: string;
  score: number;
  p2Score: number | null;
  grade: MatchGrade;
  accuracyPct: number;
  perfectHits: number;
  avgReactionMs: number;
  maxCombo: number;
  seed: string;
  receiptId: string;
  sha256: string;
  createdAtIso: string;
  isSeedBenchmark?: boolean;
}
