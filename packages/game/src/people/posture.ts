/**
 * How somebody stands, as the angles one would say aloud: the arm forward and a little out, the elbow bent, the knees soft.
 *
 * **A posture is a row of numbers**, so a motion is a few rows and what is between two of them is their mean. Nobody sets
 * how high the hips are: the legs say. The shorter of the two stands on the ground and the other bends at the knee until
 * it does too, but for one that is `Up`. `air` is how much of that is let go, for
 * a jump, and `drop` is a height kept whatever the legs say, for somebody who lies on the ground.
 *
 * Degrees, the same for both sides: forward, out, and bent are never minus on the left because they are plus on the
 * right. Turns to a side are plus to the left.
 */
import type { Pose } from '@driftengine/animation';
import { overBy } from '@driftengine/animation';
import { ARM_OUT, JOINTS, LEG_OUT, PARENT, indexOf } from './rig.ts';
import type { JointName, Rig } from './rig.ts';
import { lowestSkin } from './support.ts';

const FIELDS = [
  /* The whole body: moved in metres of an ordinary person, and leant forward, turned left, tilted left. */
  'x',
  'y',
  'z',
  'lean',
  'turn',
  'tilt',
  'spineLean',
  'spineTurn',
  'spineTilt',
  'chestLean',
  'chestTurn',
  'chestTilt',
  'neckLean',
  'neckTurn',
  'neckTilt',
  'headLean',
  'headTurn',
  'headTilt',
  /* Arms: forward, out, rolled in, elbow, wrist bent in, hand rolled in, fist from 0 to 1, shoulder up and forward. */
  'lArm',
  'lArmOut',
  'lArmRoll',
  'lElbow',
  'lWrist',
  'lHand',
  'lFist',
  'lShrug',
  'lReach',
  'rArm',
  'rArmOut',
  'rArmRoll',
  'rElbow',
  'rWrist',
  'rHand',
  'rFist',
  'rShrug',
  'rReach',
  /* Legs: forward, out, toes out, knee, toes up, ball of the foot bent. */
  'lLeg',
  'lLegOut',
  'lLegRoll',
  'lKnee',
  'lAnkle',
  'lToe',
  'rLeg',
  'rLegOut',
  'rLegRoll',
  'rKnee',
  'rAnkle',
  'rToe',
  /* From 0 to 1, how far a leg is off the ground on purpose. Any other foot is put on it. */
  'lUp',
  'rUp',
  'air',
  'drop',
] as const;
export type Field = (typeof FIELDS)[number];
export type Posture = Readonly<Partial<Record<Field, number>>>;

export const CHANNELS = FIELDS.length;
const AT = Object.fromEntries(FIELDS.map((name, i) => [name, i])) as Readonly<
  Record<Field, number>
>;

export type Row = Float32Array;

/**
 * The legs go one way and the chest looks another, as of somebody who walks aside or back while they aim: `aside` to the
 * left and `up`, in degrees. An arm that points goes up with the eyes.
 */
export function aimRow(row: Row, aside: number, up: number): void {
  const add = (name: Field, by: number): void => {
    row[AT[name]] = (row[AT[name]] as number) + by;
  };
  add('turn', aside);
  add('spineTurn', -aside * 0.5);
  add('chestTurn', -aside * 0.5);
  add('spineLean', -up * 0.14);
  add('chestLean', -up * 0.18);
  add('headLean', -up * 0.42);
  add('rArm', up * 0.68);
}

/** A posture as a row, over another for what it does not say. */
export function rowOf(posture: Posture, over?: Row): Row {
  const row = new Float32Array(CHANNELS);
  if (over !== undefined) row.set(over);
  for (const [name, value] of Object.entries(posture)) row[AT[name as Field]] = value as number;
  return row;
}

/** Postures over a row that was already sampled: an arm that holds something, whatever the legs do. */
export function layOver(row: Row, postures: readonly Posture[]): void {
  for (const posture of postures)
    for (const name in posture) row[AT[name as Field]] = posture[name as Field] as number;
}

const WHOLE = [AT.lean, AT.turn, AT.tilt] as const;
/** How much of a posture is off the ground on purpose, 0 to 1. */
export const airOf = (row: Row): number => row[AT.air] as number;

