import { describe, expect, it } from 'vitest';
import { checkMovement } from './check.ts';
import { rolledOf, solesKept } from './aside.ts';
import { armInside, armsCleared } from './clear.ts';
import { kneesOpened } from './knees.ts';
import { Crowd } from './crowd.ts';
import { embodied } from './embody.ts';
import { smoothEnds } from './ends.ts';
import { faceCleared } from './face.ts';
import { sharedLegs } from './legs.ts';
import { keysOf, livelier, makeMovement } from './make.ts';
import { copied, ownTurns, placeOf, placesOf, setTurn, still, turnAt } from './movement.ts';
import type { Movement } from './movement.ts';
import type { PersonPose } from './pose.ts';
import { mirroredPose } from './pose.ts';
import { legsCleared } from './passing.ts';
import { posed } from './posed.ts';
import { purposed } from './purpose.ts';
import type { Part, PersonRig } from './person.ts';
import { PARTS, personRig } from './person.ts';
import type { Recordings } from './recordings.ts';
import { RECORDED, openRecordings, readRecordings } from './recordings.ts';
import { movementClip } from './clip.ts';
import { sparseKeys } from './sparse.ts';
import type { Q, V } from './turns.ts';
import {
  about,
  apart as turnsApart,
  axisOf,
  back,
  between as halfway,
  joined,
  long,
  minus,
  onto,
  plus,
  RAD,
  turned,
  twistOf,
  unit,
} from './turns.ts';

// ---------------------------------------------------------------- two bodies, and people recorded doing something

const MIDDLE: readonly (readonly [string, string | null, V])[] = [
  ['hips', null, [0, 0.905, 0]],
  ['spine', 'hips', [0, 1.02, -0.01]],
  ['chest', 'spine', [0, 1.19, -0.018]],
  ['neck', 'chest', [0, 1.395, -0.026]],
  ['head', 'neck', [0, 1.5, 0.012]],
];
const SIDE: readonly (readonly [string, string, V])[] = [
  ['clavicle', 'chest', [0.022, 1.365, 0.02]],
  ['upperArm', 'clavicle', [0.183, 1.335, -0.018]],
  ['forearm', 'upperArm', [0.288, 1.105, -0.012]],
  ['hand', 'forearm', [0.378, 0.878, 0.055]],
  ['knuckle', 'hand', [0.41, 0.802, 0.111]],
  ['thigh', 'hips', [0.092, 0.865, 0.008]],
  ['shin', 'thigh', [0.138, 0.455, -0.006]],
  ['foot', 'shin', [0.172, 0.085, -0.062]],
  ['toe', 'foot', [0.213, 0.022, 0.06]],
];

/** Somebody so many times as large as a person of a metre and seventy, with legs so much longer beside the rest of them. */
function somebody(size = 1, legs = 1): PersonRig {
  const rows: [string, string | null, V][] = MIDDLE.map(([name, up, at]) => [name, up, at]);
  for (const [side, s] of [
    ['L', 1],
    ['R', -1],
  ] as const)
    for (const [name, up, [x, y, z]] of SIDE)
      rows.push([
        `${name}.${side}`,
        up === 'chest' || up === 'hips' ? up : `${up}.${side}`,
        [x * s, y, z],
      ]);
  const names = rows.map(([name]) => name);
  /* Longer from the ankle to the hip, and everything over the hips carried up by as much. */
  const high = (y: number): number =>
    y > 0.1 ? 0.085 + (Math.min(y, 0.865) - 0.085) * legs + Math.max(y - 0.865, 0) : y;
  return personRig({
    joints: rows.map(([name, up]) => ({ name, parent: up === null ? -1 : names.indexOf(up) })),
    at: rows.flatMap(([, , [x, y, z]]) => [x * size, high(y) * size, z * size]),
    part: Object.fromEntries(PARTS.map((one) => [one, names.indexOf(one)])) as Record<Part, number>,
  });
}

const packed = (q: Q): number => {
  const left = q.map(Math.abs).indexOf(Math.max(...q.map(Math.abs)));
  const sign = (q[left] as number) < 0 ? -1 : 1;
  let [bits, at] = [left * 2 ** 30, 0];
  q.forEach((x, c) => {
    if (c === left) return;
    bits += Math.round((x * sign * Math.SQRT2 * 0.5 + 0.5) * 1023) * 2 ** (10 * at);
    at += 1;
  });
  return bits;
};

/** Movements of sixty a second as a file of recordings at thirty, each a stretch of its own. */
function recorded(all: readonly Movement[]): ArrayBuffer {
  const frames = all.map((m) => Math.ceil(m.frames / 2));
  const n = frames.reduce((a, b) => a + b, 0);
  const hips = 20 + all.length * 4;
  const turns = hips + n * 6 + (n % 2) * 2;
  const out = new ArrayBuffer(turns + n * RECORDED.length * 4);
  const view = new DataView(out);
  [0x4c505044, 1, n, all.length, RECORDED.length, ...frames].forEach((x, i) =>
    view.setUint32(i * 4, x, true),
  );
  let at = 0;
  for (const m of all)
    for (let f = 0; f < m.frames; f += 2, at += 1) {
      const from = [m.hips[0], 0, m.hips[2]] as V;
      for (let c = 0; c < 3; c += 1)
        view.setInt16(
          hips + at * 6 + c * 2,
          Math.round(((m.hips[f * 3 + c] as number) - (from[c] as number)) * 4000),
          true,
        );
      RECORDED.forEach((name, k) => {
        const spine = name === 'spine1' || name === 'spine2';
        const j = spine ? (m.rig.spine[0] as readonly [number, number])[0] : m.rig.part[name];
        const axes = spine || name === 'neck' ? null : m.rig.axes[j];
        const q = turnAt(m, f, j);
        view.setUint32(turns + (k * n + at) * 4, packed(axes ? joined(q, axes) : q), true);
      });
    }
  return out;
}
const recordings = (all: readonly Movement[]): Recordings => readRecordings(recorded(all));

const bodies: readonly (readonly [string, PersonRig])[] = [
  ['somebody tall with long legs', somebody(1.12, 1.08)],
  ['a child', somebody(0.68, 0.9)],
];
const at = (m: Movement, f: number, part: Part): V => placeOf(placesOf(m), m, f, m.rig.part[part]);
const between = (m: Movement, f: number, a: Part, b: Part): number =>
  long(minus(at(m, f, a), at(m, f, b)));

