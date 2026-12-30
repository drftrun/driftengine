/**
 * The finish model in GLSL: the standard surface with a clear coat over it, a sheen on it, or both.
 * `finishLobes.ts` is the same arithmetic, and its tests hold the sheen's returned light to the integral
 * and the layers to giving back no more than arrives.
 *
 * **In the order the layers lie**: the surface, its sheen, and the coat over both. Each takes from what is
 * beneath it what it returns itself, at this angle to the eye, so nothing is counted twice; and the
 * coat's and the sheen's own light is added after the environment is blended into the surface
 * (`modelOver`), because that blend is a mix and would dim what lies on top of it.
 *
 * **The coat has a normal of its own**: the mesh's, so lacquer lies smooth over a weave or a flake the
 * normal map draws beneath it; or the surface's, or its map's, where the material says. It reflects the environment at its own
 * roughness, and the frame's own reflections are the coat's wherever there is one
 * (`modelReflected`), since it is the layer a room is seen in.
 *
 * **The model map** is one layer, or two for both at once. A coat's layer: red scales the coat, green its
 * roughness, and blue and alpha may be its normal's two components, −1 to 1. A sheen's: its colour as a
 * picture is painted, sRGB, and alpha scaling its roughness. `uModelParams[1].w` says which there are.
 *
 * What it gives up: one coat and one sheen; a coat that tints nothing it covers; and a glow beneath, which
 * reaches the eye undimmed. What would make it wrong is a coat thick enough to shift what is under it.
 */
import { COAT_F0, SHEEN_FIT, SHEEN_MIN_ROUGHNESS } from '../../finishLobes.ts';

const term = ([x, y, z]: readonly [number, number, number]): string =>
  `${x.toFixed(4)} + ${y.toFixed(4)} * r + ${z.toFixed(4)} / r`;

