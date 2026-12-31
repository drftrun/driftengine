/**
 * How far places are from a piece of skin that is bent anew for every picture. One responsibility: the same answers as `farFrom`, asked of a mesh whose corners move and whose triangles never do.
 *
 * `farFrom` lays a mesh into cells once and is asked for ever after. For a skin in a pose that is no more there in the next picture the laying was all of the work, and two thirds of what a pair took to be fitted.
 * Which corners are one and which edges two triangles share is found once here, and what is left for each pose is their normals.
 *
 * What it gives up is a large mesh: every triangle is looked at for every place, by its middle. What would make it wrong is a piece whose triangles change.
 */
import { NEAR, nearestInto } from '../touch/thingOf.ts';

export class BentSkin {
  private readonly count: number;
  /** Of each triangle its corners, those in one place being one, and its edges: from the first to the second, and on round. */
  private readonly corners: Uint32Array;
  private readonly edges: Uint32Array;
  private readonly faceLooks: Float64Array;
  private readonly cornerLooks: Float64Array;
  private readonly edgeLooks: Float64Array;
  /** Of each triangle its middle, and how far its farthest corner is from that. */
  private readonly middles: Float64Array;
  private at: ArrayLike<number> = [];

  constructor(positions: ArrayLike<number>, indices: ArrayLike<number>) {
    const once = new Map<string, number>();
    const same = Uint32Array.from({ length: positions.length / 3 }, (_, v) => {
      const key = [0, 1, 2].map((c) => Math.round((positions[v * 3 + c] as number) * 1e5)).join();
      if (!once.has(key)) once.set(key, v);
      return once.get(key) as number;
    });
    this.count = indices.length / 3;
    this.corners = Uint32Array.from(indices, (v) => same[v] as number);
    const known = new Map<number, number>();
    this.edges = Uint32Array.from(this.corners, (a, i) => {
      const b = this.corners[i % 3 === 2 ? i - 2 : i + 1] as number;
      const key = Math.min(a, b) * 4_194_304 + Math.max(a, b);
      if (!known.has(key)) known.set(key, known.size);
      return known.get(key) as number;
    });
    this.faceLooks = new Float64Array(this.count * 3);
    this.cornerLooks = new Float64Array(positions.length);
    this.edgeLooks = new Float64Array(known.size * 3);
    this.middles = new Float64Array(this.count * 4);
    this.bends(positions);
  }

  /** Where its corners are now. They are read as long as it is asked, and not kept. */
  bends(positions: ArrayLike<number>): void {
    const { count, corners, edges, faceLooks, cornerLooks, edgeLooks, middles } = this;
    this.at = positions;
    cornerLooks.fill(0);
    edgeLooks.fill(0);
    for (let t = 0; t < count; t += 1) {
      const [a, b, d] = [0, 1, 2].map((k) => this.corner(corners[t * 3 + k] as number)) as [
        V,
        V,
        V,
      ];
      const n = cross(minus(b, a), minus(d, a));
      const long = Math.hypot(n[0], n[1], n[2]);
      const middle: V = [
        (a[0] + b[0] + d[0]) / 3,
        (a[1] + b[1] + d[1]) / 3,
        (a[2] + b[2] + d[2]) / 3,
      ];
      middles.set(middle, t * 4);
      middles[t * 4 + 3] = Math.max(...[a, b, d].map((q) => Math.hypot(...minus(q, middle))));
      if (!(long > 1e-14)) {
        /* A sliver without a side is nobody's nearest. */
        middles[t * 4 + 3] = -1;
        continue;
      }
      const looks: V = [n[0] / long, n[1] / long, n[2] / long];
      faceLooks.set(looks, t * 3);
      const three = [a, b, d];
      for (let k = 0; k < 3; k += 1) {
        const q = three[k] as V;
        const [to, on] = [minus(three[(k + 1) % 3] as V, q), minus(three[(k + 2) % 3] as V, q)];
        const cos =
          (to[0] * on[0] + to[1] * on[1] + to[2] * on[2]) /
          (Math.hypot(...to) * Math.hypot(...on) || 1);
        const wide = Math.acos(Math.max(-1, Math.min(1, cos)));
        const [c, e] = [(corners[t * 3 + k] as number) * 3, (edges[t * 3 + k] as number) * 3];
        for (let r = 0; r < 3; r += 1) {
          cornerLooks[c + r] = (cornerLooks[c + r] as number) + (looks[r] as number) * wide;
          edgeLooks[e + r] = (edgeLooks[e + r] as number) + (looks[r] as number);
        }
      }
    }
  }

  /** How far a place is from it, in metres and less than nought behind it. Farther than `reach` it is `reach`. */
  far(x: number, y: number, z: number, reach: number): number {
    const { count, corners, edges, middles } = this;
    const away = (t: number): number =>
      Math.sqrt(
        (x - (middles[t * 4] as number)) ** 2 +
          (y - (middles[t * 4 + 1] as number)) ** 2 +
          (z - (middles[t * 4 + 2] as number)) ** 2,
      );
    /* The middle of a triangle is on it, so nothing farther than the nearest of those can be the nearest. */
    let within = reach;
    for (let t = 0; t < count; t += 1)
      if ((middles[t * 4 + 3] as number) >= 0) within = Math.min(within, away(t));
    let best = within * within + 1e-12;
    let side = 0;
    for (let t = 0; t < count; t += 1) {
      const wide = middles[t * 4 + 3] as number;
      if (wide < 0 || away(t) - wide > within) continue;
      for (let k = 0; k < 3; k += 1)
        for (let c = 0; c < 3; c += 1)
          THREE[k * 3 + c] = this.at[(corners[t * 3 + k] as number) * 3 + c] as number;
      nearestInto(NEAR, x, y, z, THREE, 0);
      const far = NEAR[0] as number;
      if (far >= best) continue;
      best = far;
      const [dx, dy, dz] = [NEAR[1] as number, NEAR[2] as number, NEAR[3] as number];
      const [u, v] = [NEAR[4] as number, NEAR[5] as number];
      within = Math.min(within, Math.sqrt(far) + 1e-9);
      const none = [1 - u - v, u, v].map((share) => share < 1e-6);
      const many = none.filter(Boolean).length;
      let from: ArrayLike<number> = this.faceLooks;
      let o = t * 3;
      if (many === 2)
        [from, o] = [this.cornerLooks, (corners[t * 3 + none.indexOf(false)] as number) * 3];
      /* The edge that is across from the corner it has nothing of. */
      else if (many === 1)
        [from, o] = [this.edgeLooks, (edges[t * 3 + ((none.indexOf(true) + 1) % 3)] as number) * 3];
      side =
        dx * (from[o] as number) + dy * (from[o + 1] as number) + dz * (from[o + 2] as number) < 0
          ? -1
          : 1;
    }
    return side === 0 ? reach : Math.sqrt(best) * side;
  }

  private corner(v: number): V {
    const { at } = this;
    return [at[v * 3] as number, at[v * 3 + 1] as number, at[v * 3 + 2] as number];
  }
}

const THREE = new Float64Array(9);
type V = [number, number, number];
const minus = (a: V, b: V): V => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a: V, b: V): V => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
