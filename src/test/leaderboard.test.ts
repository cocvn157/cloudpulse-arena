import { beforeEach, describe, expect, it } from 'vitest';
import {
  addLeaderboardEntry,
  BENCHMARK_LEADERBOARD,
  exportLeaderboardCsv,
  getLeaderboardByMode,
  LEADERBOARD_STORAGE_KEY,
  loadLeaderboard,
  resetLeaderboard,
} from '../engine/leaderboard';
import { createBoothReceipt } from '../engine/integrity';
import { createInitialState } from '../engine/simulation';
import { SoundEngine } from '../engine/audio';

describe('Leaderboard Persistence, CSV Export & Audio Engine', () => {
  beforeEach(() => {
    window.localStorage.removeItem(LEADERBOARD_STORAGE_KEY);
  });

  it('loads seeded pro-staff benchmarks when storage is empty', () => {
    const entries = loadLeaderboard();
    expect(entries.length).toBe(BENCHMARK_LEADERBOARD.length);
    expect(entries[0].score).toBeGreaterThanOrEqual(entries[1].score);
  });

  it('persists new entries and sorts descending by score', () => {
    const base = createInitialState('BLITZ_45', 'C9-EXPO-2026', 'FINISHED');
    const highState = {
      ...base,
      p1: { ...base.p1, score: 25000, perfectHits: 18, hits: 20, maxCombo: 8 },
    };
    const receipt = createBoothReceipt(highState, 'MVP', '2026-06-16T09:00:00.000Z');
    const updated = addLeaderboardEntry(receipt);

    expect(updated[0].initials).toBe('MVP');
    expect(updated[0].score).toBe(25000);
    expect(loadLeaderboard()[0].initials).toBe('MVP');
  });

  it('resets leaderboard back to seeded benchmarks', () => {
    const base = createInitialState('AIM_30', 'C9-EXPO-2026', 'FINISHED');
    const receipt = createBoothReceipt(
      { ...base, p1: { ...base.p1, score: 19999 } },
      'TMP',
      '2026-06-16T09:00:00.000Z',
    );
    addLeaderboardEntry(receipt);
    const reset = resetLeaderboard();
    expect(reset.length).toBe(BENCHMARK_LEADERBOARD.length);
    expect(reset.some((e) => e.initials === 'TMP')).toBe(false);
  });

  it('filters leaderboard entries accurately by mode', () => {
    const entries = loadLeaderboard();
    expect(getLeaderboardByMode(entries, 'BLITZ_45').every((e) => e.mode === 'BLITZ_45')).toBe(true);
    expect(getLeaderboardByMode(entries, 'AIM_30').every((e) => e.mode === 'AIM_30')).toBe(true);
    expect(getLeaderboardByMode(entries, 'DUEL_2P').every((e) => e.mode === 'DUEL_2P')).toBe(true);
    expect(getLeaderboardByMode(entries, 'ALL').length).toBe(entries.length);
  });

  it('exports RFC-4180 CSV with staff headers and seed/receipt columns', () => {
    const entries = loadLeaderboard();
    const csv = exportLeaderboardCsv(entries);
    const lines = csv.split('\n');
    expect(lines[0]).toContain('Rank,Mode,Initials,Score,P2_Score,Grade');
    expect(lines[0]).toContain('Booth_Seed,Receipt_ID,SHA256');
    expect(lines.length).toBe(entries.length + 1);
  });

  it('handles SoundEngine safely in headless jsdom without AudioContext', () => {
    const audio = new SoundEngine();
    expect(audio.isMuted()).toBe(false);
    audio.setMuted(true);
    expect(audio.isMuted()).toBe(true);
    audio.setMuted(false);
    expect(() => {
      audio.playIntercept(4, true);
      audio.playDash();
      audio.playOverdrive();
      audio.playShieldHit();
      audio.playAimHit(3);
      audio.playAimMiss();
      audio.playMatchEnd();
    }).not.toThrow();
  });
});
