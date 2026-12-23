import { isCylinder } from './cylinder.ts';
import { collideCylinder } from './cylinderContact.ts';
import { faceCount, faceVertices } from './faces.ts';
import { DEPTH, keepSpread } from './keepSpread.ts';
import type { ConvexShape } from './shape.ts';

/**
 * Contact manifolds: which way two shapes separate, by how much, and where they touch.
 *
 * **Three cases, not one, and the split is what makes each of them exact.** A `ConvexShape` is a
 * point cloud plus a rounding radius, so a shape with faces is a polytope and one with a point or
 * two is a sphere or a capsule. Separating-axis tests are exact for two polytopes and *not* exact
 * for a rounded shape against one, because the Minkowski sum of a polytope and a ball is curved
 * wherever the polytope has an edge or a vertex, and no enumerated axis points along that curve.
 * So:
 *
 * - **polytope against polytope** is SAT over the axes the shape already enumerates, then
 *   Sutherland-Hodgman clipping of the incident face against the reference face's side planes;
 * - **sphere or capsule against polytope** is the closest point on the polytope to each of the one
 *   or two points, which the face loops make exact and which needs no axis list at all;
 * - **sphere or capsule against either** is the closest points of two segments.
 *
 * **A fourth case joined them on 2026-08-27 and lives next door**: a cylinder has a curved side, so
 * no list of axes read off the shape can be exact for it, and `cylinderContact.ts` builds one
 * against the *other* shape instead. It is dispatched first below, before anything reads a face
 * count, because a cylinder has no faces and would otherwise be mistaken for a capsule.
 *
 * A capsule against a face produces two contacts, one per endpoint, which is what stops a capsule
 * lying on the ground from rocking. **What that gives up** is a capsule crossing an edge at an
 * angle, where two endpoint contacts approximate a contact that is really along the edge. **What
 * would make it wrong** is a consumer rolling capsules over rough terrain and seeing them catch;
 * the answer then is a segment-against-polytope clip rather than two point queries.
 *
 * **Every contact point carries a feature id**, and that is the load-bearing part. It is how a
 * manifold is matched to the previous tick's so accumulated impulses warm-start the next solve.
 * Matching by proximity within a tolerance is the usual alternative and is both order-dependent
 * and tolerance-dependent, which the determinism contract forbids twice over.
 */

/** Where a shape sits: a position and a unit quaternion. */
export interface ShapePose {
  x: number;
  y: number;
  z: number;
  qx: number;
  qy: number;
  qz: number;
  qw: number;
}

/** At most four points survive reduction, which is enough to hold a face flat. */
export const MAX_CONTACTS = 4;

export interface Manifold {
  /** Unit, pointing from A to B. */
  nx: number;
  ny: number;
  nz: number;
  count: number;
  /** World contact points, xyz-packed, `count` of them. */
  points: Float32Array;
  /** Signed gap per point. Negative is overlap. */
  separations: Float32Array;
  /** Stable per contact across ticks, which is what warm starting needs. */
  featureIds: Int32Array;
  /**
   * Whether the contact rides a **curved** part of A's surface, and the same for B.
   *
   * The solver stores each anchor in its body's own frame and rotates it forward through the
   * substeps, which is exact for a face or a corner and wrong for a ball: the point where a rolling
   * sphere touches the floor stays at the bottom, and an anchor that turns with the body climbs the
   * side instead. **Measured before it was fixed**: a sphere of radius 1 rolling at 6 rad/s sank
   * 28 mm into the floor and stayed there, because every step's anchor drift read as a gap the
   * solver then let close. A cylinder did the same, and a box did not.
   *
   * So a curved anchor is held in **world** frame instead, where a constant offset from the centre
   * is the right answer for the whole tick. **What that gives up** is the tangential correction for
   * a body that genuinely turns under the contact within one step — second order over a sixtieth of
   * a second, against a first-order error the other way. **What would make it wrong** is a
   * consumer stepping at a rate slow enough for a body to turn appreciably inside one step, where
   * the answer is a narrowphase per substep and a much larger bill.
   *
   * A cylinder sets these per *feature*: its cap is flat and turns with the body, so a cap contact
   * is not curved, while its side and its rim are.
   */
  curvedA: boolean;
  curvedB: boolean;
}

export function createManifold(): Manifold {
  return {
    nx: 0,
    ny: 1,
    nz: 0,
    count: 0,
    points: new Float32Array(MAX_CONTACTS * 3),
    separations: new Float32Array(MAX_CONTACTS),
    featureIds: new Int32Array(MAX_CONTACTS),
    curvedA: false,
    curvedB: false,
  };
}

/** Module scratch. Nothing here allocates per call. */
const MAX_POINTS = 64;
const worldA = new Float32Array(MAX_POINTS * 3);
const worldB = new Float32Array(MAX_POINTS * 3);
const planesA = new Float32Array(MAX_POINTS * 4);
const planesB = new Float32Array(MAX_POINTS * 4);
const loop = new Uint16Array(MAX_POINTS);
const clipIn = new Float32Array(MAX_POINTS * 3);
const clipOut = new Float32Array(MAX_POINTS * 3);
const clipInId = new Int32Array(MAX_POINTS);
const clipOutId = new Int32Array(MAX_POINTS);
const rot = new Float32Array(9);

