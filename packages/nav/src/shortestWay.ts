/**
 * The way through a mesh that holds the shortest path there is, found over the parts of portals that can be seen.
 *
 * **A search over portals' midpoints finds the best way between midpoints**, and a route that should pass a door at its end pays
 * for its middle. Across small doors that is nothing. Across a hall's long side it chose the wrong way about once in seven hundred
 * routes, a short hop at up to four times its length, and one that was longer there than back.
 *
 * **So what is searched is a door's part, and the last corner turned before it.** From one corner everything seen through the
 * part of a door is seen in a straight line, so a step is: push that part through the polygon behind the door, onto each of its
 * other doors. What is still in sight of the corner goes on from it. What is not is reached by turning at an end of the door,
 * which is then the corner. What a step can cost at the least is the straight way from its corner through its part to the goal, so
 * the first one taken off the heap that is in the goal's polygon is the shortest path and not only a short one. This is the search
 * known as Polyanya (Cui, Harabor and Grastien, 2017), with a mesh whose doors are overlaps of edges (`portalGraph.ts`).
 *
 * A corner that was once reached in less is not turned at again, which is what ends a search round a pillar, and two pieces of a
 * mesh that nothing joins are known apart before any search.
 *
 * It works in the mesh's own cells, where every corner is a whole number and which side of a line one is on is exact. **What is not
 * exact is where a line of sight cuts a door**, which is no corner, so nothing turns there, and a sliver under a millionth of
 * a door is none.
 *
 * **And the line is its own**, from the corners it turned at. It used to be pulled tight through the doors afterwards, by the
 * funnel every navigation mesh has, which cannot say which side of a door is which where it sees the door edge on, as along a
 * wall: a route then turned at the far end of one.
 *
 * Nothing is allocated for a query but where one needs more steps than any before it: the heap and what it holds then double.
 */
import { polyVertexCount } from './polymesh.ts';
import type { PolyMesh } from './polymesh.ts';
import type { PortalGraph } from './portalGraph.ts';

/** Under this a turn is none, in square cells: well over what a cut's own rounding leaves, and nothing beside a cell. */
const STRAIGHT = 1e-7;
/** A part of a door shorter than this share of it is none. */
const SLIVER = 1e-6;

/** Twice the signed area of the triangle: above nothing where `c` is right of the line from `a` to `b`. */
const turn = (ax: number, az: number, bx: number, bz: number, cx: number, cz: number): number =>
  (bx - ax) * (cz - az) - (cx - ax) * (bz - az);

const apart = (ax: number, az: number, bx: number, bz: number): number =>
  Math.sqrt((bx - ax) * (bx - ax) + (bz - az) * (bz - az));

/** Numbers a step keeps: the part's two ends, its corner, how far it is to the corner, and what the whole can cost at least. */
const NUMBERS = 8;
const LX = 0;
const LZ = 1;
const RX = 2;
const RZ = 3;
const CX = 4;
const CZ = 5;
const SO_FAR = 6;
const WHOLE = 7;
/** Whole numbers a step keeps: its door, the polygon behind it, the step before it, and the corners its ends are at, or none. */
const NAMES = 5;
const DOOR = 0;
const BEHIND = 1;
const BEFORE = 2;
const LEFT = 3;
const RIGHT = 4;
const NONE = -1;

export class ShortestWay {
  private numbers: Float64Array;
  private names: Int32Array;
  private heap: Int32Array;
  private room: number;
  private steps = 0;
  private waiting = 0;
  /** Which corner each end of a door is, as `PortalGraph.ends` has them, or none where nothing solid is there to turn at. */
  private readonly corners: Int32Array;
  /** The least anybody has come to each corner in, for the query that is in `asked`. */
  private readonly least: Float64Array;
  private readonly leastOf: Int32Array;
  private asked = 0;
  /** The query in which each polygon was last gone on from in sight of the start itself. */
  private readonly fromStart: Int32Array;
  /** Which part of the mesh each polygon is in: two of different parts have no way between them. */
  private readonly parts: Int32Array;
  private readonly spot = new Float64Array(2);
  private goalX = 0;
  private goalZ = 0;
  /** The last step of the way that was found last, or none. */
  private found = NONE;