const guard: PersonPose = {
  hips: [0, 0.83, 0],
  pelvis: [-35, 4, 0],
  chest: [-28, 12, 0],
  leftHand: { at: [0.05, 1.32, 0.42], elbow: [0.5, -1, 0], grip: 1 },
  rightHand: { at: [-0.06, 1.3, 0.2], elbow: [-0.55, -1, -0.1], grip: 1 },
  leftFoot: { at: [0.1, 0.27], turn: -8, heel: 4 },
  rightFoot: { at: [-0.13, -0.2], turn: -50, heel: 20, knee: [-0.75, 0, 0.7] },
};
const jab = [
  { at: 0, pose: guard },
  {
    at: 10,
    pose: {
      hips: [0.02, 0.82, 0.07],
      chest: [-60, 16, 0],
      leftHand: { at: [0.05, 1.42, 0.74], palm: 85, held: 1 },
    },
  },
  { at: 30, pose: { ...guard, leftHand: { ...guard.leftHand, held: 0 } } },
] as const;
const kick = [
  { at: 0, pose: guard },
  {
    at: 8,
    pose: { hips: [0, 0.86, 0], rightFoot: { air: [-0.1, 0.6, 0.2], knee: [-0.5, 0.4, 0.8] } },
  },
  {
    at: 16,
    pose: {
      hips: [0, 0.86, -0.08],
      pelvis: [80, -8, -14],
      chest: [50, -6, -10],
      leftFoot: { turn: 50 },
      rightFoot: { air: [0, 1.05, 0.82], knee: [0.6, 0.5, 0.6], hang: 20 },
    },
  },
  { at: 20, pose: {} },
  { at: 42, pose: guard },
] as const;

describe.each(bodies)('a movement of %s', (_, rig) => {
  it('KEEPS EVERY BONE AS LONG AS IT IS AND A STANDING FOOT WHERE IT STANDS', () => {
    const { movement: m } = makeMovement({ rig, poses: jab });
    const places = placesOf(m);
    const first = [at(m, 0, 'toe.L'), at(m, 0, 'toe.R')] as const;
    for (let f = 0; f < m.frames; f += 1) {
      rig.joints.forEach(({ parent }, j) => {
        if (parent < 0) return;
        const own = Math.hypot(
          ...[0, 1, 2].map(
            (c) => (rig.at[j * 3 + c] as number) - (rig.at[parent * 3 + c] as number),
          ),
        );
        expect(long(minus(placeOf(places, m, f, j), placeOf(places, m, f, parent)))).toBeCloseTo(
          own,
          6,
        );
      });
      expect(long(minus(at(m, f, 'toe.L'), first[0]))).toBeLessThan(0.006);
      expect(long(minus(at(m, f, 'toe.R'), first[1]))).toBeLessThan(0.006);
    }
  });

  it('puts a hand that is held where it was said, on the frame it was said, in this body’s own size', () => {
    const { movement: m } = makeMovement({
      rig,
      poses: jab,
      landing: { limb: 'hand', side: 'L', frame: 10 },
    });
    const k = rig.leg / 0.8;
    expect(long(minus(at(m, 10, 'hand.L'), [0.05 * k, 1.42 * k, 0.74 * k]))).toBeLessThan(0.06 * k);
  });

  it('LANDS A KICK ON A LEG THAT IS OUT, and has nothing to say against it', () => {
    const { movement: m, findings } = makeMovement({
      rig,
      poses: kick,
      landing: { limb: 'foot', side: 'R', frame: 16 },
    });
    const full = between(m, 0, 'thigh.R', 'shin.R') + between(m, 0, 'shin.R', 'foot.R');
    expect(
      Math.max(...[16, 17, 18].map((f) => between(m, f, 'thigh.R', 'foot.R'))),
    ).toBeGreaterThan(full * 0.97);
    expect(findings).toEqual([]);
  });

  it('picks a foot up and puts it down where it was said, and not by way of where it was before', () => {
    const k = rig.leg / 0.8;
    const foot = (up: boolean): PersonPose => ({
      rightFoot: up ? { air: [-0.1, 0.32, -0.4] } : { at: [-0.1, -0.34] },
    });
    const keys = keysOf(
      rig,
      [
        { at: 0, pose: foot(false) },
        { at: 12, pose: foot(true) },
        { at: 24, pose: foot(false) },
      ],
      false,
    );
    const m = posed({ rig, keys, frames: 25 });
    const z = at(m, 0, 'foot.R')[2];
    for (let f = 0; f < 25; f += 1)
      expect(Math.abs(at(m, f, 'foot.R')[2] - z)).toBeLessThan(0.07 * k);
  });

  it('bends its back all the way up, each joint of it as far as it is up', () => {
    const m = posed({
      rig,
      keys: keysOf(rig, [{ at: 0, pose: { pelvis: [0, 0, 0], chest: [0, 40, 0] } }], false),
      frames: 1,
    });
    const [j, share] = rig.spine[0] as readonly [number, number];
    expect(axisOf(turnAt(m, 0, j))[0]).toBeCloseTo(40 * RAD * share, 6);
    expect(share).toBeGreaterThan(0.2);
    expect(share).toBeLessThan(0.6);
  });

  it('opens a knee over several frames, where the poses would have it open in one', () => {
    const poses = [
      { at: 0, pose: guard },
      {
        at: 14,
        pose: {
          hips: [0, 0.86, -0.08],
          pelvis: [80, -8, -14],
          rightFoot: { air: [-0.05, 0.75, 0.25], knee: [0.6, 0.5, 0.6] },
        },
      },
      { at: 16, pose: { rightFoot: { air: [0, 1.05, 0.82], knee: [0.6, 0.5, 0.6], hang: 20 } } },
      { at: 40, pose: guard },
    ] as const;
    const opens = (m: Movement): number => {
      const bend = (f: number): number =>
        between(m, f, 'thigh.R', 'foot.R') /
        (between(m, f, 'thigh.R', 'shin.R') + between(m, f, 'shin.R', 'foot.R'));
      return Math.max(...[10, 11, 12, 13, 14, 15, 16].map((f) => bend(f + 1) - bend(f)));
    };
    const asked = posed({ rig, keys: keysOf(rig, poses, false), frames: 41 });
    const { movement: m } = makeMovement({
      rig,
      poses,
      landing: { limb: 'foot', side: 'R', frame: 16 },
    });
    expect(opens(m)).toBeLessThan(opens(asked) * 0.75);
  });

  it('a loop ends where it began, and goes on from there at the pace it had', () => {
    const { movement: m } = makeMovement({
      rig,
      loop: true,
      poses: [
        { at: 0, pose: { hips: [0.03, 0.86, 0] } },
        { at: 20, pose: { hips: [-0.03, 0.83, 0], chest: [10, 4, 0] } },
        { at: 40, pose: {} },
      ],
    });
    const last = m.frames - 1;
    expect(last).toBe(40);
    for (const part of ['head', 'hand.L', 'shin.R'] as const) {
      expect(long(minus(at(m, 0, part), at(m, last, part)))).toBeLessThan(0.004);
      const [into, out] = [
        minus(at(m, last, part), at(m, last - 1, part)),
        minus(at(m, 1, part), at(m, 0, part)),
      ];
      expect(long(minus(into, out))).toBeLessThan(0.004);
    }
  });
});

