#version 300 es
precision highp float;

uniform float u_time;
uniform float u_aspect;
uniform vec4 u_targets[5];
uniform float u_flash;

in vec2 v_uv;
out vec4 fragColor;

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
  for (int octave = 0; octave < 4; octave += 1) {
    sum += amplitude * valueNoise(p);
    p = p * 2.07 + vec2(13.1, 7.7);
    amplitude *= 0.5;
  }
  return sum;
}

vec3 acesToneMap(vec3 color) {
  const float a = 2.51;
  const float b = 0.03;
  const float c = 2.43;
  const float d = 0.59;
  const float e = 0.14;
  return clamp((color * (a * color + b)) / (color * (c * color + d) + e), 0.0, 1.0);
}

vec3 tidePalette(float t) {
  return vec3(0.44, 0.5, 0.55) + vec3(0.38, 0.34, 0.38) * cos(6.28318 * (vec3(1.0, 1.03, 0.96) * t + vec3(0.02, 0.22, 0.42)));
}

void main() {
  vec2 p = vec2((v_uv.x - 0.5) * u_aspect, v_uv.y - 0.5);
  float t = u_time;

  float depth = smoothstep(-0.65, 0.62, p.y + 0.11 * sin(p.x * 4.0 + t * 0.35));
  vec3 color = mix(vec3(0.015, 0.055, 0.11), vec3(0.04, 0.22, 0.30), depth);

  float current = fbm(vec2(p.x * 2.8 + t * 0.09, p.y * 3.6 - t * 0.14));
  float bands = 0.5 + 0.5 * sin((p.x * 5.0 + p.y * 2.0) * 2.4 + current * 6.0 + t * 0.5);
  color += tidePalette(0.14 + 0.08 * current) * pow(bands, 4.0) * 0.35 * depth;
  color += vec3(0.05, 0.34, 0.38) * pow(current, 2.2) * 0.38;

  for (int index = 0; index < 5; index += 1) {
    vec4 target = u_targets[index];
    if (target.z <= 0.0) {
      continue;
    }
    vec2 center = vec2((target.x - 0.5) * u_aspect, target.y - 0.5);
    float distanceToCenter = length(p - center);
    float pulse = 0.5 + 0.5 * sin(t * 3.0 + target.w * 6.28318);
    float radius = target.z * (0.9 + 0.08 * pulse);
    float shell = smoothstep(radius, radius - 0.008, distanceToCenter) *
      smoothstep(radius - 0.028, radius - 0.016, distanceToCenter);
    float inner = smoothstep(radius * 0.55, radius * 0.1, distanceToCenter);
    float halo = exp(-distanceToCenter * distanceToCenter * 34.0) * 0.36;
    vec3 tint = mix(vec3(1.0, 0.74, 0.32), vec3(0.32, 0.93, 0.84), 0.5 + 0.5 * sin(target.w * 9.7 + 0.7));
    color += tint * (shell * 1.35 + inner * inner * 0.36 + halo);
  }

  color += vec3(1.0, 0.72, 0.32) * u_flash * 0.2;
  color = acesToneMap(color);
  color = pow(color, vec3(1.0 / 2.2));
  color *= smoothstep(1.12, 0.28, length(p * vec2(0.86, 1.0)));
  color += (hash21(v_uv * 310.0 + t) - 0.5) * 0.018;

  fragColor = vec4(color, 1.0);
}
