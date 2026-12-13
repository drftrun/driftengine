import { FOG_GLSL } from './fog.ts';
import { OUTPUT_TRANSFORM_GLSL } from './outputTransform.ts';
import { CANDIDATE_TEXELS, STROKE_TEXELS_WIDE } from '../lineStroke.ts';

/**
 * A polyline: a flat colour with a clean edge, a real width, joined corners, ends, and fog.
 *
 * **The plain sibling of `bolt.ts`.** An arc is light arriving, so it is additive, unlit, unfogged and
 * allowed past white, one quad a segment; a line is a thing in the world, so it is alpha blended and
 * fogged, its edge is a clean one, and it is one stroke from end to end.
 *
 * **This exists because there is no portable wide line.** WebGL2's `lineWidth` is clamped to
 * one pixel by nearly every driver, and WebGPU has no line width at all. A one-pixel
 * hairline is also the wrong answer on a high-density display, where it reads as a scratch
 * rather than as a stroke. So the only line worth having is a triangle, which is what this
 * draws.
 *
 * ## One stroke out of many quads
 *
 * Each segment is still a quad of its own, made large enough to hold its half of every corner. What is
 * inside the stroke is decided in the fragment: the segment's own band, and at its far end the corner
 * it makes with the next, round, mitred or bevelled. A segment owns the corner at its end and not at
 * its start, so no corner is drawn by two.
 *
 * **And a pixel of a translucent stroke is drawn by one segment, the one that covers it most.**
 * Two bands overlap on the inside of every corner, and wherever a line comes back over itself; blended
 * twice, that is a darker patch. So a fragment measures itself against every segment `lineStroke.ts`
 * says could reach it and leaves the pixel to whichever covers more of it, so what is drawn is the
 * outline of all of them together. No
 * second target and no second pass, which on a phone is most of what this would otherwise cost.
 *
 * **Both fragments must come to the same answer, and to the last bit**, or a pixel between two segments
 * is drawn by both or by neither: a speck of the wrong colour, standing still in a still picture. The
 * position handed down from a quad's corners is not the same to the last bit in the next quad, so what
 * is measured is the line of sight through the pixel, worked out from the pixel's own coordinates,
 * which every quad over it shares.
 *
 * *What it gives up*: two parts of one stroke that cross in the picture and not in the world, a spiral
 * seen from the side, are two things one behind the other and blend as two.
 */

/** What both stages read of the stroke, and the arithmetic they share. */
const STROKE_GLSL = `
/* Two texels a segment and then its candidates: see lineStroke.ts, which writes them. */
uniform highp usampler2D uStroke;
uniform mat4 uModel;
uniform vec3 uCameraPos;
/** Half-width in metres, and how much of a pixel a far line must still cover. */
uniform float uWidth;
uniform float uMinWidthPerMetre;
/** The join (0 round, 1 mitre, 2 bevel), the mitre's limit, the cap (0 butt, 1 round, 2 square), and
 *  whether fragments are told apart. */
uniform vec4 uStyle;
/** The plane the stroke lies flat in, where w is 1. It faces the camera otherwise. */
uniform vec4 uNormal;

uvec4 strokeTexel(int at) {
  return texelFetch(uStroke, ivec2(at % ${STROKE_TEXELS_WIDE}, at / ${STROKE_TEXELS_WIDE}), 0);
}

/*
 * Through the model matrix, unlike an arc, whose endpoints are world-space by nature. A line is
 * usually attached to something that moves, and the alternative is making every caller transform its
 * own points on the CPU each frame.
 *
 * The width is deliberately *not* scaled by the model. A stroke's weight is a property of how it is
 * drawn rather than of the geometry it follows, so a card that shrinks keeps the same line weight,
 * which is what a reader expects and what a designer means.
 */
vec3 strokePoint(uvec4 texel) {
  return (uModel * vec4(uintBitsToFloat(texel.xyz), 1.0)).xyz;
}

/*
 * A floor on the world-space width that grows with distance, so a stroke never thins below a pixel.
 * Under a pixel a thin line does not get fainter, it *flickers*, because the rasteriser catches it on
 * some frames and not others.
 */
float halfWidthAt(vec3 point) {
  return max(uWidth, distance(point, uCameraPos) * uMinWidthPerMetre);
}
`;