  constructor(
    private readonly mesh: PolyMesh,
    private readonly portals: PortalGraph,
  ) {
    this.room = Math.max(64, portals.portalCount * 4);
    this.numbers = new Float64Array(this.room * NUMBERS);
    this.names = new Int32Array(this.room * NAMES);
    this.heap = new Int32Array(this.room);
    this.corners = cornersOf(mesh, portals);
    this.least = new Float64Array(portals.portalCount * 4);
    this.leastOf = new Int32Array(portals.portalCount * 4);
    this.parts = partsOf(mesh, portals);
    this.fromStart = new Int32Array(mesh.polyCount);
  }

  /**
   * The doors of the shortest way from a point in `startPoly` to one in `goalPoly`, into `out`, and how many. −1 where there is no
   * way. The points are in the mesh's cells, and one that is outside its polygon is taken where that is nearest.
   */
  find(
    startPoly: number,
    fromX: number,
    fromZ: number,
    goalPoly: number,
    toX: number,
    toZ: number,
    out: Uint32Array,
  ): number {
    this.found = NONE;
    if (this.parts[startPoly] !== this.parts[goalPoly]) return -1;
    if (startPoly === goalPoly) return 0;
    this.steps = 0;
    this.waiting = 0;
    this.asked += 1;
    intoPoly(this.mesh, goalPoly, toX, toZ, this.spot);
    this.goalX = this.spot[0] as number;
    this.goalZ = this.spot[1] as number;
    intoPoly(this.mesh, startPoly, fromX, fromZ, this.spot);
    const startX = this.spot[0] as number;
    const startZ = this.spot[1] as number;
    const { polyStart, polyPortals, ends } = this.portals;
    const { vertices } = this.mesh;
    for (
      let at = polyStart[startPoly] as number;
      at < (polyStart[startPoly + 1] as number);
      at += 1
    ) {
      const door = polyPortals[at] as number;
      const side = this.sideOf(door, startPoly);
      const l = ends[door * 4 + side] as number;
      const r = ends[door * 4 + side + 1] as number;
      this.offer(
        door,
        startPoly,
        NONE,
        vertices[l * 2] as number,
        vertices[l * 2 + 1] as number,
        vertices[r * 2] as number,
        vertices[r * 2 + 1] as number,
        this.corners[door * 4 + side] as number,
        this.corners[door * 4 + side + 1] as number,
        startX,
        startZ,
        0,
      );
    }
    while (this.waiting > 0) {
      const step = this.take();
      if (this.names[step * NAMES + BEHIND] === goalPoly) {
        this.found = step;
        return this.trace(step, out);
      }
      this.push(step);
    }
    return -1;
  }

  /** Where a door's ends are for whoever leaves by it from `poly`: its first pair or its second. */
  private sideOf(door: number, poly: number): number {
    return this.portals.sides[door * 2] === poly ? 0 : 2;
  }

