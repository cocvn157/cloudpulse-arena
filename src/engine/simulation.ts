import type {
  AimStats,
  AimTarget,
  BurstEffect,
  GameEventType,
  GameMode,
  GameState,
  InputState,
  MatchGrade,
  PlayerEntity,
  RunPhase,
  Shockwave,
  SkyCore,
} from '../types/game';
import { DEFAULT_BOOTH_SEED, hashSeedString, mulberry32Step } from './prng';

export const ARENA_WIDTH = 860;
export const ARENA_HEIGHT = 540;

export const MODE_DURATIONS: Record<GameMode, number> = {
  BLITZ_45: 45,
  AIM_30: 30,
  DUEL_2P: 45,
};

export const PLAYER_SPEED = 325;
export const DASH_SPEED = 780;
export const DASH_DURATION_SEC = 0.24;
export const DASH_COOLDOWN_SEC = 1.6;
export const OVERDRIVE_DURATION_SEC = 5.0;
export const OVERDRIVE_SLOWMO_FACTOR = 0.55;
export const OVERDRIVE_CHARGE_PER_CORE = 18;
export const GOLDEN_RING_MIN = 0.25;
export const GOLDEN_RING_MAX = 0.65;

export function createEmptyInput(): InputState {
  return {
    p1Up: false,
    p1Down: false,
    p1Left: false,
    p1Right: false,
    p1Dash: false,
    p1Overdrive: false,
    p1PointerX: null,
    p1PointerY: null,
    p1PointerActive: false,
    p2Up: false,
    p2Down: false,
    p2Left: false,
    p2Right: false,
    p2Dash: false,
  };
}

function createPlayer(id: 'P1' | 'P2', x: number, y: number): PlayerEntity {
  return {
    id,
    x,
    y,
    vx: 0,
    vy: 0,
    radius: 16,
    facingAngle: id === 'P1' ? 0 : Math.PI,
    score: 0,
    combo: 1,
    maxCombo: 1,
    overdrive: 0,
    overdriveTimer: 0,
    dashTimer: 0,
    dashCooldown: 0,
    shield: 3,
    maxShield: 3,
    perfectHits: 0,
    goodHits: 0,
    hits: 0,
    afterimages: [],
  };
}

function createEmptyAimStats(): AimStats {
  return {
    clicks: 0,
    hits: 0,
    misses: 0,
    streak: 0,
    maxStreak: 0,
    totalReactionMs: 0,
    lastReactionMs: 0,
    avgReactionMs: 0,
    accuracyPct: 100,
    targetsPerMinute: 0,
  };
}

function nextRand(state: { prngState: number }): number {
  const step = mulberry32Step(state.prngState);
  state.prngState = step.nextState;
  return step.value;
}

function randRange(state: { prngState: number }, min: number, max: number): number {
  return min + nextRand(state) * (max - min);
}

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

function distance(x1: number, y1: number, x2: number, y2: number): number {
  const dx = x2 - x1;
  const dy = y2 - y1;
  return Math.hypot(dx, dy);
}

function spawnSkyCore(mutable: { prngState: number; nextEntityId: number }): SkyCore {
  const margin = 56;
  const id = mutable.nextEntityId;
  mutable.nextEntityId += 1;
  return {
    id,
    x: Math.round(randRange(mutable, margin, ARENA_WIDTH - margin)),
    y: Math.round(randRange(mutable, margin, ARENA_HEIGHT - margin)),
    radius: 15,
    ringProgress: 1.0,
    ringSpeed: randRange(mutable, 0.31, 0.39),
    age: 0,
    maxAge: 3.1,
  };
}

function spawnShockwave(mutable: { prngState: number; nextEntityId: number }): Shockwave {
  const margin = 90;
  const id = mutable.nextEntityId;
  mutable.nextEntityId += 1;
  return {
    id,
    x: Math.round(randRange(mutable, margin, ARENA_WIDTH - margin)),
    y: Math.round(randRange(mutable, margin, ARENA_HEIGHT - margin)),
    currentRadius: 18,
    maxRadius: Math.round(randRange(mutable, 230, 310)),
    warningTimer: 0.65,
    active: false,
    speed: Math.round(randRange(mutable, 165, 205)),
    hitPlayerIds: [],
  };
}

