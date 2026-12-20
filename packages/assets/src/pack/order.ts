/**
 * The same triangles in an order a device draws with less work, and vertices in the order they are met.
 *
 * Three orders, one inside another. **Triangles follow each other**, so that a vertex just shaded is used
 * again before it is forgotten: a device shades one for every triangle of a mesh in no order and nearer two
 * for every three in this one. **Then pieces of that order are put outside first**, the ones facing away
 * from the middle of the mesh before the ones facing in, so that what is drawn first covers what comes
 * after and fewer pixels are shaded twice. **Then vertices are numbered as they are met**, so that reading
 * them walks forward through memory and their indices pack to a byte a triangle.
 *
 * No triangle is turned over, added or left out. What moving them gives up is the order itself, which is
 * the picture for a mesh blended over itself: `packGlb` leaves a blended one alone.
 */

/** How many vertices a device is taken to remember. Real ones keep more, and an order good for few is good for many. */
const KEPT = 16;

/**
 * What a vertex is worth to the next triangle: more for one just used, and more for one nearly finished
 * with, so that no lone triangle is left for the end. The curve is Tom Forsyth's, from his paper on a
 * linear-speed ordering.
 */
function worth(place: number, left: number): number {
  if (left === 0) return 0;
  const recent = place < 0 ? 0 : place < 3 ? 0.75 : (1 - (place - 3) / (KEPT - 3)) ** 1.5;
  return recent + 2 / Math.sqrt(left);
}

/** `indices` with its triangles following each other. */
export function followingOrder(indices: Uint32Array, vertices: number): Uint32Array {
  const triangles = indices.length / 3;
  /* Every vertex's triangles in one list, the ones still to come first. */
  const from = new Uint32Array(vertices + 1);
  for (let i = 0; i < indices.length; i++) {
    const at = (indices[i] as number) + 1;
    from[at] = (from[at] as number) + 1;
  }
  for (let v = 0; v < vertices; v++) from[v + 1] = (from[v + 1] as number) + (from[v] as number);
  const of = new Uint32Array(indices.length);
  const left = new Uint32Array(vertices);
  for (let i = 0; i < indices.length; i++) {
    const v = indices[i] as number;
    of[(from[v] as number) + (left[v] as number)] = Math.trunc(i / 3);
    left[v] = (left[v] as number) + 1;
  }
  const worths = new Float32Array(vertices);
  for (let v = 0; v < vertices; v++) worths[v] = worth(-1, left[v] as number);
  const scores = new Float32Array(triangles);
  for (let i = 0; i < indices.length; i++) {
    const t = Math.trunc(i / 3);
    scores[t] = (scores[t] as number) + (worths[indices[i] as number] as number);
  }
  const done = new Uint8Array(triangles);
  const out = new Uint32Array(indices.length);
  let kept: number[] = [];
  let cursor = 0;
  let best = -1;
  for (let at = 0; at < triangles; at++) {
    if (best < 0) {
      while (done[cursor] === 1) cursor += 1;
      best = cursor;
    }
    const corners = [indices[best * 3], indices[best * 3 + 1], indices[best * 3 + 2]] as number[];
    out.set(corners, at * 3);
    done[best] = 1;
    for (const v of corners) {
      const start = from[v] as number;
      const end = start + (left[v] as number) - 1;
      let i = start;
      while (of[i] !== best) i += 1;
      of[i] = of[end] as number;
      left[v] = end - start;
    }
    const before = kept;
    kept = [...new Set([...corners, ...before])];
    best = -1;
    let most = -1;
    for (let place = 0; place < kept.length; place++) {
      const v = kept[place] as number;
      const now = worth(place < KEPT ? place : -1, left[v] as number);
      const by = now - (worths[v] as number);
      worths[v] = now;
      const start = from[v] as number;
      for (let i = start; i < start + (left[v] as number); i++) {
        const t = of[i] as number;
        scores[t] = (scores[t] as number) + by;
      }
    }
    if (kept.length > KEPT) kept.length = KEPT;
    for (const v of kept) {
      const start = from[v] as number;
      for (let i = start; i < start + (left[v] as number); i++) {
        const t = of[i] as number;
        if ((scores[t] as number) > most) {
          most = scores[t] as number;
          best = t;
        }
      }
    }
  }
  return out;
}

/** How many vertices a device that remembers `KEPT` of them shades for each triangle: 3 at worst, near ½ at best. */
export function shadedPerTriangle(indices: Uint32Array, vertices: number): number {
  const seen = new Int32Array(vertices).fill(-KEPT - 1);
  let shaded = 0;
  for (let i = 0; i < indices.length; i++) {
    const v = indices[i] as number;
    if (shaded - (seen[v] as number) < KEPT) continue;
    shaded += 1;
    seen[v] = shaded;
  }
  return indices.length === 0 ? 0 : shaded / (indices.length / 3);
}

