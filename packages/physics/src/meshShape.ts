import type { Aabb } from './collide/index.ts';
import type { ConvexShape } from './shape.ts';
import type { Heightfield } from './heightfieldShape.ts';
import { DynamicTree } from './tree.ts';

/**
 * A static triangle mesh as a collision shape: the triangles, their planes, and the tree over them.
 *
 * **Static only, and the limit is enforced rather than documented.** `PhysicsWorld.addBody` refuses
 * one on anything but a static body and `colliderFromShape` refuses one outright. A moving concave
 * mesh needs its tree rebuilt or refitted every tick and needs a mass tensor a triangle soup does
 * not have — and the usual answer to a moving concave thing is convex decomposition, which is a row
 * of its own. **Most consumers want exactly this**: the level is a mesh and everything in it is a
 * hull, a box or a sphere.
 *
 * **The tree is `DynamicTree`, built once and never moved.** A second acceleration structure would
 * be a second thing to get right, and the one this package already has is an AABB tree with a
 * tested query — its incremental machinery simply goes unused. *What that costs* is the 10 cm fat
 * margin every proxy carries, which for a small triangle means a query returns a few candidates it
 * did not need; the narrow phase rejects them in one separating-axis test each. *What would make it
 * wrong* is a mesh of millimetre triangles, where the margin dwarfs the geometry and every query
 * returns most of the mesh.
 *
 * **The interior-edge data is the half that decides whether it feels right.** A box sliding across
 * two triangles catches on their shared edge, because at the seam the narrow phase finds the edge
 * rather than the face and pushes the box back along it — the classic symptom is a character
 * stumbling on a perfectly flat floor every metre. Each edge is therefore classified once, here,
 * as convex or not, and `meshContact.ts` uses that to replace an edge normal with the face's.
 */
export interface TriangleMesh {
  /** xyz per vertex, in the mesh's own space. */
  readonly positions: Float32Array;
  /** Three vertex indices per triangle. */
  readonly indices: Uint32Array;
  readonly triangleCount: number;
  /** `nx, ny, nz, d` per triangle: the outward plane, with `d = n · v0`. */
  readonly planes: Float32Array;
  /**
   * Three bits per triangle, one per edge: set where the fold at that edge turns **away** from the
   * front face, or where the edge has no neighbour at all.
   *
   * Edge `i` runs from local vertex `i` to `(i + 1) % 3`. A boundary edge counts as convex because
   * there is nothing on the other side to be caught between; a coplanar neighbour counts as *not*
   * convex, because a flat seam is exactly the case a contact must never come off.
   */
  readonly convexEdges: Uint8Array;
  /**
   * Over triangle indices, built once — and **null for a heightfield**, which needs none.
   *
   * A field's candidates are an index range rather than a tree query: the cells a box covers are
   * arithmetic on its own bounds. See `heightfieldShape.ts`, which is the other producer of this
   * shape and the reason this is nullable.
   */
  readonly tree: DynamicTree | null;
  /**
   * Set where the triangles are generated from a heightfield rather than stored.
   *
   * The arrays above are then empty and nothing reads them: `meshContact.ts` and `query.ts` take
   * their corners, planes and edge classifications from the field instead. Everything *else* about
   * a mesh — the one-sided rule, the many manifolds, the interior-edge filter — is shared, which is
   * the whole design.
   */
  readonly field?: Heightfield;
}

/** How far a neighbour's opposite vertex must sit off a plane before the fold has a direction. */
const COPLANAR_M = 1e-5;

/**
 * Build a static mesh shape.
 *
 * Returns a `ConvexShape` whose `triangles` names the mesh, whose `vertices` are the eight corners
 * of its bounding box — so `shapeBounds`, `boundRadius` and the broad phase need no special case —
 * and whose `faceNormals` and `edgeDirs` are **empty**. That last part is deliberate: a mesh has no
 * separating axes worth enumerating, and handing the kinematic sweep the box's three would make it
 * treat a hollow level as a solid brick.
 *
 * **`positions` and `indices` are kept, not copied**, the same bargain `packSplats` makes: a level
 * mesh is megabytes and duplicating it serves nobody. A caller must not go on mutating them, which
 * is stated here because nothing enforces it.
 */