function spawnAimTarget(
  mutable: { prngState: number; nextEntityId: number },
  elapsedSec: number,
): AimTarget {
  const margin = 54;
  const id = mutable.nextEntityId;
  mutable.nextEntityId += 1;
  const angle = randRange(mutable, 0, Math.PI * 2);
  const speed = randRange(mutable, 72, 148);
  return {
    id,
    x: Math.round(randRange(mutable, margin, ARENA_WIDTH - margin)),
    y: Math.round(randRange(mutable, margin, ARENA_HEIGHT - margin)),
    vx: Math.cos(angle) * speed,
    vy: Math.sin(angle) * speed,
    radius: 28,
    minRadius: 12,
    shrinkRate: randRange(mutable, 4.4, 6.2),
    spawnedAtElapsed: elapsedSec,
    maxLifetime: 3.4,
  };
}

export function createInitialState(
  mode: GameMode,
  seed: string = DEFAULT_BOOTH_SEED,
  phase: RunPhase = 'ATTRACT',
): GameState {
  const normalizedSeed = seed.trim() || DEFAULT_BOOTH_SEED;
  const durationSec = MODE_DURATIONS[mode];
  const cursor = {
    prngState: hashSeedString(normalizedSeed),
    nextEntityId: 1,
  };

  const p1 =
    mode === 'DUEL_2P'
      ? createPlayer('P1', Math.round(ARENA_WIDTH * 0.28), Math.round(ARENA_HEIGHT * 0.5))
      : createPlayer('P1', Math.round(ARENA_WIDTH * 0.5), Math.round(ARENA_HEIGHT * 0.5));

  const p2 =
    mode === 'DUEL_2P'
      ? createPlayer('P2', Math.round(ARENA_WIDTH * 0.72), Math.round(ARENA_HEIGHT * 0.5))
      : null;

  const skyCores: SkyCore[] = [];
  const aimTargets: AimTarget[] = [];

  if (mode === 'BLITZ_45' || mode === 'DUEL_2P') {
    skyCores.push(spawnSkyCore(cursor));
    skyCores.push(spawnSkyCore(cursor));
    if (mode === 'DUEL_2P') {
      skyCores.push(spawnSkyCore(cursor));
    }
  } else {
    aimTargets.push(spawnAimTarget(cursor, 0));
    aimTargets.push(spawnAimTarget(cursor, 0));
  }

  return {
    mode,
    phase,
    seed: normalizedSeed,
    prngState: cursor.prngState,
    elapsedSec: 0,
    durationSec,
    remainingSec: durationSec,
    p1,
    p2,
    skyCores,
    shockwaves: [],
    aimTargets,
    bursts: [],
    aimStats: createEmptyAimStats(),
    nextEntityId: cursor.nextEntityId,
    spawnCoreTimer: 0.9,
    spawnWaveTimer: 2.2,
    spawnAimTimer: 0.7,
    attractAimCooldown: 0.45,
    winner: null,
    lastEvent: 'NONE',
  };
}

