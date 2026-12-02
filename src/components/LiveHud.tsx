import React from 'react';
import { Crosshair, Flame, RotateCcw, Wind } from 'lucide-react';
import type { GameState } from '../types/game';

interface LiveHudProps {
  state: GameState;
  onTriggerOverdrive: () => void;
  onTriggerDash: () => void;
  onTriggerAutoAimHit: () => void;
  onRestart: () => void;
}

export const LiveHud: React.FC<LiveHudProps> = ({
  state,
  onTriggerOverdrive,
  onTriggerDash,
  onTriggerAutoAimHit,
  onRestart,
}) => {
  const { mode, phase, remainingSec, p1, p2, aimStats } = state;
  const overdrivePct = Math.round(p1.overdrive);
  const overdriveReady = overdrivePct >= 100 && p1.overdriveTimer <= 0;
  const overdriveActive = p1.overdriveTimer > 0;
  const dashReady = p1.dashCooldown <= 0 && p1.dashTimer <= 0;

  return (
    <section className="hud-bar" aria-label="Live Match HUD">
      <div className="hud-metrics">
        <div className="hud-cell">
          <span className="hud-label">Time</span>
          <span className={`hud-value tabular${remainingSec <= 5 && phase === 'PLAYING' ? ' coral' : ''}`}>
            {remainingSec.toFixed(1)}s
          </span>
        </div>

        {mode === 'DUEL_2P' && p2 ? (
          <div className="hud-cell hud-cell-wide">
            <span className="hud-label">P1 vs P2 Score</span>
            <span className="hud-value tabular">
              <span className="sky">{p1.score.toLocaleString()}</span>
              {' / '}
              <span className="gold">{p2.score.toLocaleString()}</span>
            </span>
          </div>
        ) : (
          <div className="hud-cell">
            <span className="hud-label">Score</span>
            <span className="hud-value sky tabular">{p1.score.toLocaleString()}</span>
          </div>
        )}

        <div className="hud-cell">
          <span className="hud-label">{mode === 'AIM_30' ? 'Streak' : 'Combo'}</span>
          <span className="hud-value emerald tabular">
            {mode === 'AIM_30' ? `${aimStats.streak}x` : `${p1.combo}x`}
          </span>
        </div>

        {mode === 'AIM_30' ? (
          <>
            <div className="hud-cell">
              <span className="hud-label">Accuracy</span>
              <span className="hud-value tabular">{aimStats.accuracyPct}%</span>
            </div>
            <div className="hud-cell">
              <span className="hud-label">Reaction</span>
              <span className="hud-value tabular">
                {aimStats.avgReactionMs > 0 ? `${aimStats.avgReactionMs}ms` : '--'}
              </span>
            </div>
          </>
        ) : (
          <>
            <div className="hud-cell hud-cell-wide">
              <span className="hud-label">
                {overdriveActive
                  ? `Overdrive ${p1.overdriveTimer.toFixed(1)}s`
                  : `Overdrive ${overdrivePct}%`}
              </span>
              <div className="overdrive-track" role="progressbar" aria-valuenow={overdrivePct} aria-valuemin={0} aria-valuemax={100}>
                <div
                  className="overdrive-fill"
                  style={{ width: `${overdriveActive ? 100 : overdrivePct}%` }}
                />
              </div>
            </div>

            <div className="hud-cell">
              <span className="hud-label">Dash</span>
              <span className={`hud-value tabular ${dashReady ? 'sky' : ''}`}>
                {dashReady ? 'READY' : `${p1.dashCooldown.toFixed(1)}s`}
              </span>
            </div>

            <div className="hud-cell">
              <span className="hud-label">Shield {p1.shield}/{p1.maxShield}</span>
              <div className="shield-pips" aria-label={`Shield ${p1.shield} of ${p1.maxShield}`}>
                {Array.from({ length: p1.maxShield }).map((_, idx) => (
                  <span
                    key={idx}
                    className={`shield-pip${idx < p1.shield ? ' is-intact' : ''}`}
                  />
                ))}
              </div>
            </div>
          </>
        )}
      </div>

      <div className="hud-actions">
        {mode !== 'AIM_30' && (
          <>
            <button
              type="button"
              className={`action-btn${dashReady ? ' is-ready' : ''}`}
              disabled={!dashReady || phase !== 'PLAYING'}
              onClick={onTriggerDash}
            >
              <Wind size={15} strokeWidth={1.75} />
              <span>Phase Dash</span>
            </button>

            <button
              type="button"
              className={`action-btn${overdriveReady ? ' is-ready' : ''}`}
              disabled={!overdriveReady || phase !== 'PLAYING'}
              onClick={onTriggerOverdrive}
            >
              <Flame size={15} strokeWidth={1.75} />
              <span>{overdriveActive ? '2x Active' : 'Overdrive'}</span>
            </button>
          </>
        )}

        {mode === 'AIM_30' && (
          <button
            type="button"
            className="action-btn is-ready"
            disabled={phase !== 'PLAYING'}
            onClick={onTriggerAutoAimHit}
          >
            <Crosshair size={15} strokeWidth={1.75} />
            <span>Auto-Hit</span>
          </button>
        )}

        <button type="button" className="action-btn" onClick={onRestart}>
          <RotateCcw size={15} strokeWidth={1.75} />
          <span>Restart</span>
        </button>
      </div>
    </section>
  );
};
