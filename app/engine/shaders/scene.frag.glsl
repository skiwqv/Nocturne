// Pass 7. The picture: background, word, smoke and the glass bottle in front of them.
// The bottle has no mesh. It is a distance function: "how far is the nearest surface",
// and rays walk along it (raymarching).
//
// Two rules keep this shader quick to compile. On Windows it is translated to Direct3D,
// and breaking them took the first load from 1 second to 20:
// - read textures with textureLod, because plain texture() inside a loop makes the
//   compiler unroll that loop;
// - call the big functions from one place, because every call is pasted in full.
uniform sampler2D dyeMap;
uniform sampler2D wordMap;
uniform sampler2D labelMap;
uniform vec3 smokeA;
uniform vec3 smokeB;
uniform vec3 liquidTint;
uniform vec2 resolution;
uniform vec2 dyeTexel;
uniform vec3 bottle;          // x, y, scale. Measured in screen heights
uniform vec2 bottleRotation;  // around the vertical and the horizontal axis
uniform vec3 bottleSize;      // half width, half height, half depth
uniform float liquidLevel;
uniform float capLift;        // 0 closed, 1 taken away
uniform float wordVisibility;
uniform float shadeLeft;      // darkens the smoke behind the text
uniform float shadeRight;     // darkens the smoke behind the form
uniform vec2 shadeSpan;       // height where the left shade starts and where it is full

const int NOTHING = -1;
const int GLASS = 0;
const int CAVITY = 1;
const int CAP = 2;

// ---------- Smoke and word ----------

vec3 smokeColor(vec2 at) {
  vec2 dye = textureLod(dyeMap, at, 0.0).xy;
  float density = dye.x + dye.y;

  // Treat the density as a height map and light it from the upper left.
  vec2 slope = vec2(
    dot(textureLod(dyeMap, at + vec2(dyeTexel.x, 0.0), 0.0).xy - textureLod(dyeMap, at - vec2(dyeTexel.x, 0.0), 0.0).xy, vec2(1.0)),
    dot(textureLod(dyeMap, at + vec2(0.0, dyeTexel.y), 0.0).xy - textureLod(dyeMap, at - vec2(0.0, dyeTexel.y), 0.0).xy, vec2(1.0))
  );
  float light = dot(normalize(vec3(-slope * 1.5, 0.5)), normalize(vec3(-0.5, 0.75, 0.55)));
  light = mix(0.45, 1.25, smoothstep(-0.3, 1.0, light));

  vec3 color = (smokeA * dye.x + smokeB * dye.y) / (density + 1e-3);
  float opacity = 1.0 - exp(-density * density * 1.5 / (density * 0.55 + 0.22));
  color = mix(vec3(dot(color, vec3(0.3, 0.55, 0.15))), color, 0.86);
  color *= opacity * light;
  return color + color * opacity * opacity * 0.35;
}

// `wordBlur` is the mip level of the word: 0 is sharp.
vec3 background(vec2 at, float wordBlur) {
  float density = dot(textureLod(dyeMap, at, 0.0).xy, vec2(1.0));
  vec2 wide = dyeTexel * 3.0;
  vec2 slope = vec2(
    textureLod(dyeMap, at + vec2(wide.x, 0.0), 0.0).x - textureLod(dyeMap, at - vec2(wide.x, 0.0), 0.0).x,
    textureLod(dyeMap, at + vec2(0.0, wide.y), 0.0).x - textureLod(dyeMap, at - vec2(0.0, wide.y), 0.0).x
  );

  vec3 color = vec3(0.021, 0.017, 0.027);
  color += mix(smokeA, smokeB, at.y) * 0.03 * (1.0 - length(at - 0.5));
  color += smokeColor(at);

  // The smoke bends the letters. As the word dissolves it bends more and noise eats it.
  float dissolve = 1.0 - wordVisibility;
  float letter = textureLod(wordMap, at + slope * (0.006 + dissolve * 0.16), wordBlur).r;
  vec2 point = at * vec2(aspect, 1.0);
  float grain = noise(point * 9.0) * 0.65 + noise(point * 31.0) * 0.35;
  letter *= smoothstep(dissolve * 1.25 - 0.2, dissolve * 1.25, grain + 0.02);
  vec3 letterColor = mix(vec3(0.96, 0.93, 0.9), smokeColor(at) * 1.25 + 0.12, min(0.3, density * 0.4));
  color = mix(color, letterColor, letter);

  float left = smoothstep(shadeSpan.x, shadeSpan.y, at.y) * (1.0 - smoothstep(0.25, 0.72, at.x * aspect / max(aspect, 1.1)));
  color *= 1.0 - shadeLeft * left;
  color *= 1.0 - shadeRight * smoothstep(0.42, 0.66, at.x);
  // Always a little darker at the top, so the header stays readable over bright smoke.
  color *= 1.0 - 0.62 * smoothstep(0.82, 0.93, at.y);
  return color;
}

