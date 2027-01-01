/**
 * What a person can do, written once as postures in time, for every body there is.
 *
 * A motion that hits something says when (`hit`), and a fight stretches what is before that moment over a move's
 * start-up and what is after it over its recovery: the same punch is quick or slow by a number, and its fist arrives on
 * the frame the rules say it does.
 */
import { CHANNELS, mirrored, mix, rowOf } from './posture.ts';
import type { Field, Posture, Row } from './posture.ts';
import { DOWN_RUN, DOWN_WALK, UP_RUN, UP_WALK, posturesOfGait } from './stairGaits.ts';
import type { FeetGait } from './stairGaits.ts';

export interface Motion {
  readonly seconds: number;
  readonly loop: boolean;
  /** The moment it lands, in seconds, where it does. */
  readonly hit: number;
  readonly at: readonly number[];
  readonly rows: readonly Row[];
  /** Straight to the next posture and quickly, where it is a blow, and round and even where it is a walk. */
  readonly snap: boolean;
  /** It is a pose that says where its feet are, as on one knee: each goes there, and is not left where it stood for being near. */
  readonly ownPlaces?: boolean;
}

/** The same said of both sides: `both({ Arm: 10 })` is the left and the right arm ten degrees forward. */
const both = (said: Readonly<Record<string, number>>): Posture =>
  Object.fromEntries(
    Object.entries(said).flatMap(([name, value]) => [
      [`l${name}`, value],
      [`r${name}`, value],
    ]),
  ) as Posture;

const STAND = rowOf({
  ...both({
    Arm: 3,
    ArmOut: 8,
    ArmRoll: 12,
    Elbow: 16,
    Hand: 14,
    Fist: 0.28,
    LegOut: 3,
    LegRoll: 9,
    Knee: 3,
    Leg: 1,
  }),
  chestLean: -2,
  spineLean: 2,
  headLean: 2,
});

/** A fist with nothing in it, which closes further than one round a handle. */
const FIST = 1.45;

/** Left side leading, weight low, both hands up, eyes on whoever is in front. */
const GUARD = rowOf({
  turn: -38,
  lean: 4,
  spineLean: 8,
  spineTurn: -4,
  chestLean: 8,
  chestTurn: 2,
  neckTurn: 14,
  headTurn: 22,
  headLean: -2,
  neckLean: 2,
  lLeg: 30,
  lLegOut: 8,
  lLegRoll: 20,
  lKnee: 34,
  lAnkle: 2,
  rLeg: -16,
  rLegOut: 14,
  rLegRoll: 34,
  rKnee: 34,
  rAnkle: 22,
  rToe: 6,
  lArm: 53,
  lArmOut: 26,
  lArmRoll: -18,
  lElbow: 120,
  lFist: FIST,
  lShrug: 6,
  lHand: 20,
  lReach: 6,
  rArm: 66,
  rArmOut: -17,
  rArmRoll: 38,
  rElbow: 111,
  rFist: FIST,
  rShrug: 6,
  rHand: 20,
});
const CROUCHED = rowOf(
  {
    lean: 8,
    spineLean: 22,
    chestLean: 14,
    headLean: -18,
    neckLean: -10,
    lLeg: 92,
    lKnee: 118,
    lAnkle: 24,
    lLegOut: 16,
    rLeg: 58,
    rKnee: 128,
    rAnkle: 30,
    rToe: 32,
    rLegOut: 18,
  },
  GUARD,
);
/**
 * On the back, all of them that touches the ground on it: the back of the head, the shoulders, both arms down to the hand, the hips, one heel, and
 * the other foot flat under a bent knee. Which of it is the lowest is their own skin's to say (`support.ts`), and nothing is held off the ground.
 */
const LAIN: Posture = {
  lean: -90,
  turn: 0,
  air: 0,
  drop: 0,
  spineLean: -3,
  spineTurn: 0,
  chestLean: 3,
  chestTurn: 0,
  neckTurn: 0,
  headTurn: 14,
  headLean: 25,
  neckLean: -19,
  lLeg: 1,
  lLegOut: 12,
  lLegRoll: 30,
  lKnee: 9,
  lAnkle: -24,
  rLeg: 32,
  rLegOut: 12,
  rLegRoll: 14,
  rKnee: 74,
  rAnkle: -40,
  rToe: 0,
  lArm: -17,
  lArmOut: 38,
  lArmRoll: -60,
  lElbow: 26,
  lFist: 0.3,
  lShrug: 0,
  lReach: 0,
  rArm: -22,
  rArmOut: 50,
  rArmRoll: -66,
  rElbow: 27,
  rFist: 0.4,
  rShrug: 0,
};

type Key = readonly [at: number, posture: Posture, over?: Row];
interface Said {
  readonly loop?: boolean;
  readonly hit?: number;
  readonly snap?: boolean;
  /** What each posture is said over, where it does not say. */
  readonly over?: Row;
}

function motion(seconds: number, keys: readonly Key[], said: Said = {}): Motion {
  const over = said.over ?? STAND;
  return {
    seconds,
    loop: said.loop ?? false,
    hit: said.hit ?? 0,
    snap: said.snap ?? false,
    at: keys.map(([at]) => at),
    rows: keys.map(([, posture, own]) => rowOf(posture, own ?? over)),
  };
}

/** A walk out of one leg's round: the other does the same half a round later, and the arms go against them. */
function gait(seconds: number, leg: readonly Posture[], body: (phase: number) => Posture): Motion {
  const n = leg.length;
  const rows = leg.map((_, i) => {
    const left = leg[i] as Readonly<Record<string, number>>;
    const right = leg[(i + n / 2) % n] as Readonly<Record<string, number>>;
    const posture: Record<string, number> = { ...body(i / n) };
    for (const [name, value] of Object.entries(left)) posture[`l${name}`] = value;
    for (const [name, value] of Object.entries(right)) posture[`r${name}`] = value;
    return rowOf(posture as Posture, STAND);
  });
  return {
    seconds,
    loop: true,
    hit: 0,
    snap: false,
    at: rows.map((_, i) => (i / n) * seconds),
    rows,
  };
}
const wave = (phase: number, by = 0): number => Math.cos((phase + by) * Math.PI * 2);
const L = (Leg: number, Knee: number, Ankle: number, Toe = 0, Up = 0): Posture =>
  ({ Leg, Knee, Ankle, Toe, Up }) as unknown as Posture;