export function meshShape(
  positions: Float32Array,
  indices: Uint32Array,
  made?: MadeMesh,
): ConvexShape {
  const build = new MeshShapeBuild(positions, indices, made);
  while (!build.step(Infinity));
  return build.shape;
}

/**
 * What takes the time in a mesh, worked out before: how its triangles are searched, and which of their edges fold outward. `madeMesh`
 * says it of a shape, a level's file keeps it (`levelSolids` of `@driftengine/assets`), and the shape made with it is the same one.
 */
export interface MadeMesh {
  readonly tree: Int32Array;
  readonly convexEdges: Uint8Array;
}

/** What took the time in building a mesh to bump into, to be kept in a file and handed to `meshShape` the next time. */
export function madeMesh(shape: ConvexShape): MadeMesh {
  const { triangles } = shape;
  if (triangles?.tree == null)
    throw new Error('madeMesh: this shape is no mesh of triangles with a tree over them');
  return { tree: triangles.tree.save(), convexEdges: triangles.convexEdges };
}

/**
 * Which edge was met first, by its two ends: numbers in two flat arrays and no `Map`. A `Map` holds sixteen million of anything, which a
 * city is past, and is four times as slow.
 */
class EdgeTable {
  private readonly keys: Float64Array;
  private readonly values: Int32Array;
  private readonly mask: number;

  constructor(most: number) {
    let size = 16;
    while (size < most * 1.5) size *= 2;
    this.mask = size - 1;
    this.keys = new Float64Array(size).fill(-1);
    this.values = new Int32Array(size);
  }

  /** Whoever claimed it before, or -1 where nobody did and it is now this one's. */
  claim(key: number, value: number): number {
    const { keys, values, mask } = this;
    const low = key % 4294967296;
    let at =
      (Math.imul(low ^ (low >>> 15), 0x9e3779b1) ^
        Math.imul((key - low) / 4294967296, 0x85ebca6b)) >>>
      0;
    at = (at ^ (at >>> 13)) & mask;
    for (;;) {
      const held = keys[at] as number;
      if (held === key) return values[at] as number;
      if (held < 0) {
        keys[at] = key;
        values[at] = value;
        return -1;
      }
      at = (at + 1) & mask;
    }
  }
}

/** Three hundred thousand triangles are a second and a half on a desk and ten on a phone: so many at a time between two pictures. */
const AT_ONCE = 512;

/**
 * A mesh shape made a little at a time, for a level that is brought in while something is drawn: `step` with how many milliseconds it may
 * take, until it answers that it is done.
 */
export class MeshShapeBuild {
  private readonly count: number;
  private readonly planes: Float32Array;
  private readonly convexEdges: Uint8Array;
  private tree: DynamicTree;
  private readonly edges: EdgeTable;
  private readonly box: Aabb = { minX: 0, minY: 0, minZ: 0, maxX: 0, maxY: 0, maxZ: 0 };
  private readonly low = [Infinity, Infinity, Infinity];
  private readonly high = [-Infinity, -Infinity, -Infinity];
  private next = 0;
  private made: MadeMesh | undefined;

  constructor(
    private readonly positions: Float32Array,
    private readonly indices: Uint32Array,
    made?: MadeMesh,
  ) {
    if (indices.length === 0 || indices.length % 3 !== 0) {
      throw new Error(
        `meshShape: ${indices.length} indices is not a whole number of triangles, or is none at all`,
      );
    }
    this.count = indices.length / 3;
    this.planes = new Float32Array(this.count * 4);
    const restored =
      made === undefined || made.convexEdges.length !== this.count
        ? null
        : DynamicTree.restore(made.tree, this.count, (t, box) => this.boxOf(t, box));
    if (made !== undefined && restored === null)
      throw new Error(
        `meshShape: what was made before is of another mesh than these ${this.count} triangles; make it again`,
      );
    this.made = restored === null ? undefined : made;
    this.edges = new EdgeTable(restored === null ? this.count * 3 : 0);
    this.tree = restored ?? new DynamicTree(Math.max(64, this.count * 2));
    this.convexEdges =
      restored === null ? new Uint8Array(this.count) : (made as MadeMesh).convexEdges;
  }