function stepPlayerMovement(
  player: PlayerEntity,
  up: boolean,
  down: boolean,
  left: boolean,
  right: boolean,
  dashPressed: boolean,
  pointerX: number | null,
  pointerY: number | null,
  pointerActive: boolean,
  dtSec: number,
  bursts: BurstEffect[],
  cursor: { nextEntityId: number },
): GameEventType {
  let ev: GameEventType = 'NONE';
  const nextCooldown = Math.max(0, player.dashCooldown - dtSec);
  let dashTimer = Math.max(0, player.dashTimer - dtSec);
  let dashCooldown = nextCooldown;

  let dirX = (right ? 1 : 0) - (left ? 1 : 0);
  let dirY = (down ? 1 : 0) - (up ? 1 : 0);

  if (dirX === 0 && dirY === 0 && pointerActive && pointerX !== null && pointerY !== null) {
    const dx = pointerX - player.x;
    const dy = pointerY - player.y;
    const dist = Math.hypot(dx, dy);
    if (dist > 6) {
      dirX = dx / dist;
      dirY = dy / dist;
    }
  } else if (dirX !== 0 || dirY !== 0) {
    const mag = Math.hypot(dirX, dirY);
    dirX /= mag;
    dirY /= mag;
  }

  if (dirX !== 0 || dirY !== 0) {
    player.facingAngle = Math.atan2(dirY, dirX);
  }

  if (dashPressed && dashCooldown <= 0 && dashTimer <= 0) {
    dashTimer = DASH_DURATION_SEC;
    dashCooldown = DASH_COOLDOWN_SEC;
    ev = 'DASH';
    bursts.push({
      id: cursor.nextEntityId++,
      x: player.x,
      y: player.y,
      color: player.id === 'P1' ? '#00AEEF' : '#E5B85B',
      label: 'PHASE DASH',
      age: 0,
      maxAge: 0.45,
    });
  }

  const speed = dashTimer > 0 ? DASH_SPEED : PLAYER_SPEED;
  let vx = 0;
  let vy = 0;

  if (dashTimer > 0) {
    const angle = dirX !== 0 || dirY !== 0 ? Math.atan2(dirY, dirX) : player.facingAngle;
    vx = Math.cos(angle) * speed;
    vy = Math.sin(angle) * speed;
    player.afterimages.push({ x: player.x, y: player.y, alpha: 0.72 });
    if (player.afterimages.length > 6) {
      player.afterimages.shift();
    }
  } else {
    vx = dirX * speed;
    vy = dirY * speed;
  }

  const margin = player.radius + 8;
  player.vx = vx;
  player.vy = vy;
  player.x = clamp(player.x + vx * dtSec, margin, ARENA_WIDTH - margin);
  player.y = clamp(player.y + vy * dtSec, margin, ARENA_HEIGHT - margin);
  player.dashTimer = dashTimer;
  player.dashCooldown = dashCooldown;
  player.overdriveTimer = Math.max(0, player.overdriveTimer - dtSec);

  player.afterimages = player.afterimages
    .map((img) => ({ ...img, alpha: img.alpha - dtSec * 2.6 }))
    .filter((img) => img.alpha > 0.05);

  return ev;
}

function resolveCoreIntercepts(
  player: PlayerEntity,
  cores: SkyCore[],
  bursts: BurstEffect[],
  cursor: { nextEntityId: number },
): { remainingCores: SkyCore[]; event: GameEventType } {
  let event: GameEventType = 'NONE';
  const remainingCores: SkyCore[] = [];

  for (const core of cores) {
    const dist = distance(player.x, player.y, core.x, core.y);
    if (dist <= player.radius + core.radius + 6) {
      const isPerfect =
        core.ringProgress >= GOLDEN_RING_MIN && core.ringProgress <= GOLDEN_RING_MAX;
      const basePoints = isPerfect ? 300 : 150;
      const overdriveMul = player.overdriveTimer > 0 ? 2 : 1;
      const awarded = basePoints * player.combo * overdriveMul;

      player.score += awarded;
      player.hits += 1;
      if (isPerfect) {
        player.perfectHits += 1;
        event = 'PERFECT';
      } else {
        player.goodHits += 1;
        if (event === 'NONE') event = 'GOOD';
      }

      player.combo = Math.min(8, player.combo + 1);
      player.maxCombo = Math.max(player.maxCombo, player.combo);
      if (player.overdriveTimer <= 0) {
        player.overdrive = Math.min(100, player.overdrive + OVERDRIVE_CHARGE_PER_CORE);
      }

      bursts.push({
        id: cursor.nextEntityId++,
        x: core.x,
        y: core.y,
        color: isPerfect ? '#E5B85B' : '#00AEEF',
        label: isPerfect ? `PERFECT +${awarded}` : `GOOD +${awarded}`,
        age: 0,
        maxAge: 0.7,
      });
    } else {
      remainingCores.push(core);
    }
  }

  return { remainingCores, event };
}

function resolveWaveCollisions(
  player: PlayerEntity,
  waves: Shockwave[],
  bursts: BurstEffect[],
  cursor: { nextEntityId: number },
): GameEventType {
  let event: GameEventType = 'NONE';

  for (const wave of waves) {
    if (!wave.active || wave.hitPlayerIds.includes(player.id)) {
      continue;
    }
    const dist = distance(player.x, player.y, wave.x, wave.y);
    const bandWidth = player.radius + 7;
    if (Math.abs(dist - wave.currentRadius) <= bandWidth) {
      if (player.dashTimer > 0) {
        wave.hitPlayerIds.push(player.id);
        continue;
      }
      wave.hitPlayerIds.push(player.id);
      player.combo = 1;
      if (player.shield > 0) {
        player.shield -= 1;
      } else {
        player.score = Math.max(0, player.score - 150);
      }
      event = 'SHIELD_HIT';
      bursts.push({
        id: cursor.nextEntityId++,
        x: player.x,
        y: player.y,
        color: '#E05263',
        label: 'EMP HIT',
        age: 0,
        maxAge: 0.65,
      });
    }
  }

  return event;
}

