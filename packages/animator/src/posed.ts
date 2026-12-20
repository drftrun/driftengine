/**
 * A body through poses: from where its hips, hands and feet are said to be to a turn for every joint on every frame.
 *
 * The trunk first, then the hands, which go along with the chest and only where one is held to a place of its own do not,
 * then the palms, and the legs last, under hips that are where they are going to be.
 */
import { bendArm } from './elbow.ts';
import { soften } from './evened.ts';
import { watch } from './gaze.ts';
import type { Movement } from './movement.ts';
import { placeFrame, placeOf, placesOf, setTurn, still, turnAt } from './movement.ts';
import type { PersonRig, Side } from './person.ts';
import { SIDES, laid, offsetOf, spanOf } from './person.ts';
import { handOf, reachLeg } from './reach.ts';
import type { FootTold, HandTold, Key, Told } from './pose.ts';
import { lineOf, timesOf } from './pose.ts';
import { through } from './evened.ts';
import type { Girth } from './shape.ts';
import type { Q, V } from './turns.ts';
import {
  DEG,
  RAD,
  about,
  across,
  back,
  between,
  clamp,
  cross,
  dot,
  joined,
  long,
  minus,
  plus,
  smooth,
  times,
  turned,
  unit,
  vec,
  wrapped,
} from './turns.ts';
import { toward } from './gaze.ts';

const UP: V = [0, 1, 0];
/** Turned to the left first, and then leant the way things go: ahead, and to the left. */
export const facing = (turn: number, lean: number, aside: number): Q =>
  joined(
    joined(about([1, 0, 0], lean * RAD), about([0, 0, 1], -aside * RAD)),
    about(UP, turn * RAD),
  );

/** How far a closed hand's fingers are round, in degrees. */
const CLOSED = 100;

export interface Posing {
  readonly rig: PersonRig;
  readonly keys: readonly Key[];
  readonly frames: number;
  /** What the body looks at, a place, and how much it does, 0 to 1. */
  readonly looks?: { readonly at: V; readonly much: number } | undefined;
  /** How much the hips go ahead of the hands: 1 is a blow, 0 is all at once. */
  readonly leads?: number;
}

/**
 * A foot is told twice, where it stands and where it is in the air, and a pose means one of them. Picking it up and putting
 * it down goes over from the one to the other, so both have to say the same place, or the foot goes by way of where some
 * other pose had it.
 */
function together(rig: PersonRig, told: Told): Told {
  const foot = told.foot.map((one, s): FootTold => {
    const side = SIDES[s] as Side;
    const toe = vec(rig.at, rig.part[`toe.${side}`] * 3);
    const ball = minus(vec(rig.at, rig.part[`foot.${side}`] * 3), toe);
    const sole = joined(about(UP, one.turn * RAD), about([1, 0, 0], one.heel * RAD));
    const up = plus(turned(sole, ball), [0, toe[1], 0]);
    return one.off < 0.5 ? { ...one, air: plus(one.at, up) } : { ...one, at: minus(one.air, up) };
  });
  return { ...told, foot: foot as Told['foot'] };
}

export function posed({ rig, keys: said, frames, looks, leads = 1 }: Posing): Movement {
  const keys = said.map(({ frame, told }) => ({ frame, told: together(rig, told) }));
  const { part } = rig;
  let m = still(rig, frames);
  const row = (read: (told: Told) => readonly number[], name = ''): Float64Array =>
    lineOf(keys, frames, read, name, leads);
  m.hips.set(row((one) => one.hips, 'hips'));
  const [pelvis, chest, head] = (['pelvis', 'chest', 'head'] as const).map((name) =>
    row((one) => one[name], name),
  ) as [Float64Array, Float64Array, Float64Array];
  const shares = new Map(rig.spine);
  for (let f = 0; f < frames; f += 1) {
    const [a, b, c] = [pelvis, chest, head].map((one) => facing(...vec(one, f * 3))) as [Q, Q, Q];
    rig.joints.forEach((_, j) => {
      const by = rig.carrier[j] as number;
      const share = shares.get(by);
      const q =
        share !== undefined
          ? between(a, b, share)
          : by === part.neck
            ? between(b, c, 0.5)
            : by === part.head
              ? c
              : by === part.hips || isLeg(rig, by)
                ? a
                : b;
      setTurn(m, f, j, q);
    });
  }
  const shoulders = {} as Record<Side, Float64Array>;
  SIDES.forEach((side, s) => {
    const { movement, shoulder } = hand(m, keys, side, s, rig.girth);
    m = movement;
    shoulders[side] = shoulder;
  });
  SIDES.forEach((side, s) =>
    palm(
      m,
      side,
      row((one) => [(one.hand[s] as HandTold).palm]),
      row((one) => [(one.hand[s] as HandTold).grip]),
      shoulders[side],
    ),
  );
  SIDES.forEach((side, s) => {
    m = leg(m, side, (read) => row((one) => read(one.foot[s] as FootTold)));
  });
  if (looks !== undefined && looks.much > 0)
    m = watch(m, () => looks.at, new Float64Array(frames).fill(looks.much), 0.4);
  return m;
}

