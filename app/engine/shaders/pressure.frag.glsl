// Pass 3, repeated. One Jacobi step: each run brings the pressure closer to the one
// that would cancel the divergence.
uniform sampler2D pressureMap;
uniform sampler2D divergenceMap;

void main() {
  float right = texture(pressureMap, uv + vec2(texel.x, 0.0)).x;
  float left = texture(pressureMap, uv - vec2(texel.x, 0.0)).x;
  float top = texture(pressureMap, uv + vec2(0.0, texel.y)).x;
  float bottom = texture(pressureMap, uv - vec2(0.0, texel.y)).x;
  float divergence = texture(divergenceMap, uv).x;
  outColor = vec4((right + left + top + bottom - divergence) * 0.25, 0.0, 0.0, 1.0);
}