export function stepSimulation(
  state: GameState,
  input: InputState,
  dtSec: number,
): GameState {
  if (state.phase === 'FINISHED' || dtSec <= 0) {
    return state;
  }

  const clampedDt = Math.min(dtSec, 0.1);
  const cursor = {
    prngState: state.prngState,
    nextEntityId: state.nextEntityId,
  };

  const nextP1: PlayerEntity = {
    ...state.p1,
    afterimages: state.p1.afterimages.map((a) => ({ ...a })),
  };
  const nextP2: PlayerEntity | null = state.p2
    ? {
        ...state.p2,
        afterimages: state.p2.afterimages.map((a) => ({ ...a })),
      }
    : null;

  let bursts: BurstEffect[] = state.bursts
    .map((b) => ({ ...b, age: b.age + clampedDt }))
    .filter((b) => b.age < b.maxAge);

  let lastEvent: GameEventType = 'NONE';

  const nextElapsed = state.elapsedSec + clampedDt;
  const isPlaying = state.phase === 'PLAYING';
  const nextRemaining = isPlaying
    ? Math.max(0, state.durationSec - nextElapsed)
    : state.durationSec;

  if (state.mode === 'BLITZ_45' || state.mode === 'DUEL_2P') {
    // Check Overdrive trigger for P1 in Blitz (and Duel if charged)
    if (input.p1Overdrive && nextP1.overdrive >= 100 && nextP1.overdriveTimer <= 0) {
      nextP1.overdrive = 0;
      nextP1.overdriveTimer = OVERDRIVE_DURATION_SEC;
      lastEvent = 'OVERDRIVE';
      bursts.push({
        id: cursor.nextEntityId++,
        x: nextP1.x,
        y: nextP1.y,
        color: '#E5B85B',
        label: 'SKY OVERDRIVE 2X',
        age: 0,
        maxAge: 0.9,
      });
    }

    const p1MoveEv = stepPlayerMovement(
      nextP1,
      input.p1Up,
      input.p1Down,
      input.p1Left,
      input.p1Right,
      input.p1Dash,
      input.p1PointerX,
      input.p1PointerY,
      input.p1PointerActive,
      clampedDt,
      bursts,
      cursor,
    );
    if (lastEvent === 'NONE' && p1MoveEv !== 'NONE') {
      lastEvent = p1MoveEv;
    }

    if (nextP2) {
      const p2MoveEv = stepPlayerMovement(
        nextP2,
        input.p2Up,
        input.p2Down,
        input.p2Left,
        input.p2Right,
        input.p2Dash,
        null,
        null,
        false,
        clampedDt,
        bursts,
        cursor,
      );
      if (lastEvent === 'NONE' && p2MoveEv !== 'NONE') {
        lastEvent = p2MoveEv;
      }
    }

    // Update Sky Cores
    let cores: SkyCore[] = state.skyCores
      .map((c) => ({
        ...c,
        age: c.age + clampedDt,
        ringProgress: Math.max(0, c.ringProgress - c.ringSpeed * clampedDt),
      }))
      .filter((c) => c.age < c.maxAge);

    const p1CoreRes = resolveCoreIntercepts(nextP1, cores, bursts, cursor);
    cores = p1CoreRes.remainingCores;
    if (p1CoreRes.event !== 'NONE') {
      lastEvent = p1CoreRes.event;
    }

    if (nextP2) {
      const p2CoreRes = resolveCoreIntercepts(nextP2, cores, bursts, cursor);
      cores = p2CoreRes.remainingCores;
      if (lastEvent === 'NONE' && p2CoreRes.event !== 'NONE') {
        lastEvent = p2CoreRes.event;
      }
    }

    // Spawn Sky Cores
    let spawnCoreTimer = state.spawnCoreTimer - clampedDt;
    const maxCores = state.mode === 'DUEL_2P' ? 4 : 3;
    while (cores.length < 2) {
      cores.push(spawnSkyCore(cursor));
    }
    if (spawnCoreTimer <= 0) {
      if (cores.length < maxCores) {
        cores.push(spawnSkyCore(cursor));
      }
      spawnCoreTimer = state.mode === 'DUEL_2P' ? 0.78 : 0.92;
    }

    // Update Shockwaves (slow-motion during Overdrive)
    const waveSpeedScale =
      nextP1.overdriveTimer > 0 || (nextP2?.overdriveTimer ?? 0) > 0
        ? OVERDRIVE_SLOWMO_FACTOR
        : 1.0;

    let shockwaves: Shockwave[] = state.shockwaves
      .map((w) => {
        if (!w.active) {
          const nextWarning = w.warningTimer - clampedDt * waveSpeedScale;
          if (nextWarning <= 0) {
            return { ...w, warningTimer: 0, active: true };
          }
          return { ...w, warningTimer: nextWarning };
        }
        return {
          ...w,
          currentRadius: w.currentRadius + w.speed * waveSpeedScale * clampedDt,
          hitPlayerIds: [...w.hitPlayerIds],
        };
      })
      .filter((w) => w.currentRadius < w.maxRadius);

    const p1WaveEv = resolveWaveCollisions(nextP1, shockwaves, bursts, cursor);
    if (p1WaveEv !== 'NONE') {
      lastEvent = p1WaveEv;
    }
    if (nextP2) {
      const p2WaveEv = resolveWaveCollisions(nextP2, shockwaves, bursts, cursor);
      if (lastEvent === 'NONE' && p2WaveEv !== 'NONE') {
        lastEvent = p2WaveEv;
      }
    }

    let spawnWaveTimer = state.spawnWaveTimer - clampedDt;
    if (spawnWaveTimer <= 0) {
      if (shockwaves.length < 3) {
        shockwaves.push(spawnShockwave(cursor));
      }
      spawnWaveTimer = state.mode === 'DUEL_2P' ? 2.4 : 2.1;
    }

    const finished = isPlaying && nextRemaining <= 0;
    let winner: 'P1' | 'P2' | 'DRAW' | null = state.winner;
    if (finished && state.mode === 'DUEL_2P' && nextP2) {
      if (nextP1.score > nextP2.score) winner = 'P1';
      else if (nextP2.score > nextP1.score) winner = 'P2';
      else winner = 'DRAW';
    }
    if (finished) {
      lastEvent = 'MATCH_END';
    }

    return {
      ...state,
      phase: finished ? 'FINISHED' : state.phase,
      prngState: cursor.prngState,
      elapsedSec: nextElapsed,
      remainingSec: nextRemaining,
      p1: nextP1,
      p2: nextP2,
      skyCores: cores,
      shockwaves,
      bursts,
      nextEntityId: cursor.nextEntityId,
      spawnCoreTimer,
      spawnWaveTimer,
      winner,
      lastEvent,
    };
  }

  // MODE: AIM_30
  let aimTargets: AimTarget[] = state.aimTargets
    .map((t) => {
      let nx = t.x + t.vx * clampedDt;
      let ny = t.y + t.vy * clampedDt;
      let nvx = t.vx;
      let nvy = t.vy;
      const margin = t.radius + 16;

      if (nx < margin) {
        nx = margin;
        nvx = Math.abs(nvx);
      } else if (nx > ARENA_WIDTH - margin) {
        nx = ARENA_WIDTH - margin;
        nvx = -Math.abs(nvx);
      }

      if (ny < margin) {
        ny = margin;
        nvy = Math.abs(nvy);
      } else if (ny > ARENA_HEIGHT - margin) {
        ny = ARENA_HEIGHT - margin;
        nvy = -Math.abs(nvy);
      }

      return {
        ...t,
        x: nx,
        y: ny,
        vx: nvx,
        vy: nvy,
        radius: Math.max(t.minRadius, t.radius - t.shrinkRate * clampedDt),
      };
    })
    .filter((t) => nextElapsed - t.spawnedAtElapsed < t.maxLifetime);

  while (aimTargets.length < 2) {
    aimTargets.push(spawnAimTarget(cursor, nextElapsed));
  }

  let spawnAimTimer = state.spawnAimTimer - clampedDt;
  if (spawnAimTimer <= 0) {
    if (aimTargets.length < 3) {
      aimTargets.push(spawnAimTarget(cursor, nextElapsed));
    }
    spawnAimTimer = 0.65;
  }

  const nextAimStats: AimStats = {
    ...state.aimStats,
    targetsPerMinute:
      nextElapsed > 0.5 ? Math.round((state.aimStats.hits / nextElapsed) * 60) : 0,
  };

  let nextState: GameState = {
    ...state,
    phase: isPlaying && nextRemaining <= 0 ? 'FINISHED' : state.phase,
    prngState: cursor.prngState,
    elapsedSec: nextElapsed,
    remainingSec: nextRemaining,
    p1: nextP1,
    aimTargets,
    bursts,
    aimStats: nextAimStats,
    nextEntityId: cursor.nextEntityId,
    spawnAimTimer,
    attractAimCooldown: Math.max(0, state.attractAimCooldown - clampedDt),
    lastEvent: isPlaying && nextRemaining <= 0 ? 'MATCH_END' : 'NONE',
  };

  // Attract mode autonomous target clicking preview
  if (nextState.phase === 'ATTRACT' && nextState.attractAimCooldown <= 0 && nextState.aimTargets.length > 0) {
    const target = nextState.aimTargets[0];
    nextState = handleAimClick(nextState, target.x, target.y);
    nextState = {
      ...nextState,
      attractAimCooldown: 0.58,
    };
  }

  return nextState;
}