/**
 * Fill `out` and return whether the shapes are within `margin` of touching.
 *
 * A positive separation inside the margin is a **speculative** contact: the constraint will permit
 * approach up to exactly that gap and no further, which is what gives continuous collision without
 * a separate time-of-impact pass.
 */
export function collideShapes(
  shapeA: ConvexShape,
  poseA: ShapePose,
  shapeB: ConvexShape,
  poseB: ShapePose,
  margin: number,
  out: Manifold,
): boolean {
  out.count = 0;
  if (isCylinder(shapeA) || isCylinder(shapeB)) {
    return collideCylinder(shapeA, poseA, shapeB, poseB, margin, out);
  }
  const facesA = faceCount(shapeA);
  const facesB = faceCount(shapeB);
  // A faceless shape is a ball or a capsule, and every point of it that can touch anything is
  // curved. A polytope's contacts are on faces, edges and corners, all of which turn with it.
  out.curvedA = facesA === 0;
  out.curvedB = facesB === 0;
  toWorld(shapeA, poseA, worldA);
  toWorld(shapeB, poseB, worldB);

  if (facesA === 0 && facesB === 0) return roundRound(shapeA, shapeB, margin, out);
  if (facesA === 0) return roundPolytope(shapeA, shapeB, poseB, margin, out, false);
  if (facesB === 0) return roundPolytope(shapeB, shapeA, poseA, margin, out, true);

  planesToWorld(shapeA, poseA, worldA, planesA);
  planesToWorld(shapeB, poseB, worldB, planesB);
  return polytopePolytope(shapeA, shapeB, facesA, facesB, margin, out);
}

/* ---------- sphere or capsule against sphere or capsule ---------- */

function roundRound(a: ConvexShape, b: ConvexShape, margin: number, out: Manifold): boolean {
  segmentClosest(a.vertices.length > 3 ? 3 : 0, b.vertices.length > 3 ? 3 : 0);
  let ux = CLOSEST[3] - CLOSEST[0];
  let uy = CLOSEST[4] - CLOSEST[1];
  let uz = CLOSEST[5] - CLOSEST[2];
  let d = Math.sqrt(ux * ux + uy * uy + uz * uz);
  if (d === 0) {
    /*
     * The axes intersect, so there is no direction *between* them. Any unit vector is as good as
     * another and world up is the stable choice; the distance stays **zero**, which is what it is.
     *
     * Setting it to one instead — as this did — fabricates a separation of a whole metre and makes
     * two fully overlapped capsules report no contact at all. Found by a test whose own geometry
     * was wrong, which is the only reason the case was reached.
     */
    ux = 0;
    uy = 1;
    uz = 0;
  } else {
    ux /= d;
    uy /= d;
    uz /= d;
  }
  const separation = d - a.radius - b.radius;
  if (separation > margin) return false;
  out.nx = ux;
  out.ny = uy;
  out.nz = uz;
  out.count = 1;
  // Midway between the two surfaces, which is where the constraint should act.
  out.points[0] = CLOSEST[0] + ux * (a.radius + separation / 2);
  out.points[1] = CLOSEST[1] + uy * (a.radius + separation / 2);
  out.points[2] = CLOSEST[2] + uz * (a.radius + separation / 2);
  out.separations[0] = separation;
  out.featureIds[0] = 0;
  return true;
}

/* ---------- sphere or capsule against a polytope ---------- */

/** Where along a capsule's segment the search settles: 0.618 to the 30th of 1.2 m is under a micron. */
const SEGMENT_STEPS = 30;
const INV_PHI = 0.6180339887498949;
/** Each end's direction away from the polytope, and its separation, read by the segment search. */
const END_DIR = new Float64Array(9);
const END_SEP = new Float64Array(2);
/*
 * Which point is asked about, and how far it is: handed over here and not as arguments and an answer, for the
 * reason `solver.ts` gives beside its own. The segment search below asks thirty-two times a contact.
 */
const POINT = new Float64Array(3);
const AWAY = new Float64Array(1);
/** How far along the two points are that the search has inside of its ends. */
const INNER = new Float64Array(2);
/** `POINT` some way along the segment `SPAN` holds, from its first end: three numbers for that and three for all of it. */
const SPAN = new Float64Array(6);
function pointAlong(at: Float64Array, which: number): void {
  const m = at[which] as number;
  POINT[0] = SPAN[0] + SPAN[3] * m;
  POINT[1] = SPAN[1] + SPAN[4] * m;
  POINT[2] = SPAN[2] + SPAN[5] * m;
}
/** The manifold being filled by `roundPolytope`, kept here so adding a contact allocates nothing. */
const ROUND = { count: 0, bestSep: Infinity, nx: 0, ny: 1, nz: 0, margin: 0, flipped: false };

