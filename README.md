# CloudPulse Arena

**Cloud9 × JetBrains: Sky's The Limit Hackathon 2026 — Category 3: Event Mini-Game**

CloudPulse Arena is a deterministic, zero-backend fan-expo booth kiosk mini-game engineered for Cloud9 live events. Built with React 19, TypeScript 5.7, Vite 6, HTML5 Canvas, Web Audio API synthesis, and FIPS 180-4 SHA-256 booth score receipts.

## 100% Original Cloud9 Fan-Expo IP

All entities, modes, and visuals are original CloudPulse Arena kiosk IP:
- **Pulse Striker** — High-mobility directional interceptor (`WASD` / Arrows / smooth pointer follow)
- **Sky Core** — Timing-ring target (`PERFECT` golden window `+300`, `GOOD` `+150`, `1x–8x` combo)
- **EMP Shockwave** — Expanding hazard ring with `0.65s` warning telegraph (`Phase Dash` invulnerability)
- **Sky Overdrive** — At `100%` charge, triggers `5.0s` of `0.55x` wave slow-motion and `2x` score multiplier
- **Prism Node** — Moving, shrinking precision reticle target for 30s Aim Trials

## Three Kiosk Modes

1. **45s Booth Blitz** — Solo survival & timing-ring interception with Phase Dash and Sky Overdrive.
2. **30s Aim Trials** — Precision click-tracking with reaction latency (`ms`), accuracy (`%`), streak multiplier, and accessible `Auto-Hit` button.
3. **2P Booth Duel** — Same-keyboard head-to-head (`P1 WASD + Space` vs `P2 Arrows + Enter`) racing for shared Sky Cores.

## Deterministic Seeds & Offline Booth Verification

- **Daily Booth Seeds (`src/engine/prng.ts`):** Every tournament seed (default `C9-EXPO-2026`) drives a pure functional `mulberry32` PRNG inside `GameState`, ensuring identical spawns across booth stations.
- **FIPS 180-4 SHA-256 Receipts (`src/engine/integrity.ts`):** Completed runs generate a signed `C9-ARENA-XXXX` JSON receipt. Event staff can verify receipts offline in the **Leaderboard & Verifier** panel, test tamper rejection via **Simulate Tamper**, and export rankings via **Export Staff CSV**.

## Quick Start

```bash
npm install
npm run dev
```

## Verification Commands

```bash
npm run typecheck
npm test
npm run build
```

## Live Links
- **GitHub Repository:** https://github.com/cocvn157/cloudpulse-arena
- **Live App (GitHub Pages):** https://cocvn157.github.io/cloudpulse-arena/
- **HD Demo Video (CDN):** https://cdn.jsdelivr.net/gh/cocvn157/cloudpulse-arena@4f24dbec6a23b984024a92dd662f16fedecc9613/cloudpulse-arena-demo.mp4