const isLeg = (rig: PersonRig, j: number): boolean =>
  SIDES.some((s) =>
    (['thigh', 'shin', 'foot', 'toe'] as const).some((one) => rig.part[`${one}.${s}`] === j),
  );

/** The chest of a pose, its turn and its place: what the hands are carried by. */
function chestOf(rig: PersonRig, told: Told): readonly [Q, V] {
  const [a, b] = [facing(...told.pelvis), facing(...told.chest)];
  let at = told.hips;
  let by = a;
  for (const [j, share] of rig.spine) {
    at = plus(at, turned(by, offsetOf(rig, j)));
    by = between(a, b, share);
  }
  return [b, plus(at, turned(by, offsetOf(rig, rig.part.chest)))];
}

function hand(
  m: Movement,
  keys: readonly Key[],
  side: Side,
  s: number,
  girth: Girth,
): ReturnType<typeof bendArm> {
  const { rig, frames } = m;
  const { part } = rig;
  const out = side === 'L' ? 1 : -1;
  const [upper, collar, chest] = [part[`upperArm.${side}`], part[`clavicle.${side}`], part.chest];
  const rest = (j: number): V => vec(rig.at, j * 3);
  const home = minus(rest(upper), rest(chest));
  const chests = keys.map(({ told }) => chestOf(rig, told));
  const of = (told: Told): HandTold => told.hand[s] as HandTold;
  const first = of((keys[0] as Key).told);
  /* Where the hand and the elbow are as the chest of each pose has them, so that between two they go along with it. */
  const places = keys.map(({ told }, i): V => {
    const [turn, at] = chests[i] as readonly [Q, V];
    const one = of(told);
    const [x, y, z] = one.fromShoulder;
    return one.own > 0.5 ? plus(home, [x * out, y, z]) : turned(back(turn), minus(one.at, at));
  });
  const ways = keys.map(({ told }, i): V => {
    const one = of(told);
    const [x, y, z] = one.elbow;
    if (one.own > 0.5) return unit(turned(back((chests[i] as readonly [Q, V])[0]), [x, y, z]));
    /* An elbow nobody mentions goes with the chest, as it was when the movement began. */
    const same = one.elbow.every((n, k) => n === first.elbow[k]);
    return unit(turned(back((chests[same ? 0 : i] as readonly [Q, V])[0]), [x, y, z]));
  });
  const at = timesOf(keys, 0);
  const line = (rows: readonly V[]): ((f: number) => V) => {
    const [x, y, z] = [0, 1, 2].map((c) =>
      through(
        at,
        rows.map((one) => one[c] as number),
      ),
    ) as [(f: number) => number, (f: number) => number, (f: number) => number];
    return (f) => [x(f), y(f), z(f)];
  };
  const [carried, pole] = [line(places), line(ways)];
  const world = lineOf(keys, frames, (one) => of(one).at);
  const held = lineOf(keys, frames, (one) => [of(one).held]);
  const arm =
    spanOf(rig, `upperArm.${side}`, `forearm.${side}`) +
    spanOf(rig, `forearm.${side}`, `hand.${side}`);
  const wrist = new Float64Array(frames * 3);
  const poles = new Float64Array(frames * 3);
  const p = placesOf(m);
  const fromCollar = minus(rest(upper), rest(collar));
  for (let f = 0; f < frames; f += 1) {
    const turn = turnAt(m, f, chest);
    const goes = plus(placeOf(p, m, f, chest), turned(turn, carried(f)));
    const w = held[f] as number;
    const want = plus(times(goes, 1 - w), vec(world, f * 3), w);
    wrist.set(want, f * 3);
    poles.set(turned(turn, unit(pole(f))), f * 3);
    /* The shoulder goes out after a hand that reaches. */
    const to = minus(want, placeOf(p, m, f, upper));
    const far = clamp((long(to) / (arm * 0.958) - 0.72) / 0.3, 0, 1);
    const reach = joined(toward(unit(turned(turn, fromCollar)), unit(to), 20 * RAD), turn);
    setTurn(m, f, collar, between(turn, reach, far));
  }
  return bendArm(m, side, wrist, poles, held, girth);
}

