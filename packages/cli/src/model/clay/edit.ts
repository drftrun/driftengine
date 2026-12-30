/**
 * A mesh changed point by point, edge by edge and face by face: what a hand does with a chosen piece of it.
 *
 * Everything here leaves a closed mesh closed, and what is new carries what its neighbours carry. A face is a triangle here, and what somebody sees as one square is two of them, so whoever chooses takes the flat piece round the
 * one that was pressed (`flatRound`), and a loop finds its squares by itself. What it gives up is knowing that a square was ever drawn as one. What would make it wrong is an edge that three faces share: it has no two sides,
 * and is left as it is.
 */
import type { Clay } from './clay.ts';

type V = readonly [number, number, number];
const less = (a: V, b: V): V => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const plus = (a: V, b: V, k = 1): V => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const dot = (a: V, b: V): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: V, b: V): V => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const unit = (a: V): V => {
  const l = Math.hypot(...a) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};
const place = (clay: Clay, p: number): V => [
  clay.at[p * 3]!,
  clay.at[p * 3 + 1]!,
  clay.at[p * 3 + 2]!,
];
const facing = (clay: Clay, t: number): V => unit([...clay.normalOf(t)] as unknown as V);
/** One name for an edge from whichever end it is asked for. */
export const edgeKey = (a: number, b: number): string => (a < b ? `${a},${b}` : `${b},${a}`);

/** The triangles that share an edge. */
export const beside = (clay: Clay, a: number, b: number): number[] =>
  clay.around[a]!.filter((t) => clay.around[b]!.includes(t));

/** The flat piece round a triangle: all that hangs together with it and faces its way, to so many degrees. */
export function flatRound(clay: Clay, first: number, within = 2): Set<number> {
  const like = Math.cos((within * Math.PI) / 180);
  const own = facing(clay, first);
  const out = new Set([first]);
  for (const t of out)
    for (let k = 0; k < 3; k += 1)
      for (const other of beside(clay, clay.point(t, k), clay.point(t, (k + 1) % 3)))
        if (!out.has(other) && dot(facing(clay, other), own) >= like) out.add(other);
  return out;
}

/** The edges of a piece that it does not share with itself, each the way round its own triangle has it. */
function rimOf(
  clay: Clay,
  piece: ReadonlySet<number>,
): { readonly t: number; readonly k: number }[] {
  const out: { t: number; k: number }[] = [];
  for (const t of piece)
    for (let k = 0; k < 3; k += 1)
      if (
        !beside(clay, clay.point(t, k), clay.point(t, (k + 1) % 3)).some(
          (other) => other !== t && piece.has(other),
        )
      )
        out.push({ t, k });
  return out;
}

// ------------------------------------------------------------------ moving what is chosen

/** Points taken somewhere by `goes`; `soft` is how far about them the rest goes along, less the farther it is. */
export function carry(clay: Clay, points: ReadonlySet<number>, goes: (at: V) => V, soft = 0): void {
  const much = new Map<number, number>([...points].map((p) => [p, 1]));
  if (soft > 0) {
    /* Along the surface, from edge to edge: what is near through the air and not on it stays. */
    const far = new Map<number, number>([...points].map((p) => [p, 0]));
    const next = [...points];
    for (let i = 0; i < next.length; i += 1) {
      const p = next[i]!;
      const near = clay.besides(p, new Set());
      for (const q of near) {
        const d = far.get(p)! + clay.far(p, q);
        if (d >= soft || d >= (far.get(q) ?? Infinity)) continue;
        far.set(q, d);
        next.push(q);
      }
    }
    for (const [p, d] of far) much.set(p, (1 - (d / soft) ** 2) ** 2);
  }
  for (const [p, k] of much) {
    const was = place(clay, p);
    const to = goes(was);
    clay.move(
      p,
      was[0] + (to[0] - was[0]) * k,
      was[1] + (to[1] - was[1]) * k,
      was[2] + (to[2] - was[2]) * k,
    );
  }
  clay.settle(much.keys());
}

// ------------------------------------------------------------------ faces

/** Which way a piece faces on the whole. */
export function wayOut(clay: Clay, piece: ReadonlySet<number>): V {
  let sum: V = [0, 0, 0];
  for (const t of piece) sum = plus(sum, [...clay.normalOf(t)] as unknown as V);
  return unit(sum);
}