export const FINISH_GLSL = /* glsl */ `
const float COAT_F0 = ${COAT_F0.toFixed(4)};
const float SHEEN_MIN_ROUGHNESS = ${SHEEN_MIN_ROUGHNESS.toFixed(4)};

/* The layers over this texel, gathered with the surface. */
float fCoat;
float fCoatRoughness;
vec3 fCoatNormal;
vec3 fSheen;
float fSheenRoughness;
/* What is left of the light past the coat; past the sheen as well; and the sheen's from every side. */
float fPastCoat;
float fUnder;
vec3 fSheenAround;
/* The room as the coat shows it, and by how much: \`finishOver\`'s, for the frame's reflections. */
vec3 fRoom;
float fRoomShare;

float coatFresnel(float cosine) {
  return COAT_F0 + (1.0 - COAT_F0) * pow(1.0 - cosine, 5.0);
}

/** How much of the light from every side a white sheen returns: \`sheenAlbedo\`. */
float sheenAlbedo(float ndv, float roughness) {
  float r = max(roughness, SHEEN_MIN_ROUGHNESS);
  float a = ${term(SHEEN_FIT.a)};
  float b = ${term(SHEEN_FIT.b)};
  float c = ${term(SHEEN_FIT.c)};
  return min(exp(a + b * ndv + c * ndv * ndv), 1.0);
}

/** A painted colour as light: the cubic that follows the sRGB curve to within a level of 255. */
vec3 paintedLight(vec3 c) {
  return c * (c * (c * 0.305306011 + 0.682171111) + 0.012522878);
}

void finishSurface(vec3 at) {
  fSheen = uModelParams[0].rgb;
  fSheenRoughness = uModelParams[0].w;
    fCoat = abs(uModelParams[1].x);
  fCoatRoughness = uModelParams[1].y;
  float facing = uModelParams[1].x;
  /* Over a page of baked light, whose own numbers those are: the coat is in one lane, in hundredths, with its roughness behind the point. */
  if (MODEL_LIGHTMAP) {
    fSheen = vec3(0.0);
    fSheenRoughness = 0.5;
    facing = uModelParams[1].y;
    float whole = floor(abs(facing) + 0.0001);
    fCoat = whole * 0.01;
    fCoatRoughness = abs(facing) - whole;
  }
  /* The mesh's own normal, on the side of the surface that is being shaded. */
  vec3 outward = normalize(vNormal);
  fCoatNormal = dot(outward, mNormal) < 0.0 ? -outward : outward;
    if (facing < 0.0) fCoatNormal = mNormal;
  /* 1 the coat's amount, 8 its roughness, 4 its normal, and 2 a sheen's layer, which is the next one where
     any of those is in the first. A uniform, so a fetch here is in uniform control flow. */
    int mapped = int(uModelParams[1].w + 0.5);
  if (MODEL_LIGHTMAP) mapped = 0;
  if ((mapped & 1) != 0) fCoat *= mMap.r;
  if ((mapped & 8) != 0) fCoatRoughness *= mMap.g;
  if ((mapped & 4) != 0) {
    vec2 tilt = mMap.ba * 2.0 - 1.0;
    float rise = sqrt(max(1.0 - dot(tilt, tilt), 0.0));
    fCoatNormal = normalize(mTangent * tilt.x + mBitangent * tilt.y + fCoatNormal * rise);
  }
  if ((mapped & 2) != 0) {
    vec4 sheen = (mapped & 13) != 0 ? modelRead(vec3(at.xy, at.z + 1.0), vec2(1.0)) : mMap;
    fSheen *= paintedLight(sheen.rgb);
    fSheenRoughness *= sheen.a;
  }
  /* A surface that is seen faces the eye. Between the corners of its last triangles the smoothed normal does not, and a
     mirror there looks past what is behind it to the other side: a lamp on the right drew a light line down the left. */
  float away = min(dot(fCoatNormal, mToEye), 0.0);
  fCoatNormal = normalize(fCoatNormal - mToEye * away);
  /* Nor is cloth seen edge on where its normal points away, as in a fold that has turned over: taken for that, all of its sheen was there and it was white. */
  float returned = sheenAlbedo(abs(dot(mNormal, mToEye)), fSheenRoughness);
  fPastCoat = 1.0 - fCoat * coatFresnel(max(dot(fCoatNormal, mToEye), 0.0));
  fUnder = fPastCoat * (1.0 - max(fSheen.r, max(fSheen.g, fSheen.b)) * returned);
  fSheenAround = fSheen * (returned * fPastCoat);
}

/** The cloth's lobe, in this engine's light units: \`sheenLobe\` times π. */
float clothLobe(float ndh, float ndl, float ndv, float roughness) {
  float r = max(roughness, SHEEN_MIN_ROUGHNESS);
  float inverse = 1.0 / (r * r);
  float sine = sqrt(max(1.0 - ndh * ndh, 0.0));
  return 0.5 * (2.0 + inverse) * pow(sine, inverse) * min(0.25 / max(ndl + ndv - ndl * ndv, 1e-4), 1.0);
}

/**
 * The sheen's answer to a light along \`l\` whose light arrives here by \`share\`, what is past the coat
 * of it: the cosine of its angle for a lamp, and a rectangle's form factor.
 */
vec3 finishSheen(vec3 l, float share) {
  /* No lower than the share: a rectangle's centre may be under the horizon with the rest of it above,
     and at the edge of the surface the lobe would then be divided by nothing. */
  float ndl = max(dot(mNormal, l), share);
  float ndh = max(dot(mNormal, normalize(l + mToEye)), 0.0);
  float ndv = abs(dot(mNormal, mToEye));
  return fSheen * (clothLobe(ndh, ndl, ndv, fSheenRoughness) * share * fPastCoat);
}

void finishLight(vec3 l, float sourceRadius, float dist) {
  standardLight(l, sourceRadius, dist);
  vec3 h = normalize(l + mToEye);
  float coat = fCoat * coatFresnel(max(dot(mToEye, h), 0.0)) * physicalLobe(
    max(dot(fCoatNormal, h), 0.0),
    max(dot(fCoatNormal, l), 0.0),
    dot(fCoatNormal, mToEye),
    fCoatRoughness,
    sourceRadius,
    dist
  );
  mOver = vec3(coat) + finishSheen(l, max(dot(mNormal, l), 0.0));
  mDiffuse *= fUnder;
  mSpecular = mSpecular * fUnder + mOver;
}

/**
 * What the coat and the sheen return of a rectangle whose form factor here is \`form\`. The coat reflects
 * its shape, as the standard lobe does beneath it: \`quadCoverage\`, and the environment BRDF for how much.
 */
vec3 finishRectangle(vec3 centre, vec3 right, vec3 up, vec2 halfSize, float form) {
  vec3 l = normalize(centre - vWorldPos);
  vec3 x = right * halfSize.x;
  vec3 y = up * halfSize.y;
  float seen = quadCoverage(
    fCoatNormal, vWorldPos, mToEye, fCoatRoughness, centre - x + y, centre + x + y, centre + x - y, centre - x - y
  );
  vec2 dfg = envBrdfApprox(max(dot(fCoatNormal, mToEye), 0.0), fCoatRoughness);
  float coat = fCoat * (COAT_F0 * dfg.x + dfg.y) * seen;
  return vec3(coat) + finishSheen(l, form);
}

/**
 * What the coat and the sheen add that does not come from a lamp, and the sun's light on them: \`ambient\`
 * the light from every side here, \`sun\` the sun's, shadowed. Reads derivatives, so under a branch on the
 * switches alone.
 */
vec3 finishOver(vec3 ambient, vec3 sun) {
  vec3 mirrored = reflect(-mToEye, fCoatNormal);
  fRoom = mix(uAmbientGround, uAmbient, mirrored.y * 0.5 + 0.5);
#if ENVIRONMENT_PROBE
  /* The level \`main\` picks for the surface beneath, at the coat's roughness: see it for why. */
  float swingRad = max(length(fwidth(mirrored)), 1e-6);
  float boxLod = max(fCoatRoughness * uEnvironmentMaxLod, log2(max(swingRad * uEnvironmentEdge * 0.6366, 1.0)));
  float lobeRough = min(1.0, sqrt(fCoatRoughness * fCoatRoughness + 0.25 * min(swingRad, 1.0)));
  float lod = clamp(mix(boxLod, lobeRough * uEnvironmentMaxLod, uEnvironmentDials.x), 0.0, uEnvironmentMaxLod);
  fRoom = mix(fRoom, gridRadiance(mirrored, lod, vWorldPos), uEnvironmentEnabled);
#endif
  /* And a mirror where the material shows one: a lacquered floor is seen in its lacquer. planarMirror.ts. */
  vec4 seen = mirrorSeen(fCoatNormal, fCoatRoughness);
  fRoom = mix(fRoom, seen.rgb, seen.a);
  vec2 dfg = envBrdfApprox(max(dot(fCoatNormal, mToEye), 0.0), fCoatRoughness);
  fRoomShare = fCoat * (COAT_F0 * dfg.x + dfg.y);
  return fRoom * fRoomShare + fSheenAround * ambient + mOver * sun;
}
`;
