# Prism Tide

A 30-second raw WebGL2 tap game. One fragment shader paints the tide and every drifting pearl. Tap pearls for a combo; three empty taps or the timer end the run.

## Run

```bash
pnpm --filter @lumen/game-prism-tide dev
pnpm --filter @lumen/game-prism-tide test
pnpm --filter @lumen/game-prism-tide build
```

## Structure

- `src/simulation.ts` — pure game logic and uniform packing; no React imports.
- `src/Game.tsx` — GameHost, HUD, pointer mapping, ShaderCanvas mount.
- `src/shaders/fullscreen.vert` and `src/shaders/prism-tide.frag` — imported with `?raw`.
- `spec.yaml` — full design specification. `game.json` — manifest with every declared uniform.

## Originality and assets

All shader code is original. See `ASSETS-LICENSE.txt`. No external assets are loaded.