/**
 * A piece pulled out of the surface, or pushed in, with walls behind it. `by` is where it goes; a number is how far the way it faces. Answers the points of it.
 */
export function pull(clay: Clay, piece: ReadonlySet<number>, by: V | number): Set<number> {
  const way = typeof by === 'number' ? plus([0, 0, 0], wayOut(clay, piece), by) : by;
  return detach(clay, piece, () => way, true);
}

/** A piece made smaller in its own plane, with a border round it. */
export function inset(clay: Clay, piece: ReadonlySet<number>, much: number): Set<number> {
  const into = new Map<number, V[]>();
  for (const { t, k } of rimOf(clay, piece)) {
    const [a, b] = [clay.point(t, k), clay.point(t, (k + 1) % 3)];
    /* Square to the edge, in the face, into the piece. */
    const way = unit(cross(facing(clay, t), less(place(clay, b), place(clay, a))));
    for (const p of [a, b]) (into.get(p) ?? into.set(p, []).get(p)!).push(way);
  }
  return detach(clay, piece, (p) => offsetOf(into.get(p) ?? [], much), false);
}

/** How a point goes to be `much` away from every line it is on, each told by the way square to it. */
function offsetOf(ways: readonly V[], much: number): V {
  const [a, b] = ways;
  if (a === undefined) return [0, 0, 0];
  if (b === undefined) return plus([0, 0, 0], a, much);
  /* Of more than two the two that are least alike. */
  let [one, other, least] = [a, b, dot(a, b)];
  for (const x of ways)
    for (const y of ways) if (dot(x, y) < least) [one, other, least] = [x, y, dot(x, y)];
  return plus([0, 0, 0], plus(one, other), much / Math.max(0.15, 1 + least));
}

/** A piece on points of its own, moved by `goes`, and a strip between where its rim was and where it is. `whole` takes the points in the middle of it along too. */
function detach(
  clay: Clay,
  piece: ReadonlySet<number>,
  goes: (p: number) => V,
  whole: boolean,
): Set<number> {
  const rim = rimOf(clay, piece);
  const edge = new Set(rim.flatMap(({ t, k }) => [clay.point(t, k), clay.point(t, (k + 1) % 3)]));
  const own = new Set([...piece].flatMap((t) => [0, 1, 2].map((k) => clay.point(t, k))));
  const walls = rim.map(({ t, k }) => ({
    a: clay.tris[t * 3 + k]!,
    b: clay.tris[t * 3 + ((k + 1) % 3)]!,
  }));
  const pointTo = new Map<number, number>();
  for (const p of edge) {
    const [x, y, z] = plus(place(clay, p), goes(p));
    pointTo.set(p, clay.pointAt(x, y, z));
  }
  const cornerTo = new Map<number, number>();
  const kin = new Map<number, number>();
  const to = (c: number): number => {
    const p = clay.pointOf[c]!;
    const next = pointTo.get(p);
    if (next === undefined) return c;
    let made = cornerTo.get(c);
    if (made === undefined) {
      cornerTo.set(c, (made = clay.cornerAt(next, c)));
      const root = clay.rootOf(c) * 1e7 + p;
      const first = kin.get(root);
      if (first === undefined) kin.set(root, made);
      else clay.join(made, first);
    }
    return made;
  };
  for (const t of piece)
    clay.turn(t, [to(clay.tris[t * 3]!), to(clay.tris[t * 3 + 1]!), to(clay.tris[t * 3 + 2]!)]);
  if (whole) for (const p of own) if (!edge.has(p)) clay.move(p, ...plus(place(clay, p), goes(p)));
  for (const { a, b } of walls)
    wall(clay, a, b, pointTo.get(clay.pointOf[a]!)!, pointTo.get(clay.pointOf[b]!)!);
  const moved = new Set([...own].map((p) => pointTo.get(p) ?? p));
  clay.settle([...moved, ...edge]);
  return moved;
}