const WALK = gait(
  1.06,
  [
    L(25, 4, 6),
    L(18, 15, -4),
    L(4, 8, 4),
    L(-12, 5, 9),
    L(-22, 12, -2, 22),
    L(-12, 48, -12, 10, 1),
    L(13, 56, 0, 0, 1),
    L(27, 22, 8, 0, 0.7),
  ],
  (p) => ({
    turn: -5 * wave(p),
    spineTurn: 4 * wave(p),
    chestTurn: 6 * wave(p),
    tilt: 2.4 * wave(p, -0.2),
    spineTilt: -2 * wave(p, -0.2),
    headTurn: -4 * wave(p),
    spineLean: 4,
    lArm: 2 - 22 * wave(p),
    rArm: 2 + 22 * wave(p),
    lElbow: 22 - 8 * wave(p),
    rElbow: 22 + 8 * wave(p),
    lLegOut: 1,
    rLegOut: 1,
    lLegRoll: 6,
    rLegRoll: 6,
  }),
);
const RUN = gait(
  0.7,
  [
    L(30, 20, 6),
    L(12, 36, 12),
    L(-10, 24, 8),
    L(-30, 12, -18, 30),
    L(-28, 62, -20, 14, 1),
    L(2, 104, -8, 0, 1),
    L(38, 100, 0, 0, 1),
    L(46, 52, 6, 0, 1),
  ],
  (p) => ({
    lean: 10,
    spineLean: 8,
    headLean: -10,
    turn: -9 * wave(p),
    spineTurn: 8 * wave(p),
    chestTurn: 12 * wave(p),
    headTurn: -10 * wave(p),
    y: 0.018 * Math.max(0, Math.cos((p * 2 + 0.16) * Math.PI * 2)),
    air: 0.55 * Math.max(0, Math.cos((p * 2 + 0.16) * Math.PI * 2)),
    lArm: 4 - 44 * wave(p),
    rArm: 4 + 44 * wave(p),
    lElbow: 88 - 14 * wave(p),
    rElbow: 88 + 14 * wave(p),
    lArmOut: 12,
    rArmOut: 12,
    lArmRoll: 26,
    rArmRoll: 26,
    lFist: 0.7,
    rFist: 0.7,
    lLegOut: 1,
    rLegOut: 1,
    lLegRoll: 3,
    rLegRoll: 3,
  }),
);

/** A gait that was laid down by its feet, `stairGaits.ts`. `swings` is how far the arms go, `out` how far from the body they are held, `looks` how far down the eyes are. */
function onStairs(
  feet: FeetGait,
  {
    swings,
    out,
    elbow,
    looks,
    stoops,
    turns,
  }: Readonly<Record<'swings' | 'out' | 'elbow' | 'looks' | 'stoops' | 'turns', number>>,
): Motion {
  const rows = posturesOfGait(feet, (p) => ({
    /* The arm goes forward with the other side's leg. */
    turn: -turns * wave(p),
    spineTurn: turns * 0.9 * wave(p),
    chestTurn: turns * 1.1 * wave(p),
    headTurn: -turns * wave(p),
    spineLean: stoops * 0.6,
    chestLean: stoops * 0.4,
    headLean: looks,
    lArm: 4 - swings * wave(p),
    rArm: 4 + swings * wave(p),
    lElbow: elbow - swings * 0.3 * wave(p),
    rElbow: elbow + swings * 0.3 * wave(p),
    ...both({ ArmOut: out, ArmRoll: 18, Fist: 0.45, LegOut: 2, LegRoll: 5 }),
  })).map((posture) => rowOf(posture, STAND));
  return {
    seconds: feet.seconds,
    loop: true,
    hit: 0,
    snap: false,
    at: rows.map((_, i) => (i / rows.length) * feet.seconds),
    rows,
  };
}

const ROWING = rowOf(
  both({ Leg: 78, Knee: 62, LegOut: 9, ArmOut: 14, ArmRoll: 10, Fist: 1, Hand: 0 }),
  STAND,
);
const sway = (seconds: number, base: Row, a: Posture, b: Posture): Motion =>
  motion(
    seconds,
    [
      [0, {}, base],
      [seconds * 0.3, a, base],
      [seconds * 0.7, b, base],
    ],
    { loop: true },
  );
const struck = (seconds: number, at: number, posture: Posture, settle: Posture = {}): Motion =>
  motion(
    seconds,
    [
      [0, {}],
      [at, posture],
      [seconds * 0.55, settle],
      [seconds, {}],
    ],
    { over: GUARD, snap: true },
  );
/** A blow: drawn back, there, held a moment, and home. */
const blow = (
  seconds: number,
  draw: readonly [number, Posture],
  hit: readonly [number, Posture],
  follow: Posture = {},
): Motion =>
  motion(
    seconds,
    [[0, {}], draw, hit, [hit[0] + seconds * 0.09, { ...hit[1], ...follow }], [seconds, {}]],
    { over: GUARD, hit: hit[0], snap: true },
  );