/** How deep the two legs are in each other at worst, measured here and not by the stage that keeps them apart: rods seven places long. */
function through(m: Movement): number {
  const k = m.rig.leg / 0.8;
  const [thigh, knee, shin, foot] = [0.076 * k, 0.066 * k, 0.06 * k, 0.05 * k];
  const bar = (a: V, b: V, ra: number, rb: number, from = 0): [V, number][] =>
    Array.from({ length: 7 }, (_, i) => {
      const t = from + ((1 - from) * i) / 6;
      return [plus(plus([0, 0, 0], a, 1 - t), b, t), ra * (1 - t) + rb * t];
    });
  let deep = -1;
  for (let f = 0; f < m.frames; f += 1) {
    const low = (s: 'L' | 'R'): [V, number][] => [
      ...bar(at(m, f, `shin.${s}`), at(m, f, `foot.${s}`), knee, shin, 0.25),
      ...bar(at(m, f, `foot.${s}`), at(m, f, `toe.${s}`), foot, foot * 0.8),
    ];
    const whole = (s: 'L' | 'R'): [V, number][] => [
      ...bar(at(m, f, `thigh.${s}`), at(m, f, `shin.${s}`), thigh, knee, 0.55),
      ...low(s),
    ];
    for (const [one, other] of [
      ['L', 'R'],
      ['R', 'L'],
    ] as const)
      for (const [a, ra] of low(one))
        for (const [b, rb] of whole(other)) deep = Math.max(deep, ra + rb - long(minus(a, b)));
  }
  return deep / k;
}
/** How far a knee is folded on a frame, in degrees, and at most. */
const foldAt = (m: Movement, side: 'L' | 'R', f: number): number => {
  const [a, b, c] = [
    between(m, f, `thigh.${side}`, `shin.${side}`),
    between(m, f, `shin.${side}`, `foot.${side}`),
    between(m, f, `thigh.${side}`, `foot.${side}`),
  ];
  return 180 - Math.acos((a * a + b * b - c * c) / (2 * a * b)) / RAD;
};
const folded = (m: Movement, side: 'L' | 'R'): number =>
  Math.max(...Array.from({ length: m.frames }, (_, f) => foldAt(m, side, f)));
const made = (rig: PersonRig, poses: Parameters<typeof keysOf>[1]): Movement => {
  const keys = keysOf(rig, poses, false);
  return posed({ rig, keys, frames: (keys[keys.length - 1] as { frame: number }).frame + 1 });
};

describe.each(bodies)('kept out of itself, %s', (_, rig) => {
  /* A foot carried from behind one side to ahead of the other, straight through the leg that stands between. */
  const crossing = [
    { at: 0, pose: { rightFoot: { at: [-0.06, -0.34] } } },
    { at: 10, pose: { rightFoot: { air: [0.1, 0.2, 0.04], knee: [0.1, 0, 1] } } },
    { at: 20, pose: { rightFoot: { at: [0, 0.44] } } },
    { at: 30, pose: {} },
  ] as const;

  it('ONE LEG GOES ROUND THE OTHER AND NOT THROUGH, and is where it was going when it has passed', () => {
    const asked = made(rig, crossing);
    expect(through(asked)).toBeGreaterThan(0.06);
    const { movement: m, findings } = makeMovement({ rig, poses: crossing });
    expect(through(m)).toBeLessThan(0.045);
    expect(long(minus(at(m, 30, 'toe.R'), at(asked, 30, 'toe.R')))).toBeLessThan(0.01);
    expect(findings).toEqual([]);
    /* Round one side for all of the passing: nothing about it jumps there and back. */
    for (let f = 2; f < m.frames; f += 1) {
      const way = (g: number): V => minus(at(m, g, 'foot.R'), at(m, g - 1, 'foot.R'));
      expect(long(minus(way(f), way(f - 1)))).toBeLessThan(0.09);
    }
  });

  it('BY THE SIDE IT CAME FROM AND GOES TO, where it was asked for so far across that the other side is nearer', () => {
    const wide = [
      { at: 0, pose: { rightFoot: { at: [-0.14, -0.34] } } },
      { at: 10, pose: { rightFoot: { air: [0.17, 0.2, 0.02], knee: [0.1, 0, 1] } } },
      { at: 20, pose: { rightFoot: { at: [-0.14, 0.42] } } },
      { at: 30, pose: {} },
    ] as const;
    const asked = made(rig, wide);
    expect(through(asked)).toBeGreaterThan(0.05);
    const m = legsCleared(asked);
    expect(through(m)).toBeLessThan(0.045);
    /* Whenever the two are beside each other the right one is to the right. */
    for (let f = 1; f < 20; f += 1) {
      const [foot, shin] = [at(m, f, 'foot.R'), at(m, f, 'shin.L')];
      if (Math.abs(foot[2] - shin[2]) < 0.08) expect(foot[0], `frame ${f}`).toBeLessThan(shin[0]);
    }
  });

  it('AND LOW DOWN, where it is a knee that is in the way and not a foot', () => {
    /* Out to the left ahead of them, and home under the leg they are down on. */
    const under = [
      { at: 0, pose: { hips: [0.05, 0.42, 0.05], pelvis: [60, 10, 0], leftFoot: { heel: 40 } } },
      { at: 4, pose: { rightFoot: { air: [0.34, 0.12, 0.76], knee: [0.2, 0.9, 0.5] } } },
      {
        at: 24,
        pose: {
          hips: [0.02, 0.52, 0.06],
          pelvis: [10, 14, 0],
          rightFoot: { air: [-0.16, 0.2, -0.12], knee: [-0.6, 0.2, 0.9] },
        },
      },
      { at: 34, pose: {} },
    ] as const;
    const asked = kneesOpened(made(rig, under));
    expect(through(asked)).toBeGreaterThan(0.06);
    const m = legsCleared(asked);
    expect(through(m)).toBeLessThan(0.045);
    /* And is not folded up for it farther than it was, or than a knee folds. */
    for (let f = 0; f < m.frames; f += 1)
      expect(foldAt(m, 'R', f)).toBeLessThan(Math.max(foldAt(asked, 'R', f), 122) + 1);
  });

  it('A KNEE FOLDS AS FAR AS A DRESSED ONE DOES and its thigh stays where it was sent', () => {
    const tucked = [
      { at: 0, pose: {} },
      { at: 12, pose: { rightFoot: { air: [-0.1, 0.78, 0.02], knee: [-0.1, 0.1, 1] } } },
      { at: 24, pose: {} },
    ] as const;
    const asked = made(rig, tucked);
    expect(folded(asked, 'R')).toBeGreaterThan(145);
    const { movement: m } = makeMovement({ rig, poses: tucked });
    expect(folded(m, 'R')).toBeLessThan(136);
    const opened = kneesOpened(asked);
    for (let f = 0; f < 25; f += 1) {
      expect(turnAt(opened, f, rig.part['thigh.R'])).toEqual(turnAt(asked, f, rig.part['thigh.R']));
      expect(long(minus(at(opened, f, 'shin.R'), at(asked, f, 'shin.R')))).toBeLessThan(1e-9);
    }
  });

  it('A FOREARM COMES OUT OF THE TRUNK, and one that was clear of it is left alone', () => {
    const still = made(rig, [
      { at: 0, pose: {} },
      { at: 24, pose: {} },
    ]);
    expect(armsCleared(still)).toBe(still);
    /* Folded in over the belly from a shoulder that never left the side. */
    const folded_ = copied(still);
    for (let f = 0; f < 25; f += 1) {
      const by = about([0, 0, 1], 100 * RAD * Math.sin((Math.PI * f) / 24));
      for (const part of ['forearm.R', 'hand.R', 'knuckle.R'] as const)
        setTurn(folded_, f, rig.part[part], joined(by, turnAt(folded_, f, rig.part[part])));
    }
    const deep = (m: Movement): number => Math.max(...armInside(m, 'R'));
    expect(deep(folded_)).toBeGreaterThan(0.04);
    expect(deep(armsCleared(folded_))).toBeLessThan(0.012);
  });

  it('and a hand that is bent into it is bent out again, from a wrist that stays where it is', () => {
    const k = rig.leg / 0.8;
    const low = { at: [-0.1, 1.06, 0.27], elbow: [-1, -0.2, 0] } as const;
    const bent = made(rig, [
      { at: 0, pose: { rightHand: low } },
      { at: 24, pose: {} },
    ]);
    const hand = (m: Movement, f: number): V => minus(at(m, f, 'knuckle.R'), at(m, f, 'hand.R'));
    for (let f = 0; f < 25; f += 1) {
      const [x, y, z] = hand(bent, f);
      /* From wherever it points to straight back into the belly, and half of the way there at either end. */
      const way = onto(unit([x, y, z]), unit([0.2, 0, -1]));
      const by = halfway([0, 0, 0, 1], way, Math.sin((Math.PI * f) / 24));
      for (const part of ['hand.R', 'knuckle.R'] as const)
        setTurn(bent, f, rig.part[part], joined(by, turnAt(bent, f, rig.part[part])));
    }
    const deep = (m: Movement): number => Math.max(...armInside(m, 'R'));
    expect(deep(bent)).toBeGreaterThan(0.03 * k);
    const out = armsCleared(bent);
    expect(deep(out)).toBeLessThan(0.02 * k);
    expect(long(minus(at(out, 12, 'hand.R'), at(bent, 12, 'hand.R')))).toBeLessThan(0.02 * k);
  });

  it('A STAMP LANDS WITH ITS SOLE LEVEL and stays so, where a kick goes out on a straight leg', () => {
    const stamp = [
      { at: 0, pose: guard },
      {
        at: 10,
        pose: {
          hips: [0, 0.84, 0.02],
          rightFoot: { air: [-0.06, 0.62, 0.3], knee: [-0.1, 0.5, 1], hang: 40 },
        },
      },
      {
        at: 16,
        pose: { hips: [0, 0.76, 0.1], rightFoot: { at: [-0.06, 0.46], turn: 0, heel: 24 } },
      },
      { at: 32, pose: {} },
      { at: 52, pose: guard },
    ] as const;
    const landing = { limb: 'foot', side: 'R', frame: 16, stamps: true } as const;
    const { movement: m, findings } = makeMovement({ rig, poses: stamp, landing });
    const own = minus(
      [0, 1, 2].map((c) => rig.at[rig.part['toe.R'] * 3 + c]) as V,
      [0, 1, 2].map((c) => rig.at[rig.part['foot.R'] * 3 + c]) as V,
    );
    for (let f = 16; f < 28; f += 1) {
      const way = minus(at(m, f, 'toe.R'), at(m, f, 'foot.R'));
      expect(Math.abs(Math.asin(way[1] / long(way)) - Math.asin(own[1] / long(own)))).toBeLessThan(
        4 * RAD,
      );
    }
    /* Down on a bent leg, which of a kick would be said. */
    expect(foldAt(m, 'R', 17)).toBeGreaterThan(30);
    const k = rig.leg / 0.8;
    expect(long(minus(at(m, 16, 'toe.R'), [-0.06 * k, 0.022 * k, 0.46 * k]))).toBeLessThan(
      0.03 * k,
    );
    expect(findings).toEqual([]);
  });
});

