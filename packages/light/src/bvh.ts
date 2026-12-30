/**
 * Triangles that answer rays: a tree of boxes over them, built once, asked millions of times.
 *
 * Split where the area heuristic says (sixteen bins a level), four triangles to a leaf, and walked near box first with a stack
 * of its own. Everything is flat arrays and nothing is allocated for a ray. It imports nothing, because whatever imports is
 * loaded again by every thread that traces.
 */

/** What a tree is, for handing to another thread: nothing in it is ever written again. */
export interface BvhData {
  /** Six numbers a node: its least and its greatest corner. */
  readonly boxes: Float32Array;
  /** Two a node: the first of its two children, or of its triangles; and how many triangles, 0 for a node with children. */
  readonly links: Uint32Array;
  /** Nine numbers a triangle in the order of the leaves: a corner and the two edges from it. */
  readonly edges: Float32Array;
  /** Which triangle of the caller's each is. */
  readonly order: Uint32Array;
}

const LEAF = 4;
const BINS = 16;

export function buildBvh(positions: Float32Array, indices: Uint32Array): BvhData {
  const count = indices.length / 3;
  const order = new Uint32Array(count);
  const least = new Float32Array(count * 3);
  const most = new Float32Array(count * 3);
  const middle = new Float32Array(count * 3);
  for (let t = 0; t < count; t++) {
    order[t] = t;
    for (let c = 0; c < 3; c++) {
      const a = positions[(indices[t * 3] as number) * 3 + c] as number;
      const b = positions[(indices[t * 3 + 1] as number) * 3 + c] as number;
      const d = positions[(indices[t * 3 + 2] as number) * 3 + c] as number;
      least[t * 3 + c] = Math.min(a, b, d);
      most[t * 3 + c] = Math.max(a, b, d);
      middle[t * 3 + c] = (a + b + d) / 3;
    }
  }
  const boxes = new Float32Array(Math.max(1, count * 2) * 6);
  const links = new Uint32Array(Math.max(1, count * 2) * 2);
  let used = 1;
  const box = (node: number, from: number, to: number): void => {
    const at = node * 6;
    boxes.fill(Infinity, at, at + 3);
    boxes.fill(-Infinity, at + 3, at + 6);
    for (let i = from; i < to; i++) {
      const t = (order[i] as number) * 3;
      for (let c = 0; c < 3; c++) {
        boxes[at + c] = Math.min(boxes[at + c] as number, least[t + c] as number);
        boxes[at + 3 + c] = Math.max(boxes[at + 3 + c] as number, most[t + c] as number);
      }
    }
  };
  const bins = new Float64Array(BINS * 7);
  const right = new Float64Array(BINS);
  const area = (at: number, list: Float64Array): number => {
    const x = (list[at + 3] as number) - (list[at] as number);
    const y = (list[at + 4] as number) - (list[at + 1] as number);
    const z = (list[at + 5] as number) - (list[at + 2] as number);
    return x < 0 ? 0 : x * y + y * z + z * x;
  };
  const grown = new Float64Array(6);
  const grow = (from: number): void => {
    for (let c = 0; c < 3; c++) {
      grown[c] = Math.min(grown[c] as number, bins[from + c] as number);
      grown[c + 3] = Math.max(grown[c + 3] as number, bins[from + 3 + c] as number);
    }
  };
  const empty = (): void => {
    grown.fill(Infinity, 0, 3);
    grown.fill(-Infinity, 3, 6);
  };
  box(0, 0, count);
  const waiting: number[] = [0, 0, count];
  while (waiting.length > 0) {
    const to = waiting.pop() as number;
    const from = waiting.pop() as number;
    const node = waiting.pop() as number;
    links[node * 2] = from;
    links[node * 2 + 1] = to - from;
    if (to - from <= LEAF) continue;
    let bestCost = Infinity;
    let bestAxis = -1;
    let bestBin = 0;
    let bestLow = 0;
    let bestScale = 0;
    for (let axis = 0; axis < 3; axis++) {
      let low = Infinity;
      let high = -Infinity;
      for (let i = from; i < to; i++) {
        const m = middle[(order[i] as number) * 3 + axis] as number;
        if (m < low) low = m;
        if (m > high) high = m;
      }
      if (!(high > low)) continue;
      const scale = BINS / (high - low);
      for (let b = 0; b < BINS; b++) {
        bins.fill(Infinity, b * 7, b * 7 + 3);
        bins.fill(-Infinity, b * 7 + 3, b * 7 + 6);
        bins[b * 7 + 6] = 0;
      }
      for (let i = from; i < to; i++) {
        const t = (order[i] as number) * 3;
        const at = Math.min(BINS - 1, Math.floor(((middle[t + axis] as number) - low) * scale)) * 7;
        for (let c = 0; c < 3; c++) {
          bins[at + c] = Math.min(bins[at + c] as number, least[t + c] as number);
          bins[at + 3 + c] = Math.max(bins[at + 3 + c] as number, most[t + c] as number);
        }
        bins[at + 6] = (bins[at + 6] as number) + 1;
      }
      empty();
      let held = 0;
      for (let b = BINS - 1; b > 0; b--) {
        grow(b * 7);
        held += bins[b * 7 + 6] as number;
        right[b] = held === 0 ? 0 : area(0, grown) * held;
      }
      empty();
      held = 0;
      for (let b = 0; b < BINS - 1; b++) {
        grow(b * 7);
        held += bins[b * 7 + 6] as number;
        if (held === 0 || held === to - from) continue;
        const cost = area(0, grown) * held + (right[b + 1] as number);
        if (cost < bestCost) {
          bestCost = cost;
          bestAxis = axis;
          bestBin = b;
          bestLow = low;
          bestScale = scale;
        }
      }
    }
    let split = from;
    if (bestAxis >= 0) {
      let end = to;
      while (split < end) {
        const t = order[split] as number;
        const bin = Math.min(
          BINS - 1,
          Math.floor(((middle[t * 3 + bestAxis] as number) - bestLow) * bestScale),
        );
        if (bin <= bestBin) split += 1;
        else {
          end -= 1;
          order[split] = order[end] as number;
          order[end] = t;
        }
      }
    }
    /* All in one place: halved as they come, which ends. */
    if (split === from || split === to) split = (from + to) >> 1;
    const left = used;
    used += 2;
    links[node * 2] = left;
    links[node * 2 + 1] = 0;
    box(left, from, split);
    box(left + 1, split, to);
    waiting.push(left, from, split, left + 1, split, to);
  }
  const edges = new Float32Array(count * 9);
  for (let i = 0; i < count; i++) {
    const t = (order[i] as number) * 3;
    for (let c = 0; c < 3; c++) {
      const a = positions[(indices[t] as number) * 3 + c] as number;
      edges[i * 9 + c] = a;
      edges[i * 9 + 3 + c] = (positions[(indices[t + 1] as number) * 3 + c] as number) - a;
      edges[i * 9 + 6 + c] = (positions[(indices[t + 2] as number) * 3 + c] as number) - a;
    }
  }
  return { boxes: boxes.slice(0, used * 6), links: links.slice(0, used * 2), edges, order };
}

