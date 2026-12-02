# CloudPulse Arena — Devpost Submission

## Track & Prize Category
- **Hackathon:** Cloud9 × JetBrains: Sky's The Limit Hackathon 2026
- **Category:** Category 3 — Event Mini-Game (`$6,000` 1st / `$2,000` 2nd)
- **Bonus Track:** JetBrains AI & IDE Bonus (`$1,000`)

## Elevator Pitch
CloudPulse Arena turns any Cloud9 fan-expo booth laptop or touchscreen kiosk into a 30-to-45-second tournament stage. Fans step up to an active Attract Mode preview, play one of three fast-paced original Cloud9 mini-game modes (`45s Booth Blitz`, `30s Aim Trials`, or `2P Booth Duel`), and leave with a cryptographically signed **SHA-256 Booth Score Receipt** (`C9-ARENA-XXXX`) that event staff can verify offline in one click.

## What Makes It Expo-Ready
1. **Zero Backend, Zero Latency, Zero External Assets:** Runs completely offline in a single static Vite bundle (`base: './'`). Audio is synthesized in real time via the Web Audio API (`SoundEngine`) with graceful headless fallback.
2. **Fair Tournament Determinism:** Tournament booths share a **Daily Booth Seed** (default `C9-EXPO-2026`) hashed via FNV-1a into a pure functional `mulberry32` PRNG stored inside `GameState`. Every player on the same seed faces the exact same Sky Core and EMP Shockwave sequence.
3. **Cryptographic Staff Verification:** A pure-TypeScript FIPS 180-4 `sha256Hex()` engine seals every score receipt. Booth staff can inspect the Leaderboard, export rankings with **Export Staff CSV**, and run live tamper checks (**Verify Receipt** / **Simulate Tamper**) without internet access.
4. **100% Original IP Compliance:** Built from scratch around `Pulse Striker`, `Sky Core`, `EMP Shockwave`, `Sky Overdrive`, and `Prism Node` — zero third-party game assets or trademarks.

## JetBrains AI & IDE Workflow Story (`$1,000` Bonus)
CloudPulse Arena was architected for **JetBrains WebStorm / Rider** + **JetBrains Junie** workflows:
- **`.junie/guidelines.md`:** Codifies the strict separation between pure-TypeScript deterministic simulation (`src/engine/`) and React/Canvas presentation (`src/components/`), fixed-timestep `860×540` simulation rules, and FIPS 180-4 receipt validation standards so Junie never leaks `Math.random()` or physics state into React components.
- **`.idea/runConfigurations/`:** Ships ready-to-run `Dev Server` and `Run Vitest Suite` IDE run configurations alongside `.idea/cloudpulse-arena.iml`, `.idea/misc.xml`, `.idea/modules.xml`, and `.idea/vcs.xml`.
- **JetBrains Mono & Tabular Telemetry:** All HUD counters, reaction latency (`ms`), combo multipliers, and leaderboard ranks use tabular figures for zero jitter during high-speed booth runs.

## Architecture Overview
- `src/types/game.ts` — Strict TypeScript state, entity, input, receipt, and leaderboard contracts.
- `src/engine/prng.ts` — FNV-1a seed hashing and pure functional `mulberry32Step`.
- `src/engine/simulation.ts` — Pure fixed-timestep simulation for Blitz, Aim Trials, 2P Duel, and Attract Mode AI steering.
- `src/engine/integrity.ts` — Pure-TypeScript FIPS 180-4 `sha256Hex()` and booth receipt creation/verification.
- `src/engine/leaderboard.ts` — Seeded benchmarks, `localStorage` persistence, and RFC-4180 CSV exporter.
- `src/engine/audio.ts` — Synthesized Web Audio SFX manager.
- `src/components/` — `TopBar`, `LiveHud`, `ArenaCanvas`, and `LeaderboardModal`.

## Links
- **GitHub Repository:** https://github.com/cocvn157/cloudpulse-arena
- **Live Kiosk Demo (GitHub Pages):** https://cocvn157.github.io/cloudpulse-arena/
- **HD Demo Video (Direct CDN):** https://cdn.jsdelivr.net/gh/cocvn157/cloudpulse-arena@4f24dbec6a23b984024a92dd662f16fedecc9613/cloudpulse-arena-demo.mp4