/** Two triangles from the edge of two corners up to two other points, facing out of what the edge goes round. Their picture goes on from the edge, as large as it is there. */
function wall(clay: Clay, a: number, b: number, up: number, upB: number): void {
  const [pa, pb] = [clay.pointOf[a]!, clay.pointOf[b]!];
  const corners = [
    clay.cornerAt(pa, a),
    clay.cornerAt(pb, b),
    clay.cornerAt(upB, b),
    clay.cornerAt(up, a),
  ] as const;
  const { lanes } = clay;
  if (lanes.has('uvs')) {
    const uvs = lanes.of('uvs');
    const [du, dv] = [uvs[b * 2]! - uvs[a * 2]!, uvs[b * 2 + 1]! - uvs[a * 2 + 1]!];
    const long = clay.far(pa, pb) || 1;
    for (const [c, p, q] of [
      [corners[2], pb, upB],
      [corners[3], pa, up],
    ] as const) {
      const high = clay.far(p, q) / long;
      uvs[c * 2] = uvs[c * 2]! + dv * high;
      uvs[c * 2 + 1] = uvs[c * 2 + 1]! - du * high;
    }
  }
  flat(clay, [corners[0], corners[1], corners[2], corners[3]]);
}

/** A face of so many corners, flat: two triangles, or a fan. Ones of no size are left out. */
function flat(clay: Clay, corners: readonly number[]): void {
  if (corners.length === 4)
    clay.slants.add(edgeKey(clay.pointOf[corners[0]!]!, clay.pointOf[corners[2]!]!));
  for (let i = 2; i < corners.length; i += 1) {
    const three = [corners[0]!, corners[i - 1]!, corners[i]!] as const;
    const [p, q, r] = three.map((c) => clay.pointOf[c]!) as [number, number, number];
    if (p !== q && q !== r && r !== p) clay.add(three);
  }
}

// ------------------------------------------------------------------ edges

/**
 * Edges taken off to a slope of `much` on either side, or to a round one of so many `steps`. Where one ends in the middle of a surface it runs out to nothing; where three and more meet there is a face between them.
 */
