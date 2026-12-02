# CloudPulse Arena — Junie & JetBrains Project Guidelines

## Architecture Principles

1. **Pure-TypeScript Deterministic Simulation (`src/engine/`)**
   - All gameplay logic lives in pure functions under `src/engine/` (`simulation.ts`, `prng.ts`, `integrity.ts`, `leaderboard.ts`, `audio.ts`).
   - React components (`src/components/`) and HTML5 Canvas rendering MUST NOT hold physics state or call `Math.random()`.
   - Use fixed-timestep stepping (`stepSimulation(state, input, dtSec)`) with logical arena dimensions `860 x 540`.

2. **Deterministic Booth Seeds (`src/engine/prng.ts`)**
   - Tournament seeds (default `C9-EXPO-2026`) are hashed with `hashSeedString(seed)` into an unsigned 32-bit state and stepped with `mulberry32Step(prngState)` stored directly inside `GameState`.
   - Identical `(mode, seed, inputStream)` always produces identical spawns, timing rings, and final scores.

3. **FIPS 180-4 Score Integrity (`src/engine/integrity.ts`)**
   - Every completed booth run can issue a deterministic `ScoreReceipt` (`C9-ARENA-XXXX`) signed with pure-TypeScript FIPS 180-4 `sha256Hex()`.
   - Staff can verify receipts in-app via `verifyBoothReceipt(receiptJson, expectedSha256)` and test tamper detection live.

4. **100% Original Cloud9 Fan-Expo IP**
   - Use only original CloudPulse entities (`Pulse Striker`, `Sky Core`, `EMP Shockwave`, `Overdrive Surge`, `Prism Node`).
   - Zero third-party game characters, weapons, maps, or logos.

5. **UI & Visual Discipline**
   - Matte carbon cabinet palette (`#080D16`, `#101827`, `#162133`, `1px solid #223047`, `#00AEEF` accent).
   - Use `tabular-nums` on all scores, timers, combo multipliers, reaction latency (`ms`), and ranks.
   - Explicit integer `width`, `height`, and `viewBox` on all inline `<svg>` elements.

## Verification Commands

- Typecheck: `npx.cmd tsc --noEmit` (or `npm.cmd run typecheck`)
- Run Vitest suite: `npm.cmd test`
- Production build: `npm.cmd run build`
