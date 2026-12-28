/**
 * Asking a navigation mesh the way: where a point is, which polygons a route goes through, and the line it walks.
 *
 * **The search is over what can be seen through a door**, and what it answers is the shortest way there is, as doors and as a
 * line: `shortestWay.ts` says how. It was a search over the middles of the doors until 4.30.0, which often took a longer way than
 * it had to, with a line pulled tight through them afterwards; and one over the middles of the polygons before that. Across an empty
 * room the line is one segment, and an agent that zigzags there reads as bad AI and is a missing algorithm.
 *
 * `portalGraph.ts` is the doors themselves, with the graph over their middles that is still there for whoever wants one.
 *
 * **Nothing here allocates.** A query runs inside a frame, possibly once per agent, and one that allocated would be a collection
 * every so many of them. What the search holds grows where a query needs more than any before it did, and not again.
 */
import { polyVertexCount, type PolyMesh } from './polymesh.ts';
import { buildPortalGraph, type PortalGraph } from './portalGraph.ts';
import { ShortestWay } from './shortestWay.ts';

/** Twice the signed area of the triangle, which is the sign of the turn and nothing more. */
function turn(ax: number, az: number, bx: number, bz: number, cx: number, cz: number): number {
  return (bx - ax) * (cz - az) - (cx - ax) * (bz - az);
}

/** A polygon's centre, which is what its graph node sits at. */
function centreOf(mesh: PolyMesh, poly: number, out: Float64Array): void {
  const count = polyVertexCount(mesh, poly);
  let x = 0;
  let z = 0;
  for (let at = 0; at < count; at += 1) {
    const vertex = mesh.polys[poly * mesh.maxVertsPerPoly + at] as number;
    x += mesh.vertices[vertex * 2] as number;
    z += mesh.vertices[vertex * 2 + 1] as number;
  }
  out[0] = count === 0 ? 0 : x / count;
  out[1] = count === 0 ? 0 : z / count;
}

/** Whether a point is inside a polygon, edges included. */
function insidePoly(mesh: PolyMesh, poly: number, x: number, z: number): boolean {
  const count = polyVertexCount(mesh, poly);
  if (count < 3) return false;
  let negative = false;
  let positive = false;
  for (let at = 0; at < count; at += 1) {
    const a = mesh.polys[poly * mesh.maxVertsPerPoly + at] as number;
    const b = mesh.polys[poly * mesh.maxVertsPerPoly + ((at + 1) % count)] as number;
    const side = turn(
      mesh.vertices[a * 2] as number,
      mesh.vertices[a * 2 + 1] as number,
      mesh.vertices[b * 2] as number,
      mesh.vertices[b * 2 + 1] as number,
      x,
      z,
    );
    if (side < 0) negative = true;
    if (side > 0) positive = true;
  }
  return !(negative && positive);
}

/** Distance from a point to a polygon, zero inside it. */
function distanceToPoly(mesh: PolyMesh, poly: number, x: number, z: number): number {
  if (insidePoly(mesh, poly, x, z)) return 0;
  const count = polyVertexCount(mesh, poly);
  let best = Infinity;
  for (let at = 0; at < count; at += 1) {
    const a = mesh.polys[poly * mesh.maxVertsPerPoly + at] as number;
    const b = mesh.polys[poly * mesh.maxVertsPerPoly + ((at + 1) % count)] as number;
    const ax = mesh.vertices[a * 2] as number;
    const az = mesh.vertices[a * 2 + 1] as number;
    const dx = (mesh.vertices[b * 2] as number) - ax;
    const dz = (mesh.vertices[b * 2 + 1] as number) - az;
    const lengthSq = dx * dx + dz * dz;
    let t = lengthSq === 0 ? 0 : ((x - ax) * dx + (z - az) * dz) / lengthSq;
    t = Math.max(0, Math.min(1, t));
    const px = x - (ax + t * dx);
    const pz = z - (az + t * dz);
    best = Math.min(best, Math.sqrt(px * px + pz * pz));
  }
  return best;
}

/**
 * The polygon a point is in, or the nearest within `extent`. `-1` beyond it. The point and the
 * extent are in metres, which the mesh's placement turns into its cells.
 *
 * **`-1` rather than the nearest whatever the distance**, because an agent asked to walk to a
 * place that is not on the mesh has to be told. Snapping across the map produces a path to
 * somewhere nobody asked for, which is worse than no path at all.
 */