/** A palm turned as it was said, as far as a forearm and a wrist go, and a hand closed as much as it was said. */
function palm(
  m: Movement,
  side: Side,
  told: Float64Array,
  grip: Float64Array,
  shoulder: Float64Array,
): void {
  const { rig, frames } = m;
  const { part } = rig;
  const s = side === 'L' ? 1 : -1;
  const p = placesOf(m);
  const [upper, fore, wrist, knuckle] = (['upperArm', 'forearm', 'hand', 'knuckle'] as const).map(
    (one) => part[`${one}.${side}`],
  ) as [number, number, number, number];
  const ways = Array.from({ length: frames }, (_, f) =>
    unit(minus(placeOf(p, m, f, wrist), placeOf(p, m, f, fore))),
  );
  let roll = Float64Array.from({ length: frames }, (_, f) => {
    const along = ways[f] as V;
    const arm = unit(minus(placeOf(p, m, f, fore), placeOf(p, m, f, upper)));
    const fold = unit(cross(unit(cross(arm, along)), along));
    /* Told from straight up. An arm that points up has no top, and is told from its elbow. */
    const top = across(UP, along);
    const flat = clamp((long(top) - 0.4) / 0.3, 0, 1);
    const up = unit(top);
    const turn = DEG * Math.atan2(dot(cross(fold, up), along), dot(fold, up)) * s;
    const own = shoulder[f] as number;
    const far = DEG * wrapped((turn - own) * RAD);
    return clamp((told[f] as number) - own + far * flat, -80, 80);
  });
  if (frames > 4) roll = soften(roll, 1.2) as Float64Array<ArrayBuffer>;
  const inHand = handOf(rig, side);
  const fingers = new Set(
    inHand.filter((j) => j === knuckle || (rig.carrier[j] as number) === knuckle),
  );
  /* The row of knuckles, which fingers close about, in the body as it was built: the thumb's side, with the palm inward. */
  const along = unit(minus(vec(rig.at, knuckle * 3), vec(rig.at, wrist * 3)));
  const row = unit(across([0, 0, 1], along));
  for (let f = 0; f < frames; f += 1) {
    const by = (share: number): Q => about(ways[f] as V, (roll[f] as number) * s * share * RAD);
    setTurn(m, f, fore, joined(by(0.5), turnAt(m, f, fore)));
    const close = about(row, -s * smooth(grip[f] as number) * CLOSED * RAD);
    for (const j of inHand) {
      const q = joined(by(1), turnAt(m, f, j));
      setTurn(m, f, j, fingers.has(j) ? joined(q, close) : q);
    }
  }
}