describe('what is done to somebody', () => {
  it('DOES NOT EASE OUT OF HOW THEY STOOD, and the feet of one who keeps them go over', () => {
    const rig = somebody();
    const poses = [
      { at: 0, pose: guard },
      { at: 24, pose: guard },
    ];
    const told = made(rig, poses);
    /* Somebody real who is thrown back from the first frame on, and whose feet stand elsewhere. */
    const real = copied(told);
    for (let f = 0; f < real.frames; f += 1) {
      for (let j = 0; j < rig.joints.length; j += 1)
        setTurn(real, f, j, joined(about([1, 0, 0], -20 * RAD), turnAt(told, f, j)));
      real.hips[f * 3 + 2] = (real.hips[f * 3 + 2] as number) - 0.06;
    }
    const head = (m: Movement, f: number): number =>
      long(minus(at(m, f, 'head'), at(told, f, 'head')));
    const foot = (m: Movement, f: number): number =>
      long(minus(at(m, f, 'foot.L'), at(told, f, 'foot.L')));
    const [eased, struck, thrown] = (['eased', 'struck', 'thrown'] as const).map((how) =>
      smoothEnds(real, told, false, how),
    ) as [Movement, Movement, Movement];
    for (const m of [eased, struck, thrown]) expect(head(m, 0)).toBeLessThan(1e-6);
    expect(head(eased, 1)).toBeLessThan(head(real, 1) * 0.2);
    for (const m of [struck, thrown]) expect(head(m, 1)).toBeCloseTo(head(real, 1), 6);
    expect(foot(struck, 1)).toBeLessThan(foot(real, 1) * 0.2);
    expect(foot(thrown, 1)).toBeCloseTo(foot(real, 1), 6);
  });

  it('and a movement that says so begins as somebody real was when it did', () => {
    const rig = somebody();
    /* Those who were recorded do something else, so what is theirs is told from what was posed. */
    const crowd = new Crowd(recordings([made(rig, kick)]), rig);
    const how = { rig, crowd, poses: jab, meant: { trunk: 0, hands: 0 } };
    const told = made(rig, jab);
    const off = (m: Movement): number => long(minus(at(m, 1, 'hand.R'), at(told, 1, 'hand.R')));
    const [eased, struck] = [false, true].map((one) =>
      off(makeMovement({ ...how, struck: one }).movement),
    ) as [number, number];
    expect(struck).toBeGreaterThan(0.02);
    expect(eased).toBeLessThan(struck * 0.4);
  });
});