export function nearestPoly(mesh: PolyMesh, x: number, z: number, extent: number): number {
  const cellX = (x - mesh.originX) / mesh.cellSize;
  const cellZ = (z - mesh.originZ) / mesh.cellSize;
  const reach = extent / mesh.cellSize;
  let best = -1;
  let bestDistance = Infinity;
  for (let poly = 0; poly < mesh.polyCount; poly += 1) {
    const distance = distanceToPoly(mesh, poly, cellX, cellZ);
    if (distance > reach || distance >= bestDistance) continue;
    best = poly;
    bestDistance = distance;
  }
  return best;
}

/**
 * A query, holding everything a search needs so that running one allocates nothing.
 *
 * One per agent, or one shared by a caller that queries serially. The scratch is sized by the mesh
 * because a polygon path cannot be longer than the mesh has polygons.
 */
export class NavMeshQuery {
  readonly mesh: PolyMesh;
  readonly portals: PortalGraph;
  private readonly search: ShortestWay;
  /** The portals a route goes through, in the order it does. */
  private readonly crossing: Uint32Array;
  private readonly centre = new Float64Array(2);

  constructor(mesh: PolyMesh) {
    this.mesh = mesh;
    this.portals = buildPortalGraph(mesh);
    this.search = new ShortestWay(mesh, this.portals);
    this.crossing = new Uint32Array(this.portals.portalCount);
  }

  /**
   * The polygons from `from` to `to`, written into `out`. Zero where there is no route.
   *
   * Asked between the two polygons' centres, because a polygon is a region and a search over
   * portals needs a point. What comes back is the corridor a path between those two points would
   * be funnelled through, which is what a caller asking this question wants.
   */
  findPolyPath(from: number, to: number, out: Uint32Array): number {
    if (from < 0 || to < 0 || from >= this.mesh.polyCount || to >= this.mesh.polyCount) return 0;
    if (from === to) {
      if (out.length < 1) return 0;
      out[0] = from;
      return 1;
    }
    centreOf(this.mesh, from, this.centre);
    const fromX = this.mesh.originX + (this.centre[0] as number) * this.mesh.cellSize;
    const fromZ = this.mesh.originZ + (this.centre[1] as number) * this.mesh.cellSize;
    centreOf(this.mesh, to, this.centre);
    const toX = this.mesh.originX + (this.centre[0] as number) * this.mesh.cellSize;
    const toZ = this.mesh.originZ + (this.centre[1] as number) * this.mesh.cellSize;

    const crossed = this.search_(from, fromX, fromZ, to, toX, toZ);
    if (crossed < 0) return 0;
    return this.walkPolygons(from, crossed, out);
  }

  /**
   * A path from one point to another, as world positions in `out`, x and z per step.
   *
   * Returns how many points were written, or zero for no route — which is a real answer, not an
   * error: a mesh with two components is a world with a gap in it, and an agent that asks for the
   * other side has to be told rather than thrown at inside a frame.
   */
  findPath(
    fromX: number,
    fromZ: number,
    toX: number,
    toZ: number,
    extent: number,
    out: Float64Array,
  ): number {
    const startPoly = nearestPoly(this.mesh, fromX, fromZ, extent);
    const endPoly = nearestPoly(this.mesh, toX, toZ, extent);
    if (startPoly < 0 || endPoly < 0) return 0;
    if (startPoly === endPoly) {
      if (out.length < 4) return 0;
      out[0] = fromX;
      out[1] = fromZ;
      out[2] = toX;
      out[3] = toZ;
      return 2;
    }

    const crossed = this.search_(startPoly, fromX, fromZ, endPoly, toX, toZ);
    if (crossed < 0) return 0;
    return this.search.line(fromX, fromZ, toX, toZ, out);
  }

  /** The search itself: how many portals the path goes through, or −1 for no route. */
  private search_(
    startPoly: number,
    fromX: number,
    fromZ: number,
    endPoly: number,
    toX: number,
    toZ: number,
  ): number {
    const { originX, originZ, cellSize } = this.mesh;
    return this.search.find(
      startPoly,
      (fromX - originX) / cellSize,
      (fromZ - originZ) / cellSize,
      endPoly,
      (toX - originX) / cellSize,
      (toZ - originZ) / cellSize,
      this.crossing,
    );
  }

  /** The polygons a portal path passes through, which is the corridor named the other way. */
  private walkPolygons(startPoly: number, crossed: number, out: Uint32Array): number {
    if (out.length < crossed + 1) return 0;
    let current = startPoly;
    out[0] = current;
    for (let at = 0; at < crossed; at += 1) {
      const portal = this.crossing[at] as number;
      const near = this.portals.sides[portal * 2] as number;
      current = current === near ? (this.portals.sides[portal * 2 + 1] as number) : near;
      out[at + 1] = current;
    }
    return crossed + 1;
  }
}