function leg(
  m: Movement,
  side: Side,
  row: (read: (told: FootTold) => readonly number[]) => Float64Array,
): Movement {
  const { rig, frames } = m;
  const { part } = rig;
  const [shin, foot, toe] = (['shin', 'foot', 'toe'] as const).map(
    (one) => part[`${one}.${side}`],
  ) as [number, number, number];
  const ball = minus(vec(rig.at, foot * 3), vec(rig.at, toe * 3));
  const floor = rig.at[toe * 3 + 1] as number;
  const [at, turn, heel, air, off, hang, knee] = [
    row((one) => one.at),
    row((one) => [one.turn]),
    row((one) => [one.heel]),
    row((one) => one.air),
    row((one) => [one.off]),
    row((one) => [one.hang]),
    row((one) => one.knee),
  ] as [
    Float64Array,
    Float64Array,
    Float64Array,
    Float64Array,
    Float64Array,
    Float64Array,
    Float64Array,
  ];
  const flat = (f: number): Q => about(UP, (turn[f] as number) * RAD);
  const sole = (f: number): Q => joined(flat(f), about([1, 0, 0], (heel[f] as number) * RAD));
  const out = reachLeg(
    m,
    side,
    (f) => {
      const stands = plus(plus(vec(at, f * 3), [0, floor, 0]), turned(sole(f), ball));
      const w = off[f] as number;
      return plus(times(stands, 1 - w), vec(air, f * 3), w);
    },
    (f) => vec(knee, f * 3),
  );
  const extra = handless(rig, toe);
  for (let f = 0; f < frames; f += 1) {
    const free = joined(turnAt(out, f, shin), about([1, 0, 0], (hang[f] as number) * RAD));
    const w = off[f] as number;
    setTurn(out, f, foot, between(sole(f), free, w));
    /* Toes stay on the floor under a lifted heel. */
    const q = between(flat(f), free, w);
    setTurn(out, f, toe, q);
    for (const j of extra) setTurn(out, f, j, q);
  }
  return out;
}
const handless = (rig: PersonRig, toe: number): number[] =>
  rig.joints.flatMap((_, j) => (j !== toe && rig.carrier[j] === toe ? [j] : []));

/** The share of a body's weight in each part, and how far along the part it sits. */
const WEIGHT = [
  ['head', 'neck', 0.5, 0.067],
  ['neck', 'hips', 0.45, 0.426],
  ...SIDES.flatMap((s) => [
    [`upperArm.${s}`, `forearm.${s}`, 0.57, 0.0255] as const,
    [`forearm.${s}`, `hand.${s}`, 0.6, 0.0194] as const,
    [`thigh.${s}`, `shin.${s}`, 0.36, 0.1478] as const,
    [`shin.${s}`, `foot.${s}`, 0.44, 0.0481] as const,
    [`foot.${s}`, `toe.${s}`, 0.4, 0.0129] as const,
  ]),
] as const;

/** Where the weight of a body is on a frame, from its joints' places. */
export function weightAt(rig: PersonRig, places: Float64Array, at = 0): V {
  let [sum, all]: [V, number] = [[0, 0, 0], 0];
  for (const [a, b, k, w] of WEIGHT) {
    const p = (name: typeof a | typeof b): V => vec(places, at + rig.part[name] * 3);
    sum = plus(plus(sum, p(a), w * (1 - k)), p(b), w * k);
    all += w;
  }
  return times(sum, 1 / all);
}

/**
 * The same pose with its hips moved until it can be stood in: its weight over the foot it stands on, or over the middle of the
 * two. A pose in the middle of a movement is allowed to fall; one that is held is not.
 */
export function balanced(rig: PersonRig, told: Told, on: 'left' | 'right' | 'both'): Told {
  let out = told;
  const places = new Float64Array(rig.joints.length * 3);
  for (let go = 0; go < 7; go += 1) {
    placeFrame(posed({ rig, keys: [{ frame: 0, told: out }], frames: 1, leads: 0 }), 0, places, 0);
    const foot = (s: Side): V =>
      times(
        plus(vec(places, rig.part[`foot.${s}`] * 3), vec(places, rig.part[`toe.${s}`] * 3)),
        0.5,
      );
    const want =
      on === 'left'
        ? foot('L')
        : on === 'right'
          ? foot('R')
          : times(plus(foot('L'), foot('R')), 0.5);
    const off = minus(weightAt(rig, places), want);
    if (Math.abs(off[0]) + Math.abs(off[2]) < 0.004) break;
    out = { ...out, hips: [out.hips[0] - off[0] * 1.25, out.hips[1], out.hips[2] - off[2] * 1.25] };
  }
  return out;
}
export { laid };