export function bevel(
  clay: Clay,
  edges: readonly (readonly [number, number])[],
  much: number,
  steps = 1,
): Set<number> {
  const chosen = new Map<string, readonly [number, number]>();
  for (const [a, b] of edges)
    if (beside(clay, a, b).length === 2) chosen.set(edgeKey(a, b), [a, b]);
  /* What is round each point between two chosen edges stays together and goes back from both. */
  const sectorOf = new Map<string, number>();
  const sectors: {
    readonly from: number;
    readonly tris: number[];
    readonly ways: V[];
    readonly at?: V;
  }[] = [];
  /** Where one edge ends at the corner of a face, the point across that face's cut corner. */
  const across = new Map<number, number>();
  const ends = new Set([...chosen.values()].flat());
  for (const v of ends) {
    const end = endOf(clay, v, chosen, much);
    if (end !== null) {
      for (const { tris, at } of end.sides) {
        for (const t of tris) sectorOf.set(`${v},${t}`, sectors.length);
        sectors.push({ from: v, tris, ways: [at], at });
      }
      across.set(v, end.across);
      continue;
    }
    for (const first of clay.around[v]!) {
      if (sectorOf.has(`${v},${first}`)) continue;
      const id = sectors.length;
      const tris = [first];
      sectorOf.set(`${v},${first}`, id);
      const ways: V[] = [];
      const lines = new Set<string>();
      for (const t of tris)
        for (let k = 0; k < 3; k += 1) {
          const [a, b] = [clay.point(t, k), clay.point(t, (k + 1) % 3)];
          if (a !== v && b !== v) continue;
          const key = edgeKey(a, b);
          if (chosen.has(key)) {
            lines.add(key);
            ways.push(unit(cross(facing(clay, t), less(place(clay, b), place(clay, a)))));
            continue;
          }
          for (const other of beside(clay, a, b)) {
            if (sectorOf.has(`${v},${other}`)) continue;
            sectorOf.set(`${v},${other}`, id);
            tris.push(other);
          }
        }
      /* An edge that ends here has this on both sides of it, and there is nowhere to go back to. */
      sectors.push({
        from: v,
        tris,
        ways: lines.size < 2 && ways.length > 1 ? [] : ways,
      });
    }
  }
  const pointOf = sectors.map(({ from, ways, at }) =>
    ways.length === 0
      ? from
      : clay.pointAt(...(at ?? plus(place(clay, from), offsetOf(ways, much)))),
  );
  const was = new Map([...chosen].map(([key, [a, b]]) => [key, beside(clay, a, b)]));
  const cornerOf = new Map(
    [...chosen].map(([key, [a, b]]) => [key, { a: clay.corners[a]![0]!, b: clay.corners[b]![0]! }]),
  );
  const strips = [...chosen].map(([key, [a, b]]) => {
    const [t, u] = was.get(key) as [number, number];
    const isForward = [0, 1, 2].some(
      (k) => clay.point(t, k) === a && clay.point(t, (k + 1) % 3) === b,
    );
    const [first, second] = isForward ? [t, u] : [u, t];
    return {
      a,
      b,
      key,
      a1: sectorOf.get(`${a},${first}`)!,
      b1: sectorOf.get(`${b},${first}`)!,
      a2: sectorOf.get(`${a},${second}`)!,
      b2: sectorOf.get(`${b},${second}`)!,
    };
  });
  sectors.forEach(({ from, tris, ways }, id) => {
    if (ways.length === 0) return;
    const made = new Map<number, number>();
    const kin = new Map<number, number>();
    for (const t of tris) {
      const own = [clay.tris[t * 3]!, clay.tris[t * 3 + 1]!, clay.tris[t * 3 + 2]!] as [
        number,
        number,
        number,
      ];
      const k = own.findIndex((c) => clay.pointOf[c] === from);
      const c = own[k]!;
      let next = made.get(c);
      if (next === undefined) {
        made.set(c, (next = clay.cornerAt(pointOf[id]!, c)));
        const root = clay.rootOf(c);
        const other = kin.get(root);
        if (other === undefined) kin.set(root, next);
        else clay.join(next, other);
      }
      own[k] = next;
      clay.turn(t, own);
    }
  });
  /* From one side to the other of each edge, by way of where it was. */
  const rows = new Map<string, number[]>();
  const rowAt = (v: number, one: number, other: number): number[] => {
    const [p, q] = [pointOf[one]!, pointOf[other]!];
    if (p === q) return Array.from({ length: steps + 1 }, () => p);
    const isTurned = one > other;
    const key = `${v}:${Math.min(one, other)},${Math.max(one, other)}`;
    let row = rows.get(key);
    if (row === undefined) {
      const [from, to, by] = [
        place(clay, isTurned ? q : p),
        place(clay, isTurned ? p : q),
        place(clay, v),
      ];
      const between = Array.from({ length: steps - 1 }, (_, i) => {
        const t = (i + 1) / steps;
        const at = [0, 1, 2].map(
          (c) => from[c]! * (1 - t) ** 2 + by[c]! * 2 * t * (1 - t) + to[c]! * t ** 2,
        ) as unknown as V;
        return clay.pointAt(...at);
      });
      rows.set(key, (row = [isTurned ? q : p, ...between, isTurned ? p : q]));
    }
    return isTurned ? [...row].reverse() : row;
  };
  const caps = new Map<number, Map<number, number>>();
  const touched = new Set<number>(pointOf);
  for (const { a, b, key, a1, b1, a2, b2 } of strips) {
    const like = cornerOf.get(key)!;
    const [ra, rb] = [rowAt(a, a1, a2), rowAt(b, b1, b2)];
    /* Round over the strip, it is one smooth surface; of one slope it is flat. */
    const corner = new Map<string, number>();
    const at = (p: number, from: number): number => {
      const name = `${p},${from}`;
      let c = corner.get(name);
      if (c === undefined) corner.set(name, (c = clay.cornerAt(p, from)));
      return c;
    };
    for (let i = 0; i < steps; i += 1)
      flat(clay, [
        at(rb[i]!, like.b),
        at(ra[i]!, like.a),
        at(ra[i + 1]!, like.a),
        at(rb[i + 1]!, like.b),
      ]);
    for (const p of [...ra, ...rb]) touched.add(p);
    for (const [v, row] of [
      [a, [...ra].reverse()],
      [b, rb],
    ] as const)
      for (let i = 1; i < row.length; i += 1) {
        const [from, to] = [row[i - 1]!, row[i]!];
        if (from === to) continue;
        const cap = caps.get(v) ?? caps.set(v, new Map()).get(v)!;
        /* What one strip ends with and the next begins with is no hole. */
        if (cap.get(to) === from) cap.delete(to);
        else cap.set(from, to);
      }
  }
  for (const [v, next] of caps) {
    const corner = across.get(v);
    if (corner !== undefined) {
      /* A path across the end of the strip: closed by way of the face it cuts into. */
      const tos = new Set(next.values());
      const start = [...next.keys()].find((p) => !tos.has(p));
      const stop = [...tos].find((p) => !next.has(p));
      if (start !== undefined && stop !== undefined) {
        next.set(stop, corner).set(corner, start);
        /* What closes it lies in the face it cuts, and its sides are no edges of anything. */
        clay.slants.add(edgeKey(stop, corner)).add(edgeKey(corner, start));
      }
    }
    const like = clay.corners[v]![0] ?? cornerOf.values().next().value!.a;
    while (next.size > 2) {
      const [first] = next.keys() as unknown as [number];
      const ring = [first];
      for (let p = next.get(first); p !== undefined && p !== first; p = next.get(p)) {
        ring.push(p);
        if (ring.length > next.size + 1) break;
      }
      for (const p of ring) next.delete(p);
      if (ring.length >= 3)
        cover(clay, ring, like, steps > 1 && corner === undefined ? place(clay, v) : null);
    }
  }
  clay.settle(touched);
  return touched;
}