export function handleAimClick(state: GameState, x: number, y: number): GameState {
  if (state.mode !== 'AIM_30' || state.phase === 'FINISHED') {
    return state;
  }

  const cursor = {
    prngState: state.prngState,
    nextEntityId: state.nextEntityId,
  };

  let hitIndex = -1;
  let bestDist = Infinity;
  for (let i = 0; i < state.aimTargets.length; i += 1) {
    const target = state.aimTargets[i];
    const dist = distance(x, y, target.x, target.y);
    if (dist <= target.radius && dist < bestDist) {
      bestDist = dist;
      hitIndex = i;
    }
  }

  const bursts = [...state.bursts];
  const nextP1: PlayerEntity = { ...state.p1 };

  if (hitIndex >= 0) {
    const target = state.aimTargets[hitIndex];
    const remainingTargets = state.aimTargets.filter((_, idx) => idx !== hitIndex);
    while (remainingTargets.length < 2) {
      remainingTargets.push(spawnAimTarget(cursor, state.elapsedSec));
    }

    const reactionMs = Math.max(
      45,
      Math.round((state.elapsedSec - target.spawnedAtElapsed) * 1000),
    );
    const hits = state.aimStats.hits + 1;
    const clicks = state.aimStats.clicks + 1;
    const streak = state.aimStats.streak + 1;
    const maxStreak = Math.max(state.aimStats.maxStreak, streak);
    const totalReactionMs = state.aimStats.totalReactionMs + reactionMs;
    const avgReactionMs = Math.round(totalReactionMs / hits);
    const accuracyPct = Math.round((hits / clicks) * 100);
    const targetsPerMinute =
      state.elapsedSec > 0.2 ? Math.round((hits / state.elapsedSec) * 60) : hits * 60;

    const speedBonus = Math.max(0, Math.round((1200 - Math.min(1200, reactionMs)) / 10));
    const points = 150 + Math.min(8, streak) * 25 + speedBonus;

    nextP1.score += points;
    nextP1.hits = hits;
    nextP1.combo = Math.min(8, streak);
    nextP1.maxCombo = Math.max(nextP1.maxCombo, nextP1.combo);

    bursts.push({
      id: cursor.nextEntityId++,
      x: target.x,
      y: target.y,
      color: '#22C55E',
      label: `+${points} (${reactionMs}ms)`,
      age: 0,
      maxAge: 0.65,
    });

    return {
      ...state,
      prngState: cursor.prngState,
      nextEntityId: cursor.nextEntityId,
      p1: nextP1,
      aimTargets: remainingTargets,
      bursts,
      aimStats: {
        clicks,
        hits,
        misses: state.aimStats.misses,
        streak,
        maxStreak,
        totalReactionMs,
        lastReactionMs: reactionMs,
        avgReactionMs,
        accuracyPct,
        targetsPerMinute,
      },
      lastEvent: 'HIT_AIM',
    };
  }

  // Missed click
  const clicks = state.aimStats.clicks + 1;
  const misses = state.aimStats.misses + 1;
  const accuracyPct = clicks > 0 ? Math.round((state.aimStats.hits / clicks) * 100) : 100;
  nextP1.combo = 1;

  bursts.push({
    id: cursor.nextEntityId++,
    x,
    y,
    color: '#E05263',
    label: 'MISS',
    age: 0,
    maxAge: 0.45,
  });

  return {
    ...state,
    nextEntityId: cursor.nextEntityId,
    p1: nextP1,
    bursts,
    aimStats: {
      ...state.aimStats,
      clicks,
      misses,
      streak: 0,
      accuracyPct,
    },
    lastEvent: 'MISS_AIM',
  };
}