  /** A step's part of its door, on through the polygon behind it. */
  private push(step: number): void {
    const n = step * NUMBERS;
    const m = step * NAMES;
    const { numbers, names } = this;
    const lx = numbers[n + LX] as number;
    const lz = numbers[n + LZ] as number;
    const rx = numbers[n + RX] as number;
    const rz = numbers[n + RZ] as number;
    const soFar = numbers[n + SO_FAR] as number;
    let cx = numbers[n + CX] as number;
    let cz = numbers[n + CZ] as number;
    let cost = soFar;
    const poly = names[m + BEHIND] as number;
    const left = names[m + LEFT] as number;
    const right = names[m + RIGHT] as number;
    const through = names[m + DOOR] as number;
    const from = (this.portals.sides[through * 2] as number) === poly ? 1 : 0;
    const back = this.portals.sides[through * 2 + from] as number;

    /*
     * On the door's own line, as after a turn at its end: what is behind it is all in sight, from the corner where that is in
     * the door and from the nearer end where it is further along the wall.
     */
    const along = turn(cx, cz, lx, lz, rx, rz) <= STRAIGHT;
    if (along) {
      const onward = (cx - lx) * (rx - lx) + (cz - lz) * (rz - lz);
      const whole = (rx - lx) * (rx - lx) + (rz - lz) * (rz - lz);
      if (onward < 0 || onward > whole) {
        const corner = onward < 0 ? left : right;
        const x = onward < 0 ? lx : rx;
        const z = onward < 0 ? lz : rz;
        cost += apart(cx, cz, x, z);
        if (corner === NONE || !this.reach(corner, cost)) return;
        cx = x;
        cz = z;
      } else if (soFar === 0) {
        /* A start that is a point of the border between polygons sees all of each: once is enough, and they may lie in a ring. */
        if (this.fromStart[poly] === this.asked) return;
        this.fromStart[poly] = this.asked;
      }
    }
    const byLeft = !along && left !== NONE ? soFar + apart(cx, cz, lx, lz) : Infinity;
    const byRight = !along && right !== NONE ? soFar + apart(cx, cz, rx, rz) : Infinity;
    const turnsLeft = byLeft < Infinity && this.reach(left, byLeft);
    const turnsRight = byRight < Infinity && this.reach(right, byRight);

    const { polyStart, polyPortals, ends, sides } = this.portals;
    const { vertices } = this.mesh;
    for (let at = polyStart[poly] as number; at < (polyStart[poly + 1] as number); at += 1) {
      const door = polyPortals[at] as number;
      /* Back into the polygon it came out of is never nearer: that was one straight line across it. */
      if ((sides[door * 2] as number) === back || (sides[door * 2 + 1] as number) === back)
        continue;
      const side = this.sideOf(door, poly);
      const one = ends[door * 4 + side] as number;
      const two = ends[door * 4 + side + 1] as number;
      const ax = vertices[one * 2] as number;
      const az = vertices[one * 2 + 1] as number;
      const bx = vertices[two * 2] as number;
      const bz = vertices[two * 2 + 1] as number;
      const a = this.corners[door * 4 + side] as number;
      const b = this.corners[door * 4 + side + 1] as number;
      if (along) {
        this.offer(door, poly, step, ax, az, bx, bz, a, b, cx, cz, cost);
        continue;
      }
      /* How far right of the line of sight past each end of the part the door's own ends are. */
      const aLeft = turn(cx, cz, lx, lz, ax, az);
      const bLeft = turn(cx, cz, lx, lz, bx, bz);
      const aRight = turn(cx, cz, rx, rz, ax, az);
      const bRight = turn(cx, cz, rx, rz, bx, bz);
      const facing = turn(cx, cz, ax, az, bx, bz);
      if (facing <= STRAIGHT) {
        /* Edge on, and in the line of sight: the nearer end is where it is gone in at, from the same corner. */
        if (facing >= -STRAIGHT && aLeft >= -STRAIGHT && aRight <= STRAIGHT) {
          this.offer(door, poly, step, ax, az, bx, bz, a, b, cx, cz, soFar);
          continue;
        }
        /* Or its face is away from the corner: nothing of it is in sight, and all of it is on one side. */
        const isLeft = Math.min(aLeft, bLeft) < -STRAIGHT || Math.max(aRight, bRight) <= STRAIGHT;
        if (isLeft && turnsLeft) this.offer(door, poly, step, ax, az, bx, bz, a, b, lx, lz, byLeft);
        if (!isLeft && turnsRight)
          this.offer(door, poly, step, ax, az, bx, bz, a, b, rx, rz, byRight);
        continue;
      }
      /* Where along it, from its left end, sight begins and ends. */
      const begins = aLeft >= -STRAIGHT ? 0 : bLeft <= STRAIGHT ? 1 : aLeft / (aLeft - bLeft);
      const stops = bRight <= STRAIGHT ? 1 : aRight >= -STRAIGHT ? 0 : aRight / (aRight - bRight);
      const beginX = ax + (bx - ax) * begins;
      const beginZ = az + (bz - az) * begins;
      const stopX = ax + (bx - ax) * stops;
      const stopZ = az + (bz - az) * stops;
      if (stops - begins > SLIVER)
        this.offer(
          door,
          poly,
          step,
          beginX,
          beginZ,
          stopX,
          stopZ,
          begins === 0 ? a : NONE,
          stops === 1 ? b : NONE,
          cx,
          cz,
          soFar,
        );
      if (turnsLeft && begins > SLIVER)
        this.offer(
          door,
          poly,
          step,
          ax,
          az,
          beginX,
          beginZ,
          a,
          begins === 1 ? b : NONE,
          lx,
          lz,
          byLeft,
        );
      if (turnsRight && stops < 1 - SLIVER)
        this.offer(
          door,
          poly,
          step,
          stopX,
          stopZ,
          bx,
          bz,
          stops === 0 ? a : NONE,
          b,
          rx,
          rz,
          byRight,
        );
    }
  }