/** Under this much of a turn two faces are one surface, to an edge that ends there. */
const CREASE = Math.cos((20 * Math.PI) / 180);

/**
 * Where a single chosen edge ends at a corner: the hard edges on either side of it, along which it goes back, and the face between those, whose corner is cut off. Null where there are none, in the middle of a surface, and it runs
 * out to nothing.
 */
function endOf(
  clay: Clay,
  v: number,
  chosen: ReadonlyMap<string, unknown>,
  much: number,
): {
  readonly sides: readonly { readonly tris: number[]; readonly at: V }[];
  readonly across: number;
} | null {
  const lines = new Set<number>();
  for (const q of clay.besides(v, new Set()))
    if (q !== v && chosen.has(edgeKey(v, q))) lines.add(q);
  if (lines.size !== 1) return null;
  const [far] = [...lines];
  const [one, other] = beside(clay, v, far!);
  const along = unit(less(place(clay, far!), place(clay, v)));
  /* From the edge round to the first hard one, and which point that goes to. */
  const walk = (first: number): { readonly tris: number[]; readonly to: number } | null => {
    const tris = [first];
    let from = far!;
    for (let t = first; ;) {
      const to = [0, 1, 2].map((k) => clay.point(t, k)).find((p) => p !== v && p !== from)!;
      const [next] = beside(clay, v, to).filter((x) => x !== t);
      if (next === undefined || tris.length > 64) return null;
      if (dot(facing(clay, t), facing(clay, next)) < CREASE) return { tris, to };
      tris.push(next);
      [from, t] = [to, next];
    }
  };
  const [a, b] = [walk(one!), walk(other!)];
  if (a === null || b === null || a.to === b.to) return null;
  const taken = new Set([...a.tris, ...b.tris]);
  const between = clay.around[v]!.filter((t) => !taken.has(t));
  const back = (to: number): V => {
    const way = unit(less(place(clay, to), place(clay, v)));
    const slant = Math.sqrt(Math.max(0.05, 1 - dot(way, along) ** 2));
    return plus(place(clay, v), way, Math.min(much / slant, clay.far(v, to) * 0.98));
  };
  return {
    sides: [
      { tris: [...a.tris, ...between], at: back(a.to) },
      { tris: b.tris, at: back(b.to) },
    ],
    across: b.to,
  };
}

/** A ring of points closed by a face: a triangle, a square, or a fan about its middle, which `toward` bulges out. */
function cover(clay: Clay, ring: readonly number[], like: number, toward: V | null = null): void {
  const corners = ring.map((p) => clay.cornerAt(p, like));
  if (ring.length <= 4 && toward === null) return flat(clay, corners);
  let middle: V = [0, 0, 0];
  for (const p of ring) middle = plus(middle, place(clay, p), 1 / ring.length);
  if (toward !== null) middle = plus(middle, less(toward, middle), 0.3);
  const hub = clay.cornerAt(clay.pointAt(...middle), like);
  for (const p of ring) clay.slants.add(edgeKey(p, clay.pointOf[hub]!));
  corners.forEach((c, i) => clay.add([hub, c, corners[(i + 1) % corners.length]!]));
}

