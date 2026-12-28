// Pass 4. Air flows from high pressure to low. After this the flow neither piles up
// nor thins out, which is what makes it curl like smoke.
uniform sampler2D velocityMap;
uniform sampler2D pressureMap;

void main() {
  float right = texture(pressureMap, uv + vec2(texel.x, 0.0)).x;
  float left = texture(pressureMap, uv - vec2(texel.x, 0.0)).x;
  float top = texture(pressureMap, uv + vec2(0.0, texel.y)).x;
  float bottom = texture(pressureMap, uv - vec2(0.0, texel.y)).x;
  vec2 velocity = texture(velocityMap, uv).xy - 0.5 * vec2(right - left, top - bottom);
  outColor = vec4(velocity, 0.0, 1.0);
}