// ---------- Shape of the bottle ----------

float roundedBox(vec3 p, vec3 halfSize, float radius) {
  vec3 q = abs(p) - halfSize + radius;
  return length(max(q, 0.0)) + min(max(q.x, max(q.y, q.z)), 0.0) - radius;
}

float cylinder(vec3 p, float radius, float halfHeight, float bevel) {
  vec2 d = vec2(length(p.xz) - radius + bevel, abs(p.y) - halfHeight + bevel);
  return min(max(d.x, d.y), 0.0) + length(max(d, 0.0)) - bevel;
}

float glassDistance(vec3 p) {
  return roundedBox(p, bottleSize, 0.07);
}

// The hollow inside, with a thick glass bottom under it.
float cavityDistance(vec3 p) {
  return roundedBox(p - vec3(0.0, 0.055, 0.0), bottleSize - vec3(0.085, 0.115, 0.085), 0.05);
}

float capDistance(vec3 p) {
  float collar = cylinder(p - vec3(0.0, bottleSize.y + 0.075, 0.0), 0.15, 0.075, 0.012);
  if (capLift < 0.99) {
    return min(collar, cylinder(p - vec3(0.0, bottleSize.y + 0.36 + capLift * 1.1, 0.0), 0.235, 0.25, 0.03));
  }
  return min(collar, cylinder(p - vec3(0.0, bottleSize.y + 0.2, 0.0), 0.075, 0.06, 0.02));
}

float partDistance(vec3 p, int part) {
  return part == GLASS ? glassDistance(p) : part == CAVITY ? cavityDistance(p) : capDistance(p);
}

// The direction in which the distance grows fastest is the surface normal.
vec3 normalAt(vec3 p, int part) {
  vec2 e = vec2(0.0015, 0.0);
  return normalize(vec3(
    partDistance(p + e.xyy, part) - partDistance(p - e.xyy, part),
    partDistance(p + e.yxy, part) - partDistance(p - e.yxy, part),
    partDistance(p + e.yyx, part) - partDistance(p - e.yyx, part)
  ));
}

// ---------- Light ----------

// 1 between `from` and `to`, with soft edges.
float band(float x, float from, float to, float soft) {
  return smoothstep(from - soft, from + soft, x) * smoothstep(to + soft, to - soft, x);
}

// An imaginary photo studio around the bottle: this is what the glass reflects.
vec3 studio(vec3 direction) {
  float angle = atan(direction.x, direction.z);
  float height = direction.y;
  vec3 color = vec3(0.012, 0.011, 0.016);
  color += vec3(1.0, 0.96, 0.92) * (0.45 + 0.75 * smoothstep(-0.5, 0.7, height))
    * band(angle, -1.32, -0.72, 0.05) * band(height, -0.55, 0.75, 0.08);
  color += mix(smokeA, vec3(1.0), 0.35) * 0.95 * band(angle, 0.98, 1.2, 0.03) * band(height, -0.7, 0.85, 0.06);
  color += vec3(0.8) * band(height, 0.8, 0.97, 0.05) * 0.8;
  color += smokeB * 0.32 * band(angle, 1.7, 2.9, 0.25) * band(height, -0.6, 0.6, 0.3);
  return color;
}

// Glass reflects more at a grazing angle.
float fresnel(vec3 direction, vec3 normal, float base, float power) {
  return base + (1.0 - base) * pow(1.0 - max(0.0, dot(-direction, normal)), power);
}

