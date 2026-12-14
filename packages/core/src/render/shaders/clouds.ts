/**
 * The clouds' four programs: their shadow seen from the sun, the walk through them, what they darken, and the
 * picture laid over the frame. `clouds/field.ts` says where cloud is and `clouds/walk.ts` how light gets out of it.
 *
 * A line of sight is three vectors across the screen, `uAcross`, `uUpward` and `uAhead`, with the projection's own
 * scales in them, so nothing large is ever subtracted and no line wavers as the camera moves.
 */
import { CLOUD_FIELD_GLSL, CLOUD_SHADOW_READ_GLSL } from './clouds/field.ts';
import { CLOUD_WALK_GLSL } from './clouds/walk.ts';
import { OUTPUT_TRANSFORM_GLSL } from './outputTransform.ts';

const HEAD = `#version 300 es
precision highp float;

in vec2 vUv;
`;

/** For each patch of level ground, the cloud on the sun's line through it. See `CLOUD_SHADOW_READ_GLSL`. */
export const CLOUD_SHADOW_FRAG = `${HEAD}
uniform vec3 uSunDir;
uniform vec4 uShadowPlan;
uniform vec2 uHeights;
out vec4 outColor;
${CLOUD_FIELD_GLSL}
void main() {
  vec2 ground = uShadowPlan.xy + (vUv - 0.5) * 2.0 * uShadowPlan.z;
  float stride = max(uHeights.y - uHeights.x, 1.0) / 32.0;
  float along = stride / uSunDir.y;
  float reach = max(uShadowPlan.z / 256.0, along);
  float depth = 0.0;
  float sum = 0.0;
  float squares = 0.0;
  /*
   * Each texel of a square of four begins a quarter of a step from the others, and shadowAt reads all four: under a
   * low sun one step is kilometres along the ground, and the same heights everywhere would be bands up a cloud.
   */
  ivec2 texel = ivec2(gl_FragCoord.xy) & 1;
  float begins = (float((texel.x ^ texel.y) * 2 + texel.y) + 0.5) / 4.0;
  for (int i = 0; i < 32; i++) {
    float height = uHeights.y - (float(i) + begins) * stride;
    vec3 p = vec3(ground.x, 0.0, ground.y) + uSunDir * (height / uSunDir.y);
    float here = takenAt(p, reach) * along;
    /* In kilometres, whose squares a half float can hold. */
    float km = height / 1000.0;
    depth += here;
    sum += here * km;
    squares += here * km * km;
  }
  float mean = sum / max(depth, 1e-4);
  outColor = vec4(mean, sqrt(max(squares / max(depth, 1e-4) - mean * mean, 0.0)), depth, 1.0);
}
`;

const RAY = /* glsl */ `
uniform vec3 uEye;
uniform vec3 uAcross;
uniform vec3 uUpward;
uniform vec3 uAhead;
`;

/** A line of sight a pixel of the clouds' own picture: their light over how much they cover, and where they begin. */
export const CLOUD_WALK_FRAG = `${HEAD}
${RAY}
layout(location = 0) out vec4 outColor;
layout(location = 1) out vec4 outMarks;
${CLOUD_FIELD_GLSL}${CLOUD_SHADOW_READ_GLSL}${CLOUD_WALK_GLSL}
void main() {
  vec2 at = vUv * 2.0 - 1.0;
  vec3 dir = normalize(uAcross * at.x + uUpward * at.y + uAhead);
  vec2 marks = walk(uEye, dir);
  outColor = vec4(gLight, gSeen);
  outMarks = vec4(marks / 1000.0, 0.0, 1.0);
}
`;

const FRAME = /* glsl */ `
uniform highp sampler2D uSceneDepth;
/** What turns a depth into how far ahead it is: the two terms of the projection's own, and 1 where it is read. */
uniform vec3 uDepth;
/** 1, or -1 where rows run the other way up the frame than up a picture. */
uniform float uFlip;

/** How far along dir the frame's surface is. */
float surfaceAt(vec3 dir, vec3 ahead) {
  float depth = texelFetch(uSceneDepth, ivec2(gl_FragCoord.xy), 0).r;
  float gap = depth - uDepth.x;
  /* Nothing there at all is a gap of nothing, on the side the projection puts everything else. */
  float far = uDepth.y / (abs(gap) < 1e-9 ? sign(uDepth.y) * 1e-9 : gap);
  return far / max(dot(dir, ahead), 1e-3);
}
`;

/** What their shadow leaves of the frame, colour by colour, to be multiplied with it. */
export const CLOUD_SHADE_FRAG = `${HEAD}
${RAY}
${FRAME}
uniform vec3 uSunDir;
uniform vec3 uSunColor;
uniform vec3 uSkyColor;
uniform float uFar;
uniform int uOutputTransform;
out vec4 outColor;
${CLOUD_SHADOW_READ_GLSL}
void main() {
  vec2 at = vec2(vUv.x * 2.0 - 1.0, (vUv.y * 2.0 - 1.0) * uFlip);
  vec3 dir = normalize(uAcross * at.x + uUpward * at.y + uAhead);
  float t = surfaceAt(dir, normalize(uAhead));
  if (t > uFar * 0.98) discard;
  vec2 over = shadowAt(uEye + dir * t, uSunDir);
  if (over.x * over.y <= 0.01) discard;
  /* Most of what meets a cloud goes on through it, only not straight: a thick one still lets a tenth down. */
  float sun = mix(1.0, 0.1 + 0.9 * exp(-over.x * 0.3), over.y);
  vec3 direct = uSunColor * uSunDir.y;
  vec3 left = (uSkyColor + direct * sun) / max(uSkyColor + direct, vec3(1e-5));
  /* A frame already encoded for the screen is darkened in its own terms. */
  if (uOutputTransform != 0) left = pow(left, vec3(1.0 / 2.2));
  outColor = vec4(left, 1.0);
}
`;