/** Every motion a person has without a clip from anybody: standing, walking and running, blows, guards, falls and the rest. */
export const MOTIONS = {
  // ------------------------------------------------ about
  stand: sway(
    3.6,
    STAND,
    { chestLean: -4, lShrug: 2, rShrug: 2, lArmOut: 9, rArmOut: 9, headTurn: 3 },
    { chestLean: -1, headTurn: -2, tilt: 1 },
  ),
  walk: WALK,
  run: RUN,
  /* Short quick steps for stairs and steep ground, whose hips keep to their line and whose heels stay low. */
  walkDown: onStairs(DOWN_WALK, { swings: 12, out: 14, elbow: 34, looks: 16, stoops: 4, turns: 3 }),
  walkUp: onStairs(UP_WALK, { swings: 16, out: 10, elbow: 38, looks: 2, stoops: 12, turns: 4 }),
  runDown: onStairs(DOWN_RUN, { swings: 20, out: 26, elbow: 78, looks: 16, stoops: 6, turns: 5 }),
  runUp: onStairs(UP_RUN, { swings: 34, out: 14, elbow: 86, looks: -4, stoops: 14, turns: 7 }),
  jump: motion(0.5, [
    [
      0,
      { ...both({ Leg: 30, Knee: 54, Ankle: 16, Arm: -34, Elbow: 30 }), lean: 14, spineLean: 12 },
    ],
    [
      0.16,
      {
        ...both({ Leg: -4, Knee: 6, Ankle: -34, Toe: 10, Arm: 130, Elbow: 24, ArmOut: 20 }),
        air: 1,
        spineLean: -6,
      },
    ],
    [
      0.5,
      {
        lLeg: 46,
        lKnee: 70,
        rLeg: 2,
        rKnee: 34,
        ...both({ Arm: 60, ArmOut: 44, Elbow: 42, Ankle: -20 }),
        air: 1,
      },
    ],
  ]),
  fall: sway(
    0.8,
    rowOf(
      {
        lLeg: 34,
        lKnee: 48,
        rLeg: -6,
        rKnee: 42,
        ...both({ Arm: 34, ArmOut: 72, Elbow: 40, ArmRoll: -10, Ankle: -22 }),
        air: 1,
        spineLean: 4,
      },
      STAND,
    ),
    { lArmOut: 84, rArmOut: 64 },
    { lArmOut: 64, rArmOut: 84 },
  ),
  land: motion(0.3, [
    [
      0,
      {
        ...both({ Leg: 56, Knee: 84, Ankle: 26, Arm: 20, ArmOut: 34, Elbow: 40 }),
        lean: 10,
        spineLean: 20,
      },
    ],
    [0.3, {}],
  ]),
  crouch: {
    ...sway(
      3,
      rowOf(
        {
          lean: 6,
          spineLean: 26,
          chestLean: 12,
          headLean: -24,
          lLeg: 88,
          lKnee: 116,
          lAnkle: 26,
          rLeg: 52,
          rKnee: 128,
          rAnkle: 26,
          rToe: 34,
          ...both({ Arm: 40, Elbow: 62, ArmOut: 14, LegOut: 12 }),
        },
        STAND,
      ),
      { chestLean: 10 },
      { chestLean: 14 },
    ),
    ownPlaces: true,
  },
  /* On the right knee, with the left foot flat ahead of it and the toes of the right one under them: for something on the ground, or to be out of sight. */
  kneel: {
    ...sway(
      3.4,
      rowOf(
        {
          lean: 4,
          spineLean: 8,
          chestLean: 6,
          headLean: -10,
          lLeg: 90,
          lKnee: 93,
          lAnkle: 3,
          rLeg: 2,
          rKnee: 100,
          rAnkle: 8,
          rToe: 52,
          ...both({ Arm: 14, Elbow: 34, ArmOut: 12, LegOut: 9 }),
        },
        STAND,
      ),
      { chestLean: 4 },
      { chestLean: 7 },
    ),
    ownPlaces: true,
  },
  /* On a seat, a hand on each thigh, the forearms forward and apart: turned in, the hands met in the lap. */
  sit: sway(
    4,
    rowOf(
      {
        ...both({ Leg: 88, Knee: 88, LegOut: 8 }),
        ...both({ Arm: 1, ArmOut: 17, ArmRoll: 19, Elbow: 83, Wrist: 4, Hand: 46, Fist: 0.2 }),
        spineLean: 6,
      },
      STAND,
    ),
    { chestLean: -3 },
    { headTurn: 8 },
  ),
  /*
   * On a bench with both hands on the oars, facing where the boat goes. So the stroke is the push: from the ribs and away,
   * with the hands high and the blades in the water, and home again with the hands low and the blades over it.
   */
  row: motion(
    2.1,
    [
      [
        0,
        {
          ...both({ Arm: 7, ArmOut: 29, ArmRoll: 20, Elbow: 92 }),
          spineLean: -5,
          chestLean: -3,
          headLean: 3,
        },
        ROWING,
      ],
      [
        0.8,
        {
          ...both({ Arm: 67, ArmOut: 18, ArmRoll: 19, Elbow: 52 }),
          spineLean: 17,
          chestLean: 10,
          headLean: -16,
        },
        ROWING,
      ],
      [
        1.05,
        {
          ...both({ Arm: 65, ArmOut: 13, ArmRoll: 20, Elbow: 27 }),
          spineLean: 17,
          chestLean: 10,
          headLean: -16,
        },
        ROWING,
      ],
      [
        1.8,
        {
          ...both({ Arm: 8, ArmOut: 22, ArmRoll: 29, Elbow: 58 }),
          spineLean: -5,
          chestLean: -3,
          headLean: 3,
        },
        ROWING,
      ],
    ],
    { loop: true },
  ),
  wave: motion(1.5, [
    [0, {}],
    [
      0.3,
      { rArm: 20, rArmOut: 118, rElbow: 62, rArmRoll: -70, rFist: 0, headTurn: -8, headTilt: -5 },
    ],
    [
      0.55,
      { rArm: 20, rArmOut: 128, rElbow: 26, rArmRoll: -70, rFist: 0, headTurn: -8, headTilt: -7 },
    ],
    [
      0.8,
      { rArm: 20, rArmOut: 118, rElbow: 64, rArmRoll: -70, rFist: 0, headTurn: -8, headTilt: -5 },
    ],
    [
      1.05,
      { rArm: 20, rArmOut: 128, rElbow: 28, rArmRoll: -70, rFist: 0, headTurn: -8, headTilt: -7 },
    ],
    [1.5, {}],
  ]),
  point: motion(1.2, [
    [0, {}],
    [0.3, { rArm: 84, rArmOut: 6, rElbow: 6, rFist: 0.7, chestTurn: 12, headLean: -2 }],
    [0.9, { rArm: 86, rArmOut: 6, rElbow: 4, rFist: 0.7, chestTurn: 13, headLean: -2 }],
    [1.2, {}],
  ]),
  take: motion(
    0.8,
    [
      [0, {}],
      [
        0.36,
        {
          ...both({ Leg: 62, Knee: 78, Ankle: 18 }),
          lean: 18,
          spineLean: 34,
          chestLean: 14,
          rArm: 78,
          rElbow: 14,
          rFist: 0.1,
          lArm: 20,
          lElbow: 60,
        },
      ],
      [0.8, {}],
    ],
    { hit: 0.36 },
  ),
  swing: motion(
    0.62,
    [
      [0, {}],
      [
        0.2,
        {
          chestTurn: -34,
          spineTurn: -16,
          rArm: 60,
          rArmOut: 84,
          rElbow: 96,
          rFist: 1,
          rLeg: -14,
          rKnee: 16,
          lLeg: 14,
        },
      ],
      [
        0.32,
        {
          chestTurn: 30,
          spineTurn: 18,
          rArm: 88,
          rArmOut: 40,
          rElbow: 14,
          rFist: 1,
          rLeg: -20,
          rKnee: 18,
          lLeg: 24,
          lKnee: 24,
          spineLean: 12,
        },
      ],
      [0.62, {}],
    ],
    { hit: 0.31, snap: true },
  ),
  aim: sway(
    3,
    rowOf(
      {
        turn: -16,
        chestTurn: -8,
        headTurn: 22,
        rArm: 88,
        rArmOut: -14,
        rElbow: 8,
        rFist: 0.9,
        lArm: 82,
        lArmOut: -20,
        lElbow: 44,
        lFist: 0.8,
        spineLean: 6,
        lLeg: 18,
        lKnee: 18,
        rLeg: -14,
        rKnee: 14,
        rAnkle: 12,
      },
      STAND,
    ),
    { chestLean: -3 },
    { chestLean: 0 },
  ),
  carry: sway(
    3,
    rowOf(
      {
        ...both({ Arm: 46, ArmOut: 6, Elbow: 78, ArmRoll: 10, Hand: 60, Fist: 0.5 }),
        spineLean: -4,
      },
      STAND,
    ),
    { chestLean: -4 },
    { chestLean: -1 },
  ),
  dance: motion(
    1.9,
    [
      [
        0,
        {
          ...both({ Arm: 30, ArmOut: 30, Elbow: 100 }),
          tilt: 8,
          spineTilt: -10,
          rKnee: 34,
          rLeg: 24,
          headTilt: 6,
        },
      ],
      [
        0.475,
        {
          lArm: 120,
          lArmOut: 30,
          lElbow: 40,
          rArm: 10,
          rArmOut: 40,
          rElbow: 70,
          turn: 14,
          chestTurn: -20,
        },
      ],
      [
        0.95,
        {
          ...both({ Arm: 30, ArmOut: 30, Elbow: 100 }),
          tilt: -8,
          spineTilt: 10,
          lKnee: 34,
          lLeg: 24,
          headTilt: -6,
        },
      ],
      [
        1.425,
        {
          rArm: 120,
          rArmOut: 30,
          rElbow: 40,
          lArm: 10,
          lArmOut: 40,
          lElbow: 70,
          turn: -14,
          chestTurn: 20,
        },
      ],
    ],
    { loop: true },
  ),

  // ------------------------------------------------ a fight, standing
  /* Never still: the weight goes from one foot to the other, and the hands with the breath and not with each other. */
  guard: motion(
    1.15,
    [
      [0, {}],
      [
        0.3,
        {
          lLeg: 34,
          lKnee: 44,
          rLeg: -12,
          rKnee: 46,
          rAnkle: 28,
          lArm: 60,
          lElbow: 113,
          rArm: 61,
          rElbow: 115,
          chestLean: 11,
          chestTurn: -1,
        },
      ],
      [
        0.75,
        {
          lLeg: 28,
          lKnee: 28,
          rLeg: -19,
          rKnee: 30,
          lArm: 46,
          lElbow: 125,
          rArm: 70,
          rElbow: 106,
          chestTurn: 7,
          chestTilt: 2,
        },
      ],
    ],
    { over: GUARD, loop: true },
  ),
  step: motion(
    0.42,
    [
      [0, {}],
      [
        0.16,
        {
          lLeg: 46,
          lKnee: 34,
          lAnkle: 8,
          rLeg: -24,
          rKnee: 26,
          rToe: 18,
          lean: 8,
          chestTurn: 10,
          lArm: 47,
          rArm: 72,
        },
      ],
      [0.42, {}],
    ],
    { over: GUARD },
  ),
  retreat: motion(
    0.42,
    [
      [0, {}],
      [
        0.16,
        {
          lLeg: 18,
          lKnee: 18,
          rLeg: -34,
          rKnee: 34,
          rToe: 24,
          lean: -2,
          chestTurn: -5,
          lArm: 60,
          rArm: 60,
        },
      ],
      [0.42, {}],
    ],
    { over: GUARD },
  ),
  aside: motion(
    0.4,
    [
      [0, {}],
      [0.16, { lLegOut: 26, rLegOut: 24, tilt: -8, spineTilt: 8, lKnee: 44, rKnee: 46 }],
      [0.4, {}],
    ],
    { over: GUARD },
  ),
  dash: motion(
    0.4,
    [
      [0, {}],
      [
        0.12,
        {
          lean: 22,
          spineLean: 14,
          lLeg: 62,
          lKnee: 56,
          rLeg: -36,
          rKnee: 20,
          rToe: 30,
          headLean: -18,
        },
      ],
      [0.4, {}],
    ],
    { over: GUARD },
  ),
  low: sway(1.4, CROUCHED, { spineLean: 24 }, { spineLean: 20 }),
  shield: motion(
    0.24,
    [
      [0, {}],
      [
        0.08,
        {
          lArm: 77,
          lArmOut: 50,
          lArmRoll: -15,
          lElbow: 115,
          rArm: 114,
          rArmOut: -31,
          rArmRoll: 19,
          rElbow: 68,
          chestLean: 14,
          spineLean: 12,
          headLean: 12,
          lShrug: 14,
          rShrug: 14,
          lLeg: 24,
          rLeg: -22,
        },
      ],
      [
        0.24,
        {
          lArm: 65,
          lArmOut: 40,
          lArmRoll: -16,
          lElbow: 120,
          rArm: 99,
          rArmOut: -31,
          rArmRoll: 25,
          rElbow: 74,
          chestLean: 12,
          spineLean: 10,
          headLean: 8,
          lShrug: 12,
          rShrug: 12,
        },
      ],
    ],
    { over: GUARD, snap: true },
  ),
  lowShield: motion(
    0.24,
    [
      [0, {}],
      [
        0.08,
        {
          lArm: 58,
          lArmOut: 10,
          lElbow: 52,
          lArmRoll: 30,
          rArm: 64,
          rArmOut: 2,
          rElbow: 92,
          headLean: -10,
        },
      ],
      [
        0.24,
        {
          lArm: 56,
          lArmOut: 10,
          lElbow: 54,
          lArmRoll: 30,
          rArm: 62,
          rArmOut: 2,
          rElbow: 94,
          headLean: -12,
        },
      ],
    ],
    { over: CROUCHED, snap: true },
  ),

  // ------------------------------------------------ hands
  jab: blow(
    0.46,
    [
      0.06,
      {
        lArm: 45,
        lElbow: 135,
        chestTurn: 8,
        lArmOut: 17,
        lArmRoll: -13,
        rArm: 63,
        rArmOut: -20,
        rArmRoll: 38,
        rElbow: 115,
      },
    ],
    [
      0.15,
      {
        turn: -44,
        chestTurn: -14,
        spineTurn: -10,
        lArm: 10,
        lArmOut: 98,
        lElbow: 6,
        lArmRoll: -1,
        lShrug: 14,
        lReach: 14,
        headTurn: 34,
        lLeg: 36,
        lKnee: 36,
        rToe: 14,
        neckTurn: 24,
        lean: 7,
        rArm: 80,
        rArmOut: -35,
        rArmRoll: 48,
        rElbow: 101,
      },
    ],
  ),
  cross: blow(
    0.58,
    [
      0.1,
      {
        turn: -44,
        chestTurn: -12,
        rArm: 63,
        rElbow: 116,
        lArm: 28,
        lArmOut: 42,
        lArmRoll: -51,
        lElbow: 128,
        rArmOut: -17,
        rArmRoll: 46,
      },
    ],
    [
      0.22,
      {
        turn: 4,
        spineTurn: 14,
        chestTurn: 26,
        headTurn: -20,
        neckTurn: -14,
        rArm: 137,
        rArmOut: 54,
        rElbow: 4,
        rArmRoll: 3,
        rShrug: 14,
        rReach: 16,
        lArm: 101,
        lElbow: 88,
        lLeg: 36,
        lKnee: 42,
        rLeg: -28,
        rKnee: 24,
        rLegRoll: 8,
        rToe: 34,
        lean: 8,
        lArmOut: -35,
        lArmRoll: 20,
      },
    ],
  ),
  hook: blow(
    0.62,
    [
      0.12,
      {
        turn: -20,
        chestTurn: 20,
        spineTurn: 10,
        lArm: 53,
        lArmOut: 36,
        lElbow: 123,
        headTurn: 0,
        neckTurn: -6,
        lArmRoll: 16,
        rArm: 45,
        rArmOut: 12,
        rArmRoll: 9,
        rElbow: 142,
      },
    ],
    [
      0.26,
      {
        turn: -46,
        chestTurn: -20,
        spineTurn: -10,
        headTurn: 44,
        neckTurn: 26,
        lArm: 100,
        lArmOut: 125,
        lElbow: 105,
        lArmRoll: 65,
        lShrug: 12,
        lReach: 4,
        lLegRoll: 2,
        rKnee: 40,
        rToe: 10,
        rArm: 75,
        rArmOut: -35,
        rArmRoll: 49,
        rElbow: 98,
      },
    ],
    { chestTurn: -40 },
  ),
  uppercut: blow(
    0.72,
    [
      0.16,
      {
        turn: -50,
        lean: 14,
        spineLean: 26,
        spineTurn: -14,
        chestTurn: -14,
        rArm: 62,
        rElbow: 65,
        rArmOut: -32,
        lLeg: 54,
        lKnee: 74,
        rLeg: 10,
        rKnee: 78,
        rAnkle: 34,
        headLean: -20,
        headTurn: 40,
        neckTurn: 24,
        lArm: 162,
        lArmOut: 125,
        lArmRoll: 30,
        lElbow: 93,
        rArmRoll: 79,
      },
    ],
    [
      0.3,
      {
        turn: 6,
        spineTurn: 12,
        chestTurn: 22,
        spineLean: -8,
        chestLean: -10,
        headLean: -8,
        headTurn: -20,
        rArm: 53,
        rElbow: 71,
        rArmRoll: -9,
        rHand: 70,
        rShrug: 18,
        lLeg: 18,
        lKnee: 12,
        rLeg: -22,
        rKnee: 8,
        rToe: 34,
        lArm: 55,
        neckTurn: -12,
        lArmOut: -20,
        lArmRoll: 28,
        lElbow: 72,
        rArmOut: 11,
      },
    ],
    {
      chestTurn: 24,
      chestLean: -12,
      headLean: -10,
      rShrug: 22,
      lArm: 54,
      lArmOut: -22,
      lArmRoll: 27,
      lElbow: 69,
      rArm: 98,
      rArmOut: 17,
      rArmRoll: 0,
      rElbow: 39,
    },
  ),
  body: blow(
    0.6,
    [
      0.12,
      {
        turn: -46,
        lean: 12,
        spineLean: 18,
        rArm: 31,
        rElbow: 123,
        lLeg: 48,
        lKnee: 62,
        rLeg: 0,
        rKnee: 62,
        rAnkle: 28,
        headTurn: 30,
        lArm: 42,
        lArmOut: 44,
        lArmRoll: -55,
        lElbow: 117,
        rArmOut: 19,
        rArmRoll: 48,
      },
    ],
    [
      0.24,
      {
        turn: 2,
        spineTurn: 12,
        chestTurn: 20,
        lean: 16,
        spineLean: 18,
        headLean: -24,
        headTurn: -18,
        rArm: 111,
        rArmOut: 54,
        rElbow: 51,
        rArmRoll: 47,
        rReach: 12,
        lLeg: 56,
        lKnee: 66,
        rLeg: -18,
        rKnee: 46,
        rToe: 34,
        neckTurn: -10,
        lArm: 110,
        lArmOut: -25,
        lArmRoll: 16,
        lElbow: 77,
      },
    ],
  ),
  elbow: blow(
    0.6,
    [
      0.13,
      {
        turn: -46,
        chestTurn: -18,
        rArm: 87,
        rArmOut: 15,
        rElbow: 130,
        headTurn: 36,
        lArm: 14,
        lArmOut: 43,
        lArmRoll: -68,
        lElbow: 134,
        rArmRoll: 64,
      },
    ],
    [
      0.25,
      {
        turn: 10,
        spineTurn: 14,
        chestTurn: 30,
        headTurn: -24,
        rArm: 165,
        rArmOut: 42,
        rElbow: 112,
        rArmRoll: 92,
        rShrug: 16,
        lLeg: 44,
        lKnee: 44,
        rLeg: -28,
        rKnee: 24,
        rToe: 30,
        lean: 12,
        neckTurn: -16,
        rReach: 14,
        lArm: 118,
        lArmOut: -35,
        lArmRoll: 20,
        lElbow: 85,
      },
    ],
  ),
  hammer: blow(
    0.8,
    [
      0.26,
      {
        spineLean: -14,
        chestLean: -12,
        rArm: 121,
        rElbow: 52,
        lArm: 124,
        lElbow: 53,
        rShrug: 18,
        lShrug: 18,
        lLeg: 18,
        lKnee: 12,
        rToe: 20,
        turn: -8,
        chestTurn: 0,
        spineTurn: 0,
        headTurn: 4,
        neckTurn: 2,
        lArmOut: 14,
        lArmRoll: 21,
        rArmOut: 8,
        rArmRoll: 10,
      },
    ],
    [
      0.42,
      {
        lean: 8,
        spineLean: 22,
        chestLean: 12,
        headLean: -18,
        rArm: 127,
        rElbow: 7,
        lArm: 125,
        lElbow: 12,
        lLeg: 42,
        lKnee: 46,
        rLeg: -20,
        rKnee: 34,
        rToe: 30,
        turn: -8,
        chestTurn: 0,
        spineTurn: 0,
        headTurn: 4,
        neckTurn: 2,
        lArmOut: 8,
        lArmRoll: 11,
        rArmOut: -15,
        rArmRoll: 6,
      },
    ],
    {
      spineLean: 24,
      lArm: 105,
      lArmOut: 6,
      lArmRoll: 8,
      lElbow: 8,
      rArm: 109,
      rArmOut: -18,
      rArmRoll: 4,
      rElbow: 4,
    },
  ),

  // ------------------------------------------------ feet
  lowKick: blow(
    0.66,
    [0.14, { rUp: 1, turn: -52, rLeg: -22, rKnee: 60, rLegOut: 26, rArm: 20 }],
    [
      0.27,
      {
        rUp: 1,
        turn: 47,
        spineTurn: -14,
        chestTurn: -24,
        tilt: 14,
        spineTilt: 10,
        headTurn: -14,
        rLeg: 44,
        rLegOut: 22,
        rLegRoll: -30,
        rKnee: 10,
        rAnkle: -30,
        lLeg: 4,
        lKnee: 24,
        lLegRoll: 46,
        rArm: -10,
        rArmOut: 40,
        rElbow: 60,
        headLean: 6,
      },
    ],
  ),
  frontKick: blow(
    0.74,
    [
      0.16,
      {
        rUp: 1,
        turn: -20,
        rLeg: 92,
        rKnee: 112,
        rAnkle: 8,
        spineLean: -2,
        lLeg: 4,
        lKnee: 18,
        lLegRoll: 26,
      },
    ],
    [
      0.29,
      {
        rUp: 1,
        turn: 4,
        lean: -12,
        spineLean: -4,
        chestLean: 6,
        headLean: 10,
        headTurn: 0,
        neckTurn: 0,
        rLeg: 78,
        rKnee: 8,
        rAnkle: 16,
        rLegOut: 2,
        rLegRoll: 4,
        lLeg: -12,
        lKnee: 14,
        lLegRoll: 30,
        rArm: 6,
        rElbow: 70,
        rArmOut: 30,
      },
    ],
  ),
  roundKick: blow(
    0.86,
    [
      0.18,
      {
        rUp: 1,
        turn: -8,
        rLeg: 60,
        rLegOut: 40,
        rKnee: 104,
        lLegRoll: 60,
        lKnee: 18,
        lLeg: 2,
        tilt: 14,
      },
    ],
    [
      0.34,
      {
        rUp: 1,
        turn: 74,
        tilt: 48,
        spineTilt: 4,
        spineTurn: -20,
        chestTurn: -26,
        headTurn: -34,
        neckTurn: -20,
        rLeg: 62,
        rLegOut: 74,
        rLegRoll: -60,
        rKnee: 8,
        rAnkle: -34,
        lLeg: 0,
        lLegOut: 42,
        lKnee: 8,
        lLegRoll: 70,
        rArm: -24,
        rArmOut: 54,
        rElbow: 40,
        lArm: 44,
        lElbow: 104,
      },
    ],
    { turn: 90 },
  ),
  sideKick: blow(
    0.82,
    [
      0.2,
      {
        lUp: 1,
        turn: -80,
        lLeg: 70,
        lLegOut: 34,
        lKnee: 120,
        headTurn: 46,
        neckTurn: 30,
        rKnee: 24,
        rLegRoll: 50,
      },
    ],
    [
      0.34,
      {
        lUp: 1,
        turn: -92,
        tilt: -30,
        spineTilt: 4,
        headTurn: 52,
        neckTurn: 32,
        headTilt: 20,
        lLeg: 10,
        lLegOut: 60,
        lLegRoll: -20,
        lKnee: 6,
        lAnkle: 12,
        rLeg: 0,
        rLegOut: 28,
        rKnee: 10,
        rLegRoll: 60,
        lArm: 10,
        lArmOut: 40,
        lElbow: 70,
      },
    ],
  ),
  spinKick: motion(
    1,
    [
      [0, {}],
      [0.2, { turn: -120, spineTurn: -16, chestTurn: -20, lKnee: 34, headTurn: -20 }],
      [
        0.36,
        {
          rUp: 1,
          turn: -230,
          spineTurn: -10,
          chestTurn: -14,
          rLeg: 10,
          rLegOut: 40,
          rKnee: 70,
          lLeg: 0,
          lKnee: 20,
          headTurn: -40,
        },
      ],
      [
        0.46,
        {
          rUp: 1,
          turn: -270,
          tilt: 34,
          spineTurn: -8,
          rLeg: -12,
          rLegOut: 92,
          rKnee: 6,
          rAnkle: -10,
          lLeg: 0,
          lLegOut: 30,
          lKnee: 8,
          headTurn: -30,
          rArm: 10,
          rArmOut: 60,
          rElbow: 40,
        },
      ],
      [0.58, { rUp: 1, turn: -336, tilt: 16, rLeg: 10, rLegOut: 60, rKnee: 30, headTurn: -10 }],
      [1, { turn: -398 }],
    ],
    { over: GUARD, hit: 0.46, snap: true },
  ),
  sweep: blow(
    0.86,
    [
      0.2,
      {
        ...both({ LegOut: 12 }),
        lean: 14,
        spineLean: 34,
        headLean: -26,
        lLeg: 104,
        lKnee: 132,
        lAnkle: 26,
        rLeg: 20,
        rKnee: 70,
        rLegOut: 30,
        turn: -50,
      },
    ],
    [
      0.36,
      {
        rUp: 1,
        turn: 39,
        lean: 8,
        spineLean: 34,
        chestTurn: -20,
        headLean: -24,
        headTurn: -20,
        lLeg: 100,
        lKnee: 138,
        lAnkle: 34,
        lToe: 34,
        rLeg: 66,
        rLegOut: 34,
        rKnee: 4,
        rAnkle: 0,
        rLegRoll: 10,
        rArm: 30,
        rArmOut: 60,
        rElbow: 20,
        lArm: 60,
        lElbow: 60,
      },
    ],
    { turn: 57 },
  ),
  knee: blow(
    0.64,
    [0.14, { rUp: 1, lArm: 92, lElbow: 60, rArm: 92, rElbow: 60, rLeg: -26, rKnee: 30, rToe: 26 }],
    [
      0.26,
      {
        rUp: 1,
        turn: 2,
        lean: -10,
        spineLean: 6,
        rLeg: 112,
        rKnee: 126,
        rAnkle: -30,
        rLegOut: 2,
        lLeg: -6,
        lKnee: 12,
        lToe: 18,
        lArm: 54,
        lElbow: 100,
        rArm: 50,
        rElbow: 100,
        headTurn: 0,
        neckTurn: 0,
        headLean: -4,
      },
    ],
  ),
  flyingKick: motion(
    0.9,
    [
      [0, { lean: 10, lLeg: 60, lKnee: 80, rLeg: 10, rKnee: 70 }],
      [0.16, { air: 1, y: 0.16, lLeg: 70, lKnee: 100, rLeg: 10, rKnee: 60 }],
      [
        0.34,
        {
          air: 1,
          y: 0.28,
          turn: -10,
          lean: -10,
          lLeg: 92,
          lKnee: 4,
          lAnkle: 10,
          rLeg: 50,
          rKnee: 116,
          headTurn: 2,
          neckTurn: 8,
          spineLean: 14,
        },
      ],
      [0.6, { air: 0.8, y: 0.1, lLeg: 50, lKnee: 60, rLeg: 10, rKnee: 60 }],
      [0.9, {}],
    ],
    { over: GUARD, hit: 0.34, snap: true },
  ),

  // ------------------------------------------------ taking hold
  grab: motion(
    0.4,
    [
      [0, {}],
      [
        0.16,
        {
          turn: -8,
          chestTurn: 4,
          headTurn: 8,
          neckTurn: 4,
          ...both({ Arm: 84, ArmOut: 10, Elbow: 24, Fist: 0.1, Reach: 12 }),
          lean: 12,
          lLeg: 44,
          lKnee: 42,
        },
      ],
      [0.4, {}],
    ],
    { over: GUARD, hit: 0.16, snap: true },
  ),
  fling: motion(
    1.5,
    [
      [
        0,
        { turn: -8, ...both({ Arm: 84, ArmOut: 8, Elbow: 50, Fist: 0.9, Reach: 8 }), headTurn: 6 },
      ],
      [
        0.3,
        {
          turn: 30,
          lean: 14,
          spineLean: 20,
          ...both({ Arm: 70, Elbow: 78, Fist: 1, Leg: 44, Knee: 66, Ankle: 18 }),
          headTurn: 0,
        },
      ],
      [
        0.62,
        {
          turn: 90,
          spineLean: -12,
          rArm: 130,
          lArm: 120,
          ...both({ Elbow: 40, Fist: 1, Leg: 6, Knee: 12 }),
          headTurn: 10,
        },
      ],
      [
        0.85,
        {
          turn: 170,
          lean: 26,
          spineLean: 36,
          ...both({ Arm: 70, Elbow: 10, Fist: 0.1, Leg: 40, Knee: 56, Ankle: 18 }),
          headTurn: 0,
        },
      ],
      [1.5, { turn: 180 - 38 }],
    ],
    { over: GUARD, hit: 0.85 },
  ),
  flung: motion(
    1.5,
    [
      [0, { ...both({ Arm: 60, Elbow: 80 }), lean: 6, headLean: 10 }],
      [0.3, { lean: 34, ...both({ Arm: 70, Elbow: 60, Leg: 20, Knee: 40 }), air: 0.4, y: 0.06 }],
      [0.62, { lean: 150, air: 1, y: 0.5, ...both({ Leg: 40, Knee: 50, Arm: 60, ArmOut: 50 }) }],
      [0.85, { ...LAIN, lean: 264 }],
      [1.5, { ...LAIN, lean: 270 }],
    ],
    { over: GUARD },
  ),

  // ------------------------------------------------ being hit
  hurtHigh: struck(
    0.5,
    0.07,
    {
      headLean: -30,
      neckLean: -18,
      headTurn: 34,
      chestLean: -10,
      spineLean: -8,
      chestTurn: 14,
      lArm: 30,
      rArm: 14,
      lElbow: 70,
      lean: -6,
      rToe: 14,
    },
    { chestLean: 4, headLean: -6 },
  ),
  hurtMid: struck(
    0.55,
    0.08,
    {
      lean: 10,
      spineLean: 38,
      chestLean: 24,
      headLean: 14,
      neckLean: 10,
      lArm: 40,
      lElbow: 110,
      rArm: 36,
      rElbow: 120,
      lLeg: 34,
      lKnee: 48,
      z: -0.02,
    },
    { spineLean: 24, chestLean: 16 },
  ),
  hurtLow: struck(
    0.5,
    0.07,
    {
      lLeg: 46,
      lKnee: 70,
      lLegRoll: 34,
      tilt: 12,
      spineTilt: -8,
      spineLean: 18,
      headLean: 12,
      lArm: 20,
      lElbow: 60,
    },
    { lKnee: 52 },
  ),
  stagger: motion(
    1,
    [
      [0, {}],
      [
        0.14,
        {
          lean: -14,
          spineLean: -12,
          headLean: -20,
          lLeg: 48,
          lKnee: 20,
          rLeg: -30,
          rKnee: 30,
          ...both({ Arm: 40, ArmOut: 60, Elbow: 40, Fist: 0.3 }),
        },
      ],
      [
        0.5,
        {
          lean: 10,
          spineLean: 20,
          headLean: 18,
          ...both({ Arm: 20, ArmOut: 24, Elbow: 40, Fist: 0.4 }),
          tilt: 8,
        },
      ],
      [1, {}],
    ],
    { over: GUARD, snap: true },
  ),
  launched: motion(
    0.7,
    [
      [
        0,
        {
          lean: -30,
          air: 1,
          y: -0.05,
          headLean: -26,
          spineLean: -20,
          ...both({ Leg: 20, Knee: 30, Arm: 50, ArmOut: 60, Elbow: 24, Fist: 0.2 }),
        },
      ],
      [
        0.35,
        {
          lean: -72,
          air: 1,
          y: -0.6,
          headLean: -10,
          spineLean: -14,
          ...both({ Leg: 34, Knee: 48, Arm: 70, ArmOut: 50, Elbow: 30, Fist: 0.2 }),
        },
      ],
      [
        0.7,
        {
          lean: -88,
          air: 1,
          y: -0.66,
          headLean: 6,
          spineLean: 2,
          ...both({ Leg: 44, Knee: 52, Arm: 60, ArmOut: 56, Elbow: 30, Fist: 0.2 }),
        },
      ],
    ],
    { over: GUARD },
  ),
  juggled: motion(
    0.5,
    [
      [
        0,
        {
          lean: -80,
          air: 1,
          y: -0.6,
          ...both({ Leg: 40, Knee: 50, Arm: 60, ArmOut: 50, Elbow: 30, Fist: 0.2 }),
        },
      ],
      [
        0.1,
        {
          lean: -64,
          air: 1,
          y: -0.5,
          spineLean: 34,
          headLean: 24,
          ...both({ Leg: 66, Knee: 40, Arm: 90, ArmOut: 40, Elbow: 20, Fist: 0.2 }),
        },
      ],
      [
        0.5,
        {
          lean: -86,
          air: 1,
          y: -0.62,
          spineLean: 4,
          ...both({ Leg: 44, Knee: 50, Arm: 60, ArmOut: 56, Elbow: 30, Fist: 0.2 }),
        },
      ],
    ],
    { over: GUARD, snap: true },
  ),
  fallen: motion(
    0.62,
    [
      [0, {}],
      [
        0.24,
        {
          lean: -42,
          air: 0.2,
          spineLean: 10,
          headLean: 24,
          ...both({ Leg: 50, Knee: 60, Arm: 40, ArmOut: 50, Elbow: 30, Fist: 0.3 }),
        },
      ],
      [0.46, { ...LAIN, lLeg: 40, rLeg: 46, headLean: 24 }],
      [0.62, LAIN],
    ],
    { over: GUARD, snap: true },
  ),
  lie: sway(3, rowOf(LAIN, STAND), { chestLean: 2 }, { chestLean: 4 }),
  rise: motion(
    0.75,
    [
      [0, LAIN],
      [
        0.24,
        {
          lean: -46,
          spineLean: 34,
          headLean: 20,
          ...both({ Leg: 70, Knee: 110, LegOut: 14, Arm: -20, ArmOut: 34, Elbow: 20, Fist: 0 }),
        },
      ],
      [
        0.5,
        {
          lean: 18,
          spineLean: 30,
          headLean: -20,
          lLeg: 92,
          lKnee: 112,
          lAnkle: 22,
          rLeg: 40,
          rKnee: 116,
          rAnkle: 26,
          rToe: 30,
          ...both({ Arm: 40, Elbow: 60 }),
        },
      ],
      [0.75, {}],
    ],
    { over: GUARD },
  ),

  // ------------------------------------------------ the end of it
  ready: motion(1.6, [
    [0, {}, STAND],
    [
      0.5,
      {
        ...both({ Arm: 40, Elbow: 128, ArmRoll: 40, ArmOut: -6, Fist: 1 }),
        spineLean: 6,
        headLean: 6,
      },
      STAND,
    ],
    [
      0.8,
      { ...both({ Arm: 46, Elbow: 120, ArmRoll: 44, ArmOut: -8, Fist: 1 }), headTilt: 12 },
      STAND,
    ],
    [
      1.1,
      { ...both({ Arm: 46, Elbow: 120, ArmRoll: 44, ArmOut: -8, Fist: 1 }), headTilt: -12 },
      STAND,
    ],
    [1.6, {}, GUARD],
  ]),
  win: motion(2, [
    [0, {}, GUARD],
    [
      0.35,
      {
        rArm: 60,
        rElbow: 110,
        rFist: 1,
        spineLean: 12,
        headLean: 14,
        ...both({ Knee: 20, Leg: 14 }),
      },
      STAND,
    ],
    [
      0.62,
      {
        rArm: 172,
        rArmOut: 8,
        rElbow: 6,
        rFist: 1,
        rShrug: 18,
        chestLean: -10,
        headLean: -18,
        lArm: -6,
        lElbow: 70,
        lFist: 1,
      },
      STAND,
    ],
    [
      2,
      {
        rArm: 168,
        rArmOut: 10,
        rElbow: 10,
        rFist: 1,
        rShrug: 16,
        chestLean: -8,
        headLean: -14,
        lArm: -6,
        lElbow: 74,
        lFist: 1,
      },
      STAND,
    ],
  ]),
  lose: motion(1.4, [
    [0, {}, GUARD],
    [
      0.6,
      {
        lLeg: 70,
        lKnee: 96,
        lAnkle: 20,
        rLeg: 0,
        rKnee: 100,
        rAnkle: -30,
        spineLean: 30,
        headLean: 30,
        ...both({ Arm: 14, Elbow: 20, Fist: 0.4 }),
      },
      STAND,
    ],
    [
      1.4,
      {
        lLeg: 74,
        lKnee: 100,
        lAnkle: 22,
        rLeg: 2,
        rKnee: 104,
        rAnkle: -34,
        spineLean: 36,
        headLean: 36,
        ...both({ Arm: 18, Elbow: 16, Fist: 0.4 }),
      },
      STAND,
    ],
  ]),
} as const satisfies Readonly<Record<string, Motion>>;
export type MotionName = keyof typeof MOTIONS;

