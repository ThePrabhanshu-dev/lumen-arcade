# Orbit Garden

A 45-second React Three Fiber game. Drag or use WASD, arrow keys, or a gamepad stick to steer a glowing orb. Gather golden seeds for a combo and avoid coral thorns.

## Run

```bash
pnpm --filter @lumen/game-orbit-garden dev
pnpm --filter @lumen/game-orbit-garden test
pnpm --filter @lumen/game-orbit-garden build
```

The built `dist/` is uploaded to `play.<domain>/orbit-garden/0.1.0/<buildHash>/`.

## Structure

- `src/simulation.ts` — pure simulation, fixed-step input, deterministic seed, no React imports.
- `src/Game.tsx` — GameHost state machine, HUD, pointer input, React Three Fiber scene.
- `src/shaders/` — none. The scene uses three.js built-in standard materials.
- `spec.yaml` — full design specification. `game.json` — catalog manifest.

## Originality and assets

All geometry and colours are procedural and original. See `ASSETS-LICENSE.txt`. No external assets are loaded.
