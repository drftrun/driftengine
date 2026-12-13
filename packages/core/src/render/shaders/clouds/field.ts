/**
 * Where cloud is, and how thick: what every program that walks through it reads.
 *
 * A point is in a cloud in two steps. `cloudAt` says how much cover there is over it, from the plan of the sky,
 * for each layer and for what was put by hand, with how high it stands in its cloud. `thickness` carves that
 * with the noise: the body in billows, the rim in finer ones, wisps at the foot and cauliflower at the head.
 *
 * Every read takes the level of the noise that matches the stretch it stands for, `reach`: the width of a pixel
 * out there, or of a step. Nothing finer than a sample can hold is left to flicker as the view moves.
 */
/** Texels a side of the clouds' shadow map. */
export const SHADOW_SIZE = 512;

export const CLOUD_FIELD_GLSL = /* glsl */ `
uniform highp sampler3D uShape;
uniform highp sampler3D uDetail;
uniform highp sampler2D uGround;
/** What was put by hand, seen from above: how much is there, its top, and a spread head and its top. */
uniform highp sampler2D uMasses;
/** Each layer: its foot, its highest top, how much of the noise is not cloud (2 for none), 1 for a sheet. */
uniform vec4 uLayer[2];
/** Each layer: what it takes of light a metre, how fine its noise is, how uneven its cover, how full it gets. */
uniform vec4 uLayerLook[2];
/** The plan's corner, x and z, and one over its span each way. */
uniform vec4 uMassPlan;
/** The lowest foot of those, the highest top, how deep a spread head is, and what they take of light a metre. */
uniform vec4 uMassHeights;
/** How far the sky has drifted, x and z, wrapped to what the noise repeats in; how much a cloud has changed. */
uniform vec4 uDrift;
/** Which way the heads spread: the wind up there, a unit vector. */
uniform vec2 uLean;

const float GROUND_TILE = 1.0 / 48000.0;
const float SHEET_TILE = 1.0 / 24000.0;
const float REGION_TILE = 1.0 / 192000.0;
const float SHAPE_TILE = 1.0 / 3200.0;
const float DETAIL_TILE = 1.0 / 480.0;

/** What a point is in: how much cover, how high in its cloud, and which kind. */
struct Cover {
  float much;
  float height;
  float kind;
  float takes;
  float fine;
};

const float HEAP = 0.0;
const float SHEET = 1.0;
const float TOWER = 2.0;
const float HEAD = 3.0;

float ramp(float v, float a, float b) {
  return clamp((v - a) / max(b - a, 1e-4), 0.0, 1.0);
}

/** The level of a texture whose texels are as wide as reach, for one that repeats every one over tile metres. */
float levelOf(float reach, float tile, float texels) {
  return log2(max(reach * tile * texels, 1.0));
}

void layerAt(int i, vec3 p, vec3 w, float reach, inout Cover found) {
  vec4 layer = uLayer[i];
  if (layer.z >= 1.0 || p.y <= layer.x || p.y >= layer.y) return;
  vec4 look = uLayerLook[i];
  float much = 0.0;
  float height = 0.0;
  if (layer.w < 0.5) {
    float lod = min(levelOf(reach, GROUND_TILE, 512.0), 2.5);
    vec3 plan = textureLod(uGround, w.xz * GROUND_TILE, lod).rgb;
    float region = textureLod(uGround, w.xz * REGION_TILE + vec2(0.37, 0.71), 0.0).b;
    float need = clamp(layer.z + (0.5 - region) * look.z, -1.0, 0.995);
    /* The wider a heap the taller, and none of them the whole layer but the tallest. */
    float grown = 0.3 + 0.7 * plan.g * plan.g;
    height = (p.y - layer.x) / ((layer.y - layer.x) * grown);
    if (height >= 1.0) return;
    /* Flat at the foot, where the air is first cold enough, and domed above. */
    float girth = smoothstep(0.0, 0.06, height) * (1.0 - pow(smoothstep(0.3, 1.0, height), 1.6));
    float here = 1.0 - (1.0 - need) * girth;
    /* A broad rise that never quite fills, so that the noise carves the outline and not a blob's rim. */
    much = ramp(plan.r, here - 0.12, here + 0.4 + 0.08 * lod) * look.w;
  } else {
    float lod = min(levelOf(reach, SHEET_TILE, 512.0), 2.5);
    float cells = textureLod(uGround, w.xz * SHEET_TILE + vec2(0.13, 0.29), lod).a;
    height = (p.y - layer.x) / (layer.y - layer.x);
    float round = clamp(pow(max(height, 1e-4), 0.6) * 2.0 - 1.0, -1.0, 1.0);
    float here = 1.0 - (1.0 - layer.z) * (1.0 - round * round);
    much = ramp(cells, here - 0.05, here + 0.2 + 0.08 * lod);
  }
  if (much > found.much) {
    found = Cover(much, height, layer.w < 0.5 ? HEAP : SHEET, look.x, look.y);
  }
}

void massAt(vec3 p, float reach, inout Cover found) {
  if (uMassHeights.w <= 0.0 || p.y <= uMassHeights.x || p.y >= uMassHeights.y) return;
  vec3 from = vec3(p.x - uMassPlan.x, p.y, p.z - uMassPlan.y);
  /*
   * Leaned about by the broadest billows, so that no tower goes straight up. Eased between the volume's texels:
   * this moves a tower a kilometre, and the straight runs of a plain read would stand out as plates up its side.
   */
  vec3 at = vec3(from.x, from.y * 1.6, from.z) / 16000.0 * 16.0 - 0.5;
  vec3 within = fract(at);
  vec3 eased = (floor(at) + within * within * (3.0 - 2.0 * within) + 0.5) / 16.0;
  vec2 lean = textureLod(uShape, eased, 2.0).gb;
  vec2 uv = (from.xz + (lean - 0.5) * 0.16 * (uMassHeights.y - uMassHeights.x)) * uMassPlan.zw;
  if (uv.x <= 0.0 || uv.y <= 0.0 || uv.x >= 1.0 || uv.y >= 1.0) return;
  vec4 plan = textureLod(uMasses, uv, levelOf(reach, max(uMassPlan.z, uMassPlan.w), 512.0));
  float range = uMassHeights.y - uMassHeights.x;
  if (plan.r > 0.0) {
    float height = (p.y - uMassHeights.x) / max(range * plan.g, 1.0);
    if (height < 1.0) {
      /* Slow to fill from its rim and domed at its head, so that the billows are its outline and not a wall's. */
      float much = plan.r * smoothstep(0.0, 0.03, height) * (1.0 - pow(smoothstep(0.35, 1.0, height), 1.8));
      if (much > found.much) found = Cover(much, height, TOWER, uMassHeights.w, 0.5);
    }
  }
  if (plan.b > 0.0) {
    float deep = uMassHeights.z * (0.1 + plan.b);
    float top = uMassHeights.x + range * plan.a - uMassHeights.z * 0.08 * (1.0 - plan.b);
    float height = (p.y - top + deep) / deep;
    if (height > 0.0 && height < 1.0) {
      float much = ramp(plan.b, 0.0, 0.45) * smoothstep(0.0, 0.4, height) * (1.0 - smoothstep(0.85, 1.0, height));
      if (much > found.much) found = Cover(much, height, HEAD, uMassHeights.w * 0.65, 0.3);
    }
  }
}

Cover cloudAt(vec3 p, float reach) {
  Cover found = Cover(0.0, 0.0, HEAP, 0.0, 1.0);
  vec3 w = vec3(p.x + uDrift.x, p.y, p.z + uDrift.y);
  layerAt(0, p, w, reach, found);
  layerAt(1, p, w, reach, found);
  massAt(p, reach, found);
  return found;
}

/**
 * What a metre of it takes of light, and into inside how far within its outline the point is, below zero
 * outside: a walk finds where it crossed the outline from the two either side.
 */
float thickness(vec3 p, Cover cover, float reach, out float inside) {
  inside = -1.0;
  if (cover.much <= 0.0) return 0.0;
  vec3 q = vec3(p.x + uDrift.x, p.y, p.z + uDrift.y);
  if (cover.kind > 1.5) q = vec3(p.x - uMassPlan.x, p.y, p.z - uMassPlan.y);
  if (cover.kind > 2.5) {
    /* Drawn out along the wind, as ice is. */
    q = vec3(dot(q.xz, uLean) * 0.25, q.y * 1.4, dot(q.xz, vec2(-uLean.y, uLean.x)) * 0.8);
  }
  /* It billows upward slowly, and is another cloud in a few minutes. */
  q += vec3(uDrift.z * 0.6, -uDrift.z * 0.5, uDrift.z * 0.25);
  float tile = SHAPE_TILE * cover.fine;
  vec4 s = textureLod(uShape, q * tile, levelOf(reach, tile, 64.0));
  float shape = s.r * 0.55 + (s.g * 0.625 + s.b * 0.25 + s.a * 0.125) * 0.45;
  if (cover.kind > 1.5) shape = s.r * 0.25 + s.g * 0.5 + s.b * 0.25;
  /* Not divided by less than a third: toward a thin edge the whole division makes a razor of it. */
  inside = (shape - (1.0 - cover.much)) / max(cover.much, 0.35);
  if (cover.kind > 1.5) inside += 0.35 * cover.much * cover.much * cover.much;
  if (cover.kind > 2.5) inside = cover.much * 0.85 + (shape - 0.5) * 0.35 - 0.2;
  if (inside <= -0.4) return 0.0;
  float fine = DETAIL_TILE * cover.fine;
  float lod = levelOf(reach, fine, 32.0);
  float strength = 1.0 - smoothstep(1.5, 4.0, lod);
  if (strength > 0.05 && inside < 0.6 && inside > -0.35) {
    vec3 e = textureLod(uDetail, (q + (s.gba - 0.5) * 250.0) * fine, lod).rgb;
    float cells = e.r * 0.625 + e.g * 0.25 + e.b * 0.125;
    /* Wisps at the foot, and the same noise turned about for billows above. */
    float carve = mix(cells, 1.0 - cells, ramp(cover.height, 0.15, 0.5));
    if (cover.kind > 1.5) carve = mix(0.5, 1.0 - cells, 0.9);
    if (cover.kind > 2.5) carve = mix(0.5, cells, 0.4);
    /* About its mean, so that a cloud far off, whose rim has averaged away, is no larger for it. */
    inside -= (carve - 0.45) * 0.75 * strength * (1.0 - max(inside, 0.0) / 0.6);
  }
  /* No outline is sharper than its sample can hold. */
  float d = smoothstep(0.0, clamp(0.16 + reach / 450.0, 0.16, 0.6), inside);
  return d * sqrt(d) * cover.takes * clamp(cover.height / 0.04, 0.0, 1.0) * (0.6 + 0.4 * clamp(cover.height, 0.0, 1.0));
}

float takenAt(vec3 p, float reach) {
  float inside;
  Cover cover = cloudAt(p, reach);
  return thickness(p, cover, reach, inside);
}
`;

