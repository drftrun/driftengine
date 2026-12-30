import { SUN_SHADE_GLSL } from './sunShade.ts';
import { FOG_GLSL } from './fog.ts';
import { LAMP_SLOTS_GLSL } from './lampSlots.ts';
import { OUTPUT_TRANSFORM_GLSL } from './outputTransform.ts';

/**
 * Rain, snow and hail in the air, and what rain does where it lands.
 *
 * **Nothing is kept for a drop.** Where one is, is a hash of its number and of how many times it has come round, carried
 * by how far its kind has fallen and been blown since the field began (`falling.ts` adds that up). So ten thousand of them
 * cost the processor a few numbers a frame, and stand in the world and not on the lens: a camera that walks goes past them.
 *
 * **What makes it look like rain is what a bar lacks.** A streak is as long as the drop goes while a shutter is open, seen
 * from the camera as it moves; its sides are soft and it thins towards its tail; and one narrower than a pixel is drawn a
 * pixel wide and fainter by as much, so the far ones are a shimmer and not a scratch. It has no colour of its own: it bends
 * the light of whatever is behind it towards the eye, so it shows against the dark and beside a lamp, and at night where
 * there is no lamp hardly at all.
 *
 * **Everything is worked out at the corners**, light and haze too, since a drop is a few pixels wide: what is left for a
 * pixel is its shape. On a phone that is the difference between rain and no rain.
 *
 * What it gives up: a drop bends light by a formula and not by the picture behind it, and one shaded by the sun's map is
 * lit or not as a whole. What would make it wrong is a camera held so close to one that its shape is the subject.
 *
 * No backticks below, comments included: these are template literals.
 */

/** Sizes, speeds and shells come in fours: `falling.ts` fills four of each. */
export const FALLING_CLASSES = 4;
/** How many blows may part it at once: a number of each for one vector. */
export const FALLING_BLOWS = 4;
/** What a kind is drawn as, which the fragment asks. */
export const FALLING_RAIN = 0;
export const FALLING_SNOW = 1;
export const FALLING_HAIL = 2;

const SHARED = `
uniform mat4 uViewProj;
uniform vec3 uCameraPos;
/* What falls in the light: its own tint, and how much of a lamp or a sun behind it comes through towards the eye. */
uniform vec4 uTint;
uniform vec3 uDirectionalDir;
uniform vec3 uDirectionalColor;
uniform vec3 uAmbient;
uniform vec3 uAmbientGround;
/* The highest thing rain meets in each column round the viewer, in metres: cells across, cells a metre, and whether there is one. */
uniform highp sampler2D uCover;
uniform vec4 uCoverAt;
/* World to the map of what rain does not reach, drawn from where the rain comes from; its layer, or less than 0 for none, its
   texels across, how deep it goes in metres. */
uniform mat4 uShelterMatrix;
uniform vec4 uShelter;
/* Which way what falls goes, of length 1. */
uniform vec3 uFallsTo;
${SUN_SHADE_GLSL}
${LAMP_SLOTS_GLSL}
${FOG_GLSL}

/* Three numbers from 0 to 1 out of three whole ones, by integers alone: the same on every device. */
vec3 chance(int a, int b, int c) {
  uvec3 v = uvec3(uint(a), uint(b), uint(c)) * 1664525u + 1013904223u;
  v.x += v.y * v.z;
  v.y += v.z * v.x;
  v.z += v.x * v.y;
  v ^= v >> 16u;
  v.x += v.y * v.z;
  v.y += v.z * v.x;
  v.z += v.x * v.y;
  return vec3(v >> 8u) / 16777216.0;
}

/* The copy nearest the eye of a place that comes round every so many metres. */
vec2 nearestCopy(vec2 at, vec2 eye, float every) {
  return at - floor((at - eye) / every + 0.5) * every;
}

/* How high the highest thing is that rain meets in this column, or a long way down where nobody knows. */
float coverIn(vec2 at) {
  if (uCoverAt.w <= 0.0) return -1.0e6;
  int side = int(uCoverAt.x);
  vec2 from = abs(at - uCameraPos.xz) * uCoverAt.y;
  if (max(from.x, from.y) > uCoverAt.x * 0.5 - 1.0) return -1.0e6;
  /* A power of two of them, so a mask brings a place round and not a division: a device's is not exact. */
  ivec2 cell = ivec2(floor(at * uCoverAt.y)) & ivec2(side - 1);
  return texelFetch(uCover, cell, 0).r;
}

/* How deep the map of what is sheltered says the first thing is, on the way a drop comes, from 0 to 1. */
float shelterDepth(vec2 at) {
  return textureLod(uSunShadows, vec3(at, uShelter.x), 0.0).r;
}

/* Whether a drop here has come all the way down with nothing over it. */
float isOpen(vec3 at) {
  /* Nor has it gone on through the water it fell into. */
  if (at.y < uFogRange.w || at.y < coverIn(at.xz)) return 0.0;
  if (uShelter.x < 0.0) return 1.0;
  vec4 clip = uShelterMatrix * vec4(at, 1.0);
  vec3 p = clip.xyz * 0.5 + 0.5;
  if (max(abs(p.x - 0.5), abs(p.y - 0.5)) > 0.499 || p.z > 1.0) return 1.0;
  return (p.z - shelterDepth(p.xy)) * uShelter.z > 0.05 ? 0.0 : 1.0;
}

/* The light a drop or a flake sends to the eye: the sky's from all round it, and the sun's and each lamp's, most of it
   onward: with the light behind it one shines, and with it behind the eye it is grey. */
vec3 lightOn(vec3 at, float white) {
  vec3 toEye = normalize(uCameraPos - at);
  vec3 lit = mix(uAmbientGround, uAmbient, 0.7) * mix(0.75, 1.0, white);
  float through = max(dot(-uDirectionalDir, toEye), 0.0);
  float on = through * through;
  lit += uDirectionalColor * sunShade(at) * mix(0.10 + uTint.w * on * on * on, 0.42 + 0.5 * on, white);
  for (int i = 0; i < MAX_LIGHTS; i++) {
    if (i >= uLightCount) break;
    vec3 toward;
    float reach = lampReach(i, at, true, toward);
    if (reach <= 0.0) continue;
    through = max(dot(-toward, toEye), 0.0);
    on = through * through;
    lit += uLightColor[i] * reach * mix(0.22 + uTint.w * on * on, 0.5 + 0.6 * on, white);
  }
  return lit * uTint.rgb;
}

/* That light with the haze in front of it. */
vec3 inTheAir(vec3 light, vec3 at) {
  float far = distance(at, uCameraPos);
  return mix(light * waterTakes(far, at.y), mediumColorAt(upTo(far, at.y)), mediumFog(far, at.y));
}
`;