/** Add the contact `CLOSEST` and `END_DIR[slot]` describe, at `separation`, as `feature`. */
function emitRound(out: Manifold, slot: number, separation: number, feature: number): void {
  if (separation > ROUND.margin || ROUND.count >= MAX_CONTACTS) return;
  // Normal points from the round shape toward the polytope, then flipped if A was the polytope.
  const ux = END_DIR[slot * 3] ?? 0;
  const uy = END_DIR[slot * 3 + 1] ?? 0;
  const uz = END_DIR[slot * 3 + 2] ?? 0;
  if (separation < ROUND.bestSep) {
    ROUND.bestSep = separation;
    ROUND.nx = ROUND.flipped ? ux : -ux;
    ROUND.ny = ROUND.flipped ? uy : -uy;
    ROUND.nz = ROUND.flipped ? uz : -uz;
  }
  const at = ROUND.count * 3;
  out.points[at] = CLOSEST[0];
  out.points[at + 1] = CLOSEST[1];
  out.points[at + 2] = CLOSEST[2];
  out.separations[ROUND.count] = separation;
  out.featureIds[ROUND.count] = feature;
  ROUND.count++;
}

/**
 * The signed distance from `POINT` to the polytope into `AWAY`, with the direction away from it left in
 * `END_DIR[slot]`: positive outside, the deepest face's plane distance inside.
 */
function signedDistance(
  poly: ConvexShape,
  polyWorld: Float32Array,
  faces: number,
  slot: number,
): void {
  closestOnPolytope(poly, polyWorld, planesB, faces);
  let ux = POINT[0] - CLOSEST[0];
  let uy = POINT[1] - CLOSEST[1];
  let uz = POINT[2] - CLOSEST[2];
  let d = Math.sqrt(ux * ux + uy * uy + uz * uz);
  if (CLOSEST[6] < 0) {
    // Inside: the closest face's outward normal is the direction, and depth is its plane distance.
    ux = CLOSEST[3];
    uy = CLOSEST[4];
    uz = CLOSEST[5];
    d = CLOSEST[6];
  } else if (d === 0) {
    ux = CLOSEST[3];
    uy = CLOSEST[4];
    uz = CLOSEST[5];
  } else {
    ux /= d;
    uy /= d;
    uz /= d;
  }
  END_DIR[slot * 3] = ux;
  END_DIR[slot * 3 + 1] = uy;
  END_DIR[slot * 3 + 2] = uz;
  AWAY[0] = d;
}

function roundPolytope(
  round: ConvexShape,
  poly: ConvexShape,
  polyPose: ShapePose,
  margin: number,
  out: Manifold,
  flipped: boolean,
): boolean {
  // `worldA` holds whichever shape was passed first, so read the round one from the right buffer.
  const roundWorld = flipped ? worldB : worldA;
  const polyWorld = flipped ? worldA : worldB;
  planesToWorld(poly, polyPose, polyWorld, planesB);

  const points = round.vertices.length / 3;
  const faces = faceCount(poly);
  const radii = round.radius + poly.radius;
  ROUND.count = 0;
  ROUND.bestSep = Infinity;
  ROUND.nx = 0;
  ROUND.ny = 1;
  ROUND.nz = 0;
  ROUND.margin = margin;
  ROUND.flipped = flipped;

  for (let p = 0; p < points && p < 2; p++) {
    POINT[0] = roundWorld[p * 3] ?? 0;
    POINT[1] = roundWorld[p * 3 + 1] ?? 0;
    POINT[2] = roundWorld[p * 3 + 2] ?? 0;
    signedDistance(poly, polyWorld, faces, p);
    const separation = AWAY[0] - radii;
    END_SEP[p] = separation;
    // The endpoint that produced it, which is stable while the capsule keeps its orientation.
    emitRound(out, p, separation, 0x40000000 | p);
  }

  /*
   * **A capsule is a segment, and its middle can be the part that touches.** This used to ask only
   * its two ends, which is exact for a ball and for a capsule lying on a face, and wrong wherever the
   * segment crosses an edge: a standing capsule walked through a slab across its waist, because
   * neither end ball came within reach of it, and a capsule lying across a rail fell through it.
   *
   * The distance from a point on the segment to a convex polytope is convex along the segment, so
   * its least value is at an end exactly when the slope there points away from the other end. Each
   * end's direction away from the polytope is that slope, so a capsule whose ends are the answer, as
   * one standing on a floor always is, costs nothing more. Otherwise a fixed number of golden-section
   * steps finds the interior point, and it is kept only where it is nearer than both ends.
   */
  if (points === 2) {
    const ax = roundWorld[0] ?? 0;
    const ay = roundWorld[1] ?? 0;
    const az = roundWorld[2] ?? 0;
    const sx = (roundWorld[3] ?? 0) - ax;
    const sy = (roundWorld[4] ?? 0) - ay;
    const sz = (roundWorld[5] ?? 0) - az;
    const leavesFirst = sx * (END_DIR[0] ?? 0) + sy * (END_DIR[1] ?? 0) + sz * (END_DIR[2] ?? 0);
    const leavesSecond = -(
      sx * (END_DIR[3] ?? 0) +
      sy * (END_DIR[4] ?? 0) +
      sz * (END_DIR[5] ?? 0)
    );
    if (leavesFirst < 0 && leavesSecond < 0) {
      SPAN[0] = ax;
      SPAN[1] = ay;
      SPAN[2] = az;
      SPAN[3] = sx;
      SPAN[4] = sy;
      SPAN[5] = sz;
      let lo = 0;
      let hi = 1;
      INNER[0] = hi - (hi - lo) * INV_PHI;
      INNER[1] = lo + (hi - lo) * INV_PHI;
      pointAlong(INNER, 0);
      signedDistance(poly, polyWorld, faces, 2);
      let f1 = AWAY[0];
      pointAlong(INNER, 1);
      signedDistance(poly, polyWorld, faces, 2);
      let f2 = AWAY[0];
      for (let step = 0; step < SEGMENT_STEPS; step++) {
        if (f1 <= f2) {
          hi = INNER[1];
          INNER[1] = INNER[0];
          f2 = f1;
          INNER[0] = hi - (hi - lo) * INV_PHI;
          pointAlong(INNER, 0);
          signedDistance(poly, polyWorld, faces, 2);
          f1 = AWAY[0];
        } else {
          lo = INNER[0];
          INNER[0] = INNER[1];
          f1 = f2;
          INNER[1] = lo + (hi - lo) * INV_PHI;
          pointAlong(INNER, 1);
          signedDistance(poly, polyWorld, faces, 2);
          f2 = AWAY[0];
        }
      }
      INNER[0] = (lo + hi) / 2;
      pointAlong(INNER, 0);
      signedDistance(poly, polyWorld, faces, 2);
      const separation = AWAY[0] - radii;
      if (separation < Math.min(END_SEP[0] ?? Infinity, END_SEP[1] ?? Infinity) - 1e-7) {
        emitRound(out, 2, separation, 0x40000000 | 2);
      }
    }
  }

  if (ROUND.count === 0) return false;
  out.nx = ROUND.nx;
  out.ny = ROUND.ny;
  out.nz = ROUND.nz;
  out.count = ROUND.count;
  return true;
}

