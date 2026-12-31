#version 300 es
precision highp float;

uniform float u_time;
uniform float u_aspect;
uniform float u_energy;
uniform float u_pad;

in vec2 v_uv;
out vec4 fragColor;

float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash21(i), hash21(i + vec2(1.0, 0.0)), u.x),
    mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}

float sdCircle(vec2 p, float radius) {
  return length(p) - radius;
}

float sdBox(vec2 p, vec2 halfSize) {
  vec2 d = abs(p) - halfSize;
  return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0);
}

vec3 cosinePalette(float t) {
  return vec3(0.46, 0.42, 0.55) + vec3(0.36, 0.32, 0.42) * cos(6.28318 * (vec3(1.0, 1.0, 1.0) * t + vec3(0.0, 0.2, 0.44)));
}

vec3 acesToneMap(vec3 color) {
  const float a = 2.51;
  const float b = 0.03;
  const float c = 2.43;
  const float d = 0.59;
  const float e = 0.14;
  return clamp((color * (a * color + b)) / (color * (c * color + d) + e), 0.0, 1.0);
}

vec3 padColor(int index) {
  if (index == 0) return vec3(1.0, 0.62, 0.32);
  if (index == 1) return vec3(0.34, 0.9, 0.78);
  if (index == 2) return vec3(0.68, 0.58, 1.0);
  return vec3(1.0, 0.48, 0.68);
}

void main() {
  vec2 p = vec2((v_uv.x - 0.5) * u_aspect, v_uv.y - 0.5);
  float t = u_time;
  float radius = length(p);
  float angle = atan(p.y, p.x);

  vec3 color = mix(vec3(0.035, 0.025, 0.09), vec3(0.075, 0.06, 0.17), smoothstep(0.75, 0.05, radius));
  float petals = 0.5 + 0.5 * sin(angle * 6.0 + radius * 18.0 - t * 0.35);
  float fog = noise(vec2(p.x * 4.0 + t * 0.05, p.y * 4.2 - t * 0.08));
  color += cosinePalette(fog * 0.45 + 0.2) * petals * 0.16 * smoothstep(0.85, 0.1, radius);
  float rings = abs(sin(radius * 20.0 - t * 0.9)) / (1.0 + radius * 16.0);
  color += vec3(0.34, 0.3, 0.55) * rings * (0.25 + 0.35 * u_energy);

  // Four fixed corner flowers echo the DOM pads behind the playfield.
  vec2 centre = vec2(u_aspect * 0.5, 0.5);
  float energy = clamp(u_energy, 0.0, 1.0);
  for (int index = 0; index < 4; index += 1) {
    float fx = (index == 0 || index == 2) ? -1.0 : 1.0;
    float fy = index < 2 ? 1.0 : -1.0;
    vec2 flower = centre + vec2(fx * centre.x * 0.58, fy * centre.y * 0.54);
    vec2 q = p - flower;
    float isLit = (abs(u_pad - float(index)) < 0.5) ? 1.0 : 0.0;
    float size = 0.15 + 0.035 * isLit + 0.015 * energy;
    float d = min(sdCircle(q, size), sdBox(q, vec2(size * 0.55)));
    float glow = exp(-max(d, 0.0) * max(d, 0.0) * 28.0);
    float line = smoothstep(0.018, 0.0, abs(d));
    color += padColor(index) * (glow * (0.16 + 0.34 * isLit) + line * (0.5 + 0.45 * isLit));
  }

  color += vec3(0.4, 0.34, 0.75) * 0.09 * energy;
  color = pow(acesToneMap(color), vec3(1.0 / 2.2));
  color *= smoothstep(1.15, 0.3, radius);
  fragColor = vec4(color, 1.0);
}