/**
 * The clouds' shadow, read: how much cloud stands between a point and the sun. The map holds, for each patch of
 * level ground, how much cloud is on the sun's line through it in all, and the height it is at on the whole and how
 * far it spreads about that, in kilometres: two numbers that change smoothly where the first and last of it jump.
 */
export const CLOUD_SHADOW_READ_GLSL = /* glsl */ `
uniform highp sampler2D uShadow;
/** The map's middle, x and z, half its width, and 1 where there is one. */
uniform vec4 uShadowPlan;
const float SHADOW_TEXELS = ${SHADOW_SIZE}.0;

/** How much cloud, and how far the map is to be believed: less and less toward its edge, and not at all past it. */
vec2 shadowAt(vec3 p, vec3 sun) {
  if (uShadowPlan.w < 0.5 || sun.y < 0.05) return vec2(0.0);
  vec2 uv = (p.xz - sun.xz * (p.y / sun.y) - uShadowPlan.xy) / (2.0 * uShadowPlan.z) + 0.5;
  float within = 1.0 - smoothstep(0.6, 0.98, 2.0 * length(uv - 0.5));
  if (within <= 0.0) return vec2(0.0);
  /* Four reads a texel apart: what staggers the map's samples cancels, and a cloud's shadow is soft anyway. */
  vec3 m = vec3(0.0);
  for (int i = 0; i < 4; i++) {
    vec2 aside = vec2((i & 1) == 0 ? 0.5 : -0.5, i < 2 ? 0.5 : -0.5) / SHADOW_TEXELS;
    m += textureLod(uShadow, uv + aside, 0.0).rgb;
  }
  m *= vec3(250.0, 250.0, 0.25);
  /* As if it lay evenly between two heights, which spreads it by their distance over the root of twelve. */
  float reaches = 1.732 * m.y + 120.0;
  return vec2(m.z * smoothstep(0.0, 1.0, (m.x + reaches - p.y) / max(2.0 * reaches, 300.0)), within);
}
`;
