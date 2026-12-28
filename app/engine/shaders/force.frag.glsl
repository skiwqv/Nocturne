// Pass 1. Everything that pushes the air: swirls, rising smoke, emitters, the cursor.
uniform sampler2D velocityMap;
uniform sampler2D dyeMap;
uniform vec4 emitters[4];      // x, y, radius, amount of dye
uniform vec2 emitterForces[4];
uniform vec2 pointer;
uniform vec2 pointerPush;
uniform float buoyancy;
uniform float curl;

// How fast the air spins around this point.
float spin(vec2 at) {
  return texture(velocityMap, at + vec2(texel.x, 0.0)).y
    - texture(velocityMap, at - vec2(texel.x, 0.0)).y
    - texture(velocityMap, at + vec2(0.0, texel.y)).x
    + texture(velocityMap, at - vec2(0.0, texel.y)).x;
}

void main() {
  vec2 velocity = texture(velocityMap, uv).xy;
  vec2 point = uv * vec2(aspect, 1.0);
  float density = dot(texture(dyeMap, uv).xy, vec2(1.0));

  // Vorticity confinement: the coarse grid blurs small swirls, this winds them up again.
  vec2 towardsSpin = vec2(
    abs(spin(uv + vec2(0.0, texel.y))) - abs(spin(uv - vec2(0.0, texel.y))),
    abs(spin(uv - vec2(texel.x, 0.0))) - abs(spin(uv + vec2(texel.x, 0.0)))
  );
  towardsSpin /= length(towardsSpin) + 1e-4;
  velocity += dt * curl * spin(uv) * towardsSpin;

  velocity.y += dt * buoyancy * min(density, 1.2);

  // A slow draught. It is the curl of a noise field, so it never compresses the air.
  float e = 0.01;
  vec2 p = point * 2.3 + vec2(time * 0.05, -time * 0.11);
  vec2 draught = vec2(
    noise(p + vec2(0.0, e)) - noise(p - vec2(0.0, e)),
    noise(p - vec2(e, 0.0)) - noise(p + vec2(e, 0.0))
  ) / (2.0 * e);
  velocity += dt * 0.16 * draught * 0.35 * min(1.0, density * 2.0 + 0.15);

  for (int i = 0; i < 4; i++) {
    vec2 offset = point - emitters[i].xy;
    float radius = emitters[i].z;
    velocity += emitterForces[i] * dt * exp(-dot(offset, offset) / (radius * radius));
  }

  vec2 fromPointer = point - pointer;
  velocity += pointerPush * exp(-dot(fromPointer, fromPointer) / 0.006);

  // Air resistance, stronger at the screen edges so the smoke does not bounce back.
  vec2 edge = smoothstep(vec2(0.0), vec2(0.03), min(uv, 1.0 - uv));
  velocity *= 1.0 - dt * 0.35;
  velocity *= mix(0.9, 1.0, edge.x * edge.y);

  outColor = vec4(clamp(velocity, -3.0, 3.0), 0.0, 1.0);
}
