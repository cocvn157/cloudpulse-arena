import type { GameMode, LeaderboardEntry, ScoreReceipt } from '../types/game';

export const LEADERBOARD_STORAGE_KEY = 'cloudpulse_arena_leaderboard_v1';

export const BENCHMARK_LEADERBOARD: LeaderboardEntry[] = [
  {
    id: 'bench-blitz-1',
    mode: 'BLITZ_45',
    initials: 'C9X',
    score: 16800,
    p2Score: null,
    grade: 'S+',
    accuracyPct: 86,
    perfectHits: 14,
    avgReactionMs: 0,
    maxCombo: 8,
    seed: 'C9-EXPO-2026',
    receiptId: 'C9-ARENA-9A2F',
    sha256: 'benchmark-c9x-blitz',
    createdAtIso: '2026-06-15T10:00:00.000Z',
    isSeedBenchmark: true,
  },
  {
    id: 'bench-blitz-2',
    mode: 'BLITZ_45',
    initials: 'SKY',
    score: 12450,
    p2Score: null,
    grade: 'S',
    accuracyPct: 74,
    perfectHits: 10,
    avgReactionMs: 0,
    maxCombo: 7,
    seed: 'C9-EXPO-2026',
    receiptId: 'C9-ARENA-4B1C',
    sha256: 'benchmark-sky-blitz',
    createdAtIso: '2026-06-15T10:15:00.000Z',
    isSeedBenchmark: true,
  },
  {
    id: 'bench-aim-1',
    mode: 'AIM_30',
    initials: 'BLU',
    score: 9850,
    p2Score: null,
    grade: 'S+',
    accuracyPct: 94,
    perfectHits: 0,
    avgReactionMs: 312,
    maxCombo: 8,
    seed: 'C9-EXPO-2026',
    receiptId: 'C9-ARENA-7E04',
    sha256: 'benchmark-blu-aim',
    createdAtIso: '2026-06-15T10:30:00.000Z',
    isSeedBenchmark: true,
  },
  {
    id: 'bench-aim-2',
    mode: 'AIM_30',
    initials: 'ARC',
    score: 7400,
    p2Score: null,
    grade: 'S',
    accuracyPct: 88,
    perfectHits: 0,
    avgReactionMs: 388,
    maxCombo: 6,
    seed: 'C9-EXPO-2026',
    receiptId: 'C9-ARENA-2D88',
    sha256: 'benchmark-arc-aim',
    createdAtIso: '2026-06-15T10:45:00.000Z',
    isSeedBenchmark: true,
  },
  {
    id: 'bench-duel-1',
    mode: 'DUEL_2P',
    initials: 'KIO',
    score: 11250,
    p2Score: 9900,
    grade: 'S',
    accuracyPct: 79,
    perfectHits: 9,
    avgReactionMs: 0,
    maxCombo: 7,
    seed: 'C9-EXPO-2026',
    receiptId: 'C9-ARENA-5C91',
    sha256: 'benchmark-kio-duel',
    createdAtIso: '2026-06-15T11:00:00.000Z',
    isSeedBenchmark: true,
  },
];

function getSafeStorage(): Storage | null {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage;
    }
  } catch {
    return null;
  }
  return null;
}

export function sortLeaderboard(entries: LeaderboardEntry[]): LeaderboardEntry[] {
  return [...entries].sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return b.createdAtIso.localeCompare(a.createdAtIso);
  });
}

export function loadLeaderboard(): LeaderboardEntry[] {
  const storage = getSafeStorage();
  if (!storage) {
    return sortLeaderboard(BENCHMARK_LEADERBOARD);
  }
  try {
    const raw = storage.getItem(LEADERBOARD_STORAGE_KEY);
    if (!raw) {
      return sortLeaderboard(BENCHMARK_LEADERBOARD);
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) {
      return sortLeaderboard(BENCHMARK_LEADERBOARD);
    }
    return sortLeaderboard(parsed as LeaderboardEntry[]);
  } catch {
    return sortLeaderboard(BENCHMARK_LEADERBOARD);
  }
}

export function saveLeaderboard(entries: LeaderboardEntry[]): void {
  const storage = getSafeStorage();
  if (!storage) return;
  try {
    storage.setItem(LEADERBOARD_STORAGE_KEY, JSON.stringify(entries));
  } catch {
    // Ignore storage quota errors in kiosk restricted mode
  }
}

export function addLeaderboardEntry(receipt: ScoreReceipt): LeaderboardEntry[] {
  const current = loadLeaderboard();
  const entry: LeaderboardEntry = {
    id: `${receipt.receiptId}-${Date.now()}`,
    mode: receipt.mode,
    initials: receipt.initials,
    score: receipt.score,
    p2Score: receipt.p2Score,
    grade: receipt.grade,
    accuracyPct: receipt.accuracyPct,
    perfectHits: receipt.perfectHits,
    avgReactionMs: receipt.avgReactionMs,
    maxCombo: receipt.maxCombo,
    seed: receipt.seed,
    receiptId: receipt.receiptId,
    sha256: receipt.sha256,
    createdAtIso: receipt.issuedAtIso,
    isSeedBenchmark: false,
  };
  const updated = sortLeaderboard([entry, ...current]).slice(0, 60);
  saveLeaderboard(updated);
  return updated;
}

export function resetLeaderboard(): LeaderboardEntry[] {
  const benchmarks = sortLeaderboard(BENCHMARK_LEADERBOARD);
  saveLeaderboard(benchmarks);
  return benchmarks;
}

export function getLeaderboardByMode(
  entries: LeaderboardEntry[],
  mode: GameMode | 'ALL',
): LeaderboardEntry[] {
  const filtered = mode === 'ALL' ? entries : entries.filter((e) => e.mode === mode);
  return sortLeaderboard(filtered);
}

function escapeCsvCell(value: string | number | null): string {
  const text = value === null ? '' : String(value);
  if (/[",\n]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
}

export function exportLeaderboardCsv(entries: LeaderboardEntry[]): string {
  const headers = [
    'Rank',
    'Mode',
    'Initials',
    'Score',
    'P2_Score',
    'Grade',
    'Accuracy_Pct',
    'Perfect_Hits',
    'Avg_Reaction_Ms',
    'Max_Combo',
    'Booth_Seed',
    'Receipt_ID',
    'SHA256',
    'Issued_At_ISO',
  ];

  const rows = sortLeaderboard(entries).map((entry, idx) =>
    [
      idx + 1,
      entry.mode,
      entry.initials,
      entry.score,
      entry.p2Score,
      entry.grade,
      entry.accuracyPct,
      entry.perfectHits,
      entry.avgReactionMs,
      entry.maxCombo,
      entry.seed,
      entry.receiptId,
      entry.sha256,
      entry.createdAtIso,
    ]
      .map(escapeCsvCell)
      .join(','),
  );

  return [headers.join(','), ...rows].join('\n');
}