/** Every open ring that has one of these points on it closed. Answers how many there were. */
export function fill(clay: Clay, points: ReadonlySet<number>): number {
  const next = new Map<number, { readonly to: number; readonly corner: number }>();
  const seen = new Set<number>();
  /* From the points on along the open edges, which is quicker than asking all of them. */
  const ask = [...points];
  for (const p of ask) {
    if (seen.has(p)) continue;
    seen.add(p);
    for (const t of clay.around[p] ?? [])
      for (let k = 0; k < 3; k += 1) {
        const [a, b] = [clay.point(t, k), clay.point(t, (k + 1) % 3)];
        if ((a !== p && b !== p) || beside(clay, a, b).length !== 1) continue;
        /* The other way round than its triangle has it, for a face on the same side. */
        next.set(b, { to: a, corner: clay.tris[t * 3 + ((k + 1) % 3)]! });
        ask.push(a, b);
      }
  }
  let many = 0;
  while (next.size > 0) {
    const [first] = next.keys() as unknown as [number];
    const ring: number[] = [];
    let like = 0;
    for (let p: number | undefined = first; p !== undefined && next.has(p);) {
      const step: { readonly to: number; readonly corner: number } = next.get(p)!;
      next.delete(p);
      ring.push(p);
      like = step.corner;
      p = step.to;
    }
    if (ring.length < 3) continue;
    cover(clay, ring, like);
    clay.settle(ring);
    many += 1;
  }
  return many;
}

/** Points made one, in the middle of them. Triangles that have no size any more are taken out. */
export function merge(clay: Clay, points: ReadonlySet<number>): void {
  const [first, ...rest] = [...points];
  const gone = new Set<number>();
  if (first === undefined) return;
  let middle: V = [0, 0, 0];
  for (const p of points) middle = plus(middle, place(clay, p), 1 / points.size);
  clay.move(first, ...middle);
  for (const p of rest)
    for (const t of [...clay.around[p]!]) {
      const own = [0, 1, 2].map((k) => clay.tris[t * 3 + k]!) as [number, number, number];
      own.forEach((c, k) => {
        if (clay.pointOf[c] === p) own[k] = clay.cornerAt(first, c);
      });
      clay.turn(t, own);
    }
  for (const t of clay.around[first]!)
    if (new Set([0, 1, 2].map((k) => clay.point(t, k))).size < 3) gone.add(t);
  /* Smooth again where they were: what is one point now is one surface. */
  const [one, ...others] = clay.corners[first]!;
  for (const c of others) clay.join(c, one!);
  clay.drop(gone);
  clay.settle([first]);
}

// ------------------------------------------------------------------ finer

/** Edges cut at a place each, and the triangles between them made anew. */
function cutEdges(
  clay: Clay,
  cuts: ReadonlyMap<string, { readonly a: number; readonly b: number; readonly t: number }>,
): Set<number> {
  const tris = new Set<number>();
  const pointAt = new Map<string, number>();
  for (const [key, { a, b, t }] of cuts) {
    for (const tri of beside(clay, a, b)) tris.add(tri);
    const [p, q] = [place(clay, a), place(clay, b)];
    pointAt.set(
      key,
      clay.pointAt(p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t),
    );
  }
  const cornerAt = new Map<string, number>();
  const kin = new Map<string, number>();
  const cornerOn = (ca: number, cb: number): number | null => {
    const [pa, pb] = [clay.pointOf[ca]!, clay.pointOf[cb]!];
    const key = edgeKey(pa, pb);
    const cut = cuts.get(key);
    if (cut === undefined) return null;
    const [from, to] = cut.a === pa ? [ca, cb] : [cb, ca];
    const name = `${from},${to}`;
    let c = cornerAt.get(name);
    if (c === undefined) {
      cornerAt.set(name, (c = clay.cornerAt(pointAt.get(key)!, from, to, cut.t)));
      const same = `${key}:${clay.rootOf(from)},${clay.rootOf(to)}`;
      const first = kin.get(same);
      if (first === undefined) kin.set(same, c);
      else clay.join(c, first);
    }
    return c;
  };
  for (const t of tris) {
    const [a, b, c] = [clay.tris[t * 3]!, clay.tris[t * 3 + 1]!, clay.tris[t * 3 + 2]!];
    const [ab, bc, ca] = [cornerOn(a, b), cornerOn(b, c), cornerOn(c, a)];
    const many = [ab, bc, ca].filter((one) => one !== null).length;
    if (many === 3) {
      clay.turn(t, [ab!, bc!, ca!]);
      clay.add([a, ab!, ca!]);
      clay.add([ab!, b, bc!]);
      clay.add([ca!, bc!, c]);
      continue;
    }
    /* Turned so that what is cut comes first. */
    const [x, y, z, xy, yz] =
      many === 1
        ? ab !== null
          ? [a, b, c, ab, null]
          : bc !== null
            ? [b, c, a, bc, null]
            : [c, a, b, ca!, null]
        : ca === null
          ? [a, b, c, ab!, bc!]
          : ab === null
            ? [b, c, a, bc!, ca]
            : [c, a, b, ca, ab];
    if (yz === null) {
      clay.turn(t, [x, xy, z]);
      clay.add([xy, y, z]);
    } else {
      clay.turn(t, [xy, y, yz]);
      clay.add([x, xy, yz]);
      clay.add([x, yz, z]);
    }
  }
  const made = new Set(pointAt.values());
  clay.settle(made);
  return made;
}

