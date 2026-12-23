/**
 * Where a skinned cloth's particles may not go: the limits measured from each particle's skinned
 * position, and the colliders its skeleton carries.
 *
 * **Projections, not constraints with compliance.** A limit is a statement about the body — a
 * garment does not pass through the hip it is cut for — so a particle past one is put back on its
 * surface, at once and wholly. Applied after the constraint iterations of every substep, so a stiff
 * garment pulling a particle into the body loses.
 *
 * Allocation-free, and each function a kernel the GPU solver mirrors.
 */
import { BOX_RADIUS, NO_RADIUS } from './skinnedClothSetup.ts';

/**
 * Every free particle drawn toward its skinned position under the garment's `pull`: `stiffness` is
 * `pull · h²`, each particle's weighted by `weights` (all 1 where null), and a particle keeps
 * `1 / (1 + w · stiffness)` of its offset. A kinematic particle is already there, and one weighted
 * 0 is left as it is: `t + (p − t)` is not `p` in floats.
 */
export function applyPull(
  position: Float32Array,
  inverseMass: Float32Array,
  target: Float32Array,
  weights: Float32Array | null,
  stiffness: number,
): void {
  for (let i = 0; i < inverseMass.length; i++) {
    if ((inverseMass[i] as number) === 0) continue;
    const pull = weights === null ? stiffness : (weights[i] as number) * stiffness;
    if (!(pull > 0)) continue;
    const keep = 1 / (1 + pull);
    const at = i * 3;
    for (let k = at; k < at + 3; k++) {
      const t = target[k] as number;
      position[k] = t + ((position[k] as number) - t) * keep;
    }
  }
}

/** A particle further than `maxDistance[i] · scale` from its skinned position is put back on that sphere. */
export function applyMaxDistance(
  position: Float32Array,
  inverseMass: Float32Array,
  target: Float32Array,
  maxDistance: Float32Array,
  scale: number,
): void {
  for (let i = 0; i < inverseMass.length; i++) {
    if ((inverseMass[i] as number) === 0) continue;
    const limit = (maxDistance[i] as number) * scale;
    if (!(limit < Infinity)) continue;
    const at = i * 3;
    const dx = (position[at] as number) - (target[at] as number);
    const dy = (position[at + 1] as number) - (target[at + 1] as number);
    const dz = (position[at + 2] as number) - (target[at + 2] as number);
    const d2 = dx * dx + dy * dy + dz * dz;
    if (d2 <= limit * limit) continue;
    const s = limit / Math.sqrt(d2);
    position[at] = (target[at] as number) + dx * s;
    position[at + 1] = (target[at + 1] as number) + dy * s;
    position[at + 2] = (target[at + 2] as number) + dz * s;
  }
}

/**
 * A sphere the particle may not enter, on one side of its skinned position: behind it along the
 * skinned normal for a backstop (`side` −1), in front for a frontstop (`side` +1). `stops` holds a
 * distance and a radius a particle; the centre is `distance + radius` from the skinned position,
 * so the sphere's near surface is `distance` from it. An infinite distance is no stop.
 */
export function applyStops(
  position: Float32Array,
  inverseMass: Float32Array,
  target: Float32Array,
  normal: Float32Array,
  stops: Float32Array,
  side: number,
): void {
  for (let i = 0; i < inverseMass.length; i++) {
    if ((inverseMass[i] as number) === 0) continue;
    const distance = stops[i * 2] as number;
    const radius = stops[i * 2 + 1] as number;
    if (!(distance < Infinity) || !(radius > 0)) continue;
    const at = i * 3;
    const reach = (distance + radius) * side;
    const cx = (target[at] as number) + (normal[at] as number) * reach;
    const cy = (target[at + 1] as number) + (normal[at + 1] as number) * reach;
    const cz = (target[at + 2] as number) + (normal[at + 2] as number) * reach;
    pushOut(position, at, cx, cy, cz, radius);
  }
}

/** Put the point at `at` on the sphere's surface if it is inside. A point at the centre stays. */
function pushOut(
  position: Float32Array,
  at: number,
  cx: number,
  cy: number,
  cz: number,
  radius: number,
): void {
  const dx = (position[at] as number) - cx;
  const dy = (position[at + 1] as number) - cy;
  const dz = (position[at + 2] as number) - cz;
  const d2 = dx * dx + dy * dy + dz * dz;
  if (d2 >= radius * radius || d2 < 1e-18) return;
  const s = radius / Math.sqrt(d2);
  position[at] = cx + dx * s;
  position[at + 1] = cy + dy * s;
  position[at + 2] = cz + dz * s;
}

