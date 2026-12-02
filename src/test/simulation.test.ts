import { describe, expect, it } from 'vitest';
import {
  ARENA_HEIGHT,
  ARENA_WIDTH,
  computeAttractInput,
  computeRunGrade,
  createEmptyInput,
  createInitialState,
  GOLDEN_RING_MAX,
  GOLDEN_RING_MIN,
  handleAimClick,
  OVERDRIVE_SLOWMO_FACTOR,
  stepSimulation,
  triggerAutoAimHit,
} from '../engine/simulation';

describe('Pure-TypeScript Deterministic Simulation', () => {
  it('initializes correct durations and entities for all three modes', () => {
    const blitz = createInitialState('BLITZ_45', 'C9-EXPO-2026', 'PLAYING');
    expect(blitz.durationSec).toBe(45);
    expect(blitz.p2).toBeNull();
    expect(blitz.skyCores.length).toBe(2);

    const aim = createInitialState('AIM_30', 'C9-EXPO-2026', 'PLAYING');
    expect(aim.durationSec).toBe(30);
    expect(aim.aimTargets.length).toBe(2);

    const duel = createInitialState('DUEL_2P', 'C9-EXPO-2026', 'PLAYING');
    expect(duel.durationSec).toBe(45);
    expect(duel.p2).not.toBeNull();
    expect(duel.skyCores.length).toBe(3);
  });

  it('replays identical states given identical mode, seed, and input stream', () => {
    let a = createInitialState('BLITZ_45', 'C9-SEED-77', 'PLAYING');
    let b = createInitialState('BLITZ_45', 'C9-SEED-77', 'PLAYING');
    const inp = { ...createEmptyInput(), p1Right: true, p1Up: true };

    for (let i = 0; i < 120; i += 1) {
      const stepInp = i === 15 ? { ...inp, p1Dash: true } : inp;
      a = stepSimulation(a, stepInp, 1 / 60);
      b = stepSimulation(b, stepInp, 1 / 60);
    }

    expect(a).toEqual(b);
  });

  it('moves Pulse Striker with keyboard input and clamps within arena bounds', () => {
    let state = createInitialState('BLITZ_45', 'C9-EXPO-2026', 'PLAYING');
    const startX = state.p1.x;
    const inp = { ...createEmptyInput(), p1Right: true };

    for (let i = 0; i < 180; i += 1) {
      state = stepSimulation(state, inp, 1 / 60);
    }

    expect(state.p1.x).toBeGreaterThan(startX);
    expect(state.p1.x).toBeLessThanOrEqual(ARENA_WIDTH - state.p1.radius - 8);

    const upLeft = { ...createEmptyInput(), p1Left: true, p1Up: true };
    for (let i = 0; i < 300; i += 1) {
      state = stepSimulation(state, upLeft, 1 / 60);
    }
    expect(state.p1.x).toBeGreaterThanOrEqual(state.p1.radius + 8);
    expect(state.p1.y).toBeGreaterThanOrEqual(state.p1.radius + 8);
  });

  it('supports smooth pointer target following in Blitz mode', () => {
    let state = createInitialState('BLITZ_45', 'C9-EXPO-2026', 'PLAYING');
    const targetX = ARENA_WIDTH - 100;
    const targetY = ARENA_HEIGHT - 100;
    const inp = {
      ...createEmptyInput(),
      p1PointerX: targetX,
      p1PointerY: targetY,
      p1PointerActive: true,
    };

    for (let i = 0; i < 60; i += 1) {
      state = stepSimulation(state, inp, 1 / 60);
    }

    expect(state.p1.x).toBeGreaterThan(ARENA_WIDTH * 0.5);
    expect(state.p1.y).toBeGreaterThan(ARENA_HEIGHT * 0.5);
  });

  it('awards PERFECT +300 in golden ring window and GOOD +150 outside it', () => {
    const base = createInitialState('BLITZ_45', 'C9-EXPO-2026', 'PLAYING');
    const goldenMid = (GOLDEN_RING_MIN + GOLDEN_RING_MAX) / 2;

    const perfectState = {
      ...base,
      skyCores: [
        {
          id: 99,
          x: base.p1.x,
          y: base.p1.y,
          radius: 15,
          ringProgress: goldenMid,
          ringSpeed: 0.35,
          age: 0.5,
          maxAge: 3.1,
        },
      ],
    };
    const afterPerfect = stepSimulation(perfectState, createEmptyInput(), 1 / 60);
    expect(afterPerfect.p1.score).toBe(300);
    expect(afterPerfect.p1.perfectHits).toBe(1);
    expect(afterPerfect.p1.combo).toBe(2);
    expect(afterPerfect.p1.overdrive).toBe(18);

    const goodState = {
      ...base,
      skyCores: [
        {
          id: 100,
          x: base.p1.x,
          y: base.p1.y,
          radius: 15,
          ringProgress: 0.95,
          ringSpeed: 0.35,
          age: 0.1,
          maxAge: 3.1,
        },
      ],
    };
    const afterGood = stepSimulation(goodState, createEmptyInput(), 1 / 60);
    expect(afterGood.p1.score).toBe(150);
    expect(afterGood.p1.goodHits).toBe(1);
    expect(afterGood.p1.combo).toBe(2);
  });

  it('caps combo multiplier at 8x and Overdrive charge at 100%', () => {
    let state = createInitialState('BLITZ_45', 'C9-EXPO-2026', 'PLAYING');
    state = {
      ...state,
      p1: { ...state.p1, combo: 8, maxCombo: 8, overdrive: 95 },
      skyCores: [
        {
          id: 201,
          x: state.p1.x,
          y: state.p1.y,
          radius: 15,
          ringProgress: 0.5,
          ringSpeed: 0.3,
          age: 0.5,
          maxAge: 3.1,
        },
      ],
    };

    const next = stepSimulation(state, createEmptyInput(), 1 / 60);
    expect(next.p1.score).toBe(2400); // 300 * 8
    expect(next.p1.combo).toBe(8);
    expect(next.p1.overdrive).toBe(100);
  });

  it('grants Phase Dash invulnerability against active EMP Shockwaves', () => {
    const base = createInitialState('BLITZ_45', 'C9-EXPO-2026', 'PLAYING');
    const waveAtPlayer = {
      id: 301,
      x: base.p1.x + 60,
      y: base.p1.y,
      currentRadius: 60,
      maxRadius: 260,
      warningTimer: 0,
      active: true,
      speed: 180,
      hitPlayerIds: [] as Array<'P1' | 'P2'>,
    };

    const withWave = {
      ...base,
      p1: { ...base.p1, combo: 5, shield: 3 },
      skyCores: [],
      shockwaves: [waveAtPlayer],
    };

    const dashed = stepSimulation(
      withWave,
      { ...createEmptyInput(), p1Dash: true },
      1 / 60,
    );
    expect(dashed.p1.dashTimer).toBeGreaterThan(0);
    expect(dashed.p1.dashCooldown).toBeGreaterThan(0);
    expect(dashed.p1.shield).toBe(3);
    expect(dashed.p1.combo).toBe(5);
    expect(dashed.p1.afterimages.length).toBeGreaterThan(0);
  });

  it('resets combo and reduces shield integrity when hit by an EMP Shockwave without dashing', () => {
    const base = createInitialState('BLITZ_45', 'C9-EXPO-2026', 'PLAYING');
    const hitState = {
      ...base,
      p1: { ...base.p1, combo: 6, shield: 2, score: 500 },
      skyCores: [],
      shockwaves: [
        {
          id: 302,
          x: base.p1.x + 40,
          y: base.p1.y,
          currentRadius: 40,
          maxRadius: 240,
          warningTimer: 0,
          active: true,
          speed: 180,
          hitPlayerIds: [] as Array<'P1' | 'P2'>,
        },
      ],
    };

    const afterHit = stepSimulation(hitState, createEmptyInput(), 1 / 60);
    expect(afterHit.p1.shield).toBe(1);
    expect(afterHit.p1.combo).toBe(1);
    expect(afterHit.lastEvent).toBe('SHIELD_HIT');
  });

  it('deducts 150 score clamped to zero when EMP Shockwave hits at 0 shield', () => {
    const base = createInitialState('BLITZ_45', 'C9-EXPO-2026', 'PLAYING');
    const zeroShieldState = {
      ...base,
      p1: { ...base.p1, shield: 0, score: 100 },
      skyCores: [],
      shockwaves: [
        {
          id: 303,
          x: base.p1.x + 40,
          y: base.p1.y,
          currentRadius: 40,
          maxRadius: 240,
          warningTimer: 0,
          active: true,
          speed: 180,
          hitPlayerIds: [] as Array<'P1' | 'P2'>,
        },
      ],
    };

    const afterHit = stepSimulation(zeroShieldState, createEmptyInput(), 1 / 60);
    expect(afterHit.p1.shield).toBe(0);
    expect(afterHit.p1.score).toBe(0);
  });

  it('activates Sky Overdrive at 100% charge with 0.55x wave slow-mo and 2x scoring', () => {
    const base = createInitialState('BLITZ_45', 'C9-EXPO-2026', 'PLAYING');
    const readyState = {
      ...base,
      p1: { ...base.p1, overdrive: 100, combo: 1 },
      skyCores: [
        {
          id: 401,
          x: base.p1.x,
          y: base.p1.y,
          radius: 15,
          ringProgress: 0.5,
          ringSpeed: 0.3,
          age: 0.2,
          maxAge: 3.1,
        },
      ],
      shockwaves: [
        {
          id: 402,
          x: 100,
          y: 100,
          currentRadius: 20,
          maxRadius: 280,
          warningTimer: 0,
          active: true,
          speed: 200,
          hitPlayerIds: [] as Array<'P1' | 'P2'>,
        },
      ],
    };

    const afterOverdrive = stepSimulation(
      readyState,
      { ...createEmptyInput(), p1Overdrive: true },
      0.1,
    );

    expect(afterOverdrive.p1.overdrive).toBe(0);
    expect(afterOverdrive.p1.overdriveTimer).toBeCloseTo(4.9, 2);
    expect(afterOverdrive.p1.score).toBe(600); // 300 * 1 * 2x overdrive
    expect(afterOverdrive.shockwaves[0].currentRadius).toBeCloseTo(
      20 + 200 * OVERDRIVE_SLOWMO_FACTOR * 0.1,
      2,
    );
  });

  it('tracks Aim Trials hits, reaction latency, streak, and accuracy%', () => {
    let state = createInitialState('AIM_30', 'C9-AIM-1', 'PLAYING');
    state = stepSimulation(state, createEmptyInput(), 0.25);
    const target = state.aimTargets[0];

    const hitState = handleAimClick(state, target.x, target.y);
    expect(hitState.aimStats.hits).toBe(1);
    expect(hitState.aimStats.clicks).toBe(1);
    expect(hitState.aimStats.streak).toBe(1);
    expect(hitState.aimStats.accuracyPct).toBe(100);
    expect(hitState.aimStats.avgReactionMs).toBeGreaterThanOrEqual(45);
    expect(hitState.p1.score).toBeGreaterThan(150);

    const missState = handleAimClick(hitState, 1, 1);
    expect(missState.aimStats.misses).toBe(1);
    expect(missState.aimStats.clicks).toBe(2);
    expect(missState.aimStats.streak).toBe(0);
    expect(missState.aimStats.accuracyPct).toBe(50);
  });

  it('supports accessible triggerAutoAimHit in Aim Trials', () => {
    const state = createInitialState('AIM_30', 'C9-AIM-2', 'PLAYING');
    const hit = triggerAutoAimHit(state);
    expect(hit.aimStats.hits).toBe(1);
    expect(hit.p1.score).toBeGreaterThan(0);
  });

  it('moves both P1 and P2 independently in 2P Booth Duel and resolves winner', () => {
    let duel = createInitialState('DUEL_2P', 'C9-DUEL-9', 'PLAYING');
    const p1StartX = duel.p1.x;
    const p2StartX = duel.p2!.x;

    duel = stepSimulation(
      duel,
      { ...createEmptyInput(), p1Left: true, p2Right: true, p2Dash: true },
      0.1,
    );
    expect(duel.p1.x).toBeLessThan(p1StartX);
    expect(duel.p2!.x).toBeGreaterThan(p2StartX);
    expect(duel.p2!.dashTimer).toBeGreaterThan(0);

    const preFinish = {
      ...duel,
      elapsedSec: 44.95,
      remainingSec: 0.05,
      p1: { ...duel.p1, score: 4200 },
      p2: { ...duel.p2!, score: 5600 },
    };
    const finished = stepSimulation(preFinish, createEmptyInput(), 0.1);
    expect(finished.phase).toBe('FINISHED');
    expect(finished.winner).toBe('P2');
  });

  it('resolves DRAW when P1 and P2 finish 2P Duel with equal scores', () => {
    const duel = createInitialState('DUEL_2P', 'C9-DUEL-TIE', 'PLAYING');
    const preFinish = {
      ...duel,
      elapsedSec: 44.95,
      remainingSec: 0.05,
      p1: { ...duel.p1, score: 3000 },
      p2: { ...duel.p2!, score: 3000 },
    };
    const finished = stepSimulation(preFinish, createEmptyInput(), 0.1);
    expect(finished.phase).toBe('FINISHED');
    expect(finished.winner).toBe('DRAW');
  });

  it('generates valid Attract Mode steering inputs', () => {
    const attract = createInitialState('BLITZ_45', 'C9-EXPO-2026', 'ATTRACT');
    const input = computeAttractInput(attract);
    const hasMovement = input.p1Up || input.p1Down || input.p1Left || input.p1Right;
    expect(typeof hasMovement).toBe('boolean');

    let stepped = attract;
    for (let i = 0; i < 60; i += 1) {
      stepped = stepSimulation(stepped, computeAttractInput(stepped), 1 / 60);
    }
    expect(stepped.phase).toBe('ATTRACT');
  });

  it('computes expected MatchGrades across modes', () => {
    const blitz = createInitialState('BLITZ_45', 'C9', 'FINISHED');
    expect(computeRunGrade({ ...blitz, p1: { ...blitz.p1, score: 17000 } })).toBe('S+');
    expect(computeRunGrade({ ...blitz, p1: { ...blitz.p1, score: 11500 } })).toBe('S');
    expect(computeRunGrade({ ...blitz, p1: { ...blitz.p1, score: 7000 } })).toBe('A');
    expect(computeRunGrade({ ...blitz, p1: { ...blitz.p1, score: 3500 } })).toBe('B');
    expect(computeRunGrade({ ...blitz, p1: { ...blitz.p1, score: 500 } })).toBe('C');

    const aim = createInitialState('AIM_30', 'C9', 'FINISHED');
    expect(
      computeRunGrade({
        ...aim,
        p1: { ...aim.p1, score: 9600 },
        aimStats: { ...aim.aimStats, accuracyPct: 92 },
      }),
    ).toBe('S+');
  });

  it('transitions BLITZ_45 to FINISHED when 45s timer elapses', () => {
    const base = createInitialState('BLITZ_45', 'C9-EXPO-2026', 'PLAYING');
    const nearEnd = { ...base, elapsedSec: 44.95, remainingSec: 0.05 };
    const done = stepSimulation(nearEnd, createEmptyInput(), 0.1);
    expect(done.phase).toBe('FINISHED');
    expect(done.remainingSec).toBe(0);
    expect(done.lastEvent).toBe('MATCH_END');
  });
});
