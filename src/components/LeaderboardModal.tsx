import React, { useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, Download, RotateCcw, ShieldCheck, X } from 'lucide-react';
import type { GameMode, LeaderboardEntry, ScoreReceipt } from '../types/game';
import { exportLeaderboardCsv, getLeaderboardByMode } from '../engine/leaderboard';
import { buildCanonicalReceiptPayload, sha256Hex, verifyBoothReceipt } from '../engine/integrity';

interface LeaderboardModalProps {
  entries: LeaderboardEntry[];
  activeModeFilter: GameMode | 'ALL';
  onChangeModeFilter: (filter: GameMode | 'ALL') => void;
  initialReceipt: ScoreReceipt | null;
  onResetBenchmarks: () => void;
  onClose: () => void;
}

const MODE_LABELS: Record<GameMode, string> = {
  BLITZ_45: 'Blitz 45s',
  AIM_30: 'Aim 30s',
  DUEL_2P: 'Duel 2P',
};

const SAMPLE_PAYLOAD = buildCanonicalReceiptPayload({
  receiptId: 'C9-ARENA-8D42',
  mode: 'BLITZ_45',
  seed: 'C9-EXPO-2026',
  initials: 'C9X',
  score: 12450,
  p2Score: null,
  grade: 'S',
  accuracyPct: 75,
  perfectHits: 9,
  avgReactionMs: 0,
  maxCombo: 7,
  issuedAtIso: '2026-06-15T12:00:00.000Z',
});

const SAMPLE_RECEIPT: ScoreReceipt = {
  receiptId: 'C9-ARENA-8D42',
  mode: 'BLITZ_45',
  seed: 'C9-EXPO-2026',
  initials: 'C9X',
  score: 12450,
  p2Score: null,
  grade: 'S',
  accuracyPct: 75,
  perfectHits: 9,
  avgReactionMs: 0,
  maxCombo: 7,
  issuedAtIso: '2026-06-15T12:00:00.000Z',
  canonicalPayload: SAMPLE_PAYLOAD,
  sha256: sha256Hex(SAMPLE_PAYLOAD),
};

