/** The interface program: a box with round corners, a letter from its distances or a picture, one instance each. */

import { OUTPUT_TRANSFORM_GLSL } from '@driftengine/core';

/** Below this a fragment is thrown away rather than blended, as a sprite's is. */
const ALPHA_FLOOR = 1.0 / 255.0;

export const UI_VERT = `#version 300 es

/** The corner the two edges grow from, and the radius of its corners in pixels. */
layout(location = 0) in vec4 aCorner;
/** Along x: the edge, and its length in pixels. Along y the same. The edges are the plane's, so they may stand in a world. */
layout(location = 1) in vec4 aEdgeX;
layout(location = 2) in vec4 aEdgeY;
/** What it reads: texels of the page of letters, or a part of a picture from 0 to 1. */
layout(location = 3) in vec4 aUv;
/** Straight, in linear light. */
layout(location = 4) in vec4 aColor;
layout(location = 5) in vec4 aLine;
/** What cuts it, in pixels from its own corner: left, top, right, bottom. */
layout(location = 6) in vec4 aClip;
/** What it is, how wide its line is or how far a letter is grown, how soft its edge. */
layout(location = 7) in vec4 aKind;

/** From the plane to clip space, with the backend's own correction in it already. */
uniform mat4 uToClip;

out vec2 vUv;
out vec4 vPlace;
out vec4 vColor;
out vec4 vLine;
out vec4 vClip;
out vec4 vKind;

const vec2 CORNERS[6] = vec2[6](
  vec2(0.0, 0.0), vec2(1.0, 0.0), vec2(0.0, 1.0),
  vec2(0.0, 1.0), vec2(1.0, 0.0), vec2(1.0, 1.0)
);

void main() {
  vec2 corner = CORNERS[gl_VertexID];
  vUv = mix(aUv.xy, aUv.zw, corner);
  vec2 size = vec2(aEdgeX.w, aEdgeY.w);
  vPlace = vec4(corner * size, size);
  vColor = aColor;
  vLine = aLine;
  vClip = aClip;
  vKind = vec4(aKind.xyz, aCorner.w);
  gl_Position = uToClip * vec4(aCorner.xyz + aEdgeX.xyz * corner.x + aEdgeY.xyz * corner.y, 1.0);
}
`;

export const UI_FRAG = `#version 300 es
precision highp float;

/** Distances from the edge of a letter, half at the edge. */
uniform sampler2D uLetters;
/** A picture, or the page of letters with colours of their own. */
uniform sampler2D uPicture;
/** How much brighter it is drawn than it was picked: what undoes the exposure of a scene it stands in. */
uniform float uGain;
/** How many texels either side of a letter's edge its distance is kept for. */
uniform float uReach;

in vec2 vUv;
in vec4 vPlace;
in vec4 vColor;
in vec4 vLine;
in vec4 vClip;
in vec4 vKind;
out vec4 fragColor;

${OUTPUT_TRANSFORM_GLSL}

float roundBox(vec2 p, vec2 halfSize, float radius) {
  vec2 q = abs(p) - halfSize + radius;
  return min(max(q.x, q.y), 0.0) + length(max(q, 0.0)) - radius;
}

void main() {
  /*
   * Every derivative and every fetch before any branch: what an instance is varies from one to the next, and neither has a
   * meaning where control flow does. Each is one a letter or a picture needs, and a box reads two texels it throws away.
   */
  vec2 at = vPlace.xy;
  vec2 size = vPlace.zw;
  float pixel = max(0.5 * (fwidth(at.x) + fwidth(at.y)), 1e-6);
  vec2 page = vec2(textureSize(uLetters, 0));
  vec2 coloured = vec2(textureSize(uPicture, 0));
  float texel = max(0.5 * (fwidth(vUv.x) + fwidth(vUv.y)), 1e-6);
  float far = texture(uLetters, vUv / page).r;
  float kind = floor(vKind.x + 0.5);
  vec4 picture = texture(uPicture, kind == 2.0 ? vUv / coloured : vUv);

  if (at.x < vClip.x || at.y < vClip.y || at.x > vClip.z || at.y > vClip.w) discard;

  float soft = vKind.z;
  /* Premultiplied from here on. */
  vec4 colour;
  if (kind == 1.0) {
    /* In pixels of the screen from the edge, so that the edge is one of them wide at any size. */
    float away = (far - 0.50196) * 2.0 * uReach / texel;
    float cover = soft > 0.0
      ? smoothstep(0.5 - 0.5 * soft, 0.5 + 0.5 * soft, far)
      : clamp(away + vKind.y / pixel + 0.5, 0.0, 1.0);
    /* Its distances end where its box does, so one that is grown past them ends there too and not in a straight cut. */
    if (vKind.y > 0.0) cover *= smoothstep(0.0, 0.06, far);
    colour = vec4(vColor.rgb, 1.0) * vColor.a * cover;
  } else if (kind == 2.0) {
    colour = picture * vColor.a;
  } else {
    vec2 halfSize = 0.5 * size - soft;
    float d = roundBox(at - 0.5 * size, halfSize, vKind.w);
    float cover = soft > 0.0 ? 1.0 - smoothstep(-soft, soft, d) : clamp(0.5 - d / pixel, 0.0, 1.0);
    if (kind == 3.0) {
      colour = vec4(picture.rgb * vColor.rgb, 1.0) * picture.a * vColor.a * cover;
    } else {
      float inner = vKind.y > 0.0 ? clamp(0.5 - (d + vKind.y) / pixel, 0.0, 1.0) : 1.0;
      colour = mix(
        vec4(vLine.rgb, 1.0) * vLine.a,
        vec4(vColor.rgb, 1.0) * vColor.a,
        inner
      ) * cover;
    }
  }
  if (colour.a < ${ALPHA_FLOOR.toFixed(8)}) discard;
  /* Graded as the colour it is and not as the share of it: the curve of half a colour is not half its curve. */
  vec3 whole = applyOutputTransform(colour.rgb / colour.a * uGain);
  fragColor = vec4(whole * colour.a, colour.a);
}
`;