vec2 bottleToScreen(vec2 p) {
  return clamp((bottle.xy + p * bottle.z) / vec2(aspect, 1.0), 0.002, 0.998);
}

// ---------- Tracing the bottle ----------

vec3 shadeCap(vec3 p, vec3 direction, mat3 toWorld, vec3 behind) {
  vec3 normal = normalAt(p, CAP);
  float reflection = fresnel(direction, normal, 0.06, 5.0);
  vec3 light = studio(toWorld * reflect(direction, normal));
  bool isMetal = p.y < bottleSize.y + 0.13 + (capLift > 0.99 ? 0.3 : 0.0);
  if (isMetal) return vec3(0.78, 0.7, 0.6) * (light * 0.9 + 0.05) + smokeColor(uv) * 0.12;

  vec3 lacquer = vec3(0.008, 0.007, 0.01) + light * (reflection + 0.16) + smokeB * 0.02 * max(0.0, normal.y);
  return mix(behind, lacquer, 1.0 - smoothstep(0.35, 0.95, capLift));
}

vec3 shadeGlass(vec3 p, vec3 direction, mat3 toWorld) {
  vec3 normal = normalAt(p, GLASS);
  float reflection = fresnel(direction, normal, 0.04, 5.0);
  vec3 reflected = studio(toWorld * reflect(direction, normal)) * min(1.0, reflection * 1.1 + 0.02);

  // The ray bends as it enters the glass, then looks for the hollow inside.
  vec3 ray = refract(direction, normal, 1.0 / 1.5);
  vec3 from = p + ray * 0.004;
  vec3 absorbed = vec3(1.0);
  vec3 glow = vec3(0.0);
  float travelled = 0.0;
  bool entersCavity = false;
  for (int i = 0; i < 40; i++) {
    float toCavity = cavityDistance(from + ray * travelled);
    if (toCavity < 0.001) {
      entersCavity = true;
      break;
    }
    travelled += max(toCavity, 0.002);
    if (glassDistance(from + ray * travelled) > 0.0 || travelled > 3.0) break;
  }

  if (entersCavity) {
    vec3 wall = from + ray * travelled;
    vec3 wallNormal = normalAt(wall, CAVITY);
    bool inLiquid = wall.y < liquidLevel;
    float wallReflection = pow(1.0 - max(0.0, dot(-ray, wallNormal)), 4.0);
    if (inLiquid) {
      vec3 bent = refract(ray, wallNormal, 1.5 / 1.38);
      if (dot(bent, bent) > 0.1) ray = bent;
    } else {
      glow += studio(toWorld * reflect(ray, wallNormal)) * 0.10;
    }
    glow += studio(toWorld * reflect(ray, wallNormal)) * wallReflection * 0.35;

    float depth = 0.01;
    for (int i = 0; i < 24; i++) {
      float toWall = -cavityDistance(wall + ray * depth);
      if (toWall < 0.001) break;
      depth += max(toWall, 0.004);
      if (depth > 2.0) break;
    }
    if (inLiquid) {
      // The longer the way through the perfume, the deeper its colour.
      absorbed *= exp(-(1.0 - liquidTint) * depth * 3.1);
      glow += liquidTint * 0.055 * min(1.0, depth * 2.0);
    }
    // The bright line where the liquid touches the front wall.
    glow += vec3(1.0, 0.96, 0.9) * 0.34 * smoothstep(0.013, 0.0, abs(wall.y - liquidLevel))
      * smoothstep(-0.2, 0.6, wallNormal.z);
    from = wall + ray * (depth + 0.004);
  }

  // On to the back of the bottle and out.
  float depth = 0.004;
  for (int i = 0; i < 40; i++) {
    float toSurface = -glassDistance(from + ray * depth);
    if (toSurface < 0.0008) break;
    depth += max(toSurface, 0.0015);
    if (depth > 3.0) break;
  }
  vec3 exitPoint = from + ray * depth;
  vec3 exitNormal = normalAt(exitPoint, GLASS);
  vec3 exitRay = refract(ray, -exitNormal, 1.5);
  bool trapped = dot(exitRay, exitRay) < 0.1; // total internal reflection
  if (trapped) exitRay = reflect(ray, exitNormal);

  vec3 worldPoint = toWorld * exitPoint;
  vec3 worldRay = toWorld * exitRay;
  vec3 seen;
  if (!trapped && worldRay.z < -0.12) {
    // The ray reaches the wall of smoke behind the bottle.
    // Bevelled edges squeeze a lot of background into one pixel. Blur it, or it sparkles.
    float flatness = min(abs(normal.z), abs(exitNormal.z));
    float blur = 5.0 * (1.0 - smoothstep(0.9, 0.999, flatness));
    float toBackdrop = min(4.0, (-1.1 - worldPoint.z) / worldRay.z);
    seen = background(bottleToScreen(worldPoint.xy + worldRay.xy * toBackdrop), blur);
  } else {
    seen = studio(worldRay) * 0.55 + smokeColor(bottleToScreen(worldPoint.xy + worldRay.xy * 0.9)) * 0.6;
  }

  vec3 color = seen * absorbed * 0.93 + glow + reflected;

  bool isFront = normal.z > 0.9;
  if (isFront) {
    vec2 onLabel = p.xy / (bottleSize.xy * 2.0) + 0.5;
    // How many texture pixels fall on one screen pixel decides which mip level to read.
    float labelPixels = bottleSize.x * 2.0 * bottle.z * resolution.y;
    float ink = textureLod(labelMap, onLabel, log2(float(textureSize(labelMap, 0).x) / labelPixels)).r;
    vec3 inkColor = vec3(0.97, 0.94, 0.9) * (0.72 + 0.28 * smoothstep(-0.6, 0.6, -p.x));
    color = mix(color, inkColor, ink * 0.95);
  }
  return color;
}