/**
 * The same posture with its whole body's turns told from as near as they can be to another's: somebody who has spun right round
 * stands as they did, and what goes from one to the other would take them all the way round again.
 */
export function unspun(row: Row, to: Row): void {
  for (const i of WHOLE)
    row[i] = (row[i] as number) + 360 * Math.round(((to[i] as number) - (row[i] as number)) / 360);
}

const MIRROR = FIELDS.map((name) =>
  /^l[A-Z]/.test(name)
    ? AT[`r${name.slice(1)}` as Field]
    : /^r[A-Z]/.test(name)
      ? AT[`l${name.slice(1)}` as Field]
      : AT[name],
);
const FLIPPED = new Set<number>(
  (
    [
      'x',
      'turn',
      'tilt',
      'spineTurn',
      'spineTilt',
      'chestTurn',
      'chestTilt',
      'neckTurn',
      'neckTilt',
      'headTurn',
      'headTilt',
    ] as const
  ).map((name) => AT[name]),
);

/** The same with left for right. */
export function mirrored(row: Row, out: Row = new Float32Array(CHANNELS)): Row {
  for (let i = 0; i < CHANNELS; i += 1)
    out[i] = (row[MIRROR[i] as number] as number) * (FLIPPED.has(i) ? -1 : 1);
  return out;
}

export function mix(a: Row, b: Row, t: number, out: Row): Row {
  for (let i = 0; i < CHANNELS; i += 1)
    out[i] = (a[i] as number) + ((b[i] as number) - (a[i] as number)) * t;
  return out;
}

// ---------------------------------------------------------------- turns

type Q = [number, number, number, number];
const HALF = Math.PI / 360;

const about = (axis: 0 | 1 | 2, degrees: number): Q => {
  const q: Q = [0, 0, 0, Math.cos(degrees * HALF)];
  q[axis] = Math.sin(degrees * HALF);
  return q;
};
const times = (a: Q, b: Q): Q => [
  a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1],
  a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
  a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3],
  a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2],
];
const back = (q: Q): Q => [-q[0], -q[1], -q[2], q[3]];
const chain = (...all: Q[]): Q => all.reduce(times);
const bent = (lean: number, turn: number, tilt: number): Q =>
  chain(about(1, turn), about(0, lean), about(2, -tilt));

/** Where a point of a joint is once the body is posed, for finding the ground. */
export interface Placed {
  readonly pose: Pose;
  /** Each joint in the body's own space after posing, three numbers a joint. */
  readonly at: Float32Array;
  /** Each joint's turn from how it was built, four numbers a joint. */
  readonly turn: Float32Array;
}

/** A posture's places and turns, made once for a body and filled again each frame. */
export const createPlaced = (pose: Pose): Placed => ({
  pose,
  at: new Float32Array(JOINTS.length * 3),
  turn: new Float32Array(JOINTS.length * 4),
});

const moved = (
  q: ArrayLike<number>,
  i: number,
  x: number,
  y: number,
  z: number,
): [number, number, number] => {
  const [qx, qy, qz, qw] = [
    q[i] as number,
    q[i + 1] as number,
    q[i + 2] as number,
    q[i + 3] as number,
  ];
  const tx = 2 * (qy * z - qz * y);
  const ty = 2 * (qz * x - qx * z);
  const tz = 2 * (qx * y - qy * x);
  return [
    x + qw * tx + qy * tz - qz * ty,
    y + qw * ty + qz * tx - qx * tz,
    z + qw * tz + qx * ty - qy * tx,
  ];
};

/** How far before a sole is in the ground it begins to be brought up, in metres. */
const SOFTLY = 5e-4;
/** How far the ground has to stay from the middle of a hand, for a body as tall as one unit. */
const HANDS: readonly (readonly [JointName, number])[] = [
  ['leftHand', 0.03],
  ['rightHand', 0.03],
];
/** And from each other part that can touch it, where nobody knows what skin is there: somebody slight, seen from behind. */
const THICK: readonly (readonly [JointName, number])[] = [
  ['hips', 0.07],
  ['spine', 0.065],
  ['chest', 0.07],
  ['head', 0.05],
  ['leftLowerArm', 0.03],
  ['rightLowerArm', 0.03],
  ['leftLowerLeg', 0.05],
  ['rightLowerLeg', 0.05],
];

