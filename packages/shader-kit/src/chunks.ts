/** Reusable GLSL ES 3.00 chunks. Composite them with composeFragment() or copy into a .frag file. */

export const fullscreenVertexChunk = /* glsl */ `
out vec2 v_uv;

void main() {
  vec2 position = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  v_uv = position;
  gl_Position = vec4(position * 2.0 - 1.0, 0.0, 1.0);
}
`;

export const noiseChunk = /* glsl */ `
float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float valueNoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash21(i), hash21(i + vec2(1.0, 0.0)), u.x),
    mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}

float fbm(vec2 p) {
  float sum = 0.0;
  float amplitude = 0.5;
  for (int octave = 0; octave < 5; octave += 1) {
    sum += amplitude * valueNoise(p);
    p = p * 2.03 + vec2(17.1, 9.2);
    amplitude *= 0.5;
  }
  return sum;
}
`;

export const sdfChunk = /* glsl */ `
float sdCircle(vec2 p, float radius) {
  return length(p) - radius;
}

float sdBox(vec2 p, vec2 halfSize) {
  vec2 d = abs(p) - halfSize;
  return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0);
}

float sdSegment(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a;
  vec2 ba = b - a;
  float h = clamp(dot(pa, ba) / max(dot(ba, ba), 0.00001), 0.0, 1.0);
  return length(pa - ba * h);
}

float sdEquilateralTriangle(vec2 p, float radius) {
  const float k = 1.7320508;
  p.x = abs(p.x) - radius;
  p.y = p.y + radius / k;
  if (p.x + k * p.y > 0.0) {
    p = vec2(p.x - k * p.y, -k * p.x - p.y) / 2.0;
  }
  p.x -= clamp(p.x, -2.0 * radius, 0.0);
  return -length(p) * sign(p.y);
}

float smoothEdge(float distance, float width) {
  return 1.0 - smoothstep(-width, width, distance);
}
`;

export const paletteChunk = /* glsl */ `
vec3 cosinePalette(float t, vec3 a, vec3 b, vec3 c, vec3 d) {
  return a + b * cos(6.28318530718 * (c * t + d));
}

vec3 lumenPalette(float t) {
  return cosinePalette(t, vec3(0.48, 0.46, 0.52), vec3(0.42, 0.38, 0.44), vec3(1.0, 1.0, 1.0), vec3(0.0, 0.18, 0.38));
}
`;

export const tonemapChunk = /* glsl */ `
vec3 acesToneMap(vec3 color) {
  const float a = 2.51;
  const float b = 0.03;
  const float c = 2.43;
  const float d = 0.59;
  const float e = 0.14;
  return clamp((color * (a * color + b)) / (color * (c * color + d) + e), 0.0, 1.0);
}
`;

/** Body of a separable Gaussian blur. u_direction is (1/width, 0) or (0, 1/height). */
export const gaussianBlurChunk = /* glsl */ `
uniform sampler2D u_source;
uniform vec2 u_direction;
in vec2 v_uv;
out vec4 fragColor;

void main() {
  const float weights[5] = float[5](0.227027, 0.1945946, 0.1216216, 0.054054, 0.016216);
  vec3 result = texture(u_source, v_uv).rgb * weights[0];
  for (int index = 1; index < 5; index += 1) {
    vec2 offset = u_direction * float(index);
    result += texture(u_source, v_uv + offset).rgb * weights[index];
    result += texture(u_source, v_uv - offset).rgb * weights[index];
  }
  fragColor = vec4(result, 1.0);
}
`;

export interface FragmentOptions {
  body: string;
  uniforms?: string;
  chunks?: string[];
  includeAces?: boolean;
  includeNoise?: boolean;
  includeSdf?: boolean;
}

/** Build a complete GLSL ES 3.00 fragment shader from kit chunks. */
export function composeFragment(options: FragmentOptions): string {
  const parts = [
    '#version 300 es',
    'precision highp float;',
    'out vec4 fragColor;',
    'in vec2 v_uv;',
  ];
  if (options.uniforms) parts.push(options.uniforms);
  if (options.includeNoise ?? true) parts.push(noiseChunk);
  if (options.includeSdf ?? true) parts.push(sdfChunk);
  if (options.includeAces ?? true) parts.push(tonemapChunk);
  for (const chunk of options.chunks ?? []) parts.push(chunk);
  parts.push(options.body);
  return `${parts.join('\n')}\n`;
}

export const FULLSCREEN_VERTEX_SHADER = `#version 300 es\nprecision highp float;\n${fullscreenVertexChunk}`;