vec3 traceBottle(vec2 at, vec3 behind) {
  float cosYaw = cos(bottleRotation.x), sinYaw = sin(bottleRotation.x);
  float cosPitch = cos(bottleRotation.y), sinPitch = sin(bottleRotation.y);
  mat3 toWorld = mat3(cosYaw, 0.0, -sinYaw, 0.0, 1.0, 0.0, sinYaw, 0.0, cosYaw)
    * mat3(1.0, 0.0, 0.0, 0.0, cosPitch, sinPitch, 0.0, -sinPitch, cosPitch);
  // The bottle stays still and the camera turns around it, the other way.
  mat3 toBottle = transpose(toWorld);
  vec3 origin = toBottle * vec3(0.0, 0.0, 7.0);
  vec3 direction = toBottle * normalize(vec3(at, -7.0));

  float travelled = 5.0;
  int hit = NOTHING;
  vec3 p;
  for (int i = 0; i < 72; i++) {
    p = origin + direction * travelled;
    float toGlass = glassDistance(p);
    float toCap = capDistance(p);
    float nearest = min(toGlass, toCap);
    if (nearest < 0.0008) {
      hit = toGlass < toCap ? GLASS : CAP;
      break;
    }
    travelled += nearest;
    if (travelled > 9.0) break;
  }

  vec3 color = behind;
  if (hit == GLASS) color = shadeGlass(p, direction, toWorld);
  if (hit == CAP) color = shadeCap(p, direction, toWorld, behind);
  return min(color, vec3(2.0));
}

void main() {
  vec3 color = background(uv, 0.0);

  vec2 at = (uv * vec2(aspect, 1.0) - bottle.xy) / bottle.z;
  bool nearBottle = abs(at.x) < 0.95 && at.y > -bottleSize.y - 0.25 && at.y < bottleSize.y + 2.0;
  if (nearBottle) {
    // Four rays per pixel keep the edges smooth.
    float pixel = 1.0 / (resolution.y * bottle.z);
    vec3 sum = vec3(0.0);
    vec2 offset = vec2(-0.33, -0.12);
    for (int i = 0; i < 4; i++) {
      sum += traceBottle(at + pixel * offset, color);
      offset = vec2(-offset.y, offset.x); // a quarter turn
    }
    color = sum * 0.25;
  }

  // Soften highlights, lift the shadows a little, add film grain against banding.
  color /= 1.0 + max(0.0, max(color.r, max(color.g, color.b)) - 0.75) * 0.55;
  color = pow(max(color, 0.0), vec3(0.86));
  color += (hash(uv * resolution + time) - 0.5) * 0.022;
  outColor = vec4(color, 1.0);
}