function lowestPart(parts: typeof THICK, { at }: Placed, unit: number): number {
  let low = Infinity;
  for (const [name, thick] of parts)
    low = Math.min(low, (at[indexOf(name) * 3 + 1] as number) - thick * unit);
  return low;
}

/** The lowest point of a foot: the back of the heel, the ball or the tip of the toes. */
function lowestOf(rig: Rig, { at, turn }: Placed, name: 'left' | 'right'): number {
  const foot = indexOf(`${name}Foot`);
  const toe = indexOf(`${name}Toe`);
  const { sole, heel, ball, tip } = rig.foot;
  return Math.min(
    (at[foot * 3 + 1] as number) + moved(turn, foot * 4, 0, -sole, -heel)[1],
    (at[foot * 3 + 1] as number) + moved(turn, foot * 4, 0, -sole, ball)[1],
    (at[toe * 3 + 1] as number) + moved(turn, toe * 4, 0, -sole * 0.28, tip)[1],
  );
}

type V = [number, number, number];
const less = (a: V, b: V): V => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a: V, b: V): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const sized = (a: V, by: number): V => [a[0] * by, a[1] * by, a[2] * by];
const plus = (a: V, b: V): V => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
/** The least turn that takes one way to another. */
function between(a: V, b: V): Q {
  const k = Math.sqrt(dot(a, a) * dot(b, b));
  const q: Q = [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
    k + dot(a, b),
  ];
  const length = Math.hypot(...q) || 1;
  return [q[0] / length, q[1] / length, q[2] / length, q[3] / length];
}

const crossed = (a: V, b: V): V => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const turnedBy = (q: Q, v: V): V => moved(q, 0, v[0], v[1], v[2]);
/** The turn about a line that takes one way across it to another, and leaves the line as it is. */
function aboutLine(line: V, from: V, to: V): Q {
  const long = Math.sqrt(dot(line, line)) || 1;
  const axis = sized(line, 1 / long);
  const a = less(from, sized(axis, dot(from, axis)));
  const b = less(to, sized(axis, dot(to, axis)));
  const half = Math.atan2(dot(crossed(a, b), axis), dot(a, b)) / 2;
  const s = Math.sin(half);
  return [axis[0] * s, axis[1] * s, axis[2] * s, Math.cos(half)];
}

/** Bring a foot up by so much with the hip where it is, the knee going further the way it bends already. */
function lift(rig: Rig, out: Placed, own: Q[], name: 'left' | 'right', by: number): void {
  const { at, turn } = out;
  const [hip, knee, foot, toe] = [
    `${name}UpperLeg`,
    `${name}LowerLeg`,
    `${name}Foot`,
    `${name}Toe`,
  ].map((one) => indexOf(one as JointName)) as [number, number, number, number];
  const p = (j: number): V => [
    at[j * 3] as number,
    at[j * 3 + 1] as number,
    at[j * 3 + 2] as number,
  ];
  const q = (j: number): Q => [
    turn[j * 4] as number,
    turn[j * 4 + 1] as number,
    turn[j * 4 + 2] as number,
    turn[j * 4 + 3] as number,
  ];
  const [h, k, f] = [p(hip), p(knee), p(foot)];
  const want: V = [f[0], f[1] + by, f[2]];
  const thigh = less(k, h);
  const shin = less(f, k);
  const [a, b] = [Math.sqrt(dot(thigh, thigh)), Math.sqrt(dot(shin, shin))];
  const line = less(want, h);
  const far = Math.max(Math.abs(a - b) + 1e-6, Math.min(a + b - 1e-6, Math.sqrt(dot(line, line))));
  const way = sized(line, 1 / (Math.sqrt(dot(line, line)) || 1));
  /*
   * Which way the knee points is what its hinge says, however little it is bent. Taken from where the knee is, it was the wrong way for a leg nearly straight: the line to the foot as it is brought up passes over the knee,
   * and the leg was folded backwards.
   */
  const hinge = moved(turn, hip * 4, 1, 0, 0);
  const ahead = crossed(way, hinge);
  const pole = sized(ahead, 1 / (Math.sqrt(dot(ahead, ahead)) || 1));
  const along = (a * a + far * far - b * b) / (2 * far);
  const aside = Math.sqrt(Math.max(0, a * a - along * along));
  const bentAt = plus(h, plus(sized(way, along), sized(pole, aside)));
  const end = plus(h, sized(way, far));
  /*
   * A knee is a hinge, so the thigh goes round with the plane the leg bends in and the shin only folds in it. Each given the least turn of its own they were wrung against each other: a leg that swept the ground had its knee
   * inside out by a right angle, and back in one picture.
   */
  const thighNow = less(bentAt, h);
  const least = between(thigh, thighNow);
  const hipBy = times(aboutLine(thighNow, turnedBy(least, hinge), crossed(pole, way)), least);
  const hipTurn = times(hipBy, q(hip));
  const kneeTurn = times(between(turnedBy(hipBy, shin), less(end, bentAt)), times(hipBy, q(knee)));
  const footTurn = q(foot);
  own[hip] = times(back(q(PARENT[hip] as number)), hipTurn);
  own[knee] = times(back(hipTurn), kneeTurn);
  own[foot] = times(back(kneeTurn), footTurn);
  turn.set(hipTurn, hip * 4);
  turn.set(kneeTurn, knee * 4);
  at.set(bentAt, knee * 3);
  at.set(end, foot * 3);
  at.set(plus(end, less(p(toe), f)), toe * 3);
}