describe('two movements that face nearly opposite ways', () => {
  /** How far the chest is turned round the hips, in degrees. */
  const wrung = (m: Movement, f: number): number =>
    Math.abs(
      twistOf(
        joined(back(turnAt(m, f, m.rig.part.hips)), turnAt(m, f, m.rig.part.chest)),
        [0, 1, 0],
      ),
    ) / RAD;
  /** Somebody standing with their hips turned so far and the chest so far, their feet with their hips. */
  const facing = (rig: PersonRig, hips: number, chest: number): Movement => {
    const m = still(rig, 24);
    const { part } = rig;
    const above = new Set([
      part.chest,
      ...rig.joints.flatMap((_, j) => (hangs(rig, j, part.chest) ? [j] : [])),
    ]);
    const spine = new Map(rig.spine);
    for (let f = 0; f < m.frames; f += 1)
      for (let j = 0; j < rig.joints.length; j += 1) {
        const share = above.has(j) ? 1 : (spine.get(j) ?? 0);
        setTurn(m, f, j, about([0, 1, 0], (hips + (chest - hips) * share) * RAD));
      }
    return m;
  };
  const hangs = (rig: PersonRig, j: number, from: number): boolean => {
    let up = rig.joints[j]?.parent ?? -1;
    while (up >= 0 && up !== from) up = rig.joints[up]?.parent ?? -1;
    return up === from;
  };

  it('GO OVER INTO EACH OTHER WITH THE CHEST ON ITS HIPS, and it is never wrung round them', () => {
    const rig = somebody();
    /* The short way for these hips is to the left and for this chest to the right. */
    const [from, to] = [facing(rig, 0, 0), facing(rig, 170, 195)];
    const m = smoothEnds(from, to);
    for (let f = 0; f < m.frames; f += 1) expect(wrung(m, f), `frame ${f}`).toBeLessThan(25.5);
    expect(wrung(m, 0)).toBeCloseTo(25, 6);
  });

  it('nor is a trunk that is partly as it was posed and partly as somebody real had it', () => {
    const rig = somebody();
    const m = purposed(facing(rig, 170, 195), facing(rig, 0, 0), undefined, { trunk: 0.5 });
    expect(wrung(m, 12)).toBeCloseTo(12.5, 3);
    /* And a collar bone is on that chest as it is in both of them, which is not turned at all. */
    const { part } = rig;
    for (const side of ['clavicle.L', 'clavicle.R'] as const)
      expect(turnsApart(turnAt(m, 12, part[side]), turnAt(m, 12, part.chest))).toBeLessThan(1e-6);
  });

  it('AND A FIST OPENS THE WAY IT CLOSED, however far the arm it is on has gone meanwhile', () => {
    const rig = somebody();
    const { part } = rig;
    /** A hand turned so far about x, and its fingers so much farther. */
    const hand = (over: number, closed: number): Movement => {
      const m = still(rig, 24);
      for (let f = 0; f < m.frames; f += 1) {
        setTurn(m, f, part['hand.L'], about([1, 0, 0], over * RAD));
        setTurn(m, f, part['knuckle.L'], about([1, 0, 0], (over + closed) * RAD));
      }
      return m;
    };
    /* In the body the fingers have 230 to go, and the short way for that is 130 back through the hand. */
    const m = smoothEnds(hand(0, 0), hand(80, 150));
    for (let f = 0; f < 8; f += 1) {
      const own = joined(back(turnAt(m, f, part['hand.L'])), turnAt(m, f, part['knuckle.L']));
      const closed = twistOf(own, [1, 0, 0]) / RAD;
      expect(closed, `frame ${f}`).toBeGreaterThan(-0.01);
      expect(closed, `frame ${f}`).toBeLessThan(150.01);
    }
  });

  it('and a sole that is flat in both is flat all the way', () => {
    const rig = somebody();
    const [from, to] = [facing(rig, 0, 0), facing(rig, 170, 195)];
    const m = smoothEnds(from, to);
    for (let f = 0; f < 8; f += 1)
      expect(turned(turnAt(m, f, rig.part['foot.L']), [0, 1, 0])[1]).toBeGreaterThan(0.999);
  });
});

describe('arms', () => {
  it('GO ROUND THE BODY AND NOT THROUGH IT, where a hand is asked to be inside it', () => {
    const rig = somebody();
    const { movement: m } = makeMovement({
      rig,
      poses: [{ at: 0, pose: { rightHand: { at: [0.02, 1.1, 0.02] } } }],
    });
    const [x, , z] = at(m, 0, 'hand.R');
    expect(Math.hypot(x / 0.19, z / 0.17)).toBeGreaterThan(1);
  });

  it('nor does a forearm go through it, where the hand is clear and the straight way to it is not', () => {
    const rig = somebody();
    /* The hand at the far side of the belly, and the elbow asked for behind the back. */
    const { movement: m } = makeMovement({
      rig,
      poses: [{ at: 0, pose: { rightHand: { at: [0.16, 1.08, 0.26], elbow: [1, 0, -0.6] } } }],
    });
    const [a, b] = [at(m, 0, 'forearm.R'), at(m, 0, 'hand.R')];
    for (const t of [0, 0.25, 0.5, 0.75, 1]) {
      const [x, , z] = [0, 1, 2].map(
        (c) => (a[c] as number) + ((b[c] as number) - (a[c] as number)) * t,
      ) as V;
      expect(Math.hypot(x / 0.19, z / (z > 0 ? 0.17 : 0.12))).toBeGreaterThan(1);
    }
  });

  it('never send an elbow from one side of the arm to the other in a frame', () => {
    const rig = somebody();
    const { movement: m } = makeMovement({
      rig,
      poses: [
        { at: 0, pose: {} },
        { at: 12, pose: { rightHand: { at: [-0.3, 1.7, 0.1], elbow: [-1, -0.2, 0] } } },
        { at: 24, pose: { rightHand: { at: [0.15, 1.2, 0.3], elbow: [-0.4, -1, 0] } } },
      ],
    });
    for (let f = 1; f < m.frames; f += 1)
      expect(long(minus(at(m, f, 'forearm.R'), at(m, f - 1, 'forearm.R')))).toBeLessThan(0.15);
  });
});

describe('a face', () => {
  it('COMES AWAY FROM ITS OWN SHOULDER, and one that was clear of it is left alone', () => {
    const rig = somebody();
    const still = posed({
      rig,
      keys: keysOf(
        rig,
        [
          { at: 0, pose: {} },
          { at: 20, pose: {} },
        ],
        false,
      ),
      frames: 21,
    });
    expect(faceCleared(still).turns).toEqual(still.turns);
    /* Looking a right angle over a raised shoulder with the chin down on it. */
    const down = copied(still);
    for (let f = 0; f < 21; f += 1)
      for (const part of ['head', 'neck'] as const) {
        const by = joined(about([0, 1, 0], 80 * RAD), about([1, 0, 0], 50 * RAD));
        setTurn(down, f, rig.part[part], joined(by, turnAt(down, f, rig.part[part])));
      }
    const chin = (m: Movement): number => {
      const head = turnAt(m, 10, rig.part.head);
      const p = at(m, 10, 'head');
      const spot = [0, -0.041, 0.092] as V;
      const [x, y, z, w] = head;
      const t: V = [
        2 * (y * spot[2] - z * spot[1]),
        2 * (z * spot[0] - x * spot[2]),
        2 * (x * spot[1] - y * spot[0]),
      ];
      const q: V = [
        p[0] + spot[0] + w * t[0] + y * t[2] - z * t[1],
        p[1] + spot[1] + w * t[1] + z * t[0] - x * t[2],
        p[2] + spot[2] + w * t[2] + x * t[1] - y * t[0],
      ];
      return long(minus(q, at(m, 10, 'upperArm.L')));
    };
    expect(chin(down)).toBeLessThan(0.09);
    /* As near as it may come, less the hair's breadth it stops looking at. */
    expect(chin(faceCleared(down))).toBeGreaterThan(0.094);
  });
});