export const LeaderboardModal: React.FC<LeaderboardModalProps> = ({
  entries,
  activeModeFilter,
  onChangeModeFilter,
  initialReceipt,
  onResetBenchmarks,
  onClose,
}) => {
  const [receiptText, setReceiptText] = useState<string>(() =>
    initialReceipt ? JSON.stringify(initialReceipt, null, 2) : JSON.stringify(SAMPLE_RECEIPT, null, 2),
  );
  const [expectedSha, setExpectedSha] = useState<string>(initialReceipt?.sha256 ?? '');
  const [verifyResult, setVerifyResult] = useState(() =>
    initialReceipt ? verifyBoothReceipt(JSON.stringify(initialReceipt), initialReceipt.sha256) : null,
  );
  const [csvExportNote, setCsvExportNote] = useState<string | null>(null);

  useEffect(() => {
    if (initialReceipt) {
      const json = JSON.stringify(initialReceipt, null, 2);
      setReceiptText(json);
      setExpectedSha(initialReceipt.sha256);
      setVerifyResult(verifyBoothReceipt(json, initialReceipt.sha256));
    }
  }, [initialReceipt]);

  const filteredEntries = getLeaderboardByMode(entries, activeModeFilter);

  const handleExportCsv = (): void => {
    const csv = exportLeaderboardCsv(filteredEntries);
    try {
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `cloudpulse-leaderboard-${activeModeFilter.toLowerCase()}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } catch {
      // Headless/jsdom safe fallback
    }
    setCsvExportNote(`Exported ${filteredEntries.length} rows to CSV`);
  };

  const handleVerify = (): void => {
    setVerifyResult(verifyBoothReceipt(receiptText, expectedSha || undefined));
  };

  const handleSimulateTamper = (): void => {
    try {
      const parsed = JSON.parse(receiptText) as Record<string, unknown>;
      const origScore = typeof parsed.score === 'number' ? parsed.score : 1000;
      const tampered = { ...parsed, score: origScore + 5000 };
      const tamperedJson = JSON.stringify(tampered, null, 2);
      setReceiptText(tamperedJson);
      setVerifyResult(verifyBoothReceipt(tamperedJson, expectedSha || undefined));
    } catch {
      const broken = `${receiptText}\n{"tampered":true}`;
      setReceiptText(broken);
      setVerifyResult(verifyBoothReceipt(broken));
    }
  };

  return (
    <section className="leaderboard-panel" aria-label="Leaderboard and Staff Receipt Verifier">
      <div className="panel-section">
        <div className="panel-header">
          <div>
            <h2 className="panel-title">Expo Leaderboard</h2>
            <span className="brand-subtitle">Deterministic booth rankings &amp; staff CSV export</span>
          </div>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            <button type="button" className="action-btn" onClick={handleExportCsv}>
              <Download size={15} strokeWidth={1.75} />
              <span>Export Staff CSV</span>
            </button>
            <button type="button" className="action-btn" onClick={onResetBenchmarks}>
              <RotateCcw size={15} strokeWidth={1.75} />
              <span>Reset</span>
            </button>
            <button type="button" className="action-btn" onClick={onClose}>
              <X size={15} strokeWidth={1.75} />
              <span>Back to Arena</span>
            </button>
          </div>
        </div>

        <div className="mode-tabs" role="tablist" aria-label="Leaderboard Mode Filter">
          {(['ALL', 'BLITZ_45', 'AIM_30', 'DUEL_2P'] as const).map((filter) => (
            <button
              key={filter}
              type="button"
              role="tab"
              aria-selected={activeModeFilter === filter}
              className={`mode-tab${activeModeFilter === filter ? ' is-active' : ''}`}
              onClick={() => onChangeModeFilter(filter)}
            >
              {filter === 'ALL' ? 'All Modes' : MODE_LABELS[filter]}
            </button>
          ))}
        </div>

        {csvExportNote && <div className="brand-subtitle">{csvExportNote}</div>}

        <div className="table-wrap">
          <table className="lb-table">
            <thead>
              <tr>
                <th>#</th>
                <th>Tag</th>
                <th>Mode</th>
                <th>Score</th>
                <th>Rank</th>
                <th>Telemetry</th>
                <th>Seed</th>
                <th>Receipt</th>
              </tr>
            </thead>
            <tbody>
              {filteredEntries.map((entry, index) => (
                <tr key={entry.id}>
                  <td className="tabular">{index + 1}</td>
                  <td className="mono">{entry.initials}</td>
                  <td>{MODE_LABELS[entry.mode]}</td>
                  <td className="tabular">{entry.score.toLocaleString()}</td>
                  <td className="tabular">{entry.grade}</td>
                  <td className="tabular">
                    {entry.mode === 'AIM_30'
                      ? `${entry.accuracyPct}% · ${entry.avgReactionMs}ms`
                      : entry.mode === 'DUEL_2P'
                        ? `P2 ${entry.p2Score?.toLocaleString() ?? 0}`
                        : `${entry.perfectHits} perf · ${entry.maxCombo}x`}
                  </td>
                  <td className="mono">{entry.seed}</td>
                  <td className="mono">{entry.receiptId}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="panel-section">
        <div className="panel-header">
          <div>
            <h2 className="panel-title">Staff Receipt Verifier</h2>
            <span className="brand-subtitle">FIPS 180-4 SHA-256 offline booth tamper check</span>
          </div>
        </div>

        <label htmlFor="receipt-json-input" className="hud-label">
          Booth Score Receipt JSON
        </label>
        <textarea
          id="receipt-json-input"
          className="verifier-textarea"
          value={receiptText}
          onChange={(e) => setReceiptText(e.target.value)}
        />

        <label htmlFor="expected-sha-input" className="hud-label">
          Expected SHA-256 (optional)
        </label>
        <input
          id="expected-sha-input"
          className="verifier-input"
          placeholder="64-hex SHA-256 digest"
          value={expectedSha}
          onChange={(e) => setExpectedSha(e.target.value)}
        />

        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          <button type="button" className="action-btn primary" onClick={handleVerify}>
            <ShieldCheck size={15} strokeWidth={1.75} />
            <span>Verify Receipt</span>
          </button>
          <button type="button" className="action-btn" onClick={handleSimulateTamper}>
            <AlertTriangle size={15} strokeWidth={1.75} />
            <span>Simulate Tamper</span>
          </button>
        </div>

        {verifyResult && (
          <div
            className={`verify-banner ${verifyResult.valid ? 'is-valid' : 'is-invalid'}`}
            role="status"
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontWeight: 600 }}>
              {verifyResult.valid ? (
                <CheckCircle2 size={16} strokeWidth={1.75} />
              ) : (
                <AlertTriangle size={16} strokeWidth={1.75} />
              )}
              <span>{verifyResult.valid ? 'VERIFIED' : 'INVALID RECEIPT'}</span>
            </div>
            <div>{verifyResult.reason}</div>
            {verifyResult.computedSha256 && (
              <div className="mono">SHA-256: {verifyResult.computedSha256.slice(0, 32)}...</div>
            )}
          </div>
        )}
      </div>
    </section>
  );
};