/* ---------- polytope against polytope ---------- */

/**
 * How much farther out a face of the second shape has to be than the best of the first to be what the others are clipped to, in metres.
 *
 * Two boxes that lie flat on each other are as far apart along the one's face as along the other's, but for rounding. Whichever was ahead by a
 * hair had it, so it changed from tick to tick, every contact was named anew with it, and a stack at rest began again from nothing. What this
 * gives up is half a millimetre of which face is the truer one, a tenth of what is let sink in anyway.
 */
const SECOND_AHEAD = 0.0005;
/**
 * How far past the edge of the reference face a corner still counts as being on it, in metres. Boxes of one size set one on another have every
 * corner on an edge, and rounding had each a corner in one tick and a cut in the next, which are two names.
 */
const ON_THE_EDGE = 0.0005;
/** What the names of contacts on a face of the second shape have that those on a face of the first have not. */
const OF_THE_SECOND = 1 << 29;

function polytopePolytope(
  a: ConvexShape,
  b: ConvexShape,
  facesA: number,
  facesB: number,
  margin: number,
  out: Manifold,
): boolean {
  const na = a.vertices.length / 3;
  const nb = b.vertices.length / 3;
  const radii = a.radius + b.radius;

  let best = -Infinity;
  let bestFace = -1;
  let bestFromA = true;
  let ahead = 0;
  for (let f = 0; f < facesA; f++) {
    separationAlong(planesA, f, 1, na, nb);
    const s = AWAY[0];
    if (s > best) {
      best = s;
      bestFace = f;
      bestFromA = true;
    }
  }
  ahead = SECOND_AHEAD;
  for (let f = 0; f < facesB; f++) {
    // B's outward normal points from B to A, so negate it to keep every axis A-to-B.
    separationAlong(planesB, f, -1, na, nb);
    const s = AWAY[0];
    if (s > best + ahead) {
      best = s;
      bestFace = f;
      bestFromA = false;
      ahead = 0;
    }
  }
  if (best - radii > margin) return false;

  const sign = bestFromA ? 1 : -1;
  const side = bestFromA ? 0 : OF_THE_SECOND;
  const rp = bestFromA ? planesA : planesB;
  const nx = sign * (rp[bestFace * 4] ?? 0);
  const ny = sign * (rp[bestFace * 4 + 1] ?? 0);
  const nz = sign * (rp[bestFace * 4 + 2] ?? 0);

  const refShape = bestFromA ? a : b;
  const incShape = bestFromA ? b : a;
  const refWorld = bestFromA ? worldA : worldB;
  const incWorld = bestFromA ? worldB : worldA;
  const refPlanes = bestFromA ? planesA : planesB;
  const incPlanes = bestFromA ? planesB : planesA;
  const incFaces = bestFromA ? facesB : facesA;

  // The incident face is the one most anti-parallel to the reference normal.
  let incFace = 0;
  let mostOpposed = Infinity;
  for (let f = 0; f < incFaces; f++) {
    const d =
      (incPlanes[f * 4] ?? 0) * nx +
      (incPlanes[f * 4 + 1] ?? 0) * ny +
      (incPlanes[f * 4 + 2] ?? 0) * nz;
    const signed = bestFromA ? d : -d;
    if (signed < mostOpposed) {
      mostOpposed = signed;
      incFace = f;
    }
  }

  // Clip the incident loop against every side plane of the reference face.
  let count = faceVertices(incShape, incFace, loop);
  for (let i = 0; i < count; i++) {
    const v = (loop[i] ?? 0) * 3;
    clipIn[i * 3] = incWorld[v] ?? 0;
    clipIn[i * 3 + 1] = incWorld[v + 1] ?? 0;
    clipIn[i * 3 + 2] = incWorld[v + 2] ?? 0;
    clipInId[i] = featureId(side, bestFace, incFace, loop[i] ?? 0);
  }

  const refCount = faceVertices(refShape, bestFace, loop);
  const rnx = refPlanes[bestFace * 4] ?? 0;
  const rny = refPlanes[bestFace * 4 + 1] ?? 0;
  const rnz = refPlanes[bestFace * 4 + 2] ?? 0;
  const rd = refPlanes[bestFace * 4 + 3] ?? 0;
  for (let e = 0; e < refCount && count > 0; e++) {
    const v0 = (loop[e] ?? 0) * 3;
    const v1 = (loop[(e + 1) % refCount] ?? 0) * 3;
    const ex = (refWorld[v1] ?? 0) - (refWorld[v0] ?? 0);
    const ey = (refWorld[v1 + 1] ?? 0) - (refWorld[v0 + 1] ?? 0);
    const ez = (refWorld[v1 + 2] ?? 0) - (refWorld[v0 + 2] ?? 0);
    // Outward side plane: the face normal crossed with the edge, pointing away from the polygon.
    let sx = ey * rnz - ez * rny;
    let sy = ez * rnx - ex * rnz;
    let sz = ex * rny - ey * rnx;
    const len = Math.sqrt(sx * sx + sy * sy + sz * sz);
    if (len === 0) continue;
    sx /= len;
    sy /= len;
    sz /= len;
    const sd =
      sx * (refWorld[v0] ?? 0) + sy * (refWorld[v0 + 1] ?? 0) + sz * (refWorld[v0 + 2] ?? 0);
    CUT[0] = sx;
    CUT[1] = sy;
    CUT[2] = sz;
    CUT[3] = sd + ON_THE_EDGE;
    count = clipAgainst(count, e, incFace, side);
  }

  for (let i = 0; i < count; i++) {
    const px = clipIn[i * 3] ?? 0;
    const py = clipIn[i * 3 + 1] ?? 0;
    const pz = clipIn[i * 3 + 2] ?? 0;
    DEPTH[i] = px * rnx + py * rny + pz * rnz - rd - radii;
  }
  out.nx = nx;
  out.ny = ny;
  out.nz = nz;
  const kept = keepSpread(count, margin, clipIn, clipInId, out);
  if (kept === 0) return false;
  out.count = kept;
  return true;
}