describe('recorded people', () => {
  const rig = somebody();
  const make = (poses: Parameters<typeof keysOf>[1]): Movement => {
    const keys = keysOf(rig, poses, false);
    return posed({ rig, keys, frames: (keys[keys.length - 1] as { frame: number }).frame + 1 });
  };
  const [punch, reach, kicked] = [
    make(jab),
    make([
      { at: 0, pose: {} },
      {
        at: 30,
        pose: {
          hips: [0, 0.6, 0.1],
          chest: [0, 50, 0],
          leftHand: { at: [0.1, 0.3, 0.5] },
          rightHand: { at: [-0.1, 0.3, 0.5] },
        },
      },
      { at: 60, pose: {} },
    ]),
    make(kick),
  ] as const;
  const crowd = new Crowd(recordings([reach, punch, kicked]), rig);
  const apart = (a: Movement, b: Movement): number => {
    const [p, q] = [placesOf(a), placesOf(b)];
    return Math.max(...p.map((x, i) => Math.abs(x - (q[i] as number))));
  };

  it('WHO DID JUST WHAT IS ASKED FOR IS THE ONE WHO IS FOLLOWED, on their own body and on another', () => {
    expect(apart(embodied(punch, crowd), punch)).toBeLessThan(0.05);
    expect(apart(embodied(reach, crowd), reach)).toBeLessThan(0.05);
    /* And not whoever stands in the same stance. */
    expect(apart(embodied(punch, new Crowd(recordings([reach]), rig)), punch)).toBeGreaterThan(0.2);
    const tall = somebody(1.15);
    const keys = keysOf(tall, jab, false);
    const asked = posed({ rig: tall, keys, frames: 31 });
    expect(apart(embodied(asked, new Crowd(crowd.recordings, tall)), asked)).toBeLessThan(0.09);
  });

  it('and their mirror image, who was never recorded, is found as well', () => {
    const keys = keysOf(rig, jab, false).map(({ frame, told }) => ({
      frame,
      told: mirroredPose(told),
    }));
    const other = posed({ rig, keys, frames: 31 });
    expect(apart(embodied(other, crowd), other)).toBeLessThan(0.05);
  });

  it('whichever way it faces', () => {
    const round = copied(punch);
    const by = about([0, 1, 0], 2);
    for (let f = 0; f < round.frames; f += 1)
      for (let j = 0; j < rig.joints.length; j += 1)
        setTurn(round, f, j, joined(by, turnAt(punch, f, j)));
    expect(apart(embodied(round, crowd), round)).toBeLessThan(0.05);
  });

  it('a file of them is read packed or not', async () => {
    const whole = recorded([punch]);
    const packed = await new Response(
      new Blob([whole]).stream().pipeThrough(new CompressionStream('gzip')),
    ).arrayBuffer();
    expect(packed.byteLength).toBeLessThan(whole.byteLength);
    for (const one of [whole, packed])
      expect((await openRecordings(one)).turns).toEqual(readRecordings(whole).turns);
  });

  it('a file that is something else, or stops short, is refused', () => {
    const whole = recorded([punch]);
    expect(() => readRecordings(new ArrayBuffer(64))).toThrow('not a file of recorded people');
    expect(() => readRecordings(whole.slice(0, whole.byteLength - 4))).toThrow('stops short');
  });
});

describe('what a body cannot do is said', () => {
  const rig = somebody();
  const stood = (): Movement =>
    posed({
      rig,
      keys: keysOf(
        rig,
        [
          { at: 0, pose: {} },
          { at: 20, pose: {} },
        ],
        false,
      ),
      frames: 21,
    });
  const wrongs = (m: Movement, more = {}): string[] => [
    ...new Set(checkMovement(m, more).map((one) => `${one.wrong} ${one.part}`)),
  ];

  const turnedBy = (m: Movement, f: number, parts: readonly Part[], axis: V, by: number): void => {
    for (const one of parts)
      setTurn(m, f, rig.part[one], joined(about(axis, by * RAD), turnAt(m, f, rig.part[one])));
  };

  it('standing is nothing to say anything about', () => expect(wrongs(stood())).toEqual([]));

  it('A FOOT UNDER THE FLOOR, ONE THAT SLIDES, A LEG BACK TO FRONT AND A HAND THAT JUMPS', () => {
    const low = stood();
    for (let f = 0; f < 21; f += 1) low.hips[f * 3 + 1] = (low.hips[f * 3 + 1] as number) - 0.05;
    expect(wrongs(low)).toEqual(['under-the-floor left foot', 'under-the-floor right foot']);
    const slid = stood();
    for (let f = 10; f < 21; f += 1) slid.hips[f * 3] = (slid.hips[f * 3] as number) + 0.1;
    expect(wrongs(slid)).toEqual(['slides left foot', 'slides right foot']);
    expect(wrongs(slid, { falls: true })).toEqual([]);
    const turned = stood();
    for (const part of ['thigh.L', 'shin.L', 'foot.L', 'toe.L'] as const)
      setTurn(
        turned,
        5,
        rig.part[part],
        joined(about([0, 1, 0], 110 * RAD), turnAt(turned, 5, rig.part[part])),
      );
    expect(wrongs(turned)).toContain('back-to-front left leg');
    const jumped = stood();
    for (const part of ['upperArm.R', 'forearm.R', 'hand.R'] as const)
      setTurn(
        jumped,
        8,
        rig.part[part],
        joined(about([1, 0, 0], -120 * RAD), turnAt(jumped, 8, rig.part[part])),
      );
    expect(wrongs(jumped)).toEqual(['jumps right hand', 'jumps right forearm']);
  });

  it('LEGS THROUGH EACH OTHER, A KNEE FOLDED TOO FAR, AN ARM IN THE TRUNK AND A FALL THAT TAKES ITS TIME', () => {
    const crossed = stood();
    turnedBy(crossed, 5, ['thigh.L', 'shin.L', 'foot.L', 'toe.L'], [0, 0, 1], -14);
    expect(wrongs(crossed)).toContain('through legs');
    const sat = stood();
    turnedBy(sat, 5, ['shin.R', 'foot.R', 'toe.R'], [1, 0, 0], 150);
    expect(wrongs(sat)).toContain('folded right leg');
    const in_ = stood();
    turnedBy(in_, 5, ['forearm.R', 'hand.R', 'knuckle.R'], [0, 0, 1], 100);
    expect(wrongs(in_)).toContain('through right arm');
    expect(wrongs(stood(), { falls: true })).toEqual([]);
    expect(wrongs(stood(), { falls: true, struck: true })).toEqual(['late head']);
  });
});