export const FALLING_VERT = `#version 300 es
/* The eye's own movement, in metres a second, which a streak is seen against. */
uniform vec3 uEyeMoves;
/* Half as wide and half as high as the box round the eye it falls in, the seconds a shutter is open, and the field's clock. */
uniform vec4 uBox;
/* How wide a drop or a flake is in metres, how solid, its kind, and how many there are. */
uniform vec4 uPiece;
/* How many metres a pixel is across at one metre away, how near the eye one is let go, and how far and how often it sways. */
uniform vec4 uSight;
/* For each class, how far it has been carried along x, has fallen, and has been carried along z, and how fast it falls. */
uniform vec4 uGone[${FALLING_CLASSES}];
/* How large each class is beside the others. */
uniform vec4 uSizes;
/* The wind that carries it, in metres a second. */
uniform vec3 uCarries;
/* Blows that part it: where each is and how far it reaches; how far it pushes now, in metres; and how fast that grows. */
uniform vec4 uBlows[${FALLING_BLOWS}];
uniform vec4 uBlowPush;
uniform vec4 uBlowGoes;
${SHARED}

out vec2 vUv;
out vec3 vColor;
out float vAlpha;
/* Its kind, a number of its own, and how many pixels across it is. */
flat out vec3 vPiece;

/* A quarter are within a quarter of the way, two fifths within half, and the rest anywhere: as many to a piece of the
   picture near as far. Powers of two, so that one distance carried comes round for all of them. */
float shellOf(int i) {
  int k = (i / ${FALLING_CLASSES}) % 8;
  return k < 2 ? 0.25 : k < 5 ? 0.5 : 1.0;
}

void main() {
  int i = gl_InstanceID;
  int kind = i % ${FALLING_CLASSES};
  vec4 gone = uGone[kind];
  float shell = shellOf(i);
  float wide = uBox.x * shell * 2.0;
  float high = uBox.y * shell * 2.0;
  vec3 own = chance(i, 11, 7);

  /* Down the column: which of the copies of it, one over another without end, is the one near the eye now. */
  float y = own.y * high - gone.y;
  int copy = int(floor((y - uCameraPos.y) / high + 0.5));
  y -= float(copy) * high;
  vec3 where = chance(i, copy & 63, 23);
  vec2 across = nearestCopy(where.xz * wide + gone.xz, uCameraPos.xz, wide);
  vec3 at = vec3(across.x, y, across.y);

  /* A flake goes from side to side and round, and with its neighbours in the eddies of the air. */
  vec3 velocity = vec3(uCarries.x, -gone.w, uCarries.z);
  if (uSight.z > 0.0) {
    float turn = 6.2831853 * uSight.w * (0.6 + 0.8 * own.x);
    float when = uBox.w * turn + own.z * 6.2831853;
    float far = uSight.z * (0.5 + own.y);
    at.x += sin(when) * far;
    at.z += cos(when * 0.83 + own.x * 5.0) * far;
    velocity.x += cos(when) * far * turn;
    velocity.z -= sin(when * 0.83 + own.x * 5.0) * far * turn * 0.83;
    vec3 eddy = sin(at.zxy * 0.55 + vec3(0.7, 0.5, 0.9) * uBox.w);
    at += eddy * uSight.z * 1.4;
  }

  /* Away from a blow, the nearest the furthest, and leaning as it goes. */
  for (int k = 0; k < ${FALLING_BLOWS}; k++) {
    if (uBlowPush[k] == 0.0) continue;
    vec3 away = at - uBlows[k].xyz;
    float apart = max(length(away), 1.0e-3);
    float near = max(1.0 - apart / uBlows[k].w, 0.0);
    near *= near;
    at += away / apart * near * uBlowPush[k];
    velocity += away / apart * near * uBlowGoes[k];
  }

  vec3 toEye = uCameraPos - at;
  float far = max(length(toEye), 1.0e-3);
  toEye /= far;
  vec3 from = abs(at - uCameraPos) / vec3(wide * 0.5, high * 0.5, wide * 0.5);
  float inside = 1.0 - smoothstep(0.75, 1.0, max(from.x, max(from.y, from.z)));
  float alive = clamp((uPiece.w - float(i)) / (uPiece.w * 0.08 + 1.0), 0.0, 1.0);
  float alpha = uPiece.y * inside * alive * smoothstep(uSight.y * 0.35, uSight.y, far) * isOpen(at) *
    (1.0 - inWater(upTo(far, at.y)));

  /* As wide as it is, and never under a pixel: what it would have covered is made up for in how faint it is. */
  float size = uPiece.x * uSizes[kind] * (0.8 + 0.4 * where.y) * 0.5;
  float pixel = far * uSight.x;
  float half_ = max(size, pixel * 0.62);
  bool falls = uPiece.z < 0.5;
  /* Close to the eye it is out of focus: wider, and fainter for it. */
  float blur = clamp(1.0 - far / max(uSight.y * 2.5, 1.0e-3), 0.0, 1.0);
  half_ *= 1.0 + blur * (falls ? 1.2 : 2.5);
  float thin = size / half_;
  alpha *= falls ? thin : thin * thin;

  /* Along its way while the shutter is open, as the eye sees it that moves itself. */
  vec3 streak = (velocity - uEyeMoves) * uBox.z;
  vec3 seen = streak - toEye * dot(streak, toEye);
  float along = length(seen);
  vec2 corner = vec2(float(gl_VertexID & 1) * 2.0 - 1.0, float(gl_VertexID >> 1) * 2.0 - 1.0);
  vec3 up;
  vec3 side;
  float reach = half_;
  if (falls || along > half_ * 1.5) {
    up = along > 1.0e-5 ? seen / along : vec3(0.0, 1.0, 0.0);
    side = cross(up, toEye);
    reach = half_ + along * 0.5;
    if (!falls) alpha *= half_ / reach;
  } else {
    vec3 reference = abs(toEye.y) > 0.99 ? vec3(1.0, 0.0, 0.0) : vec3(0.0, 1.0, 0.0);
    side = normalize(cross(reference, toEye));
    up = cross(toEye, side);
    float roll = own.z * 6.2831853 + uBox.w * (own.x - 0.5) * 2.4;
    vec3 turned = side * cos(roll) + up * sin(roll);
    up = up * cos(roll) - side * sin(roll);
    side = turned;
  }

  vUv = corner;
  /* How finely it is seen: one out of focus has no more shape than one far away. */
  vPiece = vec3(uPiece.z, own.x * 0.999 + 0.0005, half_ / pixel * 2.0 * (1.0 - min(blur * 2.0, 0.9)));
  vAlpha = alpha;
  if (alpha <= 0.002) {
    vColor = vec3(0.0);
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    return;
  }
  vColor = inTheAir(lightOn(at, falls ? 0.0 : 1.0), at);
  gl_Position = uViewProj * vec4(at + side * corner.x * half_ + up * corner.y * reach, 1.0);
}
`;