const THERE = new Float64Array(3) as Float64Array & [number, number, number];
const NOWHERE = new Float32Array(3);

/** `point` less `from`, turned by a quaternion or back by it (`way` 1 or -1), into `THERE`. */
function turned(
  q: Float32Array,
  k: number,
  way: 1 | -1,
  point: ArrayLike<number>,
  at: number,
  from: ArrayLike<number>,
  a: number,
): void {
  const x = (q[k] as number) * way;
  const y = (q[k + 1] as number) * way;
  const z = (q[k + 2] as number) * way;
  const w = q[k + 3] as number;
  const px = (point[at] as number) - (from[a] as number);
  const py = (point[at + 1] as number) - (from[a + 1] as number);
  const pz = (point[at + 2] as number) - (from[a + 2] as number);
  const tx = 2 * (y * pz - z * py);
  const ty = 2 * (z * px - x * pz);
  const tz = 2 * (x * py - y * px);
  THERE[0] = px + w * tx + y * tz - z * ty;
  THERE[1] = py + w * ty + z * tx - x * tz;
  THERE[2] = pz + w * tz + x * ty - y * tx;
}

/**
 * Out of a box that is `grown` larger every way and round at its edges for it, by its nearest side. `PRESSED` has which way and how far, and
 * nothing for what was outside it.
 */
function boxOut(
  position: Float32Array,
  at: number,
  k: number,
  ends: Float32Array,
  turn: Float32Array,
  grown: number,
): void {
  PRESSED[3] = 0;
  const a = k * 6;
  turned(turn, k * 4, -1, position, at, ends, a);
  /* How far past each side it is, below nothing for within. */
  const x = Math.abs(THERE[0]) - (ends[a + 3] as number);
  const y = Math.abs(THERE[1]) - (ends[a + 4] as number);
  const z = Math.abs(THERE[2]) - (ends[a + 5] as number);
  if (x >= grown || y >= grown || z >= grown) return;
  let nx = 0;
  let ny = 0;
  let nz = 0;
  let depth: number;
  if (x <= 0 && y <= 0 && z <= 0) {
    if (x >= y && x >= z) nx = 1;
    else if (y >= z) ny = 1;
    else nz = 1;
    depth = grown - Math.max(x, y, z);
  } else {
    nx = Math.max(0, x);
    ny = Math.max(0, y);
    nz = Math.max(0, z);
    const far = Math.sqrt(nx * nx + ny * ny + nz * nz);
    if (far >= grown) return;
    nx /= far;
    ny /= far;
    nz /= far;
    depth = grown - far;
  }
  THERE[0] = THERE[0] < 0 ? -nx : nx;
  THERE[1] = THERE[1] < 0 ? -ny : ny;
  THERE[2] = THERE[2] < 0 ? -nz : nz;
  turned(turn, k * 4, 1, THERE, 0, NOWHERE, 0);
  PRESSED[0] = THERE[0];
  PRESSED[1] = THERE[1];
  PRESSED[2] = THERE[2];
  PRESSED[3] = depth;
  PRESSED[4] = 0;
  position[at] = (position[at] as number) + THERE[0] * depth;
  position[at + 1] = (position[at + 1] as number) + THERE[1] * depth;
  position[at + 2] = (position[at + 2] as number) + THERE[2] * depth;
}

/** Out of a ball in the level only, as far as its surface is at that height: what lies on top of it slides off. */
function pushAside(
  position: Float32Array,
  at: number,
  x: number,
  y: number,
  z: number,
  radius: number,
): void {
  const dx = (position[at] as number) - x;
  const dy = (position[at + 1] as number) - y;
  const dz = (position[at + 2] as number) - z;
  const wide2 = radius * radius - dy * dy;
  const d2 = dx * dx + dz * dz;
  if (wide2 <= 0 || d2 >= wide2 || d2 < 1e-12) return;
  const s = Math.sqrt(wide2 / d2);
  position[at] = x + dx * s;
  position[at + 2] = z + dz * s;
}