/**
 * Pack a contact's identity: which kind of feature it is, and which two features made it.
 *
 * **A kept incident vertex and a point cut from the edge leaving it are different contacts**, and
 * naming them both after that vertex is how two of four points ended up sharing an id — which
 * silently gives one contact another's accumulated impulse the next tick. A cut is named by the
 * *reference edge* that cut it and the incident edge it sat on; a kept vertex by the reference face
 * and its own index.
 */
function featureId(kind: number, refIndex: number, incFace: number, incVertex: number): number {
  return kind | ((refIndex & 0xff) << 16) | ((incFace & 0xff) << 8) | (incVertex & 0xff);
}

const CUT_POINT = 1 << 30;

/** The plane `clipAgainst` cuts by. */
const CUT = new Float64Array(4);
/** Sutherland-Hodgman against `CUT`, in place. Returns the surviving count. */
function clipAgainst(count: number, refEdge: number, incFace: number, side: number): number {
  const nx = CUT[0];
  const ny = CUT[1];
  const nz = CUT[2];
  const d = CUT[3];
  let out = 0;
  for (let i = 0; i < count; i++) {
    const j = (i + 1) % count;
    const ax = clipIn[i * 3] ?? 0;
    const ay = clipIn[i * 3 + 1] ?? 0;
    const az = clipIn[i * 3 + 2] ?? 0;
    const bx = clipIn[j * 3] ?? 0;
    const by = clipIn[j * 3 + 1] ?? 0;
    const bz = clipIn[j * 3 + 2] ?? 0;
    const da = ax * nx + ay * ny + az * nz - d;
    const db = bx * nx + by * ny + bz * nz - d;
    if (da <= 0) {
      clipOut[out * 3] = ax;
      clipOut[out * 3 + 1] = ay;
      clipOut[out * 3 + 2] = az;
      clipOutId[out] = clipInId[i] ?? 0;
      out++;
    }
    if (da * db < 0) {
      const t = da / (da - db);
      clipOut[out * 3] = ax + (bx - ax) * t;
      clipOut[out * 3 + 1] = ay + (by - ay) * t;
      clipOut[out * 3 + 2] = az + (bz - az) * t;
      // Named by the reference edge that cut it and the incident edge it sat on, not by a vertex.
      clipOutId[out] = featureId(CUT_POINT | side, refEdge, incFace, (clipInId[i] ?? 0) & 0xff);
      out++;
    }
  }
  for (let i = 0; i < out * 3; i++) clipIn[i] = clipOut[i] ?? 0;
  for (let i = 0; i < out; i++) clipInId[i] = clipOutId[i] ?? 0;
  return out;
}

