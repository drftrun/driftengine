/**
 * A surface looked into: `SurfaceMaterial.relief`, packed into `uReliefMap` by `surfaceRelief.ts`,
 * where what it is for and what it gives up is said.
 *
 * **The eye's line is walked down through the heights**, evenly, until the picture stands above it,
 * and the crossing is then narrowed between the last two steps. Evenly and not by halves from the
 * start, because a halving walks straight past a bar thinner than its first step. **A step is never
 * finer than a pixel**: the walk is as long on screen as the shift is, so a surface far away or seen
 * square on takes a step or none, and one near and at a shallow angle takes all it is allowed.
 *
 * **Which way is down the picture comes from how the place and the coordinates change together across
 * the pixel**: the gradient of each coordinate along the surface, in repeats a metre. So a depth in
 * metres is one at any repeat, stretch or mirroring of the maps, and the two backends agree, since both
 * sides of that division turn over together where `dFdy` does.
 *
 * **Every read past the first is `textureGrad` at the gradients the surface had before it was
 * shifted.** Two neighbours may look into different grooves, and the jump between them, taken for a
 * gradient, reads a level as coarse as the jump: a dotted line along every edge. `mapReads.ts` gives
 * the maps the same gradients for the same reason. Explicit ones are also what lets the walk stop
 * where it lands: AGENTS.md 2026-08-07.
 *
 * **What the material leaves out is taken from the heights**: their slope is its normal where it has no
 * normal map, and their hollows its occlusion where it has no ORM map.
 *
 * **A lit switch, `SURFACE_RELIEF`**, off until a material first asks, declared after `lean.ts`'s so
 * each switch before it keeps its id. Compiled out, its two vectors are not declared and its calls are
 * constants.
 */
import { MAX_RELIEF_SHADE, MAX_RELIEF_STEPS } from '../../surfaceRelief.ts';