/** Asks a tree of triangles what is in the way. */
export interface Rays {
  /** The nearest triangle a ray meets before `far`, by the caller's number, or -1. Where, is in `t`, `u` and `v` until the next one. */
  closest(
    ox: number,
    oy: number,
    oz: number,
    dx: number,
    dy: number,
    dz: number,
    far: number,
  ): number;
  /** Whether it meets any. */
  any(ox: number, oy: number, oz: number, dx: number, dy: number, dz: number, far: number): boolean;
  t: number;
  /** How much of the second and the third corner is in the place. */
  u: number;
  v: number;
}

/** Rays through a tree. Every thread has its own, since a walk has a stack. */
export function createRays({ boxes, links, edges, order }: BvhData): Rays {
  const stack = new Uint32Array(128);
  /* How far each branch that waits begins: once something nearer is met, it need not be walked. */
  const begins = new Float64Array(128);
  const isEmpty = order.length === 0;
  const walk = (
    ox: number,
    oy: number,
    oz: number,
    dx: number,
    dy: number,
    dz: number,
    far: number,
    first: boolean,
  ): number => {
    if (isEmpty) return -1;
    const ix = 1 / dx;
    const iy = 1 / dy;
    const iz = 1 / dz;
    let best = -1;
    let bestT = far;
    let bestU = 0;
    let bestV = 0;
    let depth = 0;
    let node = 0;
    for (;;) {
      const count = links[node * 2 + 1] as number;
      const at = links[node * 2] as number;
      if (count > 0) {
        for (let i = at; i < at + count; i++) {
          const e = i * 9;
          const e1x = edges[e + 3] as number;
          const e1y = edges[e + 4] as number;
          const e1z = edges[e + 5] as number;
          const e2x = edges[e + 6] as number;
          const e2y = edges[e + 7] as number;
          const e2z = edges[e + 8] as number;
          const px = dy * e2z - dz * e2y;
          const py = dz * e2x - dx * e2z;
          const pz = dx * e2y - dy * e2x;
          const det = e1x * px + e1y * py + e1z * pz;
          if (det === 0) continue;
          const inv = 1 / det;
          const sx = ox - (edges[e] as number);
          const sy = oy - (edges[e + 1] as number);
          const sz = oz - (edges[e + 2] as number);
          const u = (sx * px + sy * py + sz * pz) * inv;
          /* A hair past the edge on either side, so that nothing slips between two triangles that share it. */
          if (u < -1e-6 || u > 1.000001) continue;
          const qx = sy * e1z - sz * e1y;
          const qy = sz * e1x - sx * e1z;
          const qz = sx * e1y - sy * e1x;
          const v = (dx * qx + dy * qy + dz * qz) * inv;
          if (v < -1e-6 || u + v > 1.000001) continue;
          const t = (e2x * qx + e2y * qy + e2z * qz) * inv;
          if (t <= 0 || t >= bestT) continue;
          if (first) return i;
          best = i;
          bestT = t;
          bestU = u;
          bestV = v;
        }
      } else {
        /* Both children asked at once, the nearer one walked first. */
        const l = at * 6;
        const r = l + 6;
        let a = ((boxes[l] as number) - ox) * ix;
        let b = ((boxes[l + 3] as number) - ox) * ix;
        let near = a < b ? a : b;
        let end = a < b ? b : a;
        a = ((boxes[l + 1] as number) - oy) * iy;
        b = ((boxes[l + 4] as number) - oy) * iy;
        near = Math.max(near, a < b ? a : b);
        end = Math.min(end, a < b ? b : a);
        a = ((boxes[l + 2] as number) - oz) * iz;
        b = ((boxes[l + 5] as number) - oz) * iz;
        near = Math.max(near, a < b ? a : b);
        end = Math.min(end, a < b ? b : a);
        const leftNear = near <= end * 1.0000004 && end >= 0 && near < bestT ? near : Infinity;
        a = ((boxes[r] as number) - ox) * ix;
        b = ((boxes[r + 3] as number) - ox) * ix;
        near = a < b ? a : b;
        end = a < b ? b : a;
        a = ((boxes[r + 1] as number) - oy) * iy;
        b = ((boxes[r + 4] as number) - oy) * iy;
        near = Math.max(near, a < b ? a : b);
        end = Math.min(end, a < b ? b : a);
        a = ((boxes[r + 2] as number) - oz) * iz;
        b = ((boxes[r + 5] as number) - oz) * iz;
        near = Math.max(near, a < b ? a : b);
        end = Math.min(end, a < b ? b : a);
        const rightNear = near <= end * 1.0000004 && end >= 0 && near < bestT ? near : Infinity;
        if (leftNear !== Infinity || rightNear !== Infinity) {
          const isLeft = leftNear <= rightNear;
          if (leftNear !== Infinity && rightNear !== Infinity) {
            begins[depth] = isLeft ? rightNear : leftNear;
            stack[depth++] = isLeft ? at + 1 : at;
          }
          node = isLeft ? at : at + 1;
          continue;
        }
      }
      do depth -= 1;
      while (depth >= 0 && (begins[depth] as number) >= bestT);
      if (depth < 0) break;
      node = stack[depth] as number;
    }
    if (best < 0) return -1;
    rays.t = bestT;
    rays.u = bestU;
    rays.v = bestV;
    return order[best] as number;
  };
  const rays: Rays = {
    t: 0,
    u: 0,
    v: 0,
    closest: (ox, oy, oz, dx, dy, dz, far) => walk(ox, oy, oz, dx, dy, dz, far, false),
    any: (ox, oy, oz, dx, dy, dz, far) => walk(ox, oy, oz, dx, dy, dz, far, true) >= 0,
  };
  return rays;
}