export function triggerAutoAimHit(state: GameState): GameState {
  if (state.mode !== 'AIM_30' || state.phase === 'FINISHED') {
    return state;
  }
  if (state.aimTargets.length === 0) {
    return state;
  }
  const target = state.aimTargets[0];
  return handleAimClick(state, target.x, target.y);
}

export function computeRunGrade(state: GameState): MatchGrade {
  const score = state.p1.score;
  if (state.mode === 'AIM_30') {
    if (score >= 9500 && state.aimStats.accuracyPct >= 88) return 'S+';
    if (score >= 7000) return 'S';
    if (score >= 4500) return 'A';
    if (score >= 2200) return 'B';
    return 'C';
  }
  if (state.mode === 'DUEL_2P') {
    const top = Math.max(state.p1.score, state.p2?.score ?? 0);
    if (top >= 12000) return 'S+';
    if (top >= 8500) return 'S';
    if (top >= 5000) return 'A';
    if (top >= 2500) return 'B';
    return 'C';
  }
  // BLITZ_45
  if (score >= 16000) return 'S+';
  if (score >= 11000) return 'S';
  if (score >= 6500) return 'A';
  if (score >= 3000) return 'B';
  return 'C';
}

function steerTowards(
  player: PlayerEntity,
  cores: SkyCore[],
  waves: Shockwave[],
): { up: boolean; down: boolean; left: boolean; right: boolean; dash: boolean } {
  let targetX = ARENA_WIDTH * 0.5;
  let targetY = ARENA_HEIGHT * 0.5;

  if (cores.length > 0) {
    let bestCore = cores[0];
    let bestScore = Infinity;
    for (const c of cores) {
      const d = distance(player.x, player.y, c.x, c.y);
      const priority = d - (c.ringProgress >= GOLDEN_RING_MIN && c.ringProgress <= GOLDEN_RING_MAX ? 120 : 0);
      if (priority < bestScore) {
        bestScore = priority;
        bestCore = c;
      }
    }
    targetX = bestCore.x;
    targetY = bestCore.y;
  }

  let dash = false;
  for (const w of waves) {
    if (w.active && !w.hitPlayerIds.includes(player.id)) {
      const d = distance(player.x, player.y, w.x, w.y);
      if (Math.abs(d - w.currentRadius) < 34 && player.dashCooldown <= 0) {
        dash = true;
        break;
      }
    }
  }

  const dx = targetX - player.x;
  const dy = targetY - player.y;
  const threshold = 10;

  return {
    left: dx < -threshold,
    right: dx > threshold,
    up: dy < -threshold,
    down: dy > threshold,
    dash,
  };
}

/**
 * Autonomous steering for Attract Mode kiosk preview before a player clicks START BOOTH RUN.
 */
export function computeAttractInput(state: GameState): InputState {
  const input = createEmptyInput();
  if (state.mode === 'AIM_30') {
    return input;
  }

  const p1Dir = steerTowards(state.p1, state.skyCores, state.shockwaves);
  input.p1Up = p1Dir.up;
  input.p1Down = p1Dir.down;
  input.p1Left = p1Dir.left;
  input.p1Right = p1Dir.right;
  input.p1Dash = p1Dir.dash;
  input.p1Overdrive = state.p1.overdrive >= 100;

  if (state.mode === 'DUEL_2P' && state.p2) {
    // P2 targets the farthest/alternate Sky Core so both players spread dynamically
    const altCores = state.skyCores.length > 1 ? state.skyCores.slice(1) : state.skyCores;
    const p2Dir = steerTowards(state.p2, altCores, state.shockwaves);
    input.p2Up = p2Dir.up;
    input.p2Down = p2Dir.down;
    input.p2Left = p2Dir.left;
    input.p2Right = p2Dir.right;
    input.p2Dash = p2Dir.dash;
  }

  return input;
}
