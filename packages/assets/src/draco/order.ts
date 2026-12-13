/**
 * The order a Draco attribute's values were written in: the order a walk over the mesh first comes to its
 * vertices. Nothing says it in the stream, so it has to be walked again, step for step.
 */
import { NONE, beforeOf, nextOf, onBorder, type Corners } from './corners.ts';

export interface Order {
  /** The corner each value was first met at. */
  readonly corners: number[];
  /** Each vertex's value by its place, as far as it has been met. */
  readonly places: Int32Array;
}

const faceOf = (corner: number): number => (corner === NONE ? NONE : Math.trunc(corner / 3));
const rightOf = (mesh: Corners, corner: number): number => mesh.across(nextOf(corner));
const leftOf = (mesh: Corners, corner: number): number => mesh.across(beforeOf(corner));

class Walk implements Order {
  readonly corners: number[] = [];
  readonly places: Int32Array;
  private readonly faces: Uint8Array;

  constructor(readonly mesh: Corners) {
    this.places = new Int32Array(mesh.vertices).fill(NONE);
    this.faces = new Uint8Array(mesh.corners / 3);
  }
  met(vertex: number): boolean {
    return this.places[vertex] !== NONE;
  }
  meet(corner: number): void {
    const vertex = this.mesh.vertexOf(corner);
    if (this.met(vertex)) return;
    this.places[vertex] = this.corners.push(corner) - 1;
  }
  /** A face that is not there has been seen as much as one that has. */
  seen(face: number): boolean {
    return face === NONE || this.faces[face] === 1;
  }
  see(face: number): void {
    this.faces[face] = 1;
  }
}

/** As far as it goes to the right, and back for what was left on the left. */
export function depthFirst(mesh: Corners): Order {
  const walk = new Walk(mesh);
  const stack: number[] = [];
  for (let start = 0; start < mesh.corners; start += 3) {
    if (walk.seen(start / 3)) continue;
    stack.push(start);
    walk.meet(nextOf(start));
    walk.meet(beforeOf(start));
    while (stack.length > 0) {
      let corner = stack.at(-1) as number;
      if (walk.seen(faceOf(corner))) {
        stack.pop();
        continue;
      }
      for (;;) {
        walk.see(faceOf(corner));
        const vertex = mesh.vertexOf(corner);
        if (!walk.met(vertex)) {
          walk.meet(corner);
          if (!onBorder(mesh, vertex)) {
            corner = rightOf(mesh, corner);
            continue;
          }
        }
        const right = rightOf(mesh, corner);
        const left = leftOf(mesh, corner);
        const [noRight, noLeft] = [walk.seen(faceOf(right)), walk.seen(faceOf(left))];
        if (noRight && noLeft) {
          stack.pop();
          break;
        }
        if (!noRight && !noLeft) {
          stack[stack.length - 1] = left;
          stack.push(right);
          break;
        }
        corner = noRight ? left : right;
      }
    }
  }
  return walk;
}

/** To the vertex the most of whose neighbours are known, which is the easiest to foretell. */
export function bestKnownFirst(mesh: Corners): Order {
  const walk = new Walk(mesh);
  const degrees = new Int32Array(mesh.vertices);
  const stacks: number[][] = [[], [], []];
  let best = 0;
  /* 0 goes before 1, and 1 before 2: a vertex met already, one seen from two faces, one from its first. */
  const worth = (corner: number): number => {
    const vertex = mesh.vertexOf(corner);
    if (walk.met(vertex)) return 0;
    degrees[vertex] = (degrees[vertex] as number) + 1;
    return (degrees[vertex] as number) > 1 ? 1 : 2;
  };
  const later = (corner: number, rank: number): void => {
    (stacks[rank] as number[]).push(corner);
    best = Math.min(best, rank);
  };
  const take = (): number => {
    for (; best < 3; best++) {
      const corner = (stacks[best] as number[]).pop();
      if (corner !== undefined) return corner;
    }
    return NONE;
  };
  for (let start = 0; start < mesh.corners; start += 3) {
    (stacks[0] as number[]).push(start);
    best = 0;
    walk.meet(nextOf(start));
    walk.meet(beforeOf(start));
    walk.meet(start);
    for (let corner = take(); corner !== NONE; corner = take()) {
      if (walk.seen(faceOf(corner))) continue;
      for (;;) {
        walk.see(faceOf(corner));
        walk.meet(corner);
        const right = rightOf(mesh, corner);
        const left = leftOf(mesh, corner);
        const noRight = walk.seen(faceOf(right));
        if (!walk.seen(faceOf(left))) {
          const rank = worth(left);
          if (noRight && rank <= best) {
            corner = left;
            continue;
          }
          later(left, rank);
        }
        if (!noRight) {
          const rank = worth(right);
          if (rank <= best) {
            corner = right;
            continue;
          }
          later(right, rank);
        }
        break;
      }
    }
  }
  return walk;
}