export const LINE_VERT = `#version 300 es
precision highp float;
precision highp int;
${STROKE_GLSL}
uniform mat4 uViewProj;

flat out int vSegment;
out vec3 vWorldPos;

void main() {
  /* Six vertices a segment and no buffer behind them: two triangles over the corners 0 1 2 and 0 2 3,
     each an end (0 or 1) and a side (-1 or 1). */
  int segment = gl_VertexID / 6;
  int corner = gl_VertexID % 6;
  float end = corner == 1 || corner == 2 || corner == 4 ? 1.0 : 0.0;
  float side = corner == 2 || corner == 4 || corner == 5 ? 1.0 : -1.0;

  uvec4 head = strokeTexel(segment * 2);
  uvec4 tail = strokeTexel(segment * 2 + 1);
  vSegment = segment;
  vec3 from = strokePoint(head);
  vec3 to = strokePoint(tail);
  if ((tail.w & 2u) != 0u) {
    /* A point given twice: nothing to draw, and nowhere to draw it. */
    vWorldPos = from;
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    return;
  }

  vec3 point = end < 0.5 ? from : to;
  vec3 facing = point - uCameraPos;
  float away = length(facing);
  facing = uNormal.w > 0.5
    ? uNormal.xyz
    : (away > 1e-6 ? facing / away : vec3(0.0, 0.0, 1.0));

  /*
   * Along the segment as it is seen, and across it. Degenerate exactly when the segment points at the
   * viewer, where any direction is as good as another: what is left to cover is the end nearest.
   */
  vec3 along = to - from;
  along -= facing * dot(along, facing);
  float reach = length(along);
  if (reach > 1e-6) {
    along /= reach;
  } else {
    along = cross(facing, abs(facing.y) < 0.9 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0));
    along /= max(length(along), 1e-6);
  }
  vec3 across = cross(facing, along);

  /* Far enough past the end for the corner or the cap that is drawn there, and a little more at every
     edge, since the fragment decides and a quad cut too close would decide for it. */
  float halfWidth = halfWidthAt(point);
  bool starts = (tail.w & 1u) == 0u;
  bool stops = head.w == 0u;
  float past = 0.0;
  if (end < 0.5) {
    if (starts && uStyle.z > 0.5) past = 1.0;
  } else if (stops) {
    if (uStyle.z > 0.5) past = 1.0;
  } else {
    past = uStyle.x > 0.5 && uStyle.x < 1.5 ? uStyle.y : 1.0;
  }
  vec3 world = point
    + along * ((end * 2.0 - 1.0) * (past + 0.25) * halfWidth)
    + across * (side * 1.1 * halfWidth);

  vWorldPos = world;
  gl_Position = uViewProj * vec4(world, 1.0);
}
`;

