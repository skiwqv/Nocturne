// Pass 5. The flow carries itself: look back along the velocity and take what was there.
uniform sampler2D velocityMap;
uniform float fade;

void main() {
  vec2 cameFrom = uv - dt * texture(velocityMap, uv).xy / vec2(aspect, 1.0);
  outColor = texture(velocityMap, cameFrom) / (1.0 + fade * dt);
}