  /** Whether coming to a corner in `cost` is no worse than anybody has, which it then is the measure of. */
  private reach(corner: number, cost: number): boolean {
    if (this.leastOf[corner] === this.asked && cost > (this.least[corner] as number) + STRAIGHT)
      return false;
    if (this.leastOf[corner] !== this.asked || cost < (this.least[corner] as number))
      this.least[corner] = cost;
    this.leastOf[corner] = this.asked;
    return true;
  }

  /** The least a path can be from the corner through the part to the goal, which is mirrored over the door where it is before it. */
  private onward(cx: number, cz: number, lx: number, lz: number, rx: number, rz: number): number {
    let x = this.goalX;
    let z = this.goalZ;
    const dx = rx - lx;
    const dz = rz - lz;
    const goalSide = turn(lx, lz, rx, rz, x, z);
    if (goalSide * turn(lx, lz, rx, rz, cx, cz) > 0) {
      const share = (2 * goalSide) / (dx * dx + dz * dz);
      x += share * dz;
      z -= share * dx;
    }
    const isAlong = Math.abs(turn(cx, cz, lx, lz, rx, rz)) <= STRAIGHT;
    if (isAlong) {
      const onto = ((cx - lx) * dx + (cz - lz) * dz) / (dx * dx + dz * dz);
      if (onto >= 0 && onto <= 1) return apart(cx, cz, x, z);
      const ex = onto < 0 ? lx : rx;
      const ez = onto < 0 ? lz : rz;
      return apart(cx, cz, ex, ez) + apart(ex, ez, x, z);
    }
    if (turn(cx, cz, lx, lz, x, z) < 0) return apart(cx, cz, lx, lz) + apart(lx, lz, x, z);
    if (turn(cx, cz, rx, rz, x, z) > 0) return apart(cx, cz, rx, rz) + apart(rx, rz, x, z);
    return apart(cx, cz, x, z);
  }