export function reliefGlsl(on: boolean): string {
  if (!on) {
    return /* glsl */ `
const bool SURFACE_RELIEF = false;  // wgsl:override
const vec2 rDx = vec2(0.0);
const vec2 rDy = vec2(0.0);
bool relieved() { return false; }
bool reliefWaters() { return false; }
vec2 reliefShift() { return vec2(0.0); }
void reliefBegin(inout vec3 at, vec2 dx, vec2 dy) {}
void reliefSurface(inout vec3 albedo, inout float occlusion, inout float roughness, inout float metal) {}
vec3 reliefNormal(vec3 n) { return n; }
float reliefPolish(float reflectivity) { return reflectivity; }
float reliefSunShade(vec3 l) { return 1.0; }
float reliefLampShade(vec3 l) { return 1.0; }
`;
  }
  return /* glsl */ `
/* Whether this program looks into surfaces. Off but where a material has asked: relief.ts. */
const bool SURFACE_RELIEF = true;  // wgsl:override
/*
 * Two vectors, as surfaceRelief.ts packs them: the depth in metres, or below zero in repeats (x),
 * the layer plus one in eights, the channel in twos and the slot in ones (y), the eye's steps (z) and a
 * shadow's, below zero where every lamp casts one (w); the furthest slide in depths (x), how far
 * under the top water stands as a share of the depth, past 1 for none (y), its clarity in metres (z)
 * and its colour, three square roots of eight bits (w).
 */
uniform vec4 uReliefMap[2]; // wgsl:material

/* What the walk found, for everything after it: the shift in the maps' coordinates and their gradients
   before it; a metre's worth of each coordinate along the surface; the depth in metres. */
vec2 rShift;
vec2 rAt;
vec2 rDx;
vec2 rDy;
vec3 rU;
vec3 rV;
vec3 rOut;
vec4 rChannel;
float rLayer;
float rMetres;
/* How deep the point lies, as a share of the depth, how much of it is under water, and by how much. */
float rDeep;
float rWet;
float rUnder;

bool relieved() { return uReliefMap[0].z > 0.0; }
bool reliefWaters() {
  if (SURFACE_RELIEF) return relieved() && uReliefMap[1].y < 1.5;
  return false;
}
vec2 reliefShift() {
  if (SURFACE_RELIEF && relieved()) return rShift;
  return vec2(0.0);
}

/* How deep the picture is at a place: 0 at the surface, 1 at its deepest. */
float reliefDepth(vec2 at, vec2 dx, vec2 dy) {
  vec4 texel;
  if ((int(uReliefMap[0].y) & 1) != 0) texel = textureGrad(uNormalMap, vec3(at, rLayer), dx, dy);
  else texel = textureGrad(uModelMap, vec3(at, rLayer), dx, dy);
  return 1.0 - dot(texel, rChannel);
}

/* Follow the eye down from \`at\`, and move \`at\` to where it lands. Under a branch on a uniform. */
void reliefBegin(inout vec3 at, vec2 dx, vec2 dy) {
  rShift = vec2(0.0);
  rDeep = 0.0;
  rWet = 0.0;
  rUnder = 0.0;
  if (!relieved()) return;
  int code = int(uReliefMap[0].y);
  rLayer = code >= 8 ? float((code >> 3) - 1) : at.z;
  rChannel = vec4(equal(ivec4((code >> 1) & 3), ivec4(0, 1, 2, 3)));
  rDx = dx;
  rDy = dy;
  vec3 toEye = normalize(uCameraPos - vWorldPos);
  rOut = normalize(vNormal);
  if (dot(rOut, toEye) < 0.0) rOut = -rOut;
  vec3 px = dFdx(vWorldPos);
  vec3 py = dFdy(vWorldPos);
  vec3 acrossV = cross(py, rOut);
  vec3 acrossU = cross(rOut, px);
  float area = dot(px, acrossV);
  float perArea = abs(area) > 1e-16 ? 1.0 / area : 0.0;
  rU = (acrossV * dx.x + acrossU * dy.x) * perArea;
  rV = (acrossV * dx.y + acrossU * dy.y) * perArea;
  float depth = uReliefMap[0].x;
  rMetres = depth > 0.0 ? depth : -depth / max(max(length(rU), length(rV)), 1e-6);

  /* The whole depth's shift, held to the slide the material allows. */
  float facing = max(dot(rOut, toEye), 1e-3);
  float sine = sqrt(max(1.0 - facing * facing, 0.0));
  float run = min(1.0 / facing, uReliefMap[1].x / max(sine, 1e-3)) * rMetres;
  vec2 slide = -vec2(dot(rU, toEye), dot(rV, toEye)) * run;
  /* And in pixels: the two gradients undone. */
  float turn = dx.x * dy.y - dx.y * dy.x;
  vec2 pixels = abs(turn) > 1e-20
    ? vec2(slide.x * dy.y - slide.y * dy.x, dx.x * slide.y - dx.y * slide.x) / turn
    : vec2(0.0);
  float steps = min(ceil(length(pixels)), uReliefMap[0].z);

  float low = reliefDepth(at.xy, dx, dy);
  if (steps > 1.0) {
    float above = 0.0;
    float gapAbove = low;
    float below = 0.0;
    float gap = low;
    for (int i = 0; i < ${MAX_RELIEF_STEPS}; i++) {
      if (float(i) >= steps || gap <= 0.0) break;
      above = below;
      gapAbove = gap;
      below = (float(i) + 1.0) / steps;
      gap = reliefDepth(at.xy + slide * below, dx, dy) - below;
    }
    /* Between the last step that was clear and the one that was not, where the two lines cross; kept
       off the ends, or a wall would hold the crossing to the step beside it. */
    for (int i = 0; i < 3; i++) {
      float middle = mix(above, below, clamp(gapAbove / max(gapAbove - gap, 1e-5), 0.15, 0.85));
      float found = reliefDepth(at.xy + slide * middle, dx, dy) - middle;
      if (found > 0.0) {
        above = middle;
        gapAbove = found;
      } else {
        below = middle;
        gap = found;
      }
    }
    low = mix(above, below, clamp(gapAbove / max(gapAbove - gap, 1e-5), 0.0, 1.0));
  } else {
    slide = vec2(0.0);
  }

  float water = uReliefMap[1].y;
  rShift = slide * low;
  if (low > water) {
    /* The line bends where it meets the water, and what it lands on is nearer than it looks. */
    float bentSine = sine / 1.33;
    float bent = facing * bentSine / (max(sine, 1e-3) * sqrt(1.0 - bentSine * bentSine));
    float bed = low;
    for (int i = 0; i < 2; i++) {
      bed = max(reliefDepth(at.xy + slide * (water + bent * (bed - water)), dx, dy), water);
    }
    rShift = slide * (water + bent * (bed - water));
    rUnder = (bed - water) * rMetres;
    rWet = smoothstep(0.0, 0.02, bed - water);
    low = bed;
  }
  rDeep = low;
  at.xy += rShift;
  rAt = at.xy;
}

/*
 * What lies there changes: the hollows take less light from around them where the material has no
 * occlusion of its own, what is near the water is damp, and what is under it is seen through it.
 */
void reliefSurface(inout vec3 albedo, inout float occlusion, inout float roughness, inout float metal) {
  if (!relieved()) return;
  if (uMaterialFlags.y == 0) {
    /* Beside the mean of about four depths around it, which a coarser level of the chain holds. */
    float around = 4.0 * rMetres;
    float mean = reliefDepth(rAt, vec2(around * length(rU), 0.0), vec2(0.0, around * length(rV)));
    occlusion *= 1.0 - 0.7 * clamp(rDeep - mean, 0.0, 1.0);
  }
  if (!reliefWaters()) return;
  float damp = 1.0 - smoothstep(0.0, 0.2, uReliefMap[1].y - rDeep);
  albedo *= 1.0 - 0.3 * damp * (1.0 - metal);
  roughness *= 1.0 - 0.35 * damp;
  int colour = int(uReliefMap[1].w);
  vec3 murk = vec3(float(colour >> 16), float((colour >> 8) & 255), float(colour & 255)) / 255.0;
  albedo = mix(albedo, mix(murk * murk, albedo, exp(-rUnder / uReliefMap[1].z)), rWet);
  /* Polished last of all: at its very edge the water still leans with the stone, and a lean as smooth as
     water is one bright pixel after another along every shore. */
  float still = rWet * rWet * rWet;
  roughness = mix(roughness, 0.04, still);
  metal *= 1.0 - rWet;
  occlusion = mix(occlusion, 1.0, rWet);
  surfaceSpecular = max(surfaceSpecular, still * (physicalSpecular() ? 0.02 : 0.6));
}

/* The way the surface faces where the line landed: the heights' slope where no map says, and the
   water's own level where that is what is seen. */
vec3 reliefNormal(vec3 n) {
  if (!relieved()) return n;
  if (uNormalStrength <= 0.0) {
    ivec2 size = (int(uReliefMap[0].y) & 1) != 0 ? textureSize(uNormalMap, 0).xy : textureSize(uModelMap, 0).xy;
    /* A texel either way, or half a pixel where that is wider. Centred: AGENTS.md 2026-08-17. */
    vec2 e = max(1.0 / vec2(size), 0.5 * (abs(rDx) + abs(rDy)));
    float alongU = reliefDepth(rAt + vec2(e.x, 0.0), rDx, rDy) - reliefDepth(rAt - vec2(e.x, 0.0), rDx, rDy);
    float alongV = reliefDepth(rAt + vec2(0.0, e.y), rDx, rDy) - reliefDepth(rAt - vec2(0.0, e.y), rDx, rDy);
    vec3 slope = rMetres * 0.5 * (rU * (alongU / e.x) + rV * (alongV / e.y));
    /* No steeper than three to one: a wall in the picture is a line, and it is lit as a steep bank. */
    slope *= min(1.0, 3.0 / max(length(slope), 1e-5));
    n = normalize(n + (dot(n, rOut) < 0.0 ? -slope : slope));
  }
  vec3 level = dot(n, rOut) < 0.0 ? -rOut : rOut;
  return normalize(mix(n, level, rWet));
}

/* How much of the room the surface shows at least: water mirrors whatever the pass asked of the rest. */
float reliefPolish(float reflectivity) {
  return relieved() ? max(reflectivity, rWet * rWet * rWet) : reflectivity;
}

/*
 * How much of a light along \`l\` reaches the point past what stands between them in the picture. The
 * same walk the other way, up to the top, and soft by about a step, which is what hides the steps. What is
 * as high as the surface has nothing above it and is not walked at all.
 */
float reliefShade(vec3 l) {
  float rise = dot(rOut, l);
  if (rDeep <= 0.02 || rise <= 0.0) return 1.0;
  float steps = abs(uReliefMap[0].w);
  float flatness = sqrt(max(1.0 - rise * rise, 0.0));
  float run = min(1.0 / max(rise, 1e-3), uReliefMap[1].x / max(flatness, 1e-3)) * rMetres;
  vec2 way = vec2(dot(rU, l), dot(rV, l)) * (run * rDeep);
  float soft = 1.2 * rDeep / (steps + 1.0);
  float over = 0.0;
  for (int i = 0; i < ${MAX_RELIEF_SHADE}; i++) {
    if (float(i) >= steps) break;
    float gone = (float(i) + 1.0) / (steps + 1.0);
    over = max(over, rDeep * (1.0 - gone) - reliefDepth(rAt + way * gone, rDx, rDy));
  }
  return 1.0 - smoothstep(0.0, soft, over);
}

float reliefSunShade(vec3 l) {
  return relieved() && uReliefMap[0].w != 0.0 ? reliefShade(l) : 1.0;
}

float reliefLampShade(vec3 l) {
  return relieved() && uReliefMap[0].w < 0.0 ? reliefShade(l) : 1.0;
}
`;
}
