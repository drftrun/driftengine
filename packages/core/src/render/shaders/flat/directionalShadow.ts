/** Filtering the directional cascade, with receiver-plane depth gradient compensation. */
import { DIRECTIONAL_SHADOW_FADE_START, MAX_SHADOW_FILTER_TAPS } from '../../renderQuality.ts';
import {
  SUN_DYNAMIC_LAYER,
  SUN_GLASS_MOVING_LAYER,
  SUN_GLASS_STATIC_LAYER,
  SUN_HAS_MOVERS,
  SUN_HAS_NEAR,
  SUN_HAS_PEEL,
  SUN_PEELED_LAYER,
  TAPS_AGREE,
  SUN_STATIC_LAYER,
} from '../../shadowMap.ts';
import { FROST_RADIUS_CAP, FROST_SPREAD } from '../../glassShadow.ts';

/** Whether the sun's shadow is read four texels at a time, and that of what moves: see `sunFours`. Declared ahead of it, where every permutation does, and only in what WebGPU is given. */
export const SUN_FOURS_GLSL = `
#if FOURS
const bool SUN_FOURS = true;  // wgsl:override
const bool MOVING_FOURS = true;  // wgsl:override
#endif
`;

export const DIRECTIONALSHADOW_GLSL = `/* Taps this close together are one answer. See TAPS_AGREE in shadowMap.ts. */
const float TAPS_AGREE = ${TAPS_AGREE};
/*
 * **Of a surface that turns within the reach of the filter the smooth plane is followed, and not the triangle's.** A read lands a texel or two away, which on a shirt or a neck is not on this
 * triangle any more but on one beside it, and what those follow on the whole is the smooth normal. Each followed as its own plane, a triangle that happens to lie edge-on to the sun carried
 * its reads a hand's breadth toward it, past whatever shaded it: bright triangles all over a belly that the chest shaded, and along the side of every neck.
 *
 * A step along the smooth plane climbs by what the normal has of the step, over what it has of the sun: \`lifts\`, in the map's depth, nothing at all where triangle and normal agree, so a box and a
 * wall are as they were. What it gives up is a large flat side with the normals of a round thing, a column of six sides: there the triangle is right, so this comes
 * in only where the normal turns by a tenth of a radian and more within that reach, and is all of it at a quarter; or where the triangle lies thirteen to twenty-six degrees off what its normal says,
 * which is one that stands askew in a surface.
 *
 * **But only in one that is round on the scale of a body**, whose normal turns by over a radian in a metre. A rock of large sides lies as far off its normals near every corner and not in the middle of a side: followed there
 * by its normals, whose reads never leave that side, it had an edge of shade across it. What that gives up is a crumpled thing as flat as a tablecloth, whose triangles are followed each by its own plane as before.
 */
float sunSmooth(float reachMetres, float askew) {
  float turns = length(fwidth(vNormal)) / max(length(fwidth(vWorldPos)), 1e-6);
  return max(smoothstep(0.10, 0.25, turns * reachMetres), askew * smoothstep(1.2, 2.5, turns));
}
vec2 receiverPlaneDepthGradient(vec3 p, vec2 lifts) {
  vec3 dx = dFdx(p);
  vec3 dy = dFdy(p);
  dx.z += lifts.x;
  dy.z += lifts.y;
  float determinant = dx.x * dy.y - dx.y * dy.x;
  /*
   * **A relative floor, because the absolute one it replaces could not fire.**
   *
   * This determinant is the area scaling of screen space into the light's UV, so its own
   * magnitude is a UV-per-pixel squared — on a 2048 map under an ordinary camera, around 1e-6.
   * A fixed 1e-8 guard is therefore one percent of the quantity it is guarding and only ever
   * catches an exactly singular quad; the ratio blows up long before it, and what comes back is
   * not a gradient but the amplified rounding error in two derivatives that nearly cancel.
   *
   * Compared against the product of the two derivative lengths instead, this is the sine of the
   * angle between them, which is dimensionless and means the same thing at any map size, any
   * resolution and any sun. The two go parallel where the receiving plane collapses toward a
   * line in light space — a surface edge-on to the sun, which is a large deck under a low one —
   * and that is the configuration the bands were reported in.
   */
  float conditioning = length(dx.xy) * length(dy.xy);
  /* One that is all but edge-on and followed by its normal has no two ways across the map left to reckon that from: single bright specks. */
  float least = lifts == vec2(0.0) ? 1e-4 : 0.03;
  if (abs(determinant) < least * conditioning) return vec2(0.0);
  return vec2(
    (dx.z * dy.y - dx.y * dy.z) / determinant,
    (dx.x * dy.z - dx.z * dy.x) / determinant
  );
}

/* One stored depth against a receiver, in a map spanning \`span\` metres of depth. */
float directionalVisibilityAt(float receiverDepth, float compareDepth, float storedDepth, float span) {
  if (compareDepth <= storedDepth) return 1.0;
  float rayDistance = max(receiverDepth - storedDepth, 0.0) * span;
  float groundDistance = rayDistance * length(uDirectionalDir.xz);
  return 1.0 - shadowReach(groundDistance, uShadowLimits.x);
}

float directionalVisibility(float receiverDepth, float compareDepth, float storedDepth) {
  return directionalVisibilityAt(receiverDepth, compareDepth, storedDepth, uShadowDepthSpan);
}

/* How far inside its square a receiver stands in a layer's map: 1 well inside, 0 at its border. */
float sunMapFade(vec3 p) {
  if (p.z > 1.0 || p.x < 0.0 || p.x > 1.0 || p.y < 0.0 || p.y > 1.0) return 0.0;
  vec2 fromCentre = abs(p.xy - 0.5) * 2.0;
  return (1.0 - smoothstep(0.72, 0.98, max(fromCentre.x, fromCentre.y))) *
    (1.0 - smoothstep(0.90, 1.0, p.z));
}

/* The order a square of texels is read in, four and three aside: its corners and its middle first, which is where they would differ. */
const vec2 SUN_TAPS_4[16] = vec2[16](vec2(0.0, 0.0), vec2(3.0, 0.0), vec2(0.0, 3.0), vec2(3.0, 3.0), vec2(1.0, 1.0), vec2(2.0, 1.0), vec2(1.0, 2.0), vec2(2.0, 2.0), vec2(1.0, 0.0), vec2(2.0, 0.0), vec2(0.0, 1.0), vec2(3.0, 1.0), vec2(0.0, 2.0), vec2(3.0, 2.0), vec2(1.0, 3.0), vec2(2.0, 3.0));
const vec2 SUN_TAPS_3[9] = vec2[9](vec2(0.0, 0.0), vec2(2.0, 0.0), vec2(0.0, 2.0), vec2(2.0, 2.0), vec2(1.0, 1.0), vec2(1.0, 0.0), vec2(0.0, 1.0), vec2(2.0, 1.0), vec2(1.0, 2.0));
const vec2 SUN_TAPS_2[4] = vec2[4](vec2(0.0, 0.0), vec2(1.0, 0.0), vec2(0.0, 1.0), vec2(1.0, 1.0));

/*
 * **Every texel within reach, each by how near it is, and not twelve places picked about the point.** A picked place answers for
 * the whole texel it falls in, so its answer changes at that texel's edge at once, and where a texel is a centimetre and what is
 * looked at is a neck, a shadow's edge was a pile of squares: reported from every game there is. Weighed by a tent that is nought
 * where a texel comes in and where it goes out, the edge is as even as the light is.
 *
 * Four aside where every texel is asked for (\`shadowFilterTaps: 16\`), three for twelve and for eight, two for four: 16 reads, 9 or 4. All of
 * them, always: stopping where the first of them agreed saved a few and gave the squares back, one at a time, wherever a lock of hair or a wire was
 * narrower than the square and lay between those. What it gives up is half a texel of sharpness.
 */
int sunTapsAside() {
  return uShadowFilterTaps >= 16 ? 4 : uShadowFilterTaps >= 8 ? 3 : 2;
}
/* The texel read at step i of them, of a square whose first one is low. From a table and not worked out: a row found by dividing by three came back
   wrong from a GPU, for one step in nine, and drew the squares this is here to be rid of. */
vec2 sunTexel(int i, int aside, vec2 low) {
  if (aside == 4) return low + SUN_TAPS_4[i];
  if (aside == 3) return low + SUN_TAPS_3[min(i, 8)];
  return low + SUN_TAPS_2[min(i, 3)];
}

/*
 * **Where a pixel covers more of the map than that square, the same reads are spread over all it covers.** Twenty metres off and
 * seen at a flat angle a pixel is a third of a metre long, which is forty texels of a fine map, and a square of three in the middle of
 * it hits the shadow of a pole or misses it: single dark pixels with gaps between, one in three or four. Read all along the pixel, each
 * pixel has the share of it that is in shade, which is one faint line.
 *
 * What it gives up is a shadow at the foot of something that far away, since a read a metre off is let be that much nearer the sun (see
 * \`sunLeeway\`) before it counts. What would make it wrong is ground that rises and falls within a pixel by more than that.
 */

/* A pixel's longer side in a map, in texels. Above every return that depends on a varying, for its derivatives. Its shorter one is within the square nearly
   everywhere, and two numbers more to keep for each map are registers that some cards have not got. */
vec2 sunPixel(vec2 at) {
  vec2 a = dFdx(at) * uShadowMapSize;
  vec2 b = dFdy(at) * uShadowMapSize;
  return dot(a, a) > dot(b, b) ? a : b;
}
/* How much of the way from the square to all of the pixel: none while the square covers it, and all from twice as long. */
float sunSpread(vec2 pixel, int aside) {
  return clamp(length(pixel) / float(aside) - 1.0, 0.0, 1.0);
}
/* Where the square's texel is read then: moved along the pixel, each of them by a step more, and eight texels a step at most. */
vec2 sunSpreadTexel(vec2 texel, vec2 pixel, float spread, int i, int count) {
  if (spread <= 0.0) return texel;
  float n = float(count);
  float along = ((float(i) + 0.5) / n - 0.5) * min(1.0, 8.0 * n / length(pixel));
  return floor(texel + pixel * along * spread + 0.5);
}
/* How much nearer the sun what shades a place may be before it counts, for a read that far from it: a seventh of the way there. */
float sunLeeway(float away, float spread) {
  return 0.15 * away * spread;
}

#if FOURS
/*
 * **The same square read four texels at a time**, where a device can: the depths are the same ones, and so is what each counts, and it is
 * four reads where sixteen were. On a phone sixteen reads a layer were over half of what a small lit scene took. It is in what WebGPU is
 * given and in nothing WebGL2 is: \`textureGather\` is of GLSL ES 3.10. **On an Intel card only where there is room**: sixteen depths at once are many registers, and a program that has not that many left keeps
 * some in memory, where what is drawn next can read them. So \`SUN_FOURS\` is on there in what carries little (\`hasRoomForFours\`, registers.ts), and \`MOVING_FOURS\` in nothing. How much of the light is there, and how much was asked, for \`q\` squares of two.
 */
vec2 sunFours(vec3 p, vec2 gradient, vec2 low, vec2 cell, float reach, float limit, float slack, float span, int squares, float layer) {
  float onGround = length(uDirectionalDir.xz) * span;
  float lit = 0.0;
  float taken = 0.0;
  for (int q = 0; q < 4; q++) {
    if (q >= squares) break;
    vec2 corner = low + vec2(float(q & 1), float(q >> 1)) * 2.0;
    /* In the order it answers in: up and left, up and right, down and right, down and left of where it is asked. */
    vec4 stored = textureGather(uSunShadows, vec3((corner + 1.0) / uShadowMapSize, layer));
    vec4 across = corner.x + vec4(0.0, 1.0, 1.0, 0.0);
    vec4 along = corner.y + vec4(1.0, 1.0, 0.0, 0.0);
    vec4 weight = max(reach - abs(across - cell.x), 0.0) * max(reach - abs(along - cell.y), 0.0);
    vec4 climbs = ((across + 0.5) / uShadowMapSize - p.x) * gradient.x + ((along + 0.5) / uShadowMapSize - p.y) * gradient.y;
    vec4 receiver = p.z + clamp(climbs, -limit, limit);
    vec4 shaded = smoothstep(uShadowLimits.x * 0.35, uShadowLimits.x, max(receiver - stored, 0.0) * onGround);
    lit += dot(mix(shaded, vec4(1.0), vec4(lessThanEqual(receiver - slack, stored))), weight);
    taken += dot(weight, vec4(1.0));
  }
  return vec2(lit, taken);
}

#endif
/*
 * The moving layer at its own place, where it has a matrix of its own (movingSun.ts): the coarse
 * test of shadowFactor, and its filter, each against the moving map's own depth span. Outside the map's square there is none
 * of it; inside it whoever asks has it come and go with \`sunMapFade\`.
 */
float movingSunCoarse(vec3 pm, float span) {
  if (sunMapFade(pm) <= 0.0) return 1.0;
  float stored = textureLod(uSunShadows, vec3(pm.xy, ${SUN_DYNAMIC_LAYER}.0), 0.0).r;
  return directionalVisibilityAt(pm.z, pm.z - 1.0 / span, stored, span);
}

float movingSunFiltered(vec3 pm, vec2 gradient, vec2 pixel, float span, float tolerance) {
  if (sunMapFade(pm) <= 0.0) return 1.0;
  int aside = sunTapsAside();
  float spread = sunSpread(pixel, aside);
  float reach = float(aside) * 0.5;
  vec2 cell = pm.xy * uShadowMapSize - 0.5;
  vec2 low = floor(cell - reach) + 1.0;
  float slopeLimit = 13.9 / uShadowMapSize;
  float slack = tolerance / span;
#if FOURS
  if (MOVING_FOURS) {
    if (spread <= 0.0) {
      vec2 fours = sunFours(pm, gradient, low, cell, reach, slopeLimit, slack, span, aside > 2 ? 4 : 1, ${SUN_DYNAMIC_LAYER}.0);
      return fours.x / max(fours.y, 1e-4);
    }
  }
#endif
  float lit = 0.0;
  float taken = 0.0;
  for (int i = 0; i < 16; i++) {
    if (i >= aside * aside) break;
    vec2 texel = sunTexel(i, aside, low);
    vec2 near = reach - abs(texel - cell);
    float weight = max(near.x, 0.0) * max(near.y, 0.0);
    float limit = slopeLimit;
    float leeway = slack;
    /* As in shadowFactor: only where the reads are spread. */
    if (spread > 0.0) {
      weight = mix(weight, reach * reach * 0.25, spread);
      texel = sunSpreadTexel(texel, pixel, spread, i, aside * aside);
      float off = length((texel + 0.5) / uShadowMapSize - pm.xy);
      limit = max(slopeLimit, 4.9 * off);
      leeway += sunLeeway(off, spread);
    }
    vec2 texelCentre = (texel + 0.5) / uShadowMapSize;
    vec2 away = texelCentre - pm.xy;
    float tapReceiverDepth = pm.z + clamp(dot(gradient, away), -limit, limit);
    float stored = textureLod(uSunShadows, vec3(texelCentre, ${SUN_DYNAMIC_LAYER}.0), 0.0).r;
    float compare = tapReceiverDepth - leeway;
    lit += directionalVisibilityAt(tapReceiverDepth, compare, stored, span) * weight;
    taken += weight;
  }
  return lit / max(taken, 1e-4);
}

/* \`faces\` is the surface's smooth normal, or nothing where that says nothing of where the surface lies, as on a strand of hair. \`tolerance\` is how much nearer the sun what shadows a point has to be, in metres: \`uShadowLimits.z\` for a surface (see the filter below). */
float shadowFactor(float directionalNdl, float tolerance, vec3 faces) {
  if (uShadowStrength <= 0.0) return 1.0;

  /*
   * The receiver's position and its plane gradient, computed **above every early return
   * that depends on a varying** — which is what makes the derivatives inside
   * \`receiverPlaneDepthGradient\` legal.
   *
   * \`dFdx\` is only defined under uniform control flow. GLSL leaves a derivative reached
   * through a varying-dependent branch undefined and compiles it anyway; **WGSL makes it an
   * error and refuses the whole module**:
   *
   *     error: 'dpdx' must only be called from uniform control flow
   *
   * So this used to sit after four early returns, three of them varying-dependent, and the
   * shader could not be translated at all. It is the same requirement \`AGENTS.md\` records
   * on 2026-08-07 for \`texture()\` in a non-uniform branch, arriving from the other side:
   * there a compiler was free to flatten the branch and charge for every arm, here it simply
   * declines. Hoisting satisfies both.
   *
   * The \`uShadowStrength\` test above stays where it is because it reads a uniform, and a
   * branch on a uniform is uniform control flow.
   *
   * The cost is the gradient computed on fragments that then return early: two derivatives
   * and six multiplies, against a pass that was already sampling the map twelve times.
   */
  vec3 p = vLightPos.xyz;
  p = p * 0.5 + 0.5;
  vec3 across = dFdx(vWorldPos);
  vec3 along = dFdy(vWorldPos);
  vec3 flatSide = cross(across, along);
  float upright = dot(faces, flatSide);
  float askew = 1.0 - smoothstep(0.80, 0.95, upright * upright / max(dot(flatSide, flatSide), 1e-24));
  vec2 lifts = vec2(dot(faces, across), dot(faces, along)) / max(dot(faces, uDirectionalDir), 0.12);
  vec2 depthGradient = receiverPlaneDepthGradient(p, lifts * sunSmooth(uShadowLimits.z, askew) / uShadowDepthSpan);
  /* The moving layer's own place and plane where it has a matrix of its own (movingSun.ts), taken
     here beside the static layer's for the same reason: above every varying-dependent return. */
  vec3 pm = p;
  vec2 movingGradient = depthGradient;
  vec2 pixel = sunPixel(p.xy);
  vec2 movingPixel = pixel;
  if (MOVING_SUN) {
    pm = movingSunAt();
    movingGradient = receiverPlaneDepthGradient(pm, lifts * sunSmooth(uShadowLimits.w, askew) / movingSunSpan());
    movingPixel = sunPixel(pm.xy);
  }

  // Near a surface's own light terminator its direct-light term is already
  // approaching zero, while the orthographic projection of that surface
  // collapses toward a line. No finite contact-safe bias can represent that
  // slope reliably, so through this band the fine filter below hands over to the
  // coarse test after it. \`directionalNdl\` is the surface's own, before any normal
  // map: the band is about the receiving plane, and a map's tilt says nothing about it.
  float receiverFade = smoothstep(0.08, 0.20, directionalNdl);
  /* A surface turned from the light takes none of it, so there is nothing to shadow; what reads
     this there is the emissive share, which has always seen such a surface as unshadowed. */
  if (directionalNdl <= 0.0) return 1.0;

  // The receiver stays at its real position, computed above. A normal offset changes
  // direction at a hard mesh edge and tears one continuous shadow where it crosses from
  // a top onto a side. Receiver-plane compensation and the light-axis residual
  // below handle acne without moving adjacent faces apart.
  if (p.z > 1.0 || p.x < 0.0 || p.x > 1.0 || p.y < 0.0 || p.y > 1.0) return 1.0;

  // Fade toward lit near the frustum border instead of cutting at it. The map
  // only covers a radius around the viewer, and a hard edge makes distant
  // shadows blink out the moment geometry crosses it — which reads as flashing,
  // not as distance.
  vec2 fromCentre = abs(p.xy - 0.5) * 2.0;
  float edgeFade = 1.0 - smoothstep(0.72, 0.98, max(fromCentre.x, fromCentre.y));
  // The far plane needs the same treatment, or shadows vanish by depth instead.
  edgeFade *= 1.0 - smoothstep(0.90, 1.0, p.z);
  if (edgeFade <= 0.0) return 1.0;

  /*
   * Fade the directional shadow once, by source elevation.
   *
   * Source elevation is shared by the whole map, so low-angle stripes disappear
   * without creating a hard length cut. Per-caster distance fade is handled
   * independently below for static and moving geometry.
   */
  float shadowSlope = length(uDirectionalDir.xz) / max(uDirectionalDir.y, 0.001);
  float lowElevationFade = 1.0 - smoothstep(
    uShadowLimits.y * ${DIRECTIONAL_SHADOW_FADE_START.toFixed(2)},
    uShadowLimits.y,
    shadowSlope
  );
  if (lowElevationFade <= 0.0) return 1.0;

  /*
   * **The coarse test: is there anything a metre or more between this point and the sun.**
   *
   * One tap at the receiver's own texel, with a metre of tolerance where the filter below allows
   * fourteen centimetres. It cannot see a contact shadow, and it does not need the plane's slope:
   * a grazing plane's own depth moves about a centimetre times the tangent of its angle to the
   * light across a texel, which stays under a metre down to a hundredth of n·l on a map with
   * centimetre texels. What it does see is a roof.
   *
   * **This band used to return fully lit**, on the argument that the Lambert term was already
   * near zero there. Under a high sun that is every vertical wall: at 70° of elevation a wall's
   * n·l is at most 0.34, and one turned from the sun's bearing sits inside the band. A gallery's
   * back wall under its vault took the sun through the vault, and so did the faces of its
   * columns, which read as lit stone in shade; with a normal map carrying that n·l per texel it
   * was a field of white specks. What would make this wrong is a map whose texels are tens of
   * centimetres, where a grazing plane's own depth moves more than the tolerance and the band
   * draws the acne it exists to avoid.
   */
  bool peel = (uSunLayers & ${SUN_HAS_PEEL}) != 0;
  bool movers = (uSunLayers & ${SUN_HAS_MOVERS}) != 0;
  /* How much of the answer is the near map's, which holds everything round the camera: all of it well inside its
     square, and none at its border, where it hands over to the static one. See SUN_HAS_NEAR.
     **One in place of the other and not one times the other**: a map that holds only what moves is laid over the still one, and the near
     one has everything in it. Multiplied, each faded toward lit, they let a quarter of the sun into full shade half way between them, in a band that
     walked along with the camera. */
  float near = 0.0;
  float round = 0.0;
  if (MOVING_SUN) {
    round = sunMapFade(pm);
    near = (uSunLayers & ${SUN_HAS_NEAR}) != 0 ? round : 0.0;
  }
  float coarseCompare = p.z - 1.0 / uShadowDepthSpan;
  float coarse =
    directionalVisibility(p.z, coarseCompare, textureLod(uSunShadows, vec3(p.xy, ${SUN_STATIC_LAYER}.0), 0.0).r);
  if (peel) {
    coarse *= directionalVisibility(p.z, coarseCompare, textureLod(uSunShadows, vec3(p.xy, ${SUN_PEELED_LAYER}.0), 0.0).r);
  }
  /* Read where a pass of this frame has filled it, at its own place as at the static one's: a map nobody drew again holds
     another place's shadows, which lay on the ground of whatever was looked at next. */
  if (MOVING_SUN) {
    if (movers) {
      float own = movingSunCoarse(pm, movingSunSpan());
      coarse = near > 0.0 ? mix(coarse, own, near) : coarse * mix(1.0, own, round);
    }
  } else if (movers) {
    coarse *=
      directionalVisibility(p.z, coarseCompare, textureLod(uSunShadows, vec3(p.xy, ${SUN_DYNAMIC_LAYER}.0), 0.0).r);
  }
  float strength = uShadowStrength * edgeFade * lowElevationFade;
  if (receiverFade <= 0.0) return mix(1.0, coarse, strength);

  /* The moving map first, so that nothing of it has to be kept through the other's loop: registers are what this stage runs out of. */
  float own = 1.0;
  if (MOVING_SUN) {
    if (movers) {
      /* A map with texels of a centimetre may stand closer to what casts. */
      own = movingSunFiltered(pm, movingGradient, movingPixel, movingSunSpan(), min(tolerance, uShadowLimits.w));
      if (near <= 0.0) own = mix(1.0, own, round);
    }
  }

  int aside = sunTapsAside();
  float reach = float(aside) * 0.5;
  vec2 cell = p.xy * uShadowMapSize - 0.5;
  vec2 low = floor(cell - reach) + 1.0;
  /*
   * How far the plane compensation below may carry a tap's depth, in the map's own units.
   *
   * **The compensation is a product of an unbounded gradient and a bounded offset, and only one
   * of the two was ever bounded.** A tap lands at most two texels each way from the receiver,
   * 2.83 across a corner, so a gradient that has blown up turns a fraction
   * of a texel into a depth swing of whole map units. The comparison then flips on alternate
   * shadow texels, and what draws is a run of hard straight stripes lying along the map's texel
   * grid: oblique on screen, because that grid is turned by the sun rather than by the camera,
   * and only where the map holds an occluder at all, because a tap that reads the far plane is
   * lit whatever depth it compares against. Reported exactly that way — bands near the shadows,
   * not everywhere, and only at some hours of the day.
   *
   * Fourteen texels' worth of depth, which is not a taste. The receiver fade above already gives up
   * below a directional n·l of 0.20, a surface 78 degrees off the sun, whose plane climbs 4.9
   * units of depth per unit across the map. Over the 2.83 texels a tap can reach that is 13.9, so
   * this bound sits above every slope the shader still draws a shadow on and below the ones it
   * cannot represent. Stated against uShadowMapSize rather than in metres so it tracks the texel
   * it is derived from: a 1024 map has texels twice as long and gets twice the allowance.
   */
  float slopeLimit = 13.9 / uShadowMapSize;
  // Each PCF tap lands at a different point on the receiving plane. Following
  // that plane's depth removes the striped self-shadowing a single constant
  // comparison creates on large grazing surfaces, without increasing the
  // contact gap. The residual tolerance is two of the map's texels and never over
  // 14 cm; unlike the old normalised bias, it cannot silently grow toward a metre.
  float spread = sunSpread(pixel, aside);
  float slack = tolerance / uShadowDepthSpan;
  float staticLit = 0.0;
  float peeledLit = 0.0;
  float dynamicLit = 0.0;
  float taken = 0.0;
#if FOURS
  bool isRead = false;
  if (SUN_FOURS) {
    isRead = spread <= 0.0;
    if (isRead && near < 1.0) {
      int squares = aside > 2 ? 4 : 1;
      vec2 fours = sunFours(p, depthGradient, low, cell, reach, slopeLimit, slack, uShadowDepthSpan, squares, ${SUN_STATIC_LAYER}.0);
      staticLit = fours.x;
      taken = fours.y;
      peeledLit = taken;
      dynamicLit = taken;
      if (peel) peeledLit = sunFours(p, depthGradient, low, cell, reach, slopeLimit, slack, uShadowDepthSpan, squares, ${SUN_PEELED_LAYER}.0).x;
      if (MOVING_SUN) {
      } else if (movers) {
        dynamicLit = sunFours(p, depthGradient, low, cell, reach, slopeLimit, slack, uShadowDepthSpan, squares, ${SUN_DYNAMIC_LAYER}.0).x;
      }
    }
  }
#endif
  for (int i = 0; i < 16; i++) {
#if FOURS
    if (isRead) break;
#endif
    if (i >= aside * aside || near >= 1.0) break;
    vec2 texel = sunTexel(i, aside, low);
    vec2 nearness = max(reach - abs(texel - cell), 0.0);
    float weight = nearness.x * nearness.y;
    /* Clamped, not the raw product: see slopeLimit above. Compensation this large is already past
       the slope the receiver fade draws anything on, so the clamp costs no picture. */
    float limit = slopeLimit;
    float leeway = slack;
    /* Spread over the pixel, where one covers more than the square does, and nowhere else: worked out for every read of every pixel it was one
       twenty-fifth of a frame. A read that is farther off may climb as far as that slope takes it. */
    if (spread > 0.0) {
      weight = mix(weight, reach * reach * 0.25, spread);
      texel = sunSpreadTexel(texel, pixel, spread, i, aside * aside);
      float off = length((texel + 0.5) / uShadowMapSize - p.xy);
      limit = max(slopeLimit, 4.9 * off);
      leeway += sunLeeway(off, spread);
    }
    /* The plane's depth is followed to the texel's own middle, since that is where the depth that is read was drawn. Followed to
       anywhere else in it, up to half a texel of slope goes uncompensated, and a grazing face shows it as ribs. */
    vec2 texelCentre = (texel + 0.5) / uShadowMapSize;
    vec2 away = texelCentre - p.xy;
    float tapReceiverDepth = p.z + clamp(dot(depthGradient, away), -limit, limit);
    float compare = tapReceiverDepth - leeway;
    /*
     * \`textureLod\` rather than \`texture\`, by the rule \`AGENTS.md\` records on 2026-08-07:
     * this loop is reached through a branch on \`vLightPos\`, which is not uniform, and an
     * implicit derivative there is undefined. **WGSL does not merely leave it undefined, it
     * refuses to compile the module**: *"'textureSample' must only be called from uniform
     * control flow"*.
     *
     * Bit-for-bit identical on WebGL2 for the same reason the point-light samples were:
     * \`shadowMap.ts\` allocates these with one storage level and \`NEAREST\` filtering, so
     * there is no mip to select and level zero is the only thing \`texture\` could have read.
     */
    float staticDepth = textureLod(uSunShadows, vec3(texelCentre, ${SUN_STATIC_LAYER}.0), 0.0).r;
    float tap = directionalVisibility(tapReceiverDepth, compare, staticDepth);
    staticLit += tap * weight;
    if (peel) {
      float peeledDepth = textureLod(uSunShadows, vec3(texelCentre, ${SUN_PEELED_LAYER}.0), 0.0).r;
      float peeledTap = directionalVisibility(tapReceiverDepth, compare, peeledDepth);
      peeledLit += peeledTap * weight;
      tap *= peeledTap;
    } else {
      peeledLit += weight;
    }
    /* The moving layer here where it shares the static one's place; at its own below otherwise.
       Branched on the switch itself, never its negation: see overridableConstants in transform.mjs. */
    if (MOVING_SUN) {
    } else if (movers) {
      float dynamicDepth = textureLod(uSunShadows, vec3(texelCentre, ${SUN_DYNAMIC_LAYER}.0), 0.0).r;
      float dynamicTap = directionalVisibility(tapReceiverDepth, compare, dynamicDepth);
      dynamicLit += dynamicTap * weight;
      tap *= dynamicTap;
    } else {
      dynamicLit += weight;
    }
    taken += weight;
  }
  float tapCount = max(taken, 1e-4);
  staticLit /= tapCount;
  peeledLit /= tapCount;
  if (MOVING_SUN) {
    dynamicLit = own;
  } else {
    dynamicLit = dynamicLit / tapCount;
  }

  // Independent layers preserve every recorded fact at an overlap: each
  // caster keeps its own distance fade, and their transmissions compose
  // monotonically. The peeled layer holds the second static occluder that a
  // conventional one-depth map would discard; movers remain independent too.
  float still = staticLit * peeledLit;
  float lit = near > 0.0 ? mix(still, dynamicLit, near) : still * dynamicLit;

  return mix(1.0, mix(coarse, lit, receiverFade), strength);
}

/*
 * One of the sun's two glass layers at receiver p: how milky the nearest pane is and how far behind
 * it this receiver stands, the spread that follows (glassShadow.ts's frostRadius, capped), and the
 * tint's level for that spread. Then glassShadow.ts's spreadTint: the outline from taps at the base
 * radius — where the clear pane's patch ends — and the colour from the spread taps, each read coarse,
 * unmixed from the ground around it and weighed by the pane's share of it, so a frosted patch mixes
 * its panes' colours and keeps the light the clear one lets through. What it gives up is a pane lying
 * behind the receiver lending it colour within the spread, which only a receiver between two panes
 * meets. One function for both layers, because two copies were most of the lit shaders' growth.
 */
vec3 sunGlassLayer(vec3 p, float paneLayer, float tintLayer, float bias, float texel, float uvPerMetre, float span) {
  float tintSize = float(textureSize(uSunGlassTints, 0).x);
  float clarity = textureLod(uSunGlassTints, vec3(p.xy, tintLayer), 0.0).a;
  float behind =
    max(p.z - textureLod(uSunShadows, vec3(p.xy, paneLayer), 0.0).r, 0.0) * span;
  float radius = clamp(
    (1.0 - clarity) * ${FROST_SPREAD.toFixed(6)} * behind * uvPerMetre,
    texel,
    texel * ${FROST_RADIUS_CAP.toFixed(1)}
  );
  float lod = log2(max(radius * tintSize, 1.0));
  float cover = 0.0;
  vec3 colour = vec3(0.0);
  float found = 0.0;
  for (int i = 0; i < ${MAX_SHADOW_FILTER_TAPS}; i++) {
    if (i >= uShadowFilterTaps) break;
    vec2 offset = DIRECTIONAL_PCF_OFFSETS[i];
    vec2 edgeUv = p.xy + offset * texel;
    cover += p.z > textureLod(uSunShadows, vec3(edgeUv, paneLayer), 0.0).r + bias ? 1.0 : 0.0;
    /* The spread taps weigh by the pane's unmixed share rather than a depth test: continuous, so a
       colour crossing between two panes blends rather than stepping through sixteen bands. */
    vec4 pane = glassUnmix(textureLod(uSunGlassTints, vec3(p.xy + offset * radius, tintLayer), lod), clarity);
    colour += pane.rgb * pane.a;
    found += pane.a;
  }
  float taps = float(clamp(uShadowFilterTaps, 1, ${MAX_SHADOW_FILTER_TAPS}));
  return mix(vec3(1.0), found > 0.0 ? colour / found : vec3(1.0), cover / taps);
}

/*
 * What the sun's light keeps of itself through glass at this receiver: glassShadow.ts's tap rule
 * and frost spread, over shadowFactor's own taps. A tap counts a pane only when the receiver is
 * farther from the sun than that pane (the glass depth layers), so a surface on the sun's side of a
 * pane, and the pane itself, keep the sun's own colour; the taps average with equal weight, so the
 * spread moves light rather than losing it. Frost widens the taps by how far behind the nearest pane
 * the receiver is, capped, with the tap count unchanged. What it gives up is spread past the edge of
 * an opaque frame's shadow, which this lookup never sees. Faded with the opaque shadow's own fades.
 */
vec3 sunGlassLookup(float directionalNdl) {
  vec3 p = vLightPos.xyz;
  p = p * 0.5 + 0.5;
  /* Map units per metre along the receiver, from derivatives taken first in uniform control flow,
     so a frost spread stated in metres lands the same whatever size of light matrix a consumer built. */
  float uvPerMetre = length(dFdx(p.xy)) / max(length(dFdx(vWorldPos)), 1e-6);
  /* The moving glass at its own place where its layer has a matrix of its own: movingSun.ts. */
  vec3 pm = p;
  float movingPerMetre = uvPerMetre;
  if (MOVING_SUN) {
    pm = movingSunAt();
    movingPerMetre = length(dFdx(pm.xy)) / max(length(dFdx(vWorldPos)), 1e-6);
  }
  if (uShadowStrength <= 0.0 || textureSize(uSunGlassTints, 0).x <= 1) return vec3(1.0);
  if (directionalNdl <= 0.0) return vec3(1.0);
  if (p.z > 1.0 || p.x < 0.0 || p.x > 1.0 || p.y < 0.0 || p.y > 1.0) return vec3(1.0);
  vec2 fromCentre = abs(p.xy - 0.5) * 2.0;
  float edgeFade = 1.0 - smoothstep(0.72, 0.98, max(fromCentre.x, fromCentre.y));
  edgeFade *= 1.0 - smoothstep(0.90, 1.0, p.z);
  float shadowSlope = length(uDirectionalDir.xz) / max(uDirectionalDir.y, 0.001);
  float lowElevationFade = 1.0 - smoothstep(
    uShadowLimits.y * ${DIRECTIONAL_SHADOW_FADE_START.toFixed(2)},
    uShadowLimits.y,
    shadowSlope
  );
  float strength = uShadowStrength * edgeFade * lowElevationFade;
  if (strength <= 0.0) return vec3(1.0);

  float bias = uShadowLimits.z / uShadowDepthSpan;
  float texel = 1.35 / uShadowMapSize;
  vec3 staticTint = sunGlassLayer(p, ${SUN_GLASS_STATIC_LAYER}.0, 0.0, bias, texel, uvPerMetre, uShadowDepthSpan);
  vec3 movingTint = MOVING_SUN && sunMapFade(pm) <= 0.0
    ? vec3(1.0)
    : sunGlassLayer(
      pm,
      ${SUN_GLASS_MOVING_LAYER}.0,
      1.0,
      MOVING_SUN ? uShadowLimits.w / movingSunSpan() : bias,
      texel,
      movingPerMetre,
      MOVING_SUN ? movingSunSpan() : uShadowDepthSpan
    );
    vec3 tint = staticTint * movingTint;
  /* A near map holds the panes as well as everything else, so near the camera it takes the place of the static one, as it does for what is opaque:
     multiplied, a pane took its colour out of the sun twice. What only moves is laid over the still panes, and comes and goes with its map. */
  if (MOVING_SUN) {
    float round = sunMapFade(pm);
    float near = (uSunLayers & ${SUN_HAS_NEAR}) != 0 ? round : 0.0;
    tint = near > 0.0 ? mix(staticTint, movingTint, near) : staticTint * mix(vec3(1.0), movingTint, round);
  }
  return mix(vec3(1.0), tint, strength);
}

/* The way in, asking first whether this build reads glass at all (GLASS_SHADOWS). A constant, so
   the lookup's derivatives are still taken in uniform control flow. */
vec3 sunGlassTint(float directionalNdl) {
  if (GLASS_SHADOWS) return sunGlassLookup(directionalNdl);
  return vec3(1.0);
}
#endif

/**
 * Value noise on a world position, for the grain term.
 *
 * Its own hash rather than the one the plume shaders use, because those work in 2D and
 * grain on a solid has to be three-dimensional — a 2D pattern projected onto a turning
 * object slides across its faces, which is precisely the "painted on" look this exists
 * to avoid.
 */`;