  /** A part of a door that `poly` is left by, to be gone on from. */
  private offer(
    door: number,
    poly: number,
    before: number,
    lx: number,
    lz: number,
    rx: number,
    rz: number,
    left: number,
    right: number,
    cx: number,
    cz: number,
    soFar: number,
  ): void {
    if (this.steps === this.room) this.grow();
    const step = this.steps;
    this.steps += 1;
    const { sides } = this.portals;
    const n = step * NUMBERS;
    const m = step * NAMES;
    const { numbers, names } = this;
    numbers[n + LX] = lx;
    numbers[n + LZ] = lz;
    numbers[n + RX] = rx;
    numbers[n + RZ] = rz;
    numbers[n + CX] = cx;
    numbers[n + CZ] = cz;
    numbers[n + SO_FAR] = soFar;
    numbers[n + WHOLE] = soFar + this.onward(cx, cz, lx, lz, rx, rz);
    names[m + DOOR] = door;
    names[m + BEHIND] = (
      sides[door * 2] === poly ? sides[door * 2 + 1] : sides[door * 2]
    ) as number;
    names[m + BEFORE] = before;
    names[m + LEFT] = left;
    names[m + RIGHT] = right;
    /* Up the heap, the older first where two cost the same: the same question has the same answer everywhere. */
    let at = this.waiting;
    this.waiting += 1;
    while (at > 0) {
      const parent = (at - 1) >> 1;
      if (!this.isBefore(step, this.heap[parent] as number)) break;
      this.heap[at] = this.heap[parent] as number;
      at = parent;
    }
    this.heap[at] = step;
  }

  private isBefore(a: number, b: number): boolean {
    const byCost =
      (this.numbers[a * NUMBERS + WHOLE] as number) - (this.numbers[b * NUMBERS + WHOLE] as number);
    return byCost < 0 || (byCost === 0 && a < b);
  }

  private take(): number {
    const { heap } = this;
    const first = heap[0] as number;
    this.waiting -= 1;
    const last = heap[this.waiting] as number;
    let at = 0;
    for (;;) {
      let child = at * 2 + 1;
      if (child >= this.waiting) break;
      if (
        child + 1 < this.waiting &&
        this.isBefore(heap[child + 1] as number, heap[child] as number)
      )
        child += 1;
      if (!this.isBefore(heap[child] as number, last)) break;
      heap[at] = heap[child] as number;
      at = child;
    }
    heap[at] = last;
    return first;
  }

  /**
   * The line of the way that was found last, from the point it was asked from to the one it was asked to: `out` is given x and z a
   * point, in metres, as many as it has room for, and the answer is how many. The two ends are written as they are given.
   */
  line(fromX: number, fromZ: number, toX: number, toZ: number, out: Float64Array): number {
    const { originX, originZ, cellSize } = this.mesh;
    const { numbers, names } = this;
    const room = out.length >> 1;
    /* Corners, counted back from the goal, and then written back from it: how many there are says where the first goes. */
    const last = this.lastTurn();
    let count = last === NONE ? 0 : 1;
    for (let step = this.found; step !== NONE; step = names[step * NAMES + BEFORE] as number)
      if (this.isTurn(step)) count += 1;
    let at = count + 1;
    const put = (x: number, z: number): void => {
      if (at < room) {
        out[at * 2] = x;
        out[at * 2 + 1] = z;
      }
      at -= 1;
    };
    put(toX, toZ);
    if (last !== NONE) {
      const n = this.found * NUMBERS;
      put(
        originX + (numbers[n + (last === LEFT ? LX : RX)] as number) * cellSize,
        originZ + (numbers[n + (last === LEFT ? LZ : RZ)] as number) * cellSize,
      );
    }
    for (let step = this.found; step !== NONE; step = names[step * NAMES + BEFORE] as number) {
      if (!this.isTurn(step)) continue;
      const n = step * NUMBERS;
      put(
        originX + (numbers[n + CX] as number) * cellSize,
        originZ + (numbers[n + CZ] as number) * cellSize,
      );
    }
    put(fromX, fromZ);
    return straightened(out, Math.min(room, count + 2));
  }

  /** Whether a step's corner is another than that of the step before it: the first one's is where the way begins. */
  private isTurn(step: number): boolean {
    const before = this.names[step * NAMES + BEFORE] as number;
    if (before === NONE) return false;
    const { numbers } = this;
    return (
      numbers[step * NUMBERS + CX] !== numbers[before * NUMBERS + CX] ||
      numbers[step * NUMBERS + CZ] !== numbers[before * NUMBERS + CZ]
    );
  }

