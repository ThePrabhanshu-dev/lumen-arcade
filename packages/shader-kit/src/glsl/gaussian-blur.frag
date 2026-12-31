#version 300 es
precision highp float;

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