/**
 * Support separation of B beyond A along one face's normal, or against it where `side` is -1, both shapes already in world:
 * into `AWAY`.
 */
function separationAlong(
  planes: Float32Array,
  face: number,
  side: 1 | -1,
  na: number,
  nb: number,
): void {
  const nx = side * (planes[face * 4] ?? 0);
  const ny = side * (planes[face * 4 + 1] ?? 0);
  const nz = side * (planes[face * 4 + 2] ?? 0);
  let maxA = -Infinity;
  for (let i = 0; i < na; i++) {
    const d =
      (worldA[i * 3] ?? 0) * nx + (worldA[i * 3 + 1] ?? 0) * ny + (worldA[i * 3 + 2] ?? 0) * nz;
    if (d > maxA) maxA = d;
  }
  let minB = Infinity;
  for (let i = 0; i < nb; i++) {
    const d =
      (worldB[i * 3] ?? 0) * nx + (worldB[i * 3 + 1] ?? 0) * ny + (worldB[i * 3 + 2] ?? 0) * nz;
    if (d < minB) minB = d;
  }
  AWAY[0] = minB - maxA;
}

/* ---------- geometry helpers, all of them allocation-free ---------- */

/** `[cx, cy, cz, nx, ny, nz, signedDistance]`, or the two closest points for a segment pair. */
const CLOSEST = new Float64Array(7);

/**
 * The closest point on a convex polytope to `POINT`, exactly.
 *
 * Inside every face plane means the point is inside the solid, and the answer is then the least
 * penetrating face rather than a surface point: `CLOSEST[6]` comes back negative to say so.
 */
function closestOnPolytope(
  shape: ConvexShape,
  world: Float32Array,
  planes: Float32Array,
  faces: number,
): void {
  const px = POINT[0];
  const py = POINT[1];
  const pz = POINT[2];
  let inside = true;
  let bestPlane = 0;
  let bestPlaneDist = -Infinity;
  for (let f = 0; f < faces; f++) {
    const d =
      px * (planes[f * 4] ?? 0) +
      py * (planes[f * 4 + 1] ?? 0) +
      pz * (planes[f * 4 + 2] ?? 0) -
      (planes[f * 4 + 3] ?? 0);
    if (d > 0) inside = false;
    if (d > bestPlaneDist) {
      bestPlaneDist = d;
      bestPlane = f;
    }
  }
  /*
   * **One face is a surface, not a solid: behind it is inside only where the point projects onto
   * it.** A mesh's triangle arrives here as a polytope of one face, and "behind every face" is then
   * the whole half-space behind the triangle's plane — so a capsule standing on a kerb, its axis a
   * few centimetres past the kerb's front face, was "inside" that face's triangles half a metre above
   * them, pushed back along the face normal and stopped dead on top of the kerb. Where the point
   * projects outside the triangle the closest point is on its boundary, which the outside path finds
   * and the mesh's one-sided rule then sorts. Behind the triangle and over it is still inside, which
   * is what holds a sphere that has dipped a little through a floor.
   */
  if (inside && faces === 1 && !projectsOntoFace(shape, world, planes, bestPlane)) {
    inside = false;
  }
  if (inside) {
    const nx = planes[bestPlane * 4] ?? 0;
    const ny = planes[bestPlane * 4 + 1] ?? 0;
    const nz = planes[bestPlane * 4 + 2] ?? 0;
    CLOSEST[0] = px - nx * bestPlaneDist;
    CLOSEST[1] = py - ny * bestPlaneDist;
    CLOSEST[2] = pz - nz * bestPlaneDist;
    CLOSEST[3] = nx;
    CLOSEST[4] = ny;
    CLOSEST[5] = nz;
    CLOSEST[6] = bestPlaneDist;
    return;
  }

  AT[0] = px;
  AT[1] = py;
  AT[2] = pz;
  let bestD2 = Infinity;
  for (let f = 0; f < faces; f++) {
    const n = faceVertices(shape, f, loop);
    const a = (loop[0] ?? 0) * 3;
    for (let i = 1; i + 1 < n; i++) {
      const b = (loop[i] ?? 0) * 3;
      const c = (loop[i + 1] ?? 0) * 3;
      closestOnTriangle(world, a, b, c);
      const dx = px - TRI[0];
      const dy = py - TRI[1];
      const dz = pz - TRI[2];
      const d2 = dx * dx + dy * dy + dz * dz;
      if (d2 < bestD2) {
        bestD2 = d2;
        CLOSEST[0] = TRI[0];
        CLOSEST[1] = TRI[1];
        CLOSEST[2] = TRI[2];
        CLOSEST[3] = planes[f * 4] ?? 0;
        CLOSEST[4] = planes[f * 4 + 1] ?? 0;
        CLOSEST[5] = planes[f * 4 + 2] ?? 0;
      }
    }
  }
  CLOSEST[6] = Math.sqrt(bestD2);
}

