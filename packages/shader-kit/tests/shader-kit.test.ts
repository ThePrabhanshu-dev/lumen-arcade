import { describe, expect, it } from 'vitest';

import { FULLSCREEN_VERTEX_SHADER, composeFragment, tonemapChunk } from '../src/chunks';

describe('shader-kit', () => {
  it('builds a complete GLSL ES 3.00 fragment shader', () => {
    const source = composeFragment({
      uniforms: 'uniform float u_time;',
      body: 'void main() { fragColor = vec4(vec3(sdCircle(v_uv, 0.5)), 1.0); }',
      includeNoise: false,
      includeAces: false,
    });
    expect(source.startsWith('#version 300 es\nprecision highp float;')).toBe(true);
    expect(source).toContain('out vec4 fragColor;');
    expect(source).toContain('uniform float u_time;');
    expect(source).toContain('sdCircle');
    expect(source).not.toContain('acesToneMap');
    expect(source).not.toContain('hash21');
  });

  it('can include every optional chunk', () => {
    const source = composeFragment({ body: 'void main() { fragColor = vec4(1.0); }' });
    expect(source).toContain('acesToneMap');
    expect(source).toContain('hash21');
    expect(source).toContain('sdBox');
    expect(source).toContain(tonemapChunk);
  });

  it('ships a fullscreen vertex shader with an explicit version', () => {
    expect(FULLSCREEN_VERTEX_SHADER.startsWith('#version 300 es')).toBe(true);
    expect(FULLSCREEN_VERTEX_SHADER).toContain('gl_VertexID');
    expect(FULLSCREEN_VERTEX_SHADER).not.toContain('attribute');
  });
});