export const FALLING_FRAG = `#version 300 es
precision highp float;
in vec2 vUv;
in vec3 vColor;
in float vAlpha;
flat in vec3 vPiece;
out vec4 outColor;
${OUTPUT_TRANSFORM_GLSL}

/* A flake is a few crystals caught in one another, and no two are. Close to, a third of them are one crystal of six arms. */
float flake(vec2 at, float own, float pixels) {
  float r = length(at);
  float soft = 1.0 - smoothstep(0.15, 1.0, r);
  if (pixels < 4.0) return soft;
  float lumps = 0.0;
  float turn = own * 40.0;
  for (int k = 0; k < 6; k++) {
    float a = turn + float(k) * 2.399963;
    vec2 middle = vec2(cos(a), sin(a)) * (0.1 + 0.42 * fract(own * 91.0 + float(k) * 0.37));
    float far = length(at - middle) / (0.3 + 0.28 * fract(own * 53.0 + float(k) * 0.61));
    lumps += exp(-far * far * 2.6) * 0.55;
  }
  float shape = mix(soft, min(lumps, 1.0) * (1.0 - smoothstep(0.7, 1.0, r)), clamp((pixels - 4.0) / 5.0, 0.0, 1.0));
  if (own < 0.33 && pixels > 14.0) {
    float angle = atan(at.y, at.x) * 3.0 + turn;
    float arm = 1.0 - smoothstep(0.0, 0.22 + 0.35 * fract(r * 4.0), abs(sin(angle)) * r * 2.2);
    float star = max(arm, 1.0 - smoothstep(0.08, 0.24, r)) * (1.0 - smoothstep(0.75, 1.0, r));
    shape = mix(shape, star, clamp((pixels - 14.0) / 10.0, 0.0, 1.0));
  }
  return shape;
}

void main() {
  float shape;
  vec3 color = vColor;
  if (vPiece.x < 0.5) {
    /* Soft across; a full head, and a tail that thins. */
    float across = exp(-vUv.x * vUv.x * 3.2);
    float along = smoothstep(-1.0, 0.1, vUv.y) * (1.0 - smoothstep(0.82, 1.0, vUv.y));
    shape = across * along * (0.86 + 0.14 * sin(vUv.y * 9.0 + vPiece.y * 60.0));
  } else if (vPiece.x < 1.5) {
    shape = flake(vUv, vPiece.y, vPiece.z);
  } else {
    float r = length(vUv);
    shape = 1.0 - smoothstep(0.72, 1.0, r);
    color *= 1.15 - 0.45 * r * r - 0.2 * vUv.y;
  }
  float alpha = vAlpha * shape;
  if (alpha <= 0.002) discard;
  outColor = vec4(applyOutputTransform(color), alpha);
}
`;

