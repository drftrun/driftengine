/**
 * A thing with parts that move: a door on its hinge, a drawer in its rails, a lever, a lid with a handle on it, a tool with a place where it ends. What turns about what, how far, and where one takes hold of it are kept in the
 * model's own file, so a game asks for `door` at forty degrees and for where `handle` is then, and nobody writes the pivot of a hinge into code.
 *
 * It is said with properties on the file's objects, words anybody can write as custom properties in Blender or `extras` in a glTF, and the workshop's steps `hinge` and `spot` write the same:
 *
 *     hinge = "0 1 0"     it turns about this way of its own, about where its own origin is
 *     slide = "0 0 1"     or it goes along this one
 *     limits = "0 110"    from here to there, in degrees or in metres: none is a wheel
 *     rests = "0"         where it was when it was drawn
 *     spot = "handle"     a place with a name, and which way it looks: an object with no mesh
 *
 * What hangs under a part goes with it. **A mesh of a `.drft` is where it stands already**, so what a part gets is a matrix from where it stood to where it is: none at all while everything rests.
 *
 * What it gives up is a part that bends, which is a skeleton's, and one that swings by itself, which is a body's: `jointOf` says what to hang it by. Setting allocates nothing.
 */
import type { DrftNode } from '@driftengine/drft';

/** A part that turns or slides, and how far it may. */
export interface ThingJoint {
  readonly name: string;
  readonly node: number;
  readonly kind: 'hinge' | 'slide';
  /** In its own space, of length one. */
  readonly axis: readonly [number, number, number];
  /** Degrees of a hinge, metres of a slide. */
  readonly from: number;
  readonly to: number;
  readonly rests: number;
}

const THREE = /-?\d*\.?\d+(?:e[+-]?\d+)?/gi;
const numbersIn = (said: string | undefined): number[] => (said?.match(THREE) ?? []).map(Number);

/** The properties that say a joint, for whoever writes a file. */
export function jointProps({
  kind,
  axis,
  from,
  to,
  rests = 0,
}: {
  readonly kind: ThingJoint['kind'];
  readonly axis: readonly number[];
  readonly from?: number;
  readonly to?: number;
  readonly rests?: number;
}): Record<string, string> {
  const short = (n: number): string => String(Math.round(n * 1e6) / 1e6 + 0);
  return {
    [kind]: axis.map(short).join(' '),
    ...(from === undefined || to === undefined || !Number.isFinite(from) || !Number.isFinite(to)
      ? {}
      : { limits: `${short(from)} ${short(to)}` }),
    ...(rests === 0 ? {} : { rests: short(rests) }),
  };
}

/** The joints said in a file's objects, by the names of what moves. One that is said wrongly is left out and named. */
export function jointsOf(
  nodes: readonly DrftNode[],
  wrong: (line: string) => void = () => {},
): ThingJoint[] {
  return nodes.flatMap(({ props, name }, node): ThingJoint[] => {
    const kind =
      props?.['hinge'] !== undefined ? 'hinge' : props?.['slide'] !== undefined ? 'slide' : null;
    if (kind === null) return [];
    const way = numbersIn(props?.[kind]);
    const long = Math.hypot(...way);
    if (way.length !== 3 || !(long > 0)) {
      wrong(
        `"${name}" says ${kind} = "${props?.[kind]}", and that is three numbers, one way: "0 1 0"`,
      );
      return [];
    }
    const limits = numbersIn(props?.['limits']);
    const [from = -Infinity, to = Infinity] = limits.length === 2 ? limits : [];
    if (props?.['limits'] !== undefined && limits.length !== 2)
      wrong(`"${name}" says limits = "${props['limits']}", and those are two numbers: "0 110"`);
    return [
      {
        name,
        node,
        kind,
        axis: way.map((x) => x / long) as unknown as ThingJoint['axis'],
        from: Math.min(from, to),
        to: Math.max(from, to),
        rests: numbersIn(props?.['rests'])[0] ?? 0,
      },
    ];
  });
}

/** A model's objects with their hinges, slides and named places, moved by name. */
export class Thing {
  readonly joints: readonly ThingJoint[];
  /** The names of its places. */
  readonly spots: readonly string[];
  private readonly values: Float64Array;
  /** Each object in the model as it was drawn, how to come back from there, and as it is now. */
  private readonly rest: Float32Array[];
  private readonly back: Float32Array[];
  private readonly now: Float32Array[];
  private readonly moved: Float32Array[];
  private readonly nodeOf = new Map<number, number>();
  private readonly spotOf = new Map<string, number>();
  private readonly jointAt: Int32Array;
  /** Parents before their children. */
  private readonly order: readonly number[];
  private isOld = true;