export const LINE_FRAG = `#version 300 es
precision highp float;
precision highp int;

flat in int vSegment;
in vec3 vWorldPos;
${STROKE_GLSL}
uniform vec3 uColor;
uniform float uOpacity;
/**
 * How far in from the edge the stroke fades, as a fraction of its half-width. Zero is a
 * clean edge, one is a stroke that is soft all the way to its middle.
 */
uniform float uSoftness;
/** Where the candidate lists start, in texels. */
uniform int uListsAt;
/** The line of sight through a pixel: at the corner of the target, and along each of its axes. */
uniform vec3 uSight;
uniform vec3 uSightX;
uniform vec3 uSightY;

${FOG_GLSL}

out vec4 outColor;
${OUTPUT_TRANSFORM_GLSL}

/** Outside every piece of a segment. */
const float OUTSIDE = 1e9;

/* A pixel's own size, at one metre away: how far the point looked at moves from it to the next across
   and the next down. The same for every quad over the pixel, as the line of sight is. */
vec3 gStepX;
vec3 gStepY;

/* What \`measure\` finds on its way, for \`covered\` to make a coverage of. */
/** The half-width where the pixel is. */
float mHalf;
/** Metres in from a square end, or OUTSIDE where there is none near. */
float mEnd;
/** Which way the distance grows, and which way the square end lies: unit vectors. */
vec3 mAway;
vec3 mAlong;
/** How far off the pixel's point is, along the line of sight. */
float mRange;

/**
 * How far a pixel is from the middle of one segment's part of the stroke, in half-widths: 0 on the
 * line, 1 at the edge, and OUTSIDE where this segment has no part of it.
 *
 * Measured with the line of sight taken out, so in the plane the pixel is looked at across: the segment
 * is the tube a round brush would leave, and the eye stands for any point on that line. A stroke lying
 * flat is measured in its own plane, where the line of sight meets it.
 */
float measure(int segment, vec3 ray) {
  uvec4 head = strokeTexel(segment * 2);
  uvec4 tail = strokeTexel(segment * 2 + 1);
  vec3 from = strokePoint(head);
  vec3 to = strokePoint(tail);
  vec3 sight = ray;
  vec3 point = uCameraPos;
  bool lying = uNormal.w > 0.5;
  if (lying) {
    sight = uNormal.xyz;
    float facing = dot(ray, sight);
    mRange = dot(from - uCameraPos, sight) / (abs(facing) > 1e-6 ? facing : 1e-6);
    point += ray * mRange;
  }

  vec3 run = to - from;
  run -= sight * dot(run, sight);
  float reach = length(run);
  vec3 along = reach > 1e-6 ? run / reach : vec3(0.0);
  vec3 start = point - from;
  start -= sight * dot(start, sight);
  vec3 stop = start - run;
  float t = dot(start, along);

  vec3 nearest = mix(from, to, reach > 1e-6 ? clamp(t / reach, 0.0, 1.0) : 0.0);
  if (!lying) mRange = dot(nearest - uCameraPos, ray);
  float halfWidth = halfWidthAt(nearest);
  bool starts = (tail.w & 1u) == 0u;
  bool stops = head.w == 0u;
  /* Square ends reach half a width past the point, butt ones stop at it, round ones are their own. */
  float extra = uStyle.z > 1.5 ? halfWidth : 0.0;
  float low = starts ? -extra : 0.0;
  float high = reach + (stops ? extra : 0.0);

  mHalf = halfWidth;
  mEnd = OUTSIDE;
  mAlong = along;
  vec3 off = start - along * t;
  float aside = length(off);
  mAway = aside > 1e-9 ? off / aside : vec3(0.0);

  if (reach > 1e-6 && t >= low && t <= high) {
    if (uStyle.z < 0.5 || uStyle.z > 1.5) {
      if (starts) mEnd = min(mEnd, t - low);
      if (stops) mEnd = min(mEnd, high - t);
    }
    return aside / halfWidth;
  }

  bool rounded = uStyle.z > 0.5 && uStyle.z < 1.5;
  if (t < 0.0 || reach <= 1e-6) {
    if (starts && rounded) {
      float far = length(start);
      mAway = far > 1e-9 ? start / far : vec3(0.0);
      return far / halfWidth;
    }
    if (reach > 1e-6) return OUTSIDE;
  }
  float far = length(stop);
  vec3 outward = far > 1e-9 ? stop / far : vec3(0.0);
  if (stops) {
    if (!rounded) return OUTSIDE;
    mAway = outward;
    return far / halfWidth;
  }

  /*
   * The corner, past this segment's end and short of the next one's start: the wedge the two square
   * ends leave open on the outside of the turn. The inside needs nothing, since both bands cover it.
   */
  vec3 next = strokePoint(strokeTexel((int(head.w) - 1) * 2 + 1)) - to;
  next -= sight * dot(next, sight);
  float nextReach = length(next);
  vec3 onward = nextReach > 1e-6 ? next / nextReach : along;
  if (dot(stop, onward) > 0.0) return OUTSIDE;
  if (uStyle.x < 0.5) {
    mAway = outward;
    return far / halfWidth;
  }
  /* Mitred: inside both bands carried on, which is where they meet. */
  vec3 offNext = stop - onward * dot(stop, onward);
  float asideNext = length(offNext);
  float wide = max(aside, asideNext);
  if (asideNext > aside) mAway = offNext / max(asideNext, 1e-9);
  /* Half the turn's cosine: a mitre reaches its inverse past the point, and a bevel's chord lies at it. */
  float turn = sqrt(max((1.0 + dot(along, onward)) * 0.5, 0.0));
  if (uStyle.x > 1.5 || turn * uStyle.y < 1.0) {
    vec3 chord = along - onward;
    float chordLength = length(chord);
    if (chordLength > 1e-6) {
      chord /= chordLength;
      float cut = dot(stop, chord) / max(turn, 1e-4);
      if (cut > wide) {
        wide = cut;
        mAway = chord;
      }
    }
  }
  return wide / halfWidth;
}

/** How much of a pixel lies along a direction in the stroke's plane, in metres. */
float pixelAlong(vec3 way, vec3 ray) {
  /* Where the next pixel's line of sight meets the plane, which a lying stroke has tilted to this one. */
  vec3 normal = uNormal.w > 0.5 ? uNormal.xyz : ray;
  float facing = dot(ray, normal);
  facing = abs(facing) > 1e-6 ? facing : 1e-6;
  vec3 across = gStepX - ray * (dot(gStepX, normal) / facing);
  vec3 down = gStepY - ray * (dot(gStepY, normal) / facing);
  return abs(mRange) * (abs(dot(across, way)) + abs(dot(down, way)));
}

/**
 * How much of a pixel one segment covers: one down the middle, falling to zero at the edge.
 *
 * The band is at least one pixel wide *in screen space*, which is what lets one shader
 * draw a stroke of any width at any distance without either aliasing into a staircase or
 * blurring into a smear. A constant band is tuned for one width and is wrong at the rest,
 * which is the same argument \`SDF_TEXT_FRAG\` makes for the same reason. A square end takes the pixel
 * and never the softness, which is the edge's: an end that faded would be a short stroke.
 */
float covered(float away, vec3 ray) {
  if (away >= 1.0) return 0.0;
  float coverage = smoothstep(0.0, max(pixelAlong(mAway, ray) / mHalf, uSoftness), 1.0 - away);
  if (mEnd < mHalf) coverage *= smoothstep(0.0, max(pixelAlong(mAlong, ray), 1e-6), mEnd);
  return coverage;
}

void main() {
  /* Before any branch, since a derivative is only defined where every pixel takes one. */
  vec3 stepX = dFdx(vWorldPos);
  vec3 stepY = dFdy(vWorldPos);

  /* From the pixel's own place in the target, and from the quad where that cannot be: a target whose
     size this draw was not told, where the two disagree by more than the pixel itself. */
  vec3 seen = vWorldPos - uCameraPos;
  float range = max(length(seen), 1e-6);
  seen /= range;
  vec3 ray = uSight + uSightX * gl_FragCoord.x + uSightY * gl_FragCoord.y;
  float stretch = max(length(ray), 1e-6);
  ray /= stretch;
  gStepX = uSightX / stretch;
  gStepY = uSightY / stretch;
  if (distance(ray, seen) * range > 2.0 * (length(stepX) + length(stepY))) {
    ray = seen;
    gStepX = stepX / range;
    gStepY = stepY / range;
  }

  float away = measure(vSegment, ray);
  float coverage = covered(away, ray);
  if (coverage <= 0.0) discard;

  if (uStyle.w > 0.5) {
    /*
     * The pixel is the segment's that covers it most, which is what makes the whole stroke's edge the
     * outline of its pieces together: nearest the middle is not the same thing, since a piece's square
     * end has its middle right up to the cut, and another's soft edge beside it would take the pixel
     * and leave a faint line across the stroke. Where both cover it whole, the nearer; then the earlier.
     */
    int candidates = int(strokeTexel(vSegment * 2 + 1).w >> 8u);
    int list = uListsAt + vSegment * ${CANDIDATE_TEXELS};
    for (int k = 0; k < candidates; k++) {
      uvec4 named = strokeTexel(list + (k >> 3));
      /* Compared rather than indexed, for the reason the clustered lights give. */
      int word = (k >> 1) & 3;
      uint pair = word == 0 ? named.x : word == 1 ? named.y : word == 2 ? named.z : named.w;
      int other = int((k & 1) == 0 ? pair & 0xffffu : pair >> 16u);
      float theirAway = measure(other, ray);
      float theirs = covered(theirAway, ray);
      if (theirs < coverage) continue;
      if (theirs > coverage || theirAway < away || (theirAway == away && other < vSegment)) discard;
    }
  }

  /*
   * Fogged like geometry, which is where this parts company with \`bolt.ts\`. That shader
   * includes the same helpers and never calls them, because an arc is light arriving
   * rather than a surface losing some of itself to the air on the way over. A drawn line
   * is a thing in the world and recedes like one.
   */
  float dist = distance(vWorldPos, uCameraPos);
  float fog = mediumFog(dist, vWorldPos.y);
  vec3 color =
    mix(uColor, mediumColor(), fog) + mediumGlow(dist, vWorldPos.y, normalize(vWorldPos - uCameraPos));
  outColor = vec4(applyOutputTransform(color), coverage * uOpacity);
}
`;