describe('joints that go only where joints go', () => {
  const rig = somebody();
  const LEFT = ['thigh.L', 'shin.L', 'foot.L', 'toe.L'] as const;
  /** The left leg, or the end of one, turned by `by` on every frame, in a body standing as it was built. */
  const turnedBy = (parts: readonly Part[], by: (f: number) => Q, frames = 12): Movement => {
    const m = still(rig, frames);
    for (let f = 0; f < frames; f += 1)
      for (const one of parts)
        setTurn(m, f, rig.part[one], joined(by(f), turnAt(m, f, rig.part[one])));
    return m;
  };
  const said = (m: Movement): string[] => [
    ...new Set(checkMovement(m, { falls: true }).map((one) => `${one.wrong} ${one.part}`)),
  ];
  const way = (a: Part, b: Part): V =>
    unit(minus(at(still(rig, 1), 0, b), at(still(rig, 1), 0, a)));

  it('A LEG THAT HAS GONE RIGHT ROUND IS HELD AS IT WAS BEFORE IT DID, and not turned by a turn too many', () => {
    /* Ten degrees round itself is nothing to put right, on either side of a whole turn that nobody can see afterwards. */
    const own = about(way('thigh.L', 'shin.L'), 10 * RAD);
    const round = (f: number): number => 2 * Math.PI * Math.min(1, Math.max(0, (f - 15) / 20));
    const m = turnedBy(LEFT, (f) => joined(about([1, 0, 0], round(f)), own), 80);
    const out = sharedLegs(m);
    for (const f of [0, 5, 10, 40, 60, 79])
      for (const one of LEFT)
        expect(
          turnsApart(turnAt(out, f, rig.part[one]), turnAt(m, f, rig.part[one])) / RAD,
          `${one} at ${f}`,
        ).toBeLessThan(0.1);
  });

  it('AND ONE THAT GOES ROUND IN A SWEEP is as it was before it, and never back to front on its way', () => {
    /* The right hip of a crouched sweep, in degrees round its own thigh: from 15 on it is a whole turn farther than it looks. */
    const went = [
      35, 33, 29, 23, 18, 14, 10, 8, 7, 7, 6, 6, 14, 37, 91, 190, 251, 275, 288, 298, 309, 322, 337,
      333, 334, 339, 346, 352, 355, 354, 347, 333, 319, 310, 307, 313, 327, 343, 355, 363, 367, 369,
      370, 371, 372, 373, 375, 376, 376, 377,
    ];
    const axis = way('thigh.L', 'shin.L');
    const round = (m: Movement, f: number): number =>
      twistOf(turnAt(m, f, rig.part['thigh.L']), axis) / RAD;
    /* Low down on both legs, and the left one's ankle stays where it is: the knee goes round it, and the foot with the knee. */
    const spun = (f: number): Q => about(axis, (went[f] as number) * RAD);
    const m = turnedBy(['foot.L', 'toe.L'], spun, went.length);
    for (let f = 0; f < went.length; f += 1)
      for (const [side, by] of [
        ['L', spun(f)],
        ['R', [0, 0, 0, 1]],
      ] as const) {
        setTurn(m, f, rig.part[`thigh.${side}`], joined(by as Q, about([1, 0, 0], -70 * RAD)));
        setTurn(m, f, rig.part[`shin.${side}`], joined(by as Q, about([1, 0, 0], 70 * RAD)));
      }
    /* Down on their feet, where a sole is kept flat whatever its shin does. */
    const high = at(m, 0, 'toe.L')[1] - at(still(rig, 1), 0, 'toe.L')[1];
    for (let f = 0; f < went.length; f += 1) m.hips[f * 3 + 1] = (rig.at[1] as number) - high;
    const out = sharedLegs(m);
    for (let f = 0; f < 11; f += 1)
      for (const one of LEFT)
        expect(
          turnsApart(turnAt(out, f, rig.part[one]), turnAt(m, f, rig.part[one])) / RAD,
          `${one} at ${f}`,
        ).toBeLessThan(1);
    for (let f = 0; f < went.length; f += 1) {
      expect(Math.abs(round(out, f)), `at ${f}`).toBeLessThan(60);
      if (f > 0) expect(Math.abs(round(out, f) - round(out, f - 1)), `into ${f}`).toBeLessThan(30);
    }
    /* And its foot comes back with it, which was on it as it should be. What else a leg thrown round does is not asked here. */
    const wrong = livelier(m, {}).findings.map((one) => `${one.wrong} ${one.part}`);
    expect(wrong).not.toContain('rolled left foot');
  });

  it('A KNEE BENT THE WRONG WAY IS SAID, and one that is a little past straight is not', () => {
    const shin = LEFT.slice(1);
    expect(said(turnedBy(shin, () => about([1, 0, 0], -50 * RAD)))).toEqual(['reversed left leg']);
    expect(said(turnedBy(shin, () => about([1, 0, 0], -20 * RAD)))).toEqual([]);
    expect(said(turnedBy(shin, () => about([1, 0, 0], 50 * RAD)))).toEqual([]);
    /* Whichever way they face, and whatever the thigh does. */
    const away = joined(about([0, 1, 0], 2), about([1, 0, 0], -70 * RAD));
    const m = turnedBy(shin, () => about([1, 0, 0], -50 * RAD));
    for (let f = 0; f < m.frames; f += 1)
      rig.joints.forEach((_, j) => setTurn(m, f, j, joined(away, turnAt(m, f, j))));
    expect(said(m)).toContain('reversed left leg');
  });

  it('A SOLE ROLLED TO A SIDE IS SAID, either way and right over, and one that is pointed or turned out is not', () => {
    const foot = ['foot.L', 'toe.L'] as const;
    const ahead = unit([way('foot.L', 'toe.L')[0], 0, way('foot.L', 'toe.L')[2]]);
    for (const by of [90, -90, 180])
      expect(said(turnedBy(foot, () => about(ahead, by * RAD))), `${by}`).toContain(
        'rolled left foot',
      );
    expect(said(turnedBy(foot, () => about(ahead, 30 * RAD)))).toEqual([]);
    const side: V = [ahead[2], 0, -ahead[0]];
    const pointed = joined(about([0, 1, 0], 30 * RAD), about(side, 50 * RAD));
    expect(said(turnedBy(foot, () => pointed)).filter((one) => one.includes('rolled'))).toEqual([]);
  });

  it('A HAND BENT ASIDE AT ITS WRIST IS SAID, and one bent back, or turned over with its palm, is not', () => {
    const hand = ['hand.L', 'knuckle.L'] as const;
    const along = way('hand.L', 'knuckle.L');
    /* The way a hand is wide, which with an arm that hangs is ahead, and the way out of its palm. */
    const wide = unit(minus([0, 0, 1], plus([0, 0, 0], along, along[2])));
    const palm: V = [
      along[1] * wide[2] - along[2] * wide[1],
      along[2] * wide[0] - along[0] * wide[2],
      along[0] * wide[1] - along[1] * wide[0],
    ];
    for (const by of [85, -85])
      expect(said(turnedBy(hand, () => about(palm, by * RAD))), `${by}`).toEqual([
        'sideways left hand',
      ]);
    for (const by of [70, -70])
      expect(said(turnedBy(hand, () => about(wide, by * RAD))), `${by}`).toEqual([]);
    /* Which way is aside goes round with the palm: the forearm alone does not know it. */
    const over = about(way('forearm.L', 'hand.L'), 85 * RAD);
    expect(said(turnedBy(hand, () => joined(over, about(wide, 70 * RAD))))).toEqual([]);
    expect(said(turnedBy(hand, () => joined(over, about(palm, 85 * RAD))))).toEqual([
      'sideways left hand',
    ]);
  });

  it('A FOOT UNDER A SHIN THAT LIES DOWN GOES OVER WITH IT, and neither its ankle nor its ball moves for it', () => {
    /* Both of them lean, and the left foot stays flat under a shin that is nearly on the floor. */
    const lean = (f: number): Q => about([0, 0, 1], -85 * RAD * Math.sin((Math.PI * f) / 40));
    const m = turnedBy(LEFT.slice(0, 2), lean, 41);
    expect(Math.max(...rolledOf(m, 'L').map(Math.abs))).toBeGreaterThan(80);
    const out = solesKept(m);
    expect(Math.max(...rolledOf(out, 'L').map(Math.abs))).toBeLessThan(40);
    for (let f = 0; f < 41; f += 1) {
      for (const one of ['foot.L', 'toe.L', 'foot.R', 'toe.R'] as const)
        expect(long(minus(at(out, f, one), at(m, f, one)))).toBeLessThan(1e-9);
      expect(
        turnsApart(turnAt(out, f, rig.part['toe.L']), turnAt(out, f, rig.part['foot.L'])),
      ).toBeLessThan(1e-6);
      if (f > 0)
        expect(
          turnsApart(turnAt(out, f, rig.part['foot.L']), turnAt(out, f - 1, rig.part['foot.L'])) /
            RAD,
        ).toBeLessThan(12);
    }
    const fine = turnedBy(LEFT.slice(0, 2), () => about([0, 0, 1], -20 * RAD));
    expect(solesKept(fine)).toBe(fine);
  });

  it.each(bodies)('and a sweep, low on one leg, of %s is made with its feet on', (_, body) => {
    const low = {
      hips: [0.02, 0.34, 0],
      pelvis: [60, 20, 0],
      leftFoot: { at: [0.05, 0.1], turn: 0, heel: 40, knee: [1, 0, 0.1] },
      rightFoot: { air: [-0.1, 0.1, 0.8], knee: [0, 1, 0.2] },
    } as const;
    const { findings } = makeMovement({
      rig: body,
      poses: [
        { at: 0, pose: guard },
        { at: 16, pose: low },
        { at: 26, pose: {} },
        { at: 50, pose: guard },
      ],
      landing: { limb: 'foot', side: 'R', frame: 16 },
    });
    expect(findings.filter((one) => one.wrong === 'rolled')).toEqual([]);
  });
});

