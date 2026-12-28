#version 300 es
// Put in front of every fragment shader.
precision highp float;
precision highp sampler2D;

in vec2 uv;
out vec4 outColor;

uniform vec2 texel;   // size of one cell of the grid being read, in uv
uniform float aspect; // screen width / height
uniform float dt;     // seconds since the last step
uniform float time;

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

// Smooth value noise from 0 to 1.
float noise(vec2 p) {
  vec2 cell = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float bottom = mix(hash(cell), hash(cell + vec2(1.0, 0.0)), f.x);
  float top = mix(hash(cell + vec2(0.0, 1.0)), hash(cell + 1.0), f.x);
  return mix(bottom, top, f.y);
}
