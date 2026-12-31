# ADR-0001: Pinned stack and platform defaults

- Status: accepted
- Date: 2026-12-31

## Context

The brief asks for pinned stable versions, pnpm workspaces, a static Next.js portal, React 19, Vite games, three.js on React Three Fiber v9, and TypeScript 5.x strict mode. It leaves the platform name and some version choices open.

## Decision

- Platform name: **Lumen Arcade**. Domains use the reserved `.example` suffix until real domains exist.
- Node.js 24.22.1 (current LTS at the time of the build), pnpm 12.31.0.
- TypeScript 5.9.3. The newest overall TypeScript release is 7.1.2, but the brief explicitly requires TS 5.x, so the newest 5.x is used.
- Next.js 16.5.3, React 19.3.1, React DOM 19.3.1, Tailwind CSS 4.3.5 and `@tailwindcss/postcss` 4.3.5.
- three.js 0.188.0, `@types/three` 0.188.0, `@react-three/fiber` 9.8.2, `@react-three/drei` 10.7.9. R3F v8 is not compatible with React 19.
- Vite 8.4.6, `@vitejs/plugin-react` 6.4.0, Vitest 5.1.2, `@vitest/coverage-v8` 5.1.2, jsdom 31.3.0.
- Zustand 5.1.1, Zod 4.6.7, YAML 2.9.1, tsx 4.23.18.
- Testing/tooling: Testing Library React 16.3.3, jest-dom 8.0.0, user-event 14.6.15, Playwright 1.66.1, `@axe-core/playwright` 4.14.1, Lighthouse CI 0.18.0.
- ESLint 9.39.5 rather than the newest 10.x, Prettier 3.10.3, typescript-eslint 8.79.0, `eslint-plugin-react-hooks` 7.1.1, `eslint-plugin-jsx-a11y` 6.10.2, Stylelint 18.3.0 with `stylelint-config-standard` 41.1.0, commitlint 21.3.0, Husky 9.1.7, lint-staged 17.7.1.
- sharp 0.34.5 is used only to generate AVIF, WebP, and JPEG thumbnails. Generated images are committed so builds do not need sharp.
- `@react-three/rapier` and `@react-three/postprocessing` are deliberately not installed: no reference game uses physics or post-processing, and adding unused runtime packages would increase install size and supply-chain surface.

## Consequences

- Exact versions live in `package.json` and `pnpm-lock.yaml`. Dependabot proposes updates weekly, grouped for React/Next and three.js.
- Scripts invoke `corepack pnpm` internally so they work in environments without a global `pnpm` shim. CI uses `pnpm/action-setup` with 12.31.0 and Node 24.
- A future upgrade to TypeScript 6/7, pnpm 13, or Next 17 needs its own ADR and a full gate run.