/**
 * Pose a body by a row. Writes the joints' own turns and places into `out.pose`, for a `Skeleton`, and where each came
 * to be into `out.at` and `out.turn`, for whatever has to be held in a hand.
 */
/** Each joint's turn from how the body was built, as a posture says it. */
export function turnsOfRow(row: Row): Q[] {
  const v = (name: Field): number => row[AT[name]] as number;
  const own: Q[] = JOINTS.map(() => [0, 0, 0, 1]);
  const set = (name: JointName, q: Q): void => {
    own[indexOf(name)] = q;
  };
  set('hips', bent(v('lean'), v('turn'), v('tilt')));
  set('spine', bent(v('spineLean'), v('spineTurn'), v('spineTilt')));
  set('chest', bent(v('chestLean'), v('chestTurn'), v('chestTilt')));
  set('neck', bent(v('neckLean'), v('neckTurn'), v('neckTilt')));
  set('head', bent(v('headLean'), v('headTurn'), v('headTilt')));
  for (const [s, side, name] of [
    [1, 'l', 'left'],
    [-1, 'r', 'right'],
  ] as const) {
    const of = (what: string): number => v(`${side}${what}` as Field);
    set(`${name}Shoulder`, chain(about(1, -s * of('Reach')), about(2, s * of('Shrug'))));
    /* Built half raised: each turn is said from an arm that hangs, so the raising is taken off before and put back after. */
    const arm = about(2, s * ARM_OUT);
    const within = (q: Q): Q => chain(arm, q, back(arm));
    set(
      `${name}UpperArm`,
      chain(
        about(0, -of('Arm')),
        about(2, s * of('ArmOut')),
        about(1, -s * of('ArmRoll')),
        back(arm),
      ),
    );
    set(`${name}LowerArm`, within(about(0, -of('Elbow'))));
    set(`${name}Hand`, within(chain(about(1, -s * of('Hand')), about(2, -s * of('Wrist')))));
    set(`${name}Fingers`, within(about(2, -s * of('Fist') * 105)));
    const leg = about(2, s * LEG_OUT);
    const below = (q: Q): Q => chain(leg, q, back(leg));
    set(
      `${name}UpperLeg`,
      chain(
        about(0, -of('Leg')),
        about(2, s * of('LegOut')),
        about(1, s * of('LegRoll')),
        back(leg),
      ),
    );
    set(`${name}LowerLeg`, below(about(0, of('Knee'))));
    set(`${name}Foot`, chain(leg, about(0, -of('Ankle'))));
    set(`${name}Toe`, about(0, -of('Toe')));
  }

  return own;
}

/** How far a posture moves the root from where it rests, in metres of this body. */
export function rootOfRow(rig: Rig, row: Row): [number, number, number] {
  return [
    (row[AT.x] as number) * rig.unit,
    (row[AT.y] as number) * rig.unit,
    (row[AT.z] as number) * rig.unit,
  ];
}

