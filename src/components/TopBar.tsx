import React from 'react';
import { Dices, ShieldCheck, Swords, Target, Trophy, Volume2, VolumeX, Zap } from 'lucide-react';
import type { GameMode } from '../types/game';

interface TopBarProps {
  mode: GameMode;
  onSelectMode: (mode: GameMode) => void;
  seed: string;
  onChangeSeed: (seed: string) => void;
  onRandomizeSeed: () => void;
  muted: boolean;
  onToggleMute: () => void;
  showLeaderboard: boolean;
  onToggleLeaderboard: () => void;
}

const MODE_OPTIONS: Array<{ id: GameMode; label: string; icon: React.ReactNode }> = [
  { id: 'BLITZ_45', label: '45s Booth Blitz', icon: <Zap size={16} strokeWidth={1.75} /> },
  { id: 'AIM_30', label: '30s Aim Trials', icon: <Target size={16} strokeWidth={1.75} /> },
  { id: 'DUEL_2P', label: '2P Booth Duel', icon: <Swords size={16} strokeWidth={1.75} /> },
];

export const TopBar: React.FC<TopBarProps> = ({
  mode,
  onSelectMode,
  seed,
  onChangeSeed,
  onRandomizeSeed,
  muted,
  onToggleMute,
  showLeaderboard,
  onToggleLeaderboard,
}) => {
  return (
    <header className="top-bar">
      <div className="brand-group">
        <div className="brand-mark" aria-hidden="true">
          <svg
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              d="M12 3L21 12L12 21L3 12L12 3Z"
              stroke="#00AEEF"
              strokeWidth="2"
              strokeLinejoin="round"
            />
            <circle cx="12" cy="12" r="3.5" fill="#E5B85B" />
          </svg>
        </div>
        <div>
          <h1 className="brand-title">CloudPulse Arena</h1>
          <div className="brand-subtitle">Cloud9 Fan-Expo Reaction Kiosk</div>
        </div>
      </div>

      <nav className="mode-tabs" aria-label="Game Modes">
        {MODE_OPTIONS.map((opt) => {
          const active = mode === opt.id && !showLeaderboard;
          return (
            <button
              key={opt.id}
              type="button"
              className={`mode-tab${active ? ' is-active' : ''}`}
              aria-pressed={active}
              onClick={() => onSelectMode(opt.id)}
            >
              {opt.icon}
              <span>{opt.label}</span>
            </button>
          );
        })}
      </nav>

      <div className="top-controls">
        <div className="seed-pill">
          <span className="seed-label">Seed</span>
          <input
            aria-label="Booth Seed"
            className="seed-input"
            value={seed}
            maxLength={20}
            onChange={(e) => onChangeSeed(e.target.value)}
          />
          <button
            type="button"
            className="icon-btn"
            aria-label="Randomize Seed"
            title="Generate deterministic booth seed"
            onClick={onRandomizeSeed}
          >
            <Dices size={15} strokeWidth={1.75} />
          </button>
        </div>

        <button
          type="button"
          className="chrome-btn"
          aria-label={muted ? 'Unmute Audio' : 'Mute Audio'}
          onClick={onToggleMute}
        >
          {muted ? <VolumeX size={16} strokeWidth={1.75} /> : <Volume2 size={16} strokeWidth={1.75} />}
          <span>{muted ? 'Muted' : 'Audio On'}</span>
        </button>

        <button
          type="button"
          className={`chrome-btn${showLeaderboard ? ' is-active' : ''}`}
          onClick={onToggleLeaderboard}
        >
          {showLeaderboard ? (
            <ShieldCheck size={16} strokeWidth={1.75} />
          ) : (
            <Trophy size={16} strokeWidth={1.75} />
          )}
          <span>Leaderboard &amp; Verifier</span>
        </button>
      </div>
    </header>
  );
};