/**
 * What cloth is pressed by at the most, for how hard it is held, in metres a second squared: twice its weight. **Not by how deep it was found**:
 * between a thigh that lifts it and its own seam that draws it down it is found centimetres deep every time, and was held as by a vice.
 */
export const MOST_PRESSED = 20;

/** What friction is worked out from. */
export interface Rub {
  /** Where each particle was when the substep began. */
  readonly before: Float32Array;
  /** Six floats a collider, as `ends`: where it was when the last steps ran. */
  readonly from: Float32Array;
  readonly ends: Float32Array;
  /** How each box is turned, now and then. */
  readonly turn: Float32Array;
  readonly turnFrom: Float32Array;
  readonly radii: Float32Array;
  readonly friction: Float32Array;
  /** Where skinning has each particle and how far from there it may be, which friction does not take it past. */
  readonly target: Float32Array;
  readonly maxDistance: Float32Array | null;
  scale: number;
  /** How deep it is pressed in one at the most, in metres: see `MOST_PRESSED`. */
  readonly press: number;
  /** How much of a collider's way since then falls in this substep. */
  share: number;
}

/** Which way a particle was pressed out, how far, and how far along the collider: handed so, since a number handed to a function is one for the collector. */
const PRESSED = new Float64Array(5) as Float64Array & [number, number, number, number, number];

/**
 * Coulomb's friction on a particle that was pressed out of collider `k`, as `PRESSED` has it: what it slid in this
 * substep, beyond what the collider moved there, is taken back by as much as the coefficient times the depth, and wholly where that is more.
 */
function hold(rub: Rub, position: Float32Array, i: number, k: number): void {
  const nx = PRESSED[0];
  const ny = PRESSED[1];
  const nz = PRESSED[2];
  const t = PRESSED[4];
  const most = (rub.friction[k] as number) * Math.min(PRESSED[3], rub.press);
  if (!(most > 0)) return;
  const { before, from, ends, share } = rub;
  const at = i * 3;
  const a = k * 6;
  let sx = (position[at] as number) - (before[at] as number);
  let sy = (position[at + 1] as number) - (before[at + 1] as number);
  let sz = (position[at + 2] as number) - (before[at + 2] as number);
  if (rub.radii[k * 2] === BOX_RADIUS) {
    /* What of the box is here now, and where that was. */
    turned(rub.turn, k * 4, -1, position, at, ends, a);
    turned(rub.turnFrom, k * 4, 1, THERE, 0, NOWHERE, 0);
    sx -= ((position[at] as number) - THERE[0] - (from[a] as number)) * share;
    sy -= ((position[at + 1] as number) - THERE[1] - (from[a + 1] as number)) * share;
    sz -= ((position[at + 2] as number) - THERE[2] - (from[a + 2] as number)) * share;
  } else {
    /* A collider's two ends move, and what is between them by as much as it is nearer to either. A plane's second three are which way it faces. */
    const by = share * (1 - t);
    const far = share * t;
    sx -= ((ends[a] as number) - (from[a] as number)) * by;
    sy -= ((ends[a + 1] as number) - (from[a + 1] as number)) * by;
    sz -= ((ends[a + 2] as number) - (from[a + 2] as number)) * by;
    sx -= ((ends[a + 3] as number) - (from[a + 3] as number)) * far;
    sy -= ((ends[a + 4] as number) - (from[a + 4] as number)) * far;
    sz -= ((ends[a + 5] as number) - (from[a + 5] as number)) * far;
  }
  const along = sx * nx + sy * ny + sz * nz;
  sx -= nx * along;
  sy -= ny * along;
  sz -= nz * along;
  const slid = Math.sqrt(sx * sx + sy * sy + sz * sz);
  if (slid === 0) return;
  const back = Math.min(1, most / slid);
  const x = (position[at] as number) - sx * back;
  const y = (position[at + 1] as number) - sy * back;
  const z = (position[at + 2] as number) - sz * back;
  if (rub.maxDistance !== null) {
    const limit = (rub.maxDistance[i] as number) * rub.scale;
    const dx = x - (rub.target[at] as number);
    const dy = y - (rub.target[at + 1] as number);
    const dz = z - (rub.target[at + 2] as number);
    if (dx * dx + dy * dy + dz * dz > limit * limit) return;
  }
  position[at] = x;
  position[at + 1] = y;
  position[at + 2] = z;
}