  /** Which end of its last door the way turns at to reach the goal, or none: `onward`'s own question. */
  private lastTurn(): number {
    if (this.found === NONE) return NONE;
    const n = this.found * NUMBERS;
    const { numbers, goalX, goalZ } = this;
    const lx = numbers[n + LX] as number;
    const lz = numbers[n + LZ] as number;
    const rx = numbers[n + RX] as number;
    const rz = numbers[n + RZ] as number;
    const cx = numbers[n + CX] as number;
    const cz = numbers[n + CZ] as number;
    if (Math.abs(turn(cx, cz, lx, lz, rx, rz)) <= STRAIGHT) {
      const onto = (cx - lx) * (rx - lx) + (cz - lz) * (rz - lz);
      const whole = (rx - lx) * (rx - lx) + (rz - lz) * (rz - lz);
      return onto < 0 ? LEFT : onto > whole ? RIGHT : NONE;
    }
    if (turn(cx, cz, lx, lz, goalX, goalZ) < -STRAIGHT) return LEFT;
    return turn(cx, cz, rx, rz, goalX, goalZ) > STRAIGHT ? RIGHT : NONE;
  }

  /** The doors to a step, from the first. */
  private trace(step: number, out: Uint32Array): number {
    let count = 0;
    for (let at = step; at !== NONE; at = this.names[at * NAMES + BEFORE] as number) count += 1;
    if (count > out.length) return -1;
    let write = count;
    for (let at = step; at !== NONE; at = this.names[at * NAMES + BEFORE] as number)
      out[--write] = this.names[at * NAMES + DOOR] as number;
    return count;
  }

  private grow(): void {
    this.room *= 2;
    const { numbers, names, heap } = this;
    this.numbers = new Float64Array(this.room * NUMBERS);
    this.numbers.set(numbers);
    this.names = new Int32Array(this.room * NAMES);
    this.names.set(names);
    this.heap = new Int32Array(this.room);
    this.heap.set(heap);
  }
}

/** Take out of a line, in place, the points it does not turn at and those it is at twice, and return how many are left. */
function straightened(out: Float64Array, count: number): number {
  let kept = Math.min(1, count);
  for (let at = 1; at < count; at += 1) {
    const x = out[at * 2] as number;
    const z = out[at * 2 + 1] as number;
    const px = out[kept * 2 - 2] as number;
    const pz = out[kept * 2 - 1] as number;
    if (at < count - 1) {
      const nx = out[at * 2 + 2] as number;
      const nz = out[at * 2 + 3] as number;
      const isOnward = (x - px) * (nx - x) + (z - pz) * (nz - z) > 0;
      if ((x === px && z === pz) || (isOnward && turn(px, pz, x, z, nx, nz) === 0)) continue;
    }
    out[kept * 2] = x;
    out[kept * 2 + 1] = z;
    kept += 1;
  }
  return kept;
}

/**
 * A number for each end of each door, the same for two at one vertex where a polygon has both: whoever stands at one stands at the
 * other. **Not the vertex's own**, since two pieces of floor may touch at a point, which is no way from the one to the other, and a
 * corner reached on this side of it is not reached on that.
 *
 * **And none in open floor, where a tight line never turns**: there the polygons about a vertex are a ring, each in sight of it, and
 * a search that turned there would go round it. A ring is as many doors as polygons, which is counted and not measured: two
 * regions simplified apart lie a little over each other, and their angles say less than which of them has a door to which.
 */