  /** How much of it is done, 0 to 1. */
  get done(): number {
    return this.next / this.count;
  }

  private boxOf(t: number, into: Aabb): void {
    const { positions: p, indices } = this;
    const a = (indices[t * 3] ?? 0) * 3;
    const b = (indices[t * 3 + 1] ?? 0) * 3;
    const c = (indices[t * 3 + 2] ?? 0) * 3;
    into.minX = Math.min(p[a] ?? 0, p[b] ?? 0, p[c] ?? 0);
    into.minY = Math.min(p[a + 1] ?? 0, p[b + 1] ?? 0, p[c + 1] ?? 0);
    into.minZ = Math.min(p[a + 2] ?? 0, p[b + 2] ?? 0, p[c + 2] ?? 0);
    into.maxX = Math.max(p[a] ?? 0, p[b] ?? 0, p[c] ?? 0);
    into.maxY = Math.max(p[a + 1] ?? 0, p[b + 1] ?? 0, p[c + 1] ?? 0);
    into.maxZ = Math.max(p[a + 2] ?? 0, p[b + 2] ?? 0, p[c + 2] ?? 0);
  }

  /** Go on for as long as it may, by the clock whoever calls it hands in. Answers whether the shape is there. */
  step(ms: number, now?: () => number): boolean {
    const until = now === undefined ? Infinity : now() + ms;
    while (this.next < this.count) {
      const end = Math.min(this.count, this.next + AT_ONCE);
      for (; this.next < end; this.next++) this.one(this.next);
      if (now !== undefined && now() >= until) break;
    }
    return this.next >= this.count;
  }

  private one(t: number): void {
    const { positions, indices, planes, convexEdges, tree, edges, box, low, high } = this;
    const i0 = indices[t * 3] ?? 0;
    const i1 = indices[t * 3 + 1] ?? 0;
    const i2 = indices[t * 3 + 2] ?? 0;
    const ax = positions[i0 * 3] ?? 0;
    const ay = positions[i0 * 3 + 1] ?? 0;
    const az = positions[i0 * 3 + 2] ?? 0;
    const bx = positions[i1 * 3] ?? 0;
    const by = positions[i1 * 3 + 1] ?? 0;
    const bz = positions[i1 * 3 + 2] ?? 0;
    const cx = positions[i2 * 3] ?? 0;
    const cy = positions[i2 * 3 + 1] ?? 0;
    const cz = positions[i2 * 3 + 2] ?? 0;

    let nx = (by - ay) * (cz - az) - (bz - az) * (cy - ay);
    let ny = (bz - az) * (cx - ax) - (bx - ax) * (cz - az);
    let nz = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
    const length = Math.sqrt(nx * nx + ny * ny + nz * nz);
    /*
     * A degenerate triangle has no normal and is dropped rather than refused: a mesh exported from
     * a modelling tool routinely carries a few, and rejecting the whole level for three slivers
     * would be a refusal a consumer cannot act on. It keeps its slot so triangle indices still
     * name the caller's own triangles, and its plane is a zero the contact code skips.
     */
    if (length > 1e-12) {
      nx /= length;
      ny /= length;
      nz /= length;
    } else {
      nx = 0;
      ny = 0;
      nz = 0;
    }
    planes[t * 4] = nx;
    planes[t * 4 + 1] = ny;
    planes[t * 4 + 2] = nz;
    planes[t * 4 + 3] = nx * ax + ny * ay + nz * az;

    this.boxOf(t, box);
    low[0] = Math.min(low[0] as number, box.minX);
    low[1] = Math.min(low[1] as number, box.minY);
    low[2] = Math.min(low[2] as number, box.minZ);
    high[0] = Math.max(high[0] as number, box.maxX);
    high[1] = Math.max(high[1] as number, box.maxY);
    high[2] = Math.max(high[2] as number, box.maxZ);
    if (this.made !== undefined) return;
    tree.insert(t, box);

    /*
     * Every undirected edge to the one triangle that has claimed it, so the second triangle to meet
     * it finds the first. The value packs the triangle and which of its three edges it was.
     * Every edge starts convex; meeting a neighbour is what can take that away.
     */
    const vertices = positions.length / 3;
    convexEdges[t] = 0b111;
    for (let e = 0; e < 3; e++) {
      const from = indices[t * 3 + e] ?? 0;
      const to = indices[t * 3 + ((e + 1) % 3)] ?? 0;
      const key = (from < to ? from : to) * vertices + (from < to ? to : from);
      const seen = edges.claim(key, t * 3 + e);
      if (seen < 0) continue;
      classify(positions, indices, planes, convexEdges, t, e, seen);
    }
  }

