// Pass 2. Positive where air piles out of a cell, negative where it piles in.
uniform sampler2D velocityMap;

void main() {
  float right = texture(velocityMap, uv + vec2(texel.x, 0.0)).x;
  float left = texture(velocityMap, uv - vec2(texel.x, 0.0)).x;
  float top = texture(velocityMap, uv + vec2(0.0, texel.y)).y;
  float bottom = texture(velocityMap, uv - vec2(0.0, texel.y)).y;
  outColor = vec4(0.5 * (right - left + top - bottom), 0.0, 0.0, 1.0);
}