describe('what is asked wrongly is refused', () => {
  const rig = somebody();
  it('names what is missing or out of order', () => {
    const part = { ...rig.part, 'toe.R': 99 };
    expect(() => personRig({ joints: rig.joints, at: rig.at, part })).toThrow(
      'no joint is the toe.R',
    );
    expect(() => makeMovement({ rig, poses: [] })).toThrow('no pose');
    expect(() =>
      makeMovement({
        rig,
        poses: [
          { at: 3, pose: {} },
          { at: 3, pose: {} },
        ],
      }),
    ).toThrow('two poses are at frame 3');
    expect(() =>
      makeMovement({ rig, poses: jab, landing: { limb: 'hand', side: 'L', frame: 31 } }),
    ).toThrow('lands at frame 31 of 31');
  });
});

describe('as few keys', () => {
  it('SAYS THE SAME MOVEMENT WITH A FRACTION OF ITS FRAMES, every joint within what was allowed', () => {
    const rig = somebody();
    const { movement: m } = makeMovement({
      rig,
      poses: kick,
      landing: { limb: 'foot', side: 'R', frame: 16 },
    });
    const { turns, hips } = sparseKeys(m, 1, 0.003);
    const own = ownTurns(m);
    const n = rig.joints.length;
    let worst = 0;
    turns.forEach((keys, j) => {
      expect(keys[0]?.frame).toBe(0);
      expect(keys[keys.length - 1]?.frame).toBe(m.frames - 1);
      for (let f = 0; f < m.frames; f += 1) {
        const i = Math.max(
          1,
          keys.findIndex((one) => one.frame >= f),
        );
        const [a, b] = [keys[i - 1], keys[i]] as [
          { frame: number; turn: Q },
          { frame: number; turn: Q },
        ];
        const q = halfway(a.turn, b.turn, (f - a.frame) / (b.frame - a.frame));
        worst = Math.max(
          worst,
          turnsApart(q, own.subarray((f * n + j) * 4, (f * n + j) * 4 + 4) as unknown as Q) / RAD,
        );
      }
    });
    expect(worst).toBeLessThan(1.001);
    expect(turns.reduce((a, b) => a + b.length, 0)).toBeLessThan(m.frames * n * 0.4);
    expect(hips.length).toBeLessThan(m.frames / 2);
  });
});

describe('a movement that is there already', () => {
  it('is done by whoever did it, and a loop of it still comes round', () => {
    const rig = somebody();
    const keys = keysOf(rig, jab, false);
    const own = posed({ rig, keys, frames: 31 });
    const crowd = new Crowd(recordings([own]), rig);
    const { movement: m } = livelier(own, {
      crowd,
      landing: { limb: 'hand', side: 'L', frame: 10 },
    });
    expect(long(minus(at(m, 10, 'hand.L'), at(own, 10, 'hand.L')))).toBeLessThan(0.04);
    const round = livelier(own, { loop: true }).movement;
    expect(round.frames).toBe(31);
    expect(long(minus(at(round, 0, 'hand.L'), at(round, 30, 'hand.L')))).toBeLessThan(0.01);
  });
});

describe('as a clip', () => {
  it('PUTS EVERY JOINT OF A SKELETON BOUND WITH TURNS OF ITS OWN WHERE THE MOVEMENT HAS IT', () => {
    const rig = somebody();
    const { movement: m } = makeMovement({ rig, poses: jab });
    /* Each joint bound turned some way of its own, as a skeleton out of a modelling tool is. */
    const rest = rig.joints.flatMap((_, j) => about([0.6, 0, 0.8], j * 0.7));
    const clip = movementClip(m, 'jab', rest);
    expect(clip.durationSec).toBeCloseTo(0.5, 6);
    const f = 10;
    const places: V[] = [];
    const turns: Q[] = [];
    const read = (j: number, path: string): number[] => {
      const { times, values } = clip.tracks.find((one) => one.joint === j && one.path === path) as {
        times: Float32Array;
        values: Float32Array;
      };
      const each = path === 'rotation' ? 4 : 3;
      const i = Math.max(
        1,
        times.findIndex((t) => t >= f / 60 - 1e-6),
      );
      const u =
        (f / 60 - (times[i - 1] as number)) / ((times[i] as number) - (times[i - 1] as number));
      const [a, b] = [i - 1, i].map((k) => [...values.subarray(k * each, (k + 1) * each)]) as [
        number[],
        number[],
      ];
      return each === 4
        ? halfway(a as Q, b as Q, u)
        : a.map((x, c) => x + ((b[c] as number) - x) * u);
    };
    rig.joints.forEach(({ parent }, j) => {
      const own = read(j, 'rotation') as Q;
      if (parent < 0) {
        places.push(read(j, 'translation') as V);
        turns.push(own);
        return;
      }
      /* The joint's place in the one above it, as that one was bound. */
      const off = [0, 1, 2].map(
        (c) => (rig.at[j * 3 + c] as number) - (rig.at[parent * 3 + c] as number),
      ) as V;
      const up = turns[parent] as Q;
      places.push(
        plus(
          places[parent] as V,
          turned(up, turned(back([...rest.slice(parent * 4, parent * 4 + 4)] as Q), off)),
        ),
      );
      turns.push(joined(up, own));
    });
    rig.joints.forEach((_, j) =>
      expect(long(minus(places[j] as V, placeOf(placesOf(m), m, f, j)))).toBeLessThan(0.012),
    );
  });
});
