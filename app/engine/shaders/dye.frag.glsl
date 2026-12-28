// Pass 6. The flow carries the dye. Two channels, one for each smoke colour of the scene.
uniform sampler2D dyeMap;
uniform sampler2D velocityMap;
uniform sampler2D wordMap;
uniform vec4 emitters[4];     // x, y, radius, amount of dye
uniform vec2 emitterDyes[4];  // how much of each colour
uniform vec2 pointer;
uniform float pointerDye;
uniform float fade;
uniform float wordRelease;    // above 0 while the word turns into smoke

void main() {
  vec2 screen = vec2(aspect, 1.0);
  vec2 cameFrom = uv - dt * texture(velocityMap, uv).xy / screen;
  vec4 dye = texture(dyeMap, cameFrom);

  // Moving the dye blurs it a little every frame. Sharpen it back, but never past its
  // neighbours, or bright dots would grow out of nothing.
  vec4 right = texture(dyeMap, cameFrom + vec2(texel.x, 0.0));
  vec4 left = texture(dyeMap, cameFrom - vec2(texel.x, 0.0));
  vec4 top = texture(dyeMap, cameFrom + vec2(0.0, texel.y));
  vec4 bottom = texture(dyeMap, cameFrom - vec2(0.0, texel.y));
  dye += (dye - (right + left + top + bottom) * 0.25) * 0.07;
  dye = clamp(dye, min(min(right, left), min(top, bottom)), max(max(right, left), max(top, bottom)));

  dye /= 1.0 + fade * dt;

  vec2 point = uv * screen;
  for (int i = 0; i < 4; i++) {
    vec2 offset = point - emitters[i].xy;
    float radius = emitters[i].z;
    float flicker = 0.25 + 1.5 * noise(point * 26.0 + vec2(time * 1.7, -time * 2.0) + float(i) * 9.0);
    float amount = emitters[i].w * exp(-dot(offset, offset) / (radius * radius)) * flicker;
    dye.xy += dt * amount * emitterDyes[i];
  }

  vec2 fromPointer = point - pointer;
  dye.xy += pointerDye * exp(-dot(fromPointer, fromPointer) / 0.0025) * vec2(0.5);

  dye.xy += dt * wordRelease * texture(wordMap, uv).r * vec2(0.5, 0.8);

  outColor = vec4(clamp(dye.xy, 0.0, 2.2), 0.0, 1.0);
}