function cornersOf(mesh: PolyMesh, portals: PortalGraph): Int32Array {
  const { ends, polyStart, polyPortals, sides, portalCount } = portals;
  const parent = Int32Array.from({ length: portalCount * 4 }, (_, at) => at);
  const root = (at: number): number => {
    let top = at;
    while (parent[top] !== top) top = parent[top] as number;
    return top;
  };
  const join = (a: number, b: number): void => {
    const [one, two] = [root(a), root(b)];
    parent[Math.max(one, two)] = Math.min(one, two);
  };
  for (let door = 0; door < portalCount; door += 1)
    for (let one = door * 4; one < door * 4 + 2; one += 1)
      for (let two = door * 4 + 2; two < door * 4 + 4; two += 1)
        if (ends[one] === ends[two]) join(one, two);
  /* An end of each vertex a polygon has a door at, once for each polygon. */
  const here: number[] = [];
  for (let poly = 0; poly < mesh.polyCount; poly += 1) {
    const first = new Map<number, number>();
    for (let at = polyStart[poly] as number; at < (polyStart[poly + 1] as number); at += 1) {
      const door = polyPortals[at] as number;
      const side = sides[door * 2] === poly ? 0 : 2;
      for (let end = door * 4 + side; end < door * 4 + side + 2; end += 1) {
        const held = first.get(ends[end] as number);
        if (held === undefined) {
          first.set(ends[end] as number, end);
          here.push(end);
        } else join(held, end);
      }
    }
  }
  /* Doors less polygons about each: one short is a row of them, with something solid between its first and its last. */
  const spare = new Int32Array(portalCount * 4);
  const count = (end: number, by: number): void => {
    spare[root(end)] = (spare[root(end)] as number) + by;
  };
  for (const end of here) count(end, -1);
  for (let door = 0; door < portalCount; door += 1)
    for (let end = door * 4; end < door * 4 + 2; end += 1) count(end, 1);
  return parent.map((_, at) => ((spare[root(at)] as number) < 0 ? root(at) : NONE));
}

/** A number for each polygon, the same for two that doors join. */
function partsOf(mesh: PolyMesh, { polyStart, polyPortals, sides }: PortalGraph): Int32Array {
  const parts = new Int32Array(mesh.polyCount).fill(NONE);
  const open: number[] = [];
  for (let first = 0; first < mesh.polyCount; first += 1) {
    if (parts[first] !== NONE) continue;
    parts[first] = first;
    open.push(first);
    for (let poly = open.pop(); poly !== undefined; poly = open.pop()) {
      for (let at = polyStart[poly] as number; at < (polyStart[poly + 1] as number); at += 1) {
        const door = polyPortals[at] as number;
        for (let side = 0; side < 2; side += 1) {
          const other = sides[door * 2 + side] as number;
          if (parts[other] !== NONE) continue;
          parts[other] = first;
          open.push(other);
        }
      }
    }
  }
  return parts;
}

/** A point where it is, or, where that is outside `poly`, the nearest of its border. */
function intoPoly(mesh: PolyMesh, poly: number, x: number, z: number, out: Float64Array): void {
  const count = polyVertexCount(mesh, poly);
  let right = false;
  let left = false;
  let nearest = Infinity;
  out[0] = x;
  out[1] = z;
  for (let at = 0; at < count; at += 1) {
    const a = mesh.polys[poly * mesh.maxVertsPerPoly + at] as number;
    const b = mesh.polys[poly * mesh.maxVertsPerPoly + ((at + 1) % count)] as number;
    const ax = mesh.vertices[a * 2] as number;
    const az = mesh.vertices[a * 2 + 1] as number;
    const bx = mesh.vertices[b * 2] as number;
    const bz = mesh.vertices[b * 2 + 1] as number;
    const side = turn(ax, az, bx, bz, x, z);
    if (side > 0) right = true;
    if (side < 0) left = true;
    const whole = (bx - ax) * (bx - ax) + (bz - az) * (bz - az);
    const share =
      whole === 0
        ? 0
        : Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / whole));
    const px = ax + share * (bx - ax);
    const pz = az + share * (bz - az);
    const distance = apart(x, z, px, pz);
    if (distance >= nearest) continue;
    nearest = distance;
    out[0] = px;
    out[1] = pz;
  }
  if (left && right) return;
  out[0] = x;
  out[1] = z;
}