const TRI = new Float64Array(3);

/**
 * Whether `POINT` projects inside face `face` along its normal: the
 * closest point on the face to its projection is the projection itself.
 */
function projectsOntoFace(
  shape: ConvexShape,
  world: Float32Array,
  planes: Float32Array,
  face: number,
): boolean {
  const px = POINT[0];
  const py = POINT[1];
  const pz = POINT[2];
  const n = faceVertices(shape, face, loop);
  /* The world plane the distance was measured against, so a rotated mesh projects correctly. */
  const nx = planes[face * 4] ?? 0;
  const ny = planes[face * 4 + 1] ?? 0;
  const nz = planes[face * 4 + 2] ?? 0;
  const distance = px * nx + py * ny + pz * nz - (planes[face * 4 + 3] ?? 0);
  const qx = px - nx * distance;
  const qy = py - ny * distance;
  const qz = pz - nz * distance;
  AT[0] = qx;
  AT[1] = qy;
  AT[2] = qz;
  const a = (loop[0] ?? 0) * 3;
  for (let i = 1; i + 1 < n; i++) {
    const b = (loop[i] ?? 0) * 3;
    const c = (loop[i + 1] ?? 0) * 3;
    closestOnTriangle(world, a, b, c);
    const dx = qx - TRI[0];
    const dy = qy - TRI[1];
    const dz = qz - TRI[2];
    if (dx * dx + dy * dy + dz * dz < 1e-12) return true;
  }
  return false;
}

/** Which point a triangle is asked about. */
const AT = new Float64Array(3);
/** Closest point to `AT` on the triangle of three points of `world`, by the standard barycentric region test. */
function closestOnTriangle(world: Float32Array, a: number, b: number, c: number): void {
  const px = AT[0];
  const py = AT[1];
  const pz = AT[2];
  const ax = world[a] ?? 0;
  const ay = world[a + 1] ?? 0;
  const az = world[a + 2] ?? 0;
  const bx = world[b] ?? 0;
  const by = world[b + 1] ?? 0;
  const bz = world[b + 2] ?? 0;
  const cx = world[c] ?? 0;
  const cy = world[c + 1] ?? 0;
  const cz = world[c + 2] ?? 0;
  const abx = bx - ax;
  const aby = by - ay;
  const abz = bz - az;
  const acx = cx - ax;
  const acy = cy - ay;
  const acz = cz - az;
  const apx = px - ax;
  const apy = py - ay;
  const apz = pz - az;
  const d1 = abx * apx + aby * apy + abz * apz;
  const d2 = acx * apx + acy * apy + acz * apz;
  if (d1 <= 0 && d2 <= 0) {
    TRI[0] = ax;
    TRI[1] = ay;
    TRI[2] = az;
    return;
  }
  const bpx = px - bx;
  const bpy = py - by;
  const bpz = pz - bz;
  const d3 = abx * bpx + aby * bpy + abz * bpz;
  const d4 = acx * bpx + acy * bpy + acz * bpz;
  if (d3 >= 0 && d4 <= d3) {
    TRI[0] = bx;
    TRI[1] = by;
    TRI[2] = bz;
    return;
  }
  const cpx = px - cx;
  const cpy = py - cy;
  const cpz = pz - cz;
  const d5 = abx * cpx + aby * cpy + abz * cpz;
  const d6 = acx * cpx + acy * cpy + acz * cpz;
  if (d6 >= 0 && d5 <= d6) {
    TRI[0] = cx;
    TRI[1] = cy;
    TRI[2] = cz;
    return;
  }
  const vc = d1 * d4 - d3 * d2;
  if (vc <= 0 && d1 >= 0 && d3 <= 0) {
    const t = d1 / (d1 - d3);
    TRI[0] = ax + abx * t;
    TRI[1] = ay + aby * t;
    TRI[2] = az + abz * t;
    return;
  }
  const vb = d5 * d2 - d1 * d6;
  if (vb <= 0 && d2 >= 0 && d6 <= 0) {
    const t = d2 / (d2 - d6);
    TRI[0] = ax + acx * t;
    TRI[1] = ay + acy * t;
    TRI[2] = az + acz * t;
    return;
  }
  const va = d3 * d6 - d5 * d4;
  if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) {
    const t = (d4 - d3) / (d4 - d3 + (d5 - d6));
    TRI[0] = bx + (cx - bx) * t;
    TRI[1] = by + (cy - by) * t;
    TRI[2] = bz + (cz - bz) * t;
    return;
  }
  const denom = 1 / (va + vb + vc);
  const v = vb * denom;
  const w = vc * denom;
  TRI[0] = ax + abx * v + acx * w;
  TRI[1] = ay + aby * v + acy * w;
  TRI[2] = az + abz * v + acz * w;
}

/**
 * Closest points of two segments, written into `CLOSEST[0..5]`: from the first point of `worldA` to the one at `endA`, and of `worldB`
 * to the one at `endB`, each of which is the first again for a ball.
 */