  /** The shape, once `step` has said that it is there. */
  get shape(): ConvexShape {
    if (this.next < this.count) throw new Error('meshShape: it is not all there yet');
    const [minX, minY, minZ] = this.low as [number, number, number];
    const [maxX, maxY, maxZ] = this.high as [number, number, number];
    const { positions, indices, planes, convexEdges, tree, count: triangleCount } = this;
    /* The eight corners of the bounds, so everything that measures a shape measures the right box. */
    const vertices = new Float32Array(24);
    for (let k = 0; k < 8; k++) {
      vertices[k * 3] = k & 1 ? maxX : minX;
      vertices[k * 3 + 1] = k & 2 ? maxY : minY;
      vertices[k * 3 + 2] = k & 4 ? maxZ : minZ;
    }
    return {
      vertices,
      faceNormals: new Float32Array(0),
      edgeDirs: new Float32Array(0),
      radius: 0,
      sideRadius: 0,
      boundRadius: Math.sqrt(
        Math.max(minX * minX, maxX * maxX) +
          Math.max(minY * minY, maxY * maxY) +
          Math.max(minZ * minZ, maxZ * maxZ),
      ),
      facePlanes: new Float32Array(0),
      faceVertexStart: new Uint16Array(0),
      faceVertexIndices: new Uint16Array(0),
      triangles: { positions, indices, triangleCount, planes, convexEdges, tree },
    };
  }
}

/**
 * Decide, for one shared edge, whether either side of it may produce a contact normal of its own.
 *
 * The test is where the *other* triangle's opposite vertex sits relative to this one's plane, and
 * both sides are answered at once because the answer is symmetric in what it forbids: a fold that
 * turns away from one face turns toward the other.
 */
function classify(
  positions: Float32Array,
  indices: Uint32Array,
  planes: Float32Array,
  convexEdges: Uint8Array,
  triangle: number,
  edge: number,
  other: number,
): void {
  const otherTriangle = Math.floor(other / 3);
  const otherEdge = other % 3;
  /* The vertex neither triangle shares: the one opposite the edge. */
  const opposite = indices[otherTriangle * 3 + ((otherEdge + 2) % 3)] ?? 0;
  const px = positions[opposite * 3] ?? 0;
  const py = positions[opposite * 3 + 1] ?? 0;
  const pz = positions[opposite * 3 + 2] ?? 0;
  const height =
    px * (planes[triangle * 4] ?? 0) +
    py * (planes[triangle * 4 + 1] ?? 0) +
    pz * (planes[triangle * 4 + 2] ?? 0) -
    (planes[triangle * 4 + 3] ?? 0);

  /*
   * **Below the plane is a convex fold and everything else is not.** A neighbour that rises above
   * this triangle's face is a concave corner, where a contact normal off the edge is a normal
   * pointing into a wall that is really there; a neighbour lying in the plane is a flat seam, where
   * an edge normal is the interior-edge artefact this exists to remove.
   */
  const convex = height < -COPLANAR_M;
  if (!convex) {
    convexEdges[triangle] = (convexEdges[triangle] ?? 0) & ~(1 << edge);
    convexEdges[otherTriangle] = (convexEdges[otherTriangle] ?? 0) & ~(1 << otherEdge);
  }
}