/**
 * A drop landing: a low crown, and what it throws up falling back, over in a third of a second. Hail bounces instead.
 *
 * Where it lands is the first thing in its column, read off the same map that keeps rain from under a roof, so a splash
 * is on the table, the roof or the ground and never in the air.
 */
export const SPLASH_VERT = `#version 300 es
/* How far from the eye they are drawn, how large one is, in metres, how many, and the field's clock. */
uniform vec4 uSplash;
/* The ground's height where there is no map to ask, whether it is known, how many metres a pixel is across at one metre away,
   and the kind. */
uniform vec4 uSplashAt;
/* How solid one is as it lands. */
uniform float uSplashSolid;
${SHARED}

out vec2 vUv;
out vec3 vColor;
out float vAlpha;
/* A number of its own, and how far through it is, from 0 to 1; and its kind. */
flat out vec3 vPiece;

/* Where rain that comes down this column lands, and in w whether it lands on anything that lies flat enough to splash. */
vec4 landing(vec2 at) {
  if (uShelter.x >= 0.0) {
    /* From the eye's own height along the way it falls: the map is drawn along it. */
    vec3 start = vec3(at.x, uCameraPos.y, at.y);
    vec3 p = (uShelterMatrix * vec4(start, 1.0)).xyz * 0.5 + 0.5;
    if (max(abs(p.x - 0.5), abs(p.y - 0.5)) > 0.49) return vec4(0.0);
    float texel = 1.0 / uShelter.y;
    float here = shelterDepth(p.xy);
    if (here >= 0.9999) return vec4(0.0);
    float beside = shelterDepth(p.xy + vec2(texel, 0.0));
    float ahead = shelterDepth(p.xy + vec2(0.0, texel));
    float step_ = max(abs(beside - here), abs(ahead - here)) * uShelter.z;
    float across = uShelter.w * texel;
    return vec4(start + uFallsTo * (here - p.z) * uShelter.z, step_ < across * 1.6 + 0.02 ? 1.0 : 0.0);
  }
  float top = coverIn(at);
  if (top > -9.0e5) return vec4(at.x, top, at.y, 1.0);
  return vec4(at.x, uSplashAt.x, at.y, uSplashAt.y);
}

void main() {
  int i = gl_InstanceID;
  vec3 own = chance(i, 5, 3);
  float lasts = mix(0.26, 0.42, own.x) * (uSplashAt.w > 1.5 ? 1.5 : 1.0);
  float when = uSplash.w / lasts + own.y * 64.0;
  float round_ = floor(when);
  float age = when - round_;
  vec3 where = chance(i, int(round_) & 1023, 41);
  float wide = uSplash.x * 2.0;
  vec4 land = landing(nearestCopy(where.xz * wide, uCameraPos.xz, wide));
  /* What lies under water is not splashed on. */
  if (land.y < uFogRange.w || uUnderwater.x >= 1.0) land.w = 0.0;

  vec3 toEye = uCameraPos - land.xyz;
  float far = max(length(toEye), 1.0e-3);
  float size = uSplash.y * mix(0.55, 1.35, where.y);
  float pixel = far * uSplashAt.z;
  float alive = clamp((uSplash.z - float(i)) / (uSplash.z * 0.08 + 1.0), 0.0, 1.0);
  /* One smaller than a few pixels is a speck that comes and goes: let go before it is. */
  float alpha = uSplashSolid * land.w * alive * smoothstep(1.5, 5.0, size / pixel) *
    (1.0 - smoothstep(0.7, 1.0, length(land.xz - uCameraPos.xz) / uSplash.x)) * (1.0 - age * age);

  vec2 corner = vec2(float(gl_VertexID & 1) * 2.0 - 1.0, float(gl_VertexID >> 1));
  vUv = corner;
  vPiece = vec3(where.y * 0.999, age, uSplashAt.w);
  vAlpha = alpha;
  if (alpha <= 0.004) {
    vColor = vec3(0.0);
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    return;
  }
  vec3 side = normalize(vec3(toEye.z, 0.0, -toEye.x) + vec3(1.0e-5, 0.0, 0.0));
  vec3 up = normalize(mix(vec3(0.0, 1.0, 0.0), cross(toEye / far, side), 0.35));
  vec3 at = land.xyz + side * corner.x * size + up * (corner.y * size * 1.1 - size * 0.12) + toEye / far * 0.01;
  vColor = inTheAir(lightOn(land.xyz + vec3(0.0, 0.06, 0.0), uSplashAt.w > 1.5 ? 1.0 : 0.25), land.xyz);
  gl_Position = uViewProj * vec4(at, 1.0);
}
`;

