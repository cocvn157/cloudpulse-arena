import React, { useCallback, useEffect, useRef, useState } from 'react';
import type { GameMode, GameState, InputState, LeaderboardEntry, ScoreReceipt } from './types/game';
import { DEFAULT_BOOTH_SEED } from './engine/prng';
import {
  computeAttractInput,
  createEmptyInput,
  createInitialState,
  handleAimClick,
  stepSimulation,
  triggerAutoAimHit,
} from './engine/simulation';
import { createBoothReceipt } from './engine/integrity';
import { addLeaderboardEntry, loadLeaderboard, resetLeaderboard } from './engine/leaderboard';
import { soundEngine } from './engine/audio';
import { TopBar } from './components/TopBar';
import { LiveHud } from './components/LiveHud';
import { ArenaCanvas } from './components/ArenaCanvas';
import { LeaderboardModal } from './components/LeaderboardModal';

const FIXED_DT = 1 / 60;

export const App: React.FC = () => {
  const [seed, setSeed] = useState<string>(DEFAULT_BOOTH_SEED);
  const [gameState, setGameState] = useState<GameState>(() =>
    createInitialState('BLITZ_45', DEFAULT_BOOTH_SEED, 'ATTRACT'),
  );
  const [muted, setMuted] = useState<boolean>(false);
  const [showLeaderboard, setShowLeaderboard] = useState<boolean>(false);
  const [leaderboardFilter, setLeaderboardFilter] = useState<GameMode | 'ALL'>('ALL');
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>(() => loadLeaderboard());
  const [latestReceipt, setLatestReceipt] = useState<ScoreReceipt | null>(null);
  const [receiptSaved, setReceiptSaved] = useState<boolean>(false);

  const inputRef = useRef<InputState>(createEmptyInput());
  const stateRef = useRef<GameState>(gameState);
  stateRef.current = gameState;

  const playEventAudio = useCallback((next: GameState, prev: GameState): void => {
    if (next.lastEvent === 'NONE') return;
    if (next.lastEvent === 'PERFECT' || next.lastEvent === 'GOOD') {
      soundEngine.playIntercept(next.p1.combo, next.lastEvent === 'PERFECT');
    } else if (next.lastEvent === 'DASH') {
      soundEngine.playDash();
    } else if (next.lastEvent === 'OVERDRIVE') {
      soundEngine.playOverdrive();
    } else if (next.lastEvent === 'SHIELD_HIT') {
      soundEngine.playShieldHit();
    } else if (next.lastEvent === 'HIT_AIM') {
      soundEngine.playAimHit(next.aimStats.streak);
    } else if (next.lastEvent === 'MISS_AIM') {
      soundEngine.playAimMiss();
    } else if (next.phase === 'FINISHED' && prev.phase !== 'FINISHED') {
      soundEngine.playMatchEnd();
    }
  }, []);

  // Issue Booth Receipt automatically when transitioning to FINISHED
  useEffect(() => {
    if (gameState.phase === 'FINISHED' && !latestReceipt) {
      setLatestReceipt(createBoothReceipt(gameState, 'C9P'));
      setReceiptSaved(false);
    }
  }, [gameState, latestReceipt]);

  // Fixed-timestep rAF loop
  useEffect(() => {
    if (showLeaderboard) return;
    let rafId = 0;
    let lastTime = performance.now();
    let accumulator = 0;

    const tick = (now: number): void => {
      const frameDt = Math.min(0.1, (now - lastTime) / 1000);
      lastTime = now;
      accumulator += frameDt;

      if (accumulator >= FIXED_DT) {
        setGameState((prev) => {
          if (prev.phase === 'FINISHED') return prev;
          let current = prev;
          while (accumulator >= FIXED_DT) {
            const stepInput =
              current.phase === 'ATTRACT'
                ? computeAttractInput(current)
                : inputRef.current;
            const stepped = stepSimulation(current, stepInput, FIXED_DT);
            if (current.phase === 'PLAYING') {
              playEventAudio(stepped, current);
            }
            // Clear edge-triggered inputs after consumption
            if (current.phase === 'PLAYING') {
              inputRef.current.p1Dash = false;
              inputRef.current.p1Overdrive = false;
              inputRef.current.p2Dash = false;
            }
            current = stepped;
            accumulator -= FIXED_DT;
            if (current.phase === 'FINISHED') break;
          }
          return current;
        });
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [playEventAudio, showLeaderboard]);

  // Keyboard bindings
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent): void => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) {
        return;
      }

      const key = e.key.toLowerCase();
      const inp = inputRef.current;

      if (key === 'w') inp.p1Up = true;
      if (key === 's') inp.p1Down = true;
      if (key === 'a') inp.p1Left = true;
      if (key === 'd') inp.p1Right = true;

      if (stateRef.current.mode === 'DUEL_2P') {
        if (e.key === 'ArrowUp') {
          e.preventDefault();
          inp.p2Up = true;
        }
        if (e.key === 'ArrowDown') {
          e.preventDefault();
          inp.p2Down = true;
        }
        if (e.key === 'ArrowLeft') {
          e.preventDefault();
          inp.p2Left = true;
        }
        if (e.key === 'ArrowRight') {
          e.preventDefault();
          inp.p2Right = true;
        }
        if (e.key === 'Enter') {
          inp.p2Dash = true;
        }
      } else {
        if (e.key === 'ArrowUp') {
          e.preventDefault();
          inp.p1Up = true;
        }
        if (e.key === 'ArrowDown') {
          e.preventDefault();
          inp.p1Down = true;
        }
        if (e.key === 'ArrowLeft') {
          e.preventDefault();
          inp.p1Left = true;
        }
        if (e.key === 'ArrowRight') {
          e.preventDefault();
          inp.p1Right = true;
        }
      }

      if (e.code === 'Space') {
        if (stateRef.current.phase === 'PLAYING') {
          e.preventDefault();
          inp.p1Dash = true;
        }
      }

      if (e.key === 'Shift' || key === 'e') {
        inp.p1Overdrive = true;
      }
    };

    const onKeyUp = (e: KeyboardEvent): void => {
      const key = e.key.toLowerCase();
      const inp = inputRef.current;

      if (key === 'w') inp.p1Up = false;
      if (key === 's') inp.p1Down = false;
      if (key === 'a') inp.p1Left = false;
      if (key === 'd') inp.p1Right = false;

      if (e.key === 'ArrowUp') {
        inp.p1Up = false;
        inp.p2Up = false;
      }
      if (e.key === 'ArrowDown') {
        inp.p1Down = false;
        inp.p2Down = false;
      }
      if (e.key === 'ArrowLeft') {
        inp.p1Left = false;
        inp.p2Left = false;
      }
      if (e.key === 'ArrowRight') {
        inp.p1Right = false;
        inp.p2Right = false;
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, []);

  const handleSelectMode = (nextMode: GameMode): void => {
    setShowLeaderboard(false);
    setLatestReceipt(null);
    setReceiptSaved(false);
    inputRef.current = createEmptyInput();
    setGameState(createInitialState(nextMode, seed, 'ATTRACT'));
  };

  const handleChangeSeed = (nextSeed: string): void => {
    setSeed(nextSeed);
    setLatestReceipt(null);
    setReceiptSaved(false);
    setGameState((prev) => createInitialState(prev.mode, nextSeed, 'ATTRACT'));
  };

  const handleRandomizeSeed = (): void => {
    const code = Math.floor(1000 + Math.random() * 9000);
    handleChangeSeed(`C9-BOOTH-${code}`);
  };

  const handleStartRun = (): void => {
    setShowLeaderboard(false);
    setLatestReceipt(null);
    setReceiptSaved(false);
    inputRef.current = createEmptyInput();
    setGameState((prev) => createInitialState(prev.mode, seed, 'PLAYING'));
  };

  const handleRestart = (): void => {
    handleStartRun();
  };

  const handleToggleMute = (): void => {
    const nextMuted = !muted;
    setMuted(nextMuted);
    soundEngine.setMuted(nextMuted);
  };

  const handleCanvasPointerMove = (x: number, y: number, active: boolean): void => {
    inputRef.current.p1PointerX = active ? x : null;
    inputRef.current.p1PointerY = active ? y : null;
    inputRef.current.p1PointerActive = active;
  };

  const handleCanvasClick = (x: number, y: number): void => {
    setGameState((prev) => {
      if (prev.mode !== 'AIM_30') return prev;
      const next = handleAimClick(prev, x, y);
      playEventAudio(next, prev);
      return next;
    });
  };

  const handleTriggerAutoAimHit = (): void => {
    setGameState((prev) => {
      const next = triggerAutoAimHit(prev);
      playEventAudio(next, prev);
      return next;
    });
  };

  const handleTriggerOverdrive = (): void => {
    inputRef.current.p1Overdrive = true;
  };

  const handleTriggerDash = (): void => {
    inputRef.current.p1Dash = true;
  };

  const handleSaveToLeaderboard = (initials: string): void => {
    const receipt = createBoothReceipt(gameState, initials);
    setLatestReceipt(receipt);
    const updated = addLeaderboardEntry(receipt);
    setLeaderboard(updated);
    setReceiptSaved(true);
  };

  const handleOpenVerifierWithReceipt = (receipt: ScoreReceipt): void => {
    setLatestReceipt(receipt);
    setShowLeaderboard(true);
  };

  const handleResetBenchmarks = (): void => {
    setLeaderboard(resetLeaderboard());
  };

  return (
    <main className="kiosk-shell">
      <TopBar
        mode={gameState.mode}
        onSelectMode={handleSelectMode}
        seed={seed}
        onChangeSeed={handleChangeSeed}
        onRandomizeSeed={handleRandomizeSeed}
        muted={muted}
        onToggleMute={handleToggleMute}
        showLeaderboard={showLeaderboard}
        onToggleLeaderboard={() => setShowLeaderboard((v) => !v)}
      />

      {!showLeaderboard ? (
        <>
          <LiveHud
            state={gameState}
            onTriggerOverdrive={handleTriggerOverdrive}
            onTriggerDash={handleTriggerDash}
            onTriggerAutoAimHit={handleTriggerAutoAimHit}
            onRestart={handleRestart}
          />
          <ArenaCanvas
            state={gameState}
            latestReceipt={latestReceipt}
            receiptSaved={receiptSaved}
            onStartRun={handleStartRun}
            onCanvasPointerMove={handleCanvasPointerMove}
            onCanvasClick={handleCanvasClick}
            onCanvasDash={handleTriggerDash}
            onSaveToLeaderboard={handleSaveToLeaderboard}
            onOpenVerifierWithReceipt={handleOpenVerifierWithReceipt}
          />
        </>
      ) : (
        <LeaderboardModal
          entries={leaderboard}
          activeModeFilter={leaderboardFilter}
          onChangeModeFilter={setLeaderboardFilter}
          initialReceipt={latestReceipt}
          onResetBenchmarks={handleResetBenchmarks}
          onClose={() => setShowLeaderboard(false)}
        />
      )}

      <footer className="kiosk-footer">
        <span>CloudPulse Arena · 100% Original Cloud9 Fan-Expo IP · Deterministic Booth Seed Engine</span>
        <span className="mono">860×540 Fixed-Timestep Simulation · FIPS 180-4 SHA-256 Receipts</span>
      </footer>
    </main>
  );
};

export default App;
