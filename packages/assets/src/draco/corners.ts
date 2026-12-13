/**
 * A mesh by its corners: three a face, each knowing the corner across its edge, which is all it takes to
 * walk from a face to the next one or round a vertex.
 *
 * A seam is an edge where an attribute breaks, a texture's cut or a crease in the shading: the faces meet
 * there and the attribute does not, so to that attribute the edge is a border. `SeamedCorners` is the same
 * mesh as it sees it.
 */
export const NONE = -1;

export const nextOf = (corner: number): number => (corner % 3 === 2 ? corner - 2 : corner + 1);
export const beforeOf = (corner: number): number => (corner % 3 === 0 ? corner + 2 : corner - 1);

/** What a walk over a mesh asks of it. */
export interface Corners {
  readonly vertices: number;
  readonly corners: number;
  /** The corner across the edge this one faces, or `NONE` at a border. */
  across(corner: number): number;
  vertexOf(corner: number): number;
  /** The corner of a vertex furthest round to the left: the first from which a walk right sees them all. */
  leftmostOf(vertex: number): number;
}

/** The next corner round the same vertex, one way and the other, or `NONE` past a border. */
export function swingLeft(mesh: Corners, corner: number): number {
  const across = mesh.across(nextOf(corner));
  return across === NONE ? NONE : nextOf(across);
}
export function swingRight(mesh: Corners, corner: number): number {
  const across = mesh.across(beforeOf(corner));
  return across === NONE ? NONE : beforeOf(across);
}
export const onBorder = (mesh: Corners, vertex: number): boolean => {
  const corner = mesh.leftmostOf(vertex);
  return corner === NONE || swingLeft(mesh, corner) === NONE;
};

export class CornerTable implements Corners {
  readonly corners: number;
  vertices = 0;
  private readonly opposite: Int32Array;
  private readonly vertex: Int32Array;
  private readonly leftmost: Int32Array;

  constructor(faces: number, mostVertices: number) {
    this.corners = faces * 3;
    this.opposite = new Int32Array(this.corners).fill(NONE);
    this.vertex = new Int32Array(this.corners).fill(NONE);
    this.leftmost = new Int32Array(mostVertices).fill(NONE);
  }
  across(corner: number): number {
    return corner === NONE ? NONE : (this.opposite[corner] as number);
  }
  vertexOf(corner: number): number {
    return corner === NONE ? NONE : (this.vertex[corner] as number);
  }
  leftmostOf(vertex: number): number {
    return this.leftmost[vertex] ?? NONE;
  }
  join(a: number, b: number): void {
    this.opposite[a] = b;
    this.opposite[b] = a;
  }
  put(corner: number, vertex: number): void {
    this.vertex[corner] = vertex;
  }
  setLeftmost(vertex: number, corner: number): void {
    if (vertex !== NONE) this.leftmost[vertex] = corner;
  }
  /** A vertex nothing is at yet, or `NONE` where there are already as many as there may be. */
  add(): number {
    return this.vertices < this.leftmost.length ? this.vertices++ : NONE;
  }
}

/** The mesh with some of its edges cut, and the vertices that makes of each one along a cut. */
export class SeamedCorners implements Corners {
  readonly corners: number;
  vertices = 0;
  private readonly cut: Uint8Array;
  private readonly touched: Uint8Array;
  private readonly vertex: Int32Array;
  private leftmost: number[] = [];

  constructor(
    private readonly mesh: CornerTable,
    seams: readonly number[],
  ) {
    this.corners = mesh.corners;
    this.cut = new Uint8Array(mesh.corners);
    this.touched = new Uint8Array(mesh.vertices);
    this.vertex = new Int32Array(mesh.corners).fill(NONE);
    for (const corner of seams) {
      this.mark(corner);
      const across = mesh.across(corner);
      if (across !== NONE) this.mark(across);
    }
    this.split();
  }
  private mark(corner: number): void {
    this.cut[corner] = 1;
    this.touched[this.mesh.vertexOf(nextOf(corner))] = 1;
    this.touched[this.mesh.vertexOf(beforeOf(corner))] = 1;
  }
  private split(): void {
    const { mesh } = this;
    for (let v = 0; v < mesh.vertices; v++) {
      const corner = mesh.leftmostOf(v);
      if (corner === NONE) continue;
      let first = corner;
      if (this.touched[v] === 1) {
        for (let left = swingLeft(this, first); left !== NONE; left = swingLeft(this, left)) {
          if (left === corner) break;
          first = left;
        }
      }
      let mine = this.leftmost.push(first) - 1;
      this.vertex[first] = mine;
      for (
        let at = swingRight(mesh, first);
        at !== NONE && at !== first;
        at = swingRight(mesh, at)
      ) {
        if (this.cut[nextOf(at)] === 1) mine = this.leftmost.push(at) - 1;
        this.vertex[at] = mine;
      }
    }
    this.vertices = this.leftmost.length;
  }
  across(corner: number): number {
    return corner === NONE || this.cut[corner] === 1 ? NONE : this.mesh.across(corner);
  }
  vertexOf(corner: number): number {
    return corner === NONE ? NONE : (this.vertex[corner] as number);
  }
  leftmostOf(vertex: number): number {
    return this.leftmost[vertex] ?? NONE;
  }
  /** Whether a cut runs through the vertex this corner is at. */
  touchesCut(corner: number): boolean {
    return this.touched[this.mesh.vertexOf(corner)] === 1;
  }
}
