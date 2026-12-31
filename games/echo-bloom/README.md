# Echo Bloom

A 45-second memory game. Watch petal patterns, repeat them with taps or keys 1–4, and grow the sequence. Three mistakes or the timer end the run.

## Run

```bash
pnpm --filter @lumen/game-echo-bloom dev
pnpm --filter @lumen/game-echo-bloom test
pnpm --filter @lumen/game-echo-bloom build
```

## Structure

- `src/simulation.ts` — pure show/input state machine and scoring; no React imports.
- `src/Game.tsx` — GameHost, React game board and HUD, throttled read-only snapshot, ShaderCanvas background.
- `src/shaders/fullscreen.vert` and `src/shaders/echo-bloom.frag` — imported with `?raw`.
- `spec.yaml` — full design specification. `game.json` — manifest with every declared uniform.

## Originality and assets

All shader, glyph, and CSS art is original. See `ASSETS-LICENSE.txt`. No external assets are loaded.