function segmentClosest(endA: number, endB: number): void {
  const p0x = worldA[0] ?? 0;
  const p0y = worldA[1] ?? 0;
  const p0z = worldA[2] ?? 0;
  const p1x = worldA[endA] ?? 0;
  const p1y = worldA[endA + 1] ?? 0;
  const p1z = worldA[endA + 2] ?? 0;
  const q0x = worldB[0] ?? 0;
  const q0y = worldB[1] ?? 0;
  const q0z = worldB[2] ?? 0;
  const q1x = worldB[endB] ?? 0;
  const q1y = worldB[endB + 1] ?? 0;
  const q1z = worldB[endB + 2] ?? 0;
  const dx = p1x - p0x;
  const dy = p1y - p0y;
  const dz = p1z - p0z;
  const ex = q1x - q0x;
  const ey = q1y - q0y;
  const ez = q1z - q0z;
  const rx = p0x - q0x;
  const ry = p0y - q0y;
  const rz = p0z - q0z;
  const a = dx * dx + dy * dy + dz * dz;
  const e = ex * ex + ey * ey + ez * ez;
  const f = ex * rx + ey * ry + ez * rz;
  let s = 0;
  let t = 0;
  if (a <= 1e-12 && e <= 1e-12) {
    // Two points.
  } else if (a <= 1e-12) {
    t = clamp01(f / e);
  } else {
    const c = dx * rx + dy * ry + dz * rz;
    if (e <= 1e-12) {
      s = clamp01(-c / a);
    } else {
      const b = dx * ex + dy * ey + dz * ez;
      const denom = a * e - b * b;
      s = denom !== 0 ? clamp01((b * f - c * e) / denom) : 0;
      t = (b * s + f) / e;
      if (t < 0) {
        t = 0;
        s = clamp01(-c / a);
      } else if (t > 1) {
        t = 1;
        s = clamp01((b - c) / a);
      }
    }
  }
  CLOSEST[0] = p0x + dx * s;
  CLOSEST[1] = p0y + dy * s;
  CLOSEST[2] = p0z + dz * s;
  CLOSEST[3] = q0x + ex * t;
  CLOSEST[4] = q0y + ey * t;
  CLOSEST[5] = q0z + ez * t;
}

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

/** Write a pose's rotation matrix into `rot`, row-major. */
function poseRotation(p: ShapePose): void {
  const { qx: x, qy: y, qz: z, qw: w } = p;
  rot[0] = 1 - 2 * (y * y + z * z);
  rot[1] = 2 * (x * y - z * w);
  rot[2] = 2 * (x * z + y * w);
  rot[3] = 2 * (x * y + z * w);
  rot[4] = 1 - 2 * (x * x + z * z);
  rot[5] = 2 * (y * z - x * w);
  rot[6] = 2 * (x * z - y * w);
  rot[7] = 2 * (y * z + x * w);
  rot[8] = 1 - 2 * (x * x + y * y);
}

function toWorld(shape: ConvexShape, pose: ShapePose, out: Float32Array): void {
  poseRotation(pose);
  const n = shape.vertices.length / 3;
  for (let i = 0; i < n; i++) {
    const x = shape.vertices[i * 3] ?? 0;
    const y = shape.vertices[i * 3 + 1] ?? 0;
    const z = shape.vertices[i * 3 + 2] ?? 0;
    out[i * 3] = (rot[0] ?? 0) * x + (rot[1] ?? 0) * y + (rot[2] ?? 0) * z + pose.x;
    out[i * 3 + 1] = (rot[3] ?? 0) * x + (rot[4] ?? 0) * y + (rot[5] ?? 0) * z + pose.y;
    out[i * 3 + 2] = (rot[6] ?? 0) * x + (rot[7] ?? 0) * y + (rot[8] ?? 0) * z + pose.z;
  }
}

/** Rotate every face plane and re-anchor its offset on a world vertex of that face. */
function planesToWorld(
  shape: ConvexShape,
  pose: ShapePose,
  world: Float32Array,
  out: Float32Array,
): void {
  poseRotation(pose);
  const faces = faceCount(shape);
  for (let f = 0; f < faces; f++) {
    const x = shape.facePlanes[f * 4] ?? 0;
    const y = shape.facePlanes[f * 4 + 1] ?? 0;
    const z = shape.facePlanes[f * 4 + 2] ?? 0;
    const nx = (rot[0] ?? 0) * x + (rot[1] ?? 0) * y + (rot[2] ?? 0) * z;
    const ny = (rot[3] ?? 0) * x + (rot[4] ?? 0) * y + (rot[5] ?? 0) * z;
    const nz = (rot[6] ?? 0) * x + (rot[7] ?? 0) * y + (rot[8] ?? 0) * z;
    const v = (shape.faceVertexIndices[shape.faceVertexStart[f] ?? 0] ?? 0) * 3;
    out[f * 4] = nx;
    out[f * 4 + 1] = ny;
    out[f * 4 + 2] = nz;
    out[f * 4 + 3] = nx * (world[v] ?? 0) + ny * (world[v + 1] ?? 0) + nz * (world[v + 2] ?? 0);
  }
}