  constructor(
    private readonly nodes: readonly DrftNode[],
    wrong?: (line: string) => void,
  ) {
    this.joints = jointsOf(nodes, wrong);
    this.values = Float64Array.from(this.joints, ({ rests }) => rests);
    this.jointAt = new Int32Array(nodes.length).fill(-1);
    this.joints.forEach(({ node }, i) => (this.jointAt[node] = i));
    const order: number[] = [];
    const seen = new Uint8Array(nodes.length);
    const visit = (n: number): void => {
      if (n < 0 || seen[n] === 1) return;
      seen[n] = 1;
      visit(nodes[n]?.parent ?? -1);
      order.push(n);
    };
    nodes.forEach((_, n) => visit(n));
    this.order = order;
    const fresh = (): Float32Array[] => nodes.map(() => new Float32Array(16));
    [this.rest, this.back, this.now, this.moved] = [fresh(), fresh(), fresh(), fresh()];
    this.lay();
    nodes.forEach(({ mesh, props, name }, n) => {
      (this.rest[n] as Float32Array).set(this.now[n] as Float32Array);
      invert(this.now[n] as Float32Array, this.back[n] as Float32Array);
      if (mesh >= 0) this.nodeOf.set(mesh, n);
      const spot = props?.['spot'];
      if (spot !== undefined) this.spotOf.set(spot === '' || spot === 'true' ? name : spot, n);
    });
    this.spots = [...this.spotOf.keys()];
    this.isOld = true;
  }

  private at(name: string): number {
    const i = this.joints.findIndex((one) => one.name === name);
    if (i < 0)
      throw new Error(
        `nothing called "${name}" moves here: there is ${this.joints.map((one) => one.name).join(', ') || 'nothing that does'}`,
      );
    return i;
  }
  /** Where a part is: degrees of a hinge, metres of a slide. */
  get(name: string): number {
    return this.values[this.at(name)] as number;
  }
  /** Move a part, as far as it goes. Answers where it then is. */
  set(name: string, value: number): number {
    const i = this.at(name);
    const { from, to } = this.joints[i] as ThingJoint;
    const is = Math.max(from, Math.min(to, value));
    if (this.values[i] !== is) {
      this.values[i] = is;
      this.isOld = true;
    }
    return is;
  }

  /** What takes a mesh of the file from where it was drawn to where it is now: for `drawMesh`, under the thing's own matrix. Sixteen numbers that stay the thing's and are written over. */
  matrixOf(mesh: number): Float32Array {
    this.lay();
    return this.moved[this.nodeOf.get(mesh) ?? -1] ?? IDENTITY;
  }
  /** Where a named place is now, in the model's space, and which way it looks. */
  spot(name: string): Float32Array {
    const node = this.spotOf.get(name);
    if (node === undefined)
      throw new Error(
        `there is no place "${name}" on it: there is ${this.spots.join(', ') || 'none'}`,
      );
    this.lay();
    return this.now[node] as Float32Array;
  }
  /** Where a joint is and which way it turns or goes, in the model's space as it was drawn: what a hinge between two bodies is made with. */
  jointOf(name: string): {
    readonly at: readonly [number, number, number];
    readonly axis: readonly [number, number, number];
    readonly from: number;
    readonly to: number;
  } {
    const { node, axis, from, to } = this.joints[this.at(name)] as ThingJoint;
    const m = this.rest[node] as Float32Array;
    const way = [0, 1, 2].map(
      (r) =>
        axis[0] * (m[r] as number) +
        axis[1] * (m[4 + r] as number) +
        axis[2] * (m[8 + r] as number),
    );
    const long = Math.hypot(...way) || 1;
    return {
      at: [m[12] as number, m[13] as number, m[14] as number],
      axis: way.map((x) => x / long) as unknown as ThingJoint['axis'],
      from,
      to,
    };
  }

  private lay(): void {
    if (!this.isOld) return;
    this.isOld = false;
    for (const n of this.order) {
      const node = this.nodes[n] as DrftNode;
      const own = this.now[n] as Float32Array;
      compose(node, own);
      const j = this.jointAt[n] as number;
      if (j >= 0)
        move(
          own,
          this.joints[j] as ThingJoint,
          (this.values[j] as number) - (this.joints[j] as ThingJoint).rests,
        );
      const parent = this.now[node.parent];
      if (parent !== undefined) multiply(parent, own, own);
      multiply(own, this.back[n] as Float32Array, this.moved[n] as Float32Array);
    }
  }
}

