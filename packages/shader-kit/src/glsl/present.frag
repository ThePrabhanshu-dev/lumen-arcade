#version 300 es
precision highp float;

uniform sampler2D u_source;
uniform float u_exposure;

in vec2 v_uv;
out vec4 fragColor;

vec3 acesToneMap(vec3 color) {
  const float a = 2.51;
  const float b = 0.03;
  const float c = 2.43;
  const float d = 0.59;
  const float e = 0.14;
  return clamp((color * (a * color + b)) / (color * (c * color + d) + e), 0.0, 1.0);
}

void main() {
  vec3 color = texture(u_source, v_uv).rgb * u_exposure;
  fragColor = vec4(pow(acesToneMap(color), vec3(1.0 / 2.2)), 1.0);
}
