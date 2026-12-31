# ADR-0004: WebGLRenderer first, WebGPU TSL later

- Status: accepted
- Date: 2026-12-31

## Context

three.js offers `WebGPURenderer` with TSL and a `forceWebGL` fallback. `ShaderMaterial`, `RawShaderMaterial`, and `onBeforeCompile` are not supported by `WebGPURenderer`. The brief requires WebGL2 with GLSL ES 3.00 as the baseline and allows a WebGPU experimental track only with a WebGL2 fallback.

## Decision

- All three reference games use WebGL2: Orbit Garden uses `WebGLRenderer` through React Three Fiber with built-in standard materials; Prism Tide uses raw WebGL2 via `ShaderCanvas`; Echo Bloom combines a raw WebGL2 background with a React DOM board.
- The experimental WebGPU track is not started. There are zero `webgpu-tsl` games in the catalog. The manifest schema accepts `webgpu-tsl` only when `shaders` is empty, and every WebGPU game must also declare a WebGL2 fallback in `fallback`.
- When a GLSL game is ported to TSL, the port must be a separate pull request with a new ADR recording the renderer, the fallback strategy, and test coverage. It must keep the existing WebGL2 build behind the fallback path until the port is verified.
- No game uses WebGL1. three.js r163+ is WebGL2-only, and the raw path requests `webgl2`.

## Consequences

- The catalog stays mixed across 3D R3F, raw shader 2D, and hybrid DOM + shader games, satisfying the renderer variety goal without an unproven renderer.
- A WebGPU port cannot reuse RawShaderMaterial files. Shared GLSL chunks in `@lumen/shader-kit` would need TSL equivalents.
- Shader validation with `glslangValidator` remains mandatory for every `.vert`/`.frag` in a manifest.