/** Every triangle of a piece in four. */
export function finer(clay: Clay, piece: ReadonlySet<number>): Set<number> {
  const cuts = new Map<string, { a: number; b: number; t: number }>();
  for (const t of piece)
    for (let k = 0; k < 3; k += 1) {
      const [a, b] = [clay.point(t, k), clay.point(t, (k + 1) % 3)];
      cuts.set(edgeKey(a, b), { a, b, t: 0.5 });
    }
  return cutEdges(clay, cuts);
}

/** The triangle that makes a square with one, and the edge between them, or null for one that is part of none. */
function squareOf(
  clay: Clay,
  t: number,
): { readonly other: number; readonly a: number; readonly b: number } | null {
  let best: { other: number; a: number; b: number; off: number } | null = null;
  for (let k = 0; k < 3; k += 1) {
    const [a, b, c] = [clay.point(t, k), clay.point(t, (k + 1) % 3), clay.point(t, (k + 2) % 3)];
    const [other] = beside(clay, a, b).filter((one) => one !== t);
    if (other === undefined || dot(facing(clay, t), facing(clay, other)) < 0.7) continue;
    const d = [0, 1, 2].map((q) => clay.point(other, q)).find((p) => p !== a && p !== b)!;
    /* In a square what is across each way is as far, and as far along. */
    const [ac, db] = [less(place(clay, c), place(clay, a)), less(place(clay, b), place(clay, d))];
    const off =
      Math.hypot(...less(ac, db)) / Math.max(1e-12, clay.far(a, b)) -
      (clay.far(a, b) >= Math.max(clay.far(a, c), clay.far(b, c)) ? 0.2 : 0);
    if (best === null || off < best.off) best = { other, a, b, off };
  }
  return best === null || best.off > 0.55 ? null : best;
}

/** A line round it from an edge on, across every square, so much of the way along: until it comes back or there are no more squares. Answers its points. */
export function loop(clay: Clay, edge: readonly [number, number], t = 0.5): Set<number> {
  const cuts = new Map<string, { a: number; b: number; t: number }>();
  cuts.set(edgeKey(...edge), { a: edge[0], b: edge[1], t });
  for (const first of beside(clay, ...edge)) {
    let [p, q, tri] = [edge[0], edge[1], first];
    for (let step = 0; step < clay.triangles; step += 1) {
      const square = squareOf(clay, tri);
      const back = square === null ? null : squareOf(clay, square.other);
      if (
        square === null ||
        back === null ||
        back.other !== tri ||
        edgeKey(square.a, square.b) === edgeKey(p, q)
      )
        break;
      const c = [0, 1, 2].map((k) => clay.point(tri, k)).find((one) => one !== p && one !== q)!;
      const d = [0, 1, 2]
        .map((k) => clay.point(square.other, k))
        .find((one) => one !== square.a && one !== square.b)!;
      /* The slant goes from one end of the edge to the third point of the triangle, which is across from the other end. */
      const isFromP = square.a === p || square.b === p;
      const [p2, q2] = isFromP ? [d, c] : [c, d];
      cuts.set(edgeKey(square.a, square.b), isFromP ? { a: p, b: c, t } : { a: c, b: q, t });
      const key = edgeKey(p2, q2);
      if (cuts.has(key)) break;
      cuts.set(key, { a: p2, b: q2, t });
      const [next] = beside(clay, p2, q2).filter((one) => one !== square.other);
      if (next === undefined) break;
      [p, q, tri] = [p2, q2, next];
    }
  }
  return cutEdges(clay, cuts);
}