const IDENTITY = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
const hand = new Float32Array(16);
const turn = new Float32Array(16);

function compose(
  { translation, rotation: [x, y, z, w], scale }: DrftNode,
  out: Float32Array,
): void {
  out[0] = (1 - 2 * (y * y + z * z)) * scale[0];
  out[1] = 2 * (x * y + z * w) * scale[0];
  out[2] = 2 * (x * z - y * w) * scale[0];
  out[4] = 2 * (x * y - z * w) * scale[1];
  out[5] = (1 - 2 * (x * x + z * z)) * scale[1];
  out[6] = 2 * (y * z + x * w) * scale[1];
  out[8] = 2 * (x * z + y * w) * scale[2];
  out[9] = 2 * (y * z - x * w) * scale[2];
  out[10] = (1 - 2 * (x * x + y * y)) * scale[2];
  out[3] = out[7] = out[11] = 0;
  out[12] = translation[0];
  out[13] = translation[1];
  out[14] = translation[2];
  out[15] = 1;
}

/** `own` moved in its own space, by degrees about an axis or by metres along it: metres of the model's, whatever the object is scaled by. */
function move(own: Float32Array, { kind, axis: [x, y, z] }: ThingJoint, by: number): void {
  if (by === 0) return;
  turn.set(IDENTITY);
  if (kind === 'slide') {
    const long = Math.hypot(
      (own[0] as number) * x + (own[4] as number) * y + (own[8] as number) * z,
      (own[1] as number) * x + (own[5] as number) * y + (own[9] as number) * z,
      (own[2] as number) * x + (own[6] as number) * y + (own[10] as number) * z,
    );
    const far = long > 0 ? by / long : 0;
    turn[12] = x * far;
    turn[13] = y * far;
    turn[14] = z * far;
  } else {
    const a = (by * Math.PI) / 180;
    const [c, s] = [Math.cos(a), Math.sin(a)];
    const t = 1 - c;
    turn[0] = t * x * x + c;
    turn[1] = t * x * y + s * z;
    turn[2] = t * x * z - s * y;
    turn[4] = t * x * y - s * z;
    turn[5] = t * y * y + c;
    turn[6] = t * y * z + s * x;
    turn[8] = t * x * z + s * y;
    turn[9] = t * y * z - s * x;
    turn[10] = t * z * z + c;
  }
  multiply(own, turn, own);
}

/** `a * b`, column by column; `out` may be either. */
function multiply(a: Float32Array, b: Float32Array, out: Float32Array): void {
  for (let c = 0; c < 4; c += 1)
    for (let r = 0; r < 4; r += 1) {
      let sum = 0;
      for (let k = 0; k < 4; k += 1) sum += (a[k * 4 + r] as number) * (b[c * 4 + k] as number);
      hand[c * 4 + r] = sum;
    }
  out.set(hand);
}

/** The way back from an object's place: its nine numbers undone, then its three. */
function invert(m: Float32Array, out: Float32Array): void {
  const [a, b, c, d, e, f, g, h, i] = [m[0], m[4], m[8], m[1], m[5], m[9], m[2], m[6], m[10]] as [
    number,
    number,
    number,
    number,
    number,
    number,
    number,
    number,
    number,
  ];
  const whole = a * (e * i - f * h) - b * (d * i - f * g) + c * (d * h - e * g);
  const s = whole === 0 ? 0 : 1 / whole;
  const rows = [
    e * i - f * h,
    c * h - b * i,
    b * f - c * e,
    f * g - d * i,
    a * i - c * g,
    c * d - a * f,
    d * h - e * g,
    b * g - a * h,
    a * e - b * d,
  ].map((x) => x * s) as [number, number, number, number, number, number, number, number, number];
  const [x, y, z] = [m[12], m[13], m[14]] as [number, number, number];
  out.fill(0);
  for (let r = 0; r < 3; r += 1) {
    for (let k = 0; k < 3; k += 1) out[k * 4 + r] = rows[r * 3 + k] as number;
    out[12 + r] = -(
      (rows[r * 3] as number) * x +
      (rows[r * 3 + 1] as number) * y +
      (rows[r * 3 + 2] as number) * z
    );
  }
  out[15] = 1;
}