/** The motion of a name, or undefined where the name is a clip's or nobody's. */
export const motionNamed = (name: string): Motion | undefined =>
  Object.hasOwn(MOTIONS, name) ? MOTIONS[name as MotionName] : undefined;

const a3 = new Float32Array(CHANNELS);

/** The posture at a moment. Between two it goes round evenly, or, for a blow, leaves late and arrives hard. */
export function sampleMotion(one: Motion, seconds: number, out: Row): Row {
  const { at, rows, loop } = one;
  const n = rows.length;
  const t = loop
    ? ((seconds % one.seconds) + one.seconds) % one.seconds
    : Math.max(0, Math.min(one.seconds, seconds));
  let i = 0;
  while (i < n - 1 && (at[i + 1] as number) <= t) i += 1;
  const last = i === n - 1;
  if (last && !loop) return (out.set(rows[n - 1] as Row), out);
  const from = at[i] as number;
  const to = last ? one.seconds : (at[i + 1] as number);
  const k = to <= from ? 1 : (t - from) / (to - from);
  const a = rows[i] as Row;
  const b = rows[last ? 0 : i + 1] as Row;
  if (!loop)
    return mix(a, b, one.snap && to <= one.hit + 1e-6 ? k * k * (2 - k) : k * k * (3 - 2 * k), out);
  /* Through four of them, so a walk has no corner at a key. */
  const before = rows[(i - 1 + n) % n] as Row;
  const after = rows[(i + 2) % n] as Row;
  for (let c = 0; c < CHANNELS; c += 1) {
    const [p0, p1, p2, p3] = [
      before[c] as number,
      a[c] as number,
      b[c] as number,
      after[c] as number,
    ];
    a3[c] =
      0.5 *
      (2 * p1 +
        (p2 - p0) * k +
        (2 * p0 - 5 * p1 + 4 * p2 - p3) * k * k +
        (3 * p1 - p0 - 3 * p2 + p3) * k * k * k);
  }
  out.set(a3);
  return out;
}

export { mirrored };
export type { Field };