export const SPLASH_FRAG = `#version 300 es
precision highp float;
in vec2 vUv;
in vec3 vColor;
in float vAlpha;
flat in vec3 vPiece;
out vec4 outColor;
${OUTPUT_TRANSFORM_GLSL}

float spot(vec2 at, vec2 middle, float r) {
  vec2 d = at - middle;
  return 1.0 - smoothstep(r * 0.35, r, length(d));
}

void main() {
  float own = vPiece.x;
  float age = vPiece.y;
  float shape = 0.0;
  if (vPiece.z > 1.5) {
    /* A hailstone: up, over and down, lower the second time. */
    float t = fract(age * 1.6);
    float height = 0.75 * 4.0 * t * (1.0 - t) * (age < 0.62 ? 1.0 : 0.35);
    shape = spot(vUv, vec2((own - 0.5) * 1.2 * age, 0.1 + height), 0.11);
  } else {
    /* What it throws up, each its own way, and gravity on all of them. */
    for (int k = 0; k < 6; k++) {
      float a = fract(own * 17.0 + float(k) * 0.618);
      float b = fract(own * 57.0 + float(k) * 0.377);
      vec2 thrown = vec2((a - 0.5) * 1.7 * age, 0.12 + (1.3 + b) * age - (1.7 + b * 0.6) * age * age);
      shape = max(shape, spot(vUv, thrown, 0.10 * (1.0 - 0.6 * age)) * step(0.1, thrown.y + 0.02));
    }
    /* And the crown it comes out of: a ring that opens on the ground, seen from the side. */
    float ring = length(vec2(vUv.x, (vUv.y - 0.12) * 3.4));
    float open = 0.12 + 0.62 * sqrt(age);
    shape = max(shape, (1.0 - smoothstep(0.02, 0.13, abs(ring - open))) * 0.55 * (1.0 - age));
  }
  float alpha = vAlpha * shape;
  if (alpha <= 0.004) discard;
  outColor = vec4(applyOutputTransform(vColor), alpha);
}
`;