/**
 * Every particle out of every collider: a sphere, or a tapered capsule from `ends[k·6]` to
 * `ends[k·6+3]` whose radius runs from `radii[k·2]` to `radii[k·2+1]` — plus the particle's
 * thickness and the cloth's margin. Or in front of a plane, whose `radii` are below zero and whose `ends` are a point and a direction.
 *
 * **A tapered capsule is pushed out from the nearest point on its axis**, at the radius interpolated
 * there. That is the usual approximation of a cone-swept sphere and what character cloth solvers
 * ship: exact where the two radii are equal, and where they differ it puts a particle a little off
 * the true surface on the narrowing side — by a fraction of the taper over the capsule's length,
 * which for a limb is millimetres. What would make it wrong is a collider tapering steeply over a
 * short length, a cone more than a limb; the exact distance to a swept sphere is the fix then.
 */
export function applyColliders(
  position: Float32Array,
  inverseMass: Float32Array,
  thickness: Float32Array | null,
  margin: number,
  ends: Float32Array,
  radii: Float32Array,
  turn: Float32Array,
  colliders: number,
  rub: Rub | null,
): void {
  for (let i = 0; i < inverseMass.length; i++) {
    if ((inverseMass[i] as number) === 0) continue;
    const at = i * 3;
    const pad = (thickness === null ? 0 : (thickness[i] as number)) + margin;
    for (let k = 0; k < colliders; k++) {
      const ax = ends[k * 6] as number;
      const ay = ends[k * 6 + 1] as number;
      const az = ends[k * 6 + 2] as number;
      const r0 = radii[k * 2] as number;
      if (r0 === NO_RADIUS) continue;
      if (r0 === BOX_RADIUS) {
        boxOut(position, at, k, ends, turn, (radii[k * 2 + 1] as number) + pad);
        if (rub !== null && PRESSED[3] > 0) hold(rub, position, i, k);
        continue;
      }
      if (r0 < 0) {
        /* A plane: a point on it, and which way it faces. */
        const nx = ends[k * 6 + 3] as number;
        const ny = ends[k * 6 + 4] as number;
        const nz = ends[k * 6 + 5] as number;
        const over =
          ((position[at] as number) - ax) * nx +
          ((position[at + 1] as number) - ay) * ny +
          ((position[at + 2] as number) - az) * nz -
          pad;
        if (over >= 0) continue;
        position[at] = (position[at] as number) - nx * over;
        position[at + 1] = (position[at + 1] as number) - ny * over;
        position[at + 2] = (position[at + 2] as number) - nz * over;
        if (rub !== null) {
          PRESSED[0] = nx;
          PRESSED[1] = ny;
          PRESSED[2] = nz;
          PRESSED[3] = -over;
          PRESSED[4] = 0;
          hold(rub, position, i, k);
        }
        continue;
      }
      const ex = (ends[k * 6 + 3] as number) - ax;
      const ey = (ends[k * 6 + 4] as number) - ay;
      const ez = (ends[k * 6 + 5] as number) - az;
      const e2 = ex * ex + ey * ey + ez * ez;
      let t = 0;
      if (e2 > 1e-18) {
        t =
          (((position[at] as number) - ax) * ex +
            ((position[at + 1] as number) - ay) * ey +
            ((position[at + 2] as number) - az) * ez) /
          e2;
        t = Math.min(1, Math.max(0, t));
      }
      const r1 = radii[k * 2 + 1] as number;
      const px = position[at] as number;
      const py = position[at + 1] as number;
      const pz = position[at + 2] as number;
      const radius = r0 + (r1 - r0) * t + pad;
      if (rub !== null && (rub.friction[k] as number) < 0) {
        pushAside(position, at, ax + ex * t, ay + ey * t, az + ez * t, radius);
        continue;
      }
      pushOut(position, at, ax + ex * t, ay + ey * t, az + ez * t, radius);
      if (rub === null) continue;
      const nx = (position[at] as number) - px;
      const ny = (position[at + 1] as number) - py;
      const nz = (position[at + 2] as number) - pz;
      const depth = Math.sqrt(nx * nx + ny * ny + nz * nz);
      if (depth === 0) continue;
      PRESSED[0] = nx / depth;
      PRESSED[1] = ny / depth;
      PRESSED[2] = nz / depth;
      PRESSED[3] = depth;
      PRESSED[4] = t;
      hold(rub, position, i, k);
    }
  }
}