/** How much more vertex work a piece may cost for being cut out of its run. */
const LOOSE = 1.05;
/**
 * Triangles in a piece, at the least. Smaller ones hide no more of what is behind them, and every cut is
 * where the streams begin again: at sixteen the same file was a tenth larger.
 */
const PIECE = 256;

/** Pieces of `indices`, in following order, with the ones that face outward first. */
export function outsideFirst(indices: Uint32Array, positions: Float32Array): Uint32Array {
  const starts = pieces(indices, positions.length / 3);
  if (starts.length < 3) return indices;
  const middle = [0, 0, 0];
  for (let i = 0; i < indices.length; i++) {
    const v = (indices[i] as number) * 3;
    for (let k = 0; k < 3; k++) {
      middle[k] = (middle[k] as number) + (positions[v + k] as number) / indices.length;
    }
  }
  /*
   * How far out a piece faces: each triangle's distance from the middle along its own normal, averaged by
   * area. Taken a triangle at a time rather than from the piece's own middle and facing, because an order
   * that follows itself winds round a limb, and a ring's middle and facing are both nothing.
   */
  const outward = new Float64Array(starts.length - 1);
  for (let p = 0; p + 1 < starts.length; p++) {
    let area = 0;
    let sum = 0;
    for (let i = starts[p] as number; i < (starts[p + 1] as number); i += 3) {
      const a = (indices[i] as number) * 3;
      const b = (indices[i + 1] as number) * 3;
      const c = (indices[i + 2] as number) * 3;
      const at = (v: number, k: number): number =>
        (positions[v + k] as number) - (middle[k] as number);
      const [ux, uy, uz] = [at(b, 0) - at(a, 0), at(b, 1) - at(a, 1), at(b, 2) - at(a, 2)];
      const [vx, vy, vz] = [at(c, 0) - at(a, 0), at(c, 1) - at(a, 1), at(c, 2) - at(a, 2)];
      const [nx, ny, nz] = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
      area += Math.sqrt(nx * nx + ny * ny + nz * nz);
      /* Any corner says how far the triangle's plane is, so the first one does. */
      sum += at(a, 0) * nx + at(a, 1) * ny + at(a, 2) * nz;
    }
    outward[p] = area === 0 ? 0 : sum / area;
  }
  const order = [...outward.keys()];
  order.sort((a, b) => (outward[b] as number) - (outward[a] as number) || a - b);
  const out = new Uint32Array(indices.length);
  let at = 0;
  for (const p of order) {
    out.set(indices.subarray(starts[p], starts[p + 1]), at);
    at += (starts[p + 1] as number) - (starts[p] as number);
  }
  return out;
}

/**
 * Where the order can be cut without costing much: at a triangle none of whose vertices are remembered,
 * which costs nothing, and inside such a run wherever what is cut off is already as good as the whole.
 */
function pieces(indices: Uint32Array, vertices: number): number[] {
  const seen = new Int32Array(vertices).fill(-KEPT - 1);
  let shaded = 0;
  const misses = (i: number): number => {
    let now = 0;
    for (let k = 0; k < 3; k++) {
      const v = indices[i + k] as number;
      if (shaded - (seen[v] as number) < KEPT) continue;
      shaded += 1;
      now += 1;
      seen[v] = shaded;
    }
    return now;
  };
  const runs: number[] = [];
  for (let i = 0; i < indices.length; i += 3) {
    const fresh = misses(i) === 3;
    if (i === 0 || (fresh && i - (runs.at(-1) as number) >= PIECE * 3)) runs.push(i);
  }
  runs.push(indices.length);
  const cuts: number[] = [];
  for (let r = 0; r + 1 < runs.length; r++) {
    const start = runs[r] as number;
    const end = runs[r + 1] as number;
    shaded += KEPT + 1;
    let all = 0;
    for (let i = start; i < end; i += 3) all += misses(i);
    const good = (all / ((end - start) / 3)) * LOOSE;
    cuts.push(start);
    shaded += KEPT + 1;
    let cost = 0;
    let many = 0;
    for (let i = start; i < end; i += 3) {
      cost += misses(i);
      many += 1;
      if (cost / many > good || many < PIECE || end - (i + 3) < PIECE * 3) continue;
      cuts.push(i + 3);
      shaded += KEPT + 1;
      cost = 0;
      many = 0;
    }
  }
  cuts.push(indices.length);
  return cuts;
}

/** Vertices numbered as `indices` meets them: each one's old number, and `indices` rewritten in place. */
export function metOrder(indices: Uint32Array, vertices: number): Uint32Array {
  const place = new Int32Array(vertices).fill(-1);
  const old = new Uint32Array(vertices);
  let met = 0;
  for (let i = 0; i < indices.length; i++) {
    const v = indices[i] as number;
    if ((place[v] as number) < 0) {
      place[v] = met;
      old[met] = v;
      met += 1;
    }
    indices[i] = place[v] as number;
  }
  return old.slice(0, met);
}