export function applyRow(rig: Rig, row: Row, out: Placed): void {
  const v = (name: Field): number => row[AT[name]] as number;
  const own = turnsOfRow(row);
  const { unit } = rig;
  const place = (root: readonly [number, number, number]): void => placeJoints(rig, own, root, out);
  const [hx, hy, hz] = rig.at[0] as readonly [number, number, number];
  const root: [number, number, number] = [
    hx + v('x') * unit,
    hy + v('y') * unit,
    hz + v('z') * unit,
  ];
  place(root);
  const held = 1 - Math.max(0, Math.min(1, v('air')));
  if (held > 0) {
    const least = (['left', 'right'] as const).map((name) => lowestOf(rig, out, name));
    const low = Math.min(...least);
    const up = [v('lUp'), v('rUp')].map((one) => Math.max(0, Math.min(1, one)));
    const stood = Math.max(...least.map((y, i) => low + (y - low) * (1 - (up[i] as number))));
    root[1] += (v('drop') * unit - stood) * held;
    place(root);
    (['left', 'right'] as const).forEach((name, i) => {
      const under = v('drop') * unit - ((least[i] as number) + (v('drop') * unit - stood) * held);
      /* From half a millimetre before it is needed. A tenth of one that was let by came and went at once as they breathed, and a leg that is nearly straight makes two millimetres at the knee of that. */
      const by = overBy(under, SOFTLY) * held;
      if (by > 0) lift(rig, out, own, name, by);
    });
  }
  restOnGround(rig, own, root, out);
}

/** Each joint where its turns put it, from the root: `at` and `turn` of `out`. */
function placeJoints(
  rig: Rig,
  own: readonly Q[],
  root: readonly [number, number, number],
  out: Placed,
): void {
  const { at, turn } = out;
  for (let j = 0; j < JOINTS.length; j += 1) {
    const up = PARENT[j] as number;
    const q = own[j] as Q;
    if (up === -1) {
      turn.set(q, j * 4);
      at.set(root, j * 3);
      continue;
    }
    const here = rig.at[j] as readonly number[];
    const there = rig.at[up] as readonly number[];
    const [dx, dy, dz] = [
      (here[0] as number) - (there[0] as number),
      (here[1] as number) - (there[1] as number),
      (here[2] as number) - (there[2] as number),
    ];
    const [x, y, z] = moved(turn, up * 4, dx, dy, dz);
    at[j * 3] = (at[up * 3] as number) + x;
    at[j * 3 + 1] = (at[up * 3 + 1] as number) + y;
    at[j * 3 + 2] = (at[up * 3 + 2] as number) + z;
    turn.set(times([...turn.subarray(up * 4, up * 4 + 4)] as Q, q), j * 4);
  }
}

/** Nothing of them under the ground, and the pose that says it: whoever lies or falls rests on their back and not in it. */
function restOnGround(
  rig: Rig,
  own: readonly Q[],
  root: [number, number, number],
  out: Placed,
): void {
  const { unit, support } = rig;
  const { pose } = out;
  let under = Math.min(0, lowestPart(HANDS, out, unit));
  under =
    support === undefined
      ? Math.min(under, lowestPart(THICK, out, unit))
      : lowestSkin(support, out.at, out.turn, under);
  if (under < 0) {
    root[1] -= under;
    placeJoints(rig, own, root, out);
  }
  for (let j = 0; j < JOINTS.length; j += 1) {
    pose.rotation.set(own[j] as Q, j * 4);
    const up = PARENT[j] as number;
    const here = rig.at[j] as readonly number[];
    const there = up === -1 ? null : (rig.at[up] as readonly number[]);
    for (let k = 0; k < 3; k += 1)
      pose.translation[j * 3 + k] =
        there === null ? (root[k] as number) : (here[k] as number) - (there[k] as number);
  }
}

/**
 * A person posed by turns given for each joint, from how the body was built, and the root moved by metres from where it
 * rests: what an animation made by hand says, placed as a motion's posture is.
 */
export function applyTurns(
  rig: Rig,
  own: readonly Q[],
  move: readonly [number, number, number],
  out: Placed,
): void {
  const [hx, hy, hz] = rig.at[0] as readonly [number, number, number];
  const root: [number, number, number] = [hx + move[0], hy + move[1], hz + move[2]];
  placeJoints(rig, own, root, out);
  restOnGround(rig, own, root, out);
}
