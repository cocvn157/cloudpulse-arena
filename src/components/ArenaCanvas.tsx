import React, { useEffect, useRef, useState } from 'react';
import { Check, Copy, Play, RotateCcw, ShieldCheck } from 'lucide-react';
import type { GameState, ScoreReceipt } from '../types/game';
import {
  ARENA_HEIGHT,
  ARENA_WIDTH,
  GOLDEN_RING_MAX,
  GOLDEN_RING_MIN,
  computeRunGrade,
} from '../engine/simulation';
import { sanitizeInitials } from '../engine/integrity';

interface ArenaCanvasProps {
  state: GameState;
  latestReceipt: ScoreReceipt | null;
  receiptSaved: boolean;
  onStartRun: () => void;
  onCanvasPointerMove: (x: number, y: number, active: boolean) => void;
  onCanvasClick: (x: number, y: number) => void;
  onCanvasDash: () => void;
  onSaveToLeaderboard: (initials: string) => void;
  onOpenVerifierWithReceipt: (receipt: ScoreReceipt) => void;
}

function drawPlayer(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  facingAngle: number,
  color: string,
  isDashing: boolean,
  hasOverdrive: boolean,
  afterimages: Array<{ x: number; y: number; alpha: number }>,
  label: string,
): void {
  for (const ghost of afterimages) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, ghost.alpha * 0.55));
    ctx.beginPath();
    ctx.arc(ghost.x, ghost.y, radius * 0.85, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
    ctx.restore();
  }

  ctx.save();
  ctx.translate(x, y);

  if (hasOverdrive) {
    ctx.beginPath();
    ctx.arc(0, 0, radius + 9, 0, Math.PI * 2);
    ctx.strokeStyle = '#E5B85B';
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  if (isDashing) {
    ctx.beginPath();
    ctx.arc(0, 0, radius + 6, 0, Math.PI * 2);
    ctx.strokeStyle = '#F1F5F9';
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  ctx.rotate(facingAngle);
  ctx.beginPath();
  ctx.moveTo(radius + 4, 0);
  ctx.lineTo(-radius * 0.85, -radius * 0.78);
  ctx.lineTo(-radius * 0.42, 0);
  ctx.lineTo(-radius * 0.85, radius * 0.78);
  ctx.closePath();
  ctx.fillStyle = isDashing ? '#F1F5F9' : color;
  ctx.fill();
  ctx.strokeStyle = '#080D16';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();

  ctx.save();
  ctx.font = '600 11px JetBrains Mono, monospace';
  ctx.fillStyle = '#94A3B8';
  ctx.textAlign = 'center';
  ctx.fillText(label, x, y + radius + 16);
  ctx.restore();
}

function renderArena(ctx: CanvasRenderingContext2D, state: GameState): void {
  ctx.clearRect(0, 0, ARENA_WIDTH, ARENA_HEIGHT);

  // Matte carbon arena floor
  ctx.fillStyle = '#0B121E';
  ctx.fillRect(0, 0, ARENA_WIDTH, ARENA_HEIGHT);

  // Subtle tactical grid
  ctx.strokeStyle = '#142033';
  ctx.lineWidth = 1;
  const gridStep = 43;
  for (let gx = gridStep; gx < ARENA_WIDTH; gx += gridStep) {
    ctx.beginPath();
    ctx.moveTo(gx, 0);
    ctx.lineTo(gx, ARENA_HEIGHT);
    ctx.stroke();
  }
  for (let gy = gridStep; gy < ARENA_HEIGHT; gy += gridStep) {
    ctx.beginPath();
    ctx.moveTo(0, gy);
    ctx.lineTo(ARENA_WIDTH, gy);
    ctx.stroke();
  }

  // Center tactical ring
  ctx.beginPath();
  ctx.arc(ARENA_WIDTH / 2, ARENA_HEIGHT / 2, 88, 0, Math.PI * 2);
  ctx.strokeStyle = state.p1.overdriveTimer > 0 ? '#E5B85B' : '#1E2D44';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Overdrive perimeter indicator
  if (state.p1.overdriveTimer > 0) {
    ctx.strokeStyle = '#E5B85B';
    ctx.lineWidth = 3;
    ctx.strokeRect(4, 4, ARENA_WIDTH - 8, ARENA_HEIGHT - 8);
  }

  // Render Sky Cores
  for (const core of state.skyCores) {
    const outerRadius = core.radius + core.ringProgress * 34;
    const inGolden =
      core.ringProgress >= GOLDEN_RING_MIN && core.ringProgress <= GOLDEN_RING_MAX;

    // Golden timing guide band
    ctx.beginPath();
    ctx.arc(core.x, core.y, core.radius + GOLDEN_RING_MIN * 34, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(229, 184, 91, 0.25)';
    ctx.lineWidth = 1;
    ctx.stroke();

    // Shrinking ring
    ctx.beginPath();
    ctx.arc(core.x, core.y, outerRadius, 0, Math.PI * 2);
    ctx.strokeStyle = inGolden ? '#E5B85B' : '#00AEEF';
    ctx.lineWidth = inGolden ? 2.5 : 1.75;
    ctx.stroke();

    // Core diamond
    ctx.save();
    ctx.translate(core.x, core.y);
    ctx.beginPath();
    ctx.moveTo(0, -core.radius);
    ctx.lineTo(core.radius, 0);
    ctx.lineTo(0, core.radius);
    ctx.lineTo(-core.radius, 0);
    ctx.closePath();
    ctx.fillStyle = inGolden ? '#E5B85B' : '#00AEEF';
    ctx.fill();
    ctx.fillStyle = '#080D16';
    ctx.beginPath();
    ctx.arc(0, 0, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Render EMP Shockwaves
  for (const wave of state.shockwaves) {
    ctx.save();
    if (!wave.active) {
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.arc(wave.x, wave.y, 26, 0, Math.PI * 2);
      ctx.strokeStyle = '#E05263';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(wave.x, wave.y, 4, 0, Math.PI * 2);
      ctx.fillStyle = '#E05263';
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.arc(wave.x, wave.y, wave.currentRadius, 0, Math.PI * 2);
      ctx.strokeStyle = '#E05263';
      ctx.lineWidth = 4;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(wave.x, wave.y, Math.max(4, wave.currentRadius - 6), 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(224, 82, 99, 0.35)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
    ctx.restore();
  }

  // Render Aim Prism Targets
  for (const target of state.aimTargets) {
    ctx.save();
    ctx.translate(target.x, target.y);

    // Outer reticle
    ctx.beginPath();
    ctx.arc(0, 0, target.radius, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(0, 174, 239, 0.16)';
    ctx.fill();
    ctx.strokeStyle = '#00AEEF';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Inner precision diamond
    const inner = Math.max(5, target.radius * 0.42);
    ctx.beginPath();
    ctx.moveTo(0, -inner);
    ctx.lineTo(inner, 0);
    ctx.lineTo(0, inner);
    ctx.lineTo(-inner, 0);
    ctx.closePath();
    ctx.fillStyle = '#E5B85B';
    ctx.fill();

    // Crosshairs
    ctx.strokeStyle = '#F1F5F9';
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.moveTo(-target.radius - 5, 0);
    ctx.lineTo(-target.radius + 4, 0);
    ctx.moveTo(target.radius - 4, 0);
    ctx.lineTo(target.radius + 5, 0);
    ctx.moveTo(0, -target.radius - 5);
    ctx.lineTo(0, -target.radius + 4);
    ctx.moveTo(0, target.radius - 4);
    ctx.lineTo(0, target.radius + 5);
    ctx.stroke();
    ctx.restore();
  }

  // Render Players (when not in AIM_30)
  if (state.mode !== 'AIM_30') {
    drawPlayer(
      ctx,
      state.p1.x,
      state.p1.y,
      state.p1.radius,
      state.p1.facingAngle,
      '#00AEEF',
      state.p1.dashTimer > 0,
      state.p1.overdriveTimer > 0,
      state.p1.afterimages,
      'P1',
    );
    if (state.p2) {
      drawPlayer(
        ctx,
        state.p2.x,
        state.p2.y,
        state.p2.radius,
        state.p2.facingAngle,
        '#E5B85B',
        state.p2.dashTimer > 0,
        state.p2.overdriveTimer > 0,
        state.p2.afterimages,
        'P2',
      );
    }
  }

  // Render Bursts
  for (const burst of state.bursts) {
    const t = burst.age / burst.maxAge;
    ctx.save();
    ctx.globalAlpha = Math.max(0, 1 - t);
    ctx.beginPath();
    ctx.arc(burst.x, burst.y, 12 + t * 28, 0, Math.PI * 2);
    ctx.strokeStyle = burst.color;
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.font = '600 12px JetBrains Mono, monospace';
    ctx.fillStyle = burst.color;
    ctx.textAlign = 'center';
    ctx.fillText(burst.label, burst.x, burst.y - 16 - t * 14);
    ctx.restore();
  }
}

export const ArenaCanvas: React.FC<ArenaCanvasProps> = ({
  state,
  latestReceipt,
  receiptSaved,
  onStartRun,
  onCanvasPointerMove,
  onCanvasClick,
  onCanvasDash,
  onSaveToLeaderboard,
  onOpenVerifierWithReceipt,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [initials, setInitials] = useState('C9P');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let ctx: CanvasRenderingContext2D | null = null;
    try {
      ctx = canvas.getContext('2d');
    } catch {
      ctx = null;
    }
    if (!ctx) return;
    const dpr = typeof window !== 'undefined' ? Math.min(2, window.devicePixelRatio || 1) : 1;
    const targetW = Math.round(ARENA_WIDTH * dpr);
    const targetH = Math.round(ARENA_HEIGHT * dpr);
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    renderArena(ctx, state);
  }, [state]);

  const mapPointerToArena = (e: React.MouseEvent<HTMLCanvasElement>): { x: number; y: number } => {
    const rect = e.currentTarget.getBoundingClientRect();
    const scaleX = rect.width > 0 ? ARENA_WIDTH / rect.width : 1;
    const scaleY = rect.height > 0 ? ARENA_HEIGHT / rect.height : 1;
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  };

  const handleCopyReceipt = async (): Promise<void> => {
    if (!latestReceipt) return;
    const payload = JSON.stringify(latestReceipt, null, 2);
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(payload);
      }
    } catch {
      // Ignore clipboard failures in restricted contexts
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  };

  const grade = computeRunGrade(state);

  return (
    <div className="arena-stage">
      <canvas
        ref={canvasRef}
        className="arena-canvas"
        width={ARENA_WIDTH}
        height={ARENA_HEIGHT}
        aria-label="CloudPulse Arena Playfield"
        onMouseMove={(e) => {
          if (state.phase === 'PLAYING' && state.mode === 'BLITZ_45') {
            const pt = mapPointerToArena(e);
            onCanvasPointerMove(pt.x, pt.y, true);
          }
        }}
        onMouseLeave={() => {
          onCanvasPointerMove(0, 0, false);
        }}
        onMouseDown={(e) => {
          if (state.phase !== 'PLAYING') return;
          if (e.button === 2) {
            onCanvasDash();
            return;
          }
          const pt = mapPointerToArena(e);
          onCanvasClick(pt.x, pt.y);
        }}
        onContextMenu={(e) => e.preventDefault()}
      />

      {state.phase === 'ATTRACT' && (
        <div className="stage-overlay" role="dialog" aria-label="Booth Run Ready">
          <div className="overlay-card">
            <div className="overlay-header">
              <div>
                <h2 className="overlay-title">
                  {state.mode === 'BLITZ_45' && '45s Booth Blitz'}
                  {state.mode === 'AIM_30' && '30s Aim Trials'}
                  {state.mode === 'DUEL_2P' && '2-Player Booth Duel'}
                </h2>
                <p className="overlay-desc">
                  {state.mode === 'BLITZ_45' &&
                    'Intercept Sky Cores inside the golden timing ring, phase-dash through EMP Shockwaves, and ignite 2x Overdrive.'}
                  {state.mode === 'AIM_30' &&
                    'Track moving Prism Targets across the grid. Score faster reaction latency and unbroken click streaks.'}
                  {state.mode === 'DUEL_2P' &&
                    'Head-to-head same-keyboard arena duel. Race for shared Sky Cores over 45 seconds.'}
                </p>
              </div>
              <span className="status-tag mono">Seed {state.seed}</span>
            </div>

            <div className="keybind-list">
              {state.mode === 'BLITZ_45' && (
                <>
                  <span className="keybind-item">
                    <span className="keycap">WASD / Mouse</span> Move
                  </span>
                  <span className="keybind-item">
                    <span className="keycap">Space / R-Click</span> Phase Dash
                  </span>
                  <span className="keybind-item">
                    <span className="keycap">Shift / E</span> Overdrive
                  </span>
                </>
              )}
              {state.mode === 'AIM_30' && (
                <>
                  <span className="keybind-item">
                    <span className="keycap">Left Click</span> Intercept Prism Target
                  </span>
                  <span className="keybind-item">
                    <span className="keycap">Auto-Hit</span> Accessible Kiosk Trigger
                  </span>
                </>
              )}
              {state.mode === 'DUEL_2P' && (
                <>
                  <span className="keybind-item">
                    <span className="keycap">P1: WASD + Space</span> Sky Blue
                  </span>
                  <span className="keybind-item">
                    <span className="keycap">P2: Arrows + Enter</span> Overdrive Gold
                  </span>
                </>
              )}
            </div>

            <div className="overlay-actions">
              <span className="brand-subtitle">Attract preview running live</span>
              <button type="button" className="action-btn primary" onClick={onStartRun}>
                <Play size={16} strokeWidth={2} />
                <span>START BOOTH RUN</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {state.phase === 'FINISHED' && (
        <div className="stage-overlay" role="dialog" aria-label="Booth Run Results">
          <div className="overlay-card">
            <div className="overlay-header">
              <div>
                <h2 className="overlay-title">
                  {state.mode === 'DUEL_2P'
                    ? state.winner === 'DRAW'
                      ? 'Booth Duel Draw'
                      : `${state.winner} Wins Booth Duel`
                    : 'Booth Run Complete'}
                </h2>
                <p className="overlay-desc">
                  Seed <span className="mono">{state.seed}</span> · Signed SHA-256 score receipt issued
                </p>
              </div>
              <div className="grade-badge tabular" aria-label={`Rank ${grade}`}>
                {grade}
              </div>
            </div>

            <div className="score-grid">
              <div className="score-stat">
                <span className="score-stat-label">
                  {state.mode === 'DUEL_2P' ? 'P1 Score' : 'Final Score'}
                </span>
                <span className="score-stat-val tabular">{state.p1.score.toLocaleString()}</span>
              </div>

              {state.mode === 'AIM_30' ? (
                <>
                  <div className="score-stat">
                    <span className="score-stat-label">Accuracy</span>
                    <span className="score-stat-val tabular">{state.aimStats.accuracyPct}%</span>
                  </div>
                  <div className="score-stat">
                    <span className="score-stat-label">Avg Reaction</span>
                    <span className="score-stat-val tabular">
                      {state.aimStats.avgReactionMs > 0 ? `${state.aimStats.avgReactionMs}ms` : '--'}
                    </span>
                  </div>
                </>
              ) : state.mode === 'DUEL_2P' ? (
                <>
                  <div className="score-stat">
                    <span className="score-stat-label">P2 Score</span>
                    <span className="score-stat-val tabular">
                      {(state.p2?.score ?? 0).toLocaleString()}
                    </span>
                  </div>
                  <div className="score-stat">
                    <span className="score-stat-label">P1 Max Combo</span>
                    <span className="score-stat-val tabular">{state.p1.maxCombo}x</span>
                  </div>
                </>
              ) : (
                <>
                  <div className="score-stat">
                    <span className="score-stat-label">Perfect Intercepts</span>
                    <span className="score-stat-val tabular">{state.p1.perfectHits}</span>
                  </div>
                  <div className="score-stat">
                    <span className="score-stat-label">Max Combo</span>
                    <span className="score-stat-val tabular">{state.p1.maxCombo}x</span>
                  </div>
                </>
              )}
            </div>

            {latestReceipt && (
              <div className="receipt-box">
                <div className="receipt-row">
                  <span className="hud-label">Booth Receipt</span>
                  <span className="mono">{latestReceipt.receiptId}</span>
                </div>
                <div className="receipt-row">
                  <span className="hud-label">SHA-256</span>
                  <span className="mono">{latestReceipt.sha256.slice(0, 24)}...</span>
                </div>
              </div>
            )}

            <div className="initials-form">
              <label htmlFor="arcade-initials" className="hud-label">
                Initials
              </label>
              <input
                id="arcade-initials"
                aria-label="Arcade Initials"
                className="initials-input"
                maxLength={3}
                value={initials}
                onChange={(e) => setInitials(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))}
              />
              <button
                type="button"
                className="action-btn primary"
                disabled={receiptSaved}
                onClick={() => onSaveToLeaderboard(sanitizeInitials(initials))}
              >
                <span>{receiptSaved ? 'Saved to Leaderboard' : 'Save to Leaderboard'}</span>
              </button>
            </div>

            <div className="overlay-actions">
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                {latestReceipt && (
                  <>
                    <button type="button" className="action-btn" onClick={handleCopyReceipt}>
                      {copied ? <Check size={15} strokeWidth={1.75} /> : <Copy size={15} strokeWidth={1.75} />}
                      <span>{copied ? 'Copied' : 'Copy Receipt'}</span>
                    </button>
                    <button
                      type="button"
                      className="action-btn"
                      onClick={() => onOpenVerifierWithReceipt(latestReceipt)}
                    >
                      <ShieldCheck size={15} strokeWidth={1.75} />
                      <span>Verify Receipt</span>
                    </button>
                  </>
                )}
              </div>

              <button type="button" className="action-btn primary" onClick={onStartRun}>
                <RotateCcw size={15} strokeWidth={1.75} />
                <span>Play Again</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