/** The picture of them over the frame, at the depth they begin. */
export const CLOUD_DRAW_FRAG = `${HEAD}
${RAY}
${FRAME}
uniform highp sampler2D uPicture;
uniform highp sampler2D uMarks;
/** The picture's size, and how far the frame's pixels are moved about this frame. */
uniform vec4 uPictureSize;
uniform float uFar;
out vec4 outColor;
${OUTPUT_TRANSFORM_GLSL}

/** Catmull and Rom's filter in nine reads, held within the four texels about, so that it cannot ring. */
vec4 pictureAt(vec2 uv) {
  vec2 size = uPictureSize.xy;
  vec2 at = uv * size;
  vec2 centre = floor(at - 0.5) + 0.5;
  vec2 f = at - centre;
  vec2 w0 = f * (-0.5 + f * (1.0 - 0.5 * f));
  vec2 w1 = 1.0 + f * f * (-2.5 + 1.5 * f);
  vec2 w2 = f * (0.5 + f * (2.0 - 1.5 * f));
  vec2 w3 = f * f * (-0.5 + 0.5 * f);
  vec2 w12 = w1 + w2;
  vec2 t0 = (centre - 1.0) / size;
  vec2 t3 = (centre + 2.0) / size;
  vec2 t12 = (centre + w2 / w12) / size;
  vec4 sum = textureLod(uPicture, t0, 0.0) * w0.x * w0.y;
  sum += textureLod(uPicture, vec2(t12.x, t0.y), 0.0) * w12.x * w0.y;
  sum += textureLod(uPicture, vec2(t3.x, t0.y), 0.0) * w3.x * w0.y;
  sum += textureLod(uPicture, vec2(t0.x, t12.y), 0.0) * w0.x * w12.y;
  sum += textureLod(uPicture, t12, 0.0) * w12.x * w12.y;
  sum += textureLod(uPicture, vec2(t3.x, t12.y), 0.0) * w3.x * w12.y;
  sum += textureLod(uPicture, vec2(t0.x, t3.y), 0.0) * w0.x * w3.y;
  sum += textureLod(uPicture, vec2(t12.x, t3.y), 0.0) * w12.x * w3.y;
  sum += textureLod(uPicture, t3, 0.0) * w3.x * w3.y;
  vec4 a = textureLod(uPicture, centre / size, 0.0);
  vec4 b = textureLod(uPicture, (centre + vec2(1.0, 0.0)) / size, 0.0);
  vec4 c = textureLod(uPicture, (centre + vec2(0.0, 1.0)) / size, 0.0);
  vec4 d = textureLod(uPicture, (centre + 1.0) / size, 0.0);
  return clamp(sum, min(min(a, b), min(c, d)), max(max(a, b), max(c, d)));
}

/** Where they begin and half end, the nearest of the four about. */
vec2 marksAt(vec2 uv) {
  ivec2 most = ivec2(uPictureSize.xy) - 1;
  ivec2 at = ivec2(floor(uv * uPictureSize.xy - 0.5));
  vec2 a = texelFetch(uMarks, clamp(at, ivec2(0), most), 0).rg;
  vec2 b = texelFetch(uMarks, clamp(at + ivec2(1, 0), ivec2(0), most), 0).rg;
  vec2 c = texelFetch(uMarks, clamp(at + ivec2(0, 1), ivec2(0), most), 0).rg;
  vec2 d = texelFetch(uMarks, clamp(at + ivec2(1, 1), ivec2(0), most), 0).rg;
  return min(min(a, b), min(c, d)) * 1000.0;
}

void main() {
  vec2 at = vec2(vUv.x * 2.0 - 1.0, (vUv.y * 2.0 - 1.0) * uFlip) - uPictureSize.zw;
  vec2 uv = at * 0.5 + 0.5;
  vec4 cloud = pictureAt(uv);
  if (cloud.a < 0.002) discard;
  vec3 dir = normalize(uAcross * at.x + uUpward * at.y + uAhead);
  vec3 ahead = normalize(uAhead);
  vec2 marks = marksAt(uv);
  float first = max(marks.x, 1.0);
  /* Something standing in a cloud shows through its first stretch, and is hidden as it thickens. */
  if (uDepth.z > 0.5) {
    float t = surfaceAt(dir, ahead);
    if (t < uFar * 0.98) cloud *= clamp((t - first) / (2.0 * max(marks.y - first, 60.0)), 0.0, 1.0);
  }
  vec3 color = applyOutputTransform(cloud.rgb / max(cloud.a, 1e-4)) * cloud.a;
  outColor = vec4(color, cloud.a);
  /* Each sample of the frame decides whether it is in front: an edge before a cloud stays smooth. */
  /* A hair in front of the farthest there is, at either end. A cloud past the camera's own far distance was clamped
     onto the sky's depth exactly, and one of the two backends asks for nearer and not for as near: a game that saw
     1,600 metres had no clouds there and a sky full of them on the other. */
  gl_FragDepth = clamp(uDepth.x + uDepth.y / max(first * dot(dir, ahead), 1e-3), 1e-7, 1.0 - 1e-7);
}
`;
