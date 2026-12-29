/**
 * A person's body, and what they wear over it, as layers: each a distance, a colour and how fine it is cut.
 *
 * Every measure is a share of the body's unit, so a child and a giant are the same sentences read at another size. Skin
 * that is under cloth is not made at all, which is both fewer triangles and no knee through a trouser leg.
 */
import { ARM_OUT, indexOf } from './rig.ts';
import type { JointName, Point, Rig } from './rig.ts';
import { Blend, distanceOf } from './field.ts';
import type { Distance, Part } from './field.ts';
import type { Look } from './look.ts';
import type { Zone } from './zones.ts';

export interface Layer {
  readonly field: Distance;
  /** What it is lit by, where that is not what it is: see `surfaceOf`. */
  readonly shade?: Distance;
  readonly low: Point;
  readonly high: Point;
  readonly cell: number;
  readonly color: string | ((x: number, y: number, z: number) => string);
  readonly roughness: number;
  /** What of somebody it is, for dressing that and nothing else. */
  readonly zone: Zone;
  /** Carried whole by this joint, where it is not skin that bends. */
  readonly joint?: JointName;
  /** Cloth, which hides the skin under it. */
  readonly covers?: boolean;
  readonly skin?: boolean;
}

export interface Body {
  /** Told which points are asked about next, so that only the parts near them answer. */
  readonly focus: (x: number, y: number, z: number, r: number) => void;
  /** Everything that bends with a joint, which is where a vertex gets its weights from. */
  readonly parts: readonly Part[];
  /** How high the body ends between the legs. */
  readonly crotch: number;
  readonly layers: readonly Layer[];
}

const SIN = Math.sin((ARM_OUT * Math.PI) / 180);
const COS = Math.cos((ARM_OUT * Math.PI) / 180);

/** How far round a hem is, for somebody of ordinary height, in metres. */
const ROUNDS = 0.014;

export function bodyOf(rig: Rig, look: Look): Body {
  const u = rig.unit;
  const h = u * rig.proportions.head;
  const { build: f, muscle: m, figure: g } = look;
  const p = (name: JointName): Point => rig.at[indexOf(name)] as Point;
  const off = (point: Point, x: number, y: number, z: number, by = u): Point => [
    point[0] + x * by,
    point[1] + y * by,
    point[2] + z * by,
  ];
  const limb = (
    joint: JointName,
    a: Point,
    b: Point,
    ra: number,
    rb: number,
    soft = 0.03,
  ): Part => ({
    joint: indexOf(joint),
    a,
    b,
    r: [ra * u, rb * u, 0],
    egg: false,
    sin: 0,
    cos: 1,
    soft: soft * u,
  });
  const egg = (
    joint: JointName,
    at: Point,
    x: number,
    y: number,
    z: number,
    soft = 0.03,
    side = 0,
    by = u,
  ): Part => ({
    joint: indexOf(joint),
    a: at,
    b: at,
    r: [x * by, y * by, z * by],
    egg: true,
    sin: side * SIN,
    cos: side === 0 ? 1 : COS,
    soft: soft * by,
  });

  const hips = p('hips');
  const spine = p('spine');
  const chest = p('chest');
  const neck = p('neck');
  const head = p('head');
  const broad = look.shoulders ** 0.7;

  const torso: Part[] = [
    egg(
      'hips',
      off(hips, 0, 0.004, -0.004),
      0.084 * (1 + f * 0.36 + g * 0.1),
      0.068,
      0.06 * (1 + f * 0.42),
    ),
    egg(
      'spine',
      off(spine, 0, 0.012, 0.002 + f * 0.012),
      0.07 * (1 + f * 0.58 - g * 0.14),
      0.088,
      0.05 * (1 + f * 0.95),
      0.05,
    ),
    egg(
      'chest',
      off(chest, 0, 0.045, 0),
      0.086 * broad * (1 + f * 0.2 + m * 0.09),
      0.106,
      0.06 * (1 + f * 0.28 + m * 0.14),
      0.05,
    ),
    limb(
      'chest',
      off(neck, 0, -0.03, -0.004),
      off(neck, 0, 0.004, -0.002),
      0.046 * (1 + m * 0.2 + f * 0.15),
      0.034 * (1 + m * 0.22 + f * 0.2),
      0.04,
    ),
  ];
  const arms: Part[] = [];
  const legs: Part[] = [];
  const hands: Record<'left' | 'right', Part[]> = { left: [], right: [] };
  const feet: Part[] = [];
  for (const [side, name] of [
    [1, 'left'],
    [-1, 'right'],
  ] as const) {
    const shoulder = p(`${name}UpperArm`);
    const elbow = p(`${name}LowerArm`);
    const wrist = p(`${name}Hand`);
    const knuckles = p(`${name}Fingers`);
    const along = (from: Point, by: number, z = 0): Point => [
      from[0] + side * SIN * by * u,
      from[1] - COS * by * u,
      from[2] + z * u,
    ];
    const swell = 1 + m * 0.3 + f * 0.26;
    torso.push(
      egg(
        'hips',
        off(hips, side * 0.042, -0.026, -0.028),
        0.046,
        0.05,
        0.044 * (1 + f * 0.25 + g * 0.2),
        0.04,
      ),
      limb(
        'chest',
        off(neck, side * 0.012, -0.018, -0.006),
        off(shoulder, -side * 0.022, 0.006, -0.002),
        0.03 * (1 + m * 0.4),
        0.026 * (1 + m * 0.2),
        0.04,
      ),
      egg(
        'chest',
        off(chest, side * 0.05, 0.03, -0.022),
        0.04 * broad,
        0.08,
        0.034 * (1 + m * 0.3),
        0.04,
      ),
      egg(
        'chest',
        off(chest, side * 0.036, 0.066, 0.034),
        0.044,
        0.036,
        0.019 * (0.5 + m * 1.5),
        0.03,
      ),
    );
    if (g > 0.3)
      torso.push(
        egg(
          'chest',
          off(chest, side * 0.037, 0.052, 0.038 + g * 0.014),
          0.036,
          0.036,
          0.03 * g + 0.006,
          0.026,
        ),
      );
    arms.push(
      egg(
        `${name}UpperArm`,
        off(shoulder, side * 0.001, -0.006, 0),
        0.0335 * swell,
        0.036 * swell,
        0.0345 * swell,
        0.03,
      ),
      limb(`${name}UpperArm`, shoulder, elbow, 0.031 * swell, 0.0245 * (1 + f * 0.2), 0.03),
      egg(
        `${name}UpperArm`,
        along(shoulder, 0.08, 0.006),
        0.027 * swell,
        0.052,
        0.029 * swell,
        0.03,
        side,
      ),
      limb(
        `${name}LowerArm`,
        elbow,
        along(elbow, 0.045),
        0.0245 * (1 + f * 0.2),
        0.0275 * (1 + m * 0.22 + f * 0.15),
        0.02,
      ),
      limb(
        `${name}LowerArm`,
        along(elbow, 0.045),
        wrist,
        0.0275 * (1 + m * 0.22 + f * 0.15),
        0.0172 * (1 + f * 0.15),
        0.02,
      ),
    );
    hands[name].push(
      limb(
        `${name}LowerArm`,
        along(wrist, -0.03),
        wrist,
        0.0178 * (1 + f * 0.15),
        0.0165 * (1 + f * 0.15),
        0.012,
      ),
      egg(`${name}Hand`, along(wrist, 0.028), 0.0125, 0.031, 0.0235, 0.014, side),
      limb(
        `${name}Hand`,
        along(wrist, 0.01, 0.017),
        along(wrist, 0.029, 0.0285),
        0.0092,
        0.0078,
        0.012,
      ),
      /* Along the first finger and not away from it: a fist closes over four fingers, and the thumb stays where it is. */
      limb(
        `${name}Hand`,
        along(wrist, 0.029, 0.0285),
        along(wrist, 0.0455, 0.0275),
        0.0075,
        0.0064,
        0.006,
      ),
      ...[-0.0178, -0.0062, 0.0055, 0.0168].map((z, i) =>
        limb(
          `${name}Fingers`,
          along(knuckles, -0.004, z),
          along(knuckles, [0.032, 0.041, 0.044, 0.038][i] as number, z * 1.06),
          0.0072,
          0.0058,
          0.0045,
        ),
      ),
    );
    const hip = p(`${name}UpperLeg`);
    const knee = p(`${name}LowerLeg`);
    const ankle = p(`${name}Foot`);
    const toe = p(`${name}Toe`);
    const thick = 1 + f * 0.42 + m * 0.14 + g * 0.1;
    const down = (from: Point, to: Point, t: number, z = 0): Point => [
      from[0] + (to[0] - from[0]) * t,
      from[1] + (to[1] - from[1]) * t,
      from[2] + (to[2] - from[2]) * t + z * u,
    ];
    legs.push(
      limb(
        `${name}UpperLeg`,
        off(hip, side * 0.004, -0.01, 0),
        knee,
        0.0555 * thick,
        0.0345 * (1 + f * 0.25),
        0.045,
      ),
      egg(`${name}UpperLeg`, down(hip, knee, 0.4, 0.008), 0.047 * thick, 0.1, 0.048 * thick, 0.04),
      limb(`${name}LowerLeg`, knee, ankle, 0.0335 * (1 + f * 0.22), 0.0205 * (1 + f * 0.15), 0.03),
      egg(
        `${name}LowerLeg`,
        down(knee, ankle, 0.27, -0.01),
        0.0315 * (1 + m * 0.22 + f * 0.2),
        0.078,
        0.034 * (1 + m * 0.22 + f * 0.2),
        0.03,
      ),
    );
    feet.push(
      limb(`${name}LowerLeg`, down(ankle, knee, 0.14), ankle, 0.022, 0.0215, 0.02),
      egg(`${name}Foot`, [ankle[0], 0.023 * u, 0.022 * u], 0.0255, 0.022, 0.058, 0.025),
      egg(`${name}Toe`, [toe[0], 0.014 * u, toe[2] + 0.008 * u], 0.0275, 0.0135, 0.034, 0.02),
    );
  }
  const main = [...torso, ...arms, ...legs];
  const blends: Blend[] = [];
  const blend = (parts: readonly Part[]): Distance => {
    const made = new Blend(parts);
    blends.push(made);
    return made.at;
  };
  const body = blend(main);
  const foot = blend(feet);

  // ---------------------------------------------------------------- the head
  const c = off(head, 0, 0.062, 0.004, h);
  const on = (x: number, y: number, z: number): Point => off(c, x, y, z, h);
  const bone = (a: Point, b: Point, ra: number, rb: number, soft: number): Part => ({
    ...limb('head', a, b, 0, 0),
    r: [ra * h, rb * h, 0],
    soft: soft * h,
  });
  const ball = (at: Point, x: number, y: number, z: number, soft: number): Part =>
    egg('head', at, x, y, z, soft, 0, h);
  const wide = 1 + f * 0.1 - g * 0.04;
  const skull = [ball(on(0, 0.012, -0.008), 0.0535, 0.062, 0.0655, 0.02)];
  const face: Part[] = [
    ...skull,
    ball(on(0, -0.024, 0.014), 0.0425 * wide, 0.048, 0.044, 0.03),
    ball(on(0, -0.05, 0.02), 0.0305 * wide * (1 + (1 - g) * 0.12), 0.0215, 0.03, 0.024),
    ball(on(0, -0.061, 0.037), 0.0125, 0.0095, 0.011, 0.016),
    bone(on(0, 0.008, 0.0525), on(0, -0.0165, 0.064), 0.0046, 0.0074, 0.009),
    bone(on(0.0145, -0.0375, 0.0505), on(-0.0145, -0.0375, 0.0505), 0.0058, 0.0058, 0.008),
  ];
  for (const side of [1, -1])
    face.push(
      ball(on(side * 0.0285, -0.0165, 0.0315), 0.017, 0.015, 0.0155, 0.02),
      ball(on(side * 0.0072, -0.0185, 0.0585), 0.0054, 0.0046, 0.006, 0.006),
      bone(
        on(side * 0.011, 0.0165, 0.0515),
        on(side * 0.0345, 0.0145, 0.037),
        0.0072 - g * 0.002,
        0.0062,
        0.012,
      ),
      ball(on(side * 0.0555, -0.008, -0.004), 0.0058, 0.0165, 0.0105, 0.006),
    );
  const throat = limb(
    'neck',
    off(neck, 0, -0.034, -0.006),
    off(head, 0, 0.012, 0),
    0.0335 * (1 + m * 0.22 + f * 0.2),
    0.0312 * (1 + m * 0.16 + f * 0.2),
    0.02,
  );
  const eyes = [1, -1].map((side) => on(side * 0.0208, 0.0005, 0.0438));
  const visage = blend([throat, ...face]);
  const faceField: Distance = (x, y, z) => {
    let d = visage(x, y, z);
    /* The sockets are taken out, or an eye is a ball stuck on a mask. */
    for (const eye of eyes) {
      const hole =
        Math.hypot(
          (x - eye[0]) / 1.34,
          (y - eye[1] + 0.0006 * h) / 0.62,
          z - (eye[2] + 0.005 * h),
        ) -
        0.0098 * h;
      const k = Math.max(0, 0.006 * h - Math.abs(-hole - d)) / (0.006 * h);
      d = Math.max(-hole, d) + k * k * 0.006 * h * 0.25;
    }
    return d;
  };

  /** How far forward the face goes at a height and to a side, so that what lies on it does. */
  const front = (x: number, y: number): number => {
    let [near, far] = [0, 0.1 * h];
    for (let i = 0; i < 18; i += 1) {
      const z = (near + far) / 2;
      if (distanceOf([throat, ...face], c[0] + x * h, c[1] + y * h, c[2] + z) < 0) near = z;
      else far = z;
    }
    return near / h;
  };
  const laid = (x: number, y: number, over: number): Point => on(x, y, front(x, y) + over);
  const mouth = [
    bone(
      laid(-0.0155, -0.0372, -0.0016),
      on(0, -0.0362, front(0.0085, -0.0372) + 0.0012),
      0.0019,
      0.0034,
      0.004,
    ),
    bone(
      on(0, -0.0362, front(0.0085, -0.0372) + 0.0012),
      laid(0.0155, -0.0372, -0.0016),
      0.0034,
      0.0019,
      0.004,
    ),
    bone(laid(-0.0085, -0.0412, -0.0016), laid(0.0085, -0.0412, -0.0016), 0.0032, 0.0032, 0.004),
  ];

  // ---------------------------------------------------------------- where things end
  const collar = neck[1] - 0.02 * u;
  const waist = hips[1] + 0.05 * u;
  const shoulderX = p('leftUpperArm')[0];
  const shoulderY = p('leftUpperArm')[1];
  const alongArm = (x: number, y: number): number =>
    ((Math.abs(x) - shoulderX) * SIN + (shoulderY - y) * COS) / u;
  const armReach = (0.163 + 0.147) * rig.proportions.arms;
  /** Nought where an arm is cut, so that only an arm is and not the side next to it. */
  const sleeve = (x: number, y: number, at: number): number =>
    Math.min((alongArm(x, y) - at) * u, Math.abs(x) - shoulderX * 0.97);
  const wristAt = armReach - 0.012;
  /** The farther out of two, with the corner between them taken off: cut finer than a cell of its surface is, a hem is a saw. */
  const rounded = (a: number, b: number, far = ROUNDS): number => {
    const h = Math.max(0, 1 - Math.abs(a - b) / (far * u));
    return Math.max(a, b) + (h * h * far * u) / 4;
  };
  /**
   * A forearm and a hand are two skins, and where one ended and the other began there was a rim round every wrist. So the hand begins inside
   * the forearm, `INSIDE` up it, and the forearm goes in under the hand before it ends: they cross at a slant, and nothing is seen of either end.
   */
  const INSIDE = 0.034;
  const under = (x: number, y: number): number => {
    if (Math.abs(x) < shoulderX * 0.97) return 0;
    const t = Math.max(0, Math.min(1, (alongArm(x, y) - armReach + INSIDE) / (INSIDE - 0.014)));
    return t * t * (3 - 2 * t) * 0.0046 * u;
  };
  const neckline = (x: number, y: number, z: number, r: number, drop = 0): number =>
    r * u - Math.hypot(x, y - (neck[1] + 0.014 * u - drop * u), z - 0.012 * u);

  const box = (low: readonly number[], high: readonly number[]): { low: Point; high: Point } => ({
    low: low as unknown as Point,
    high: high as unknown as Point,
  });
  const reach = p('leftFingers')[0] + 0.03 * u;
  const deep = 0.14 * u * (1 + f * 0.5);
  const all = box([-reach, -0.01 * u, -deep], [reach, neck[1] + 0.03 * u, deep]);
  const CELL = 0.0118 * u;
  const layers: Layer[] = [];
  /**
   * Two thighs that stand close run into one, and a step would stretch what is between them from knee to knee. So from
   * the crotch down there is a gap, as thin as the surface can still see, and each leg and its cloth is its own.
   */
  const crotch = hips[1] - 0.056 * u;
  const parted = (x: number, y: number, seat = 0, wide = 0.0085): number =>
    /* It opens slowly, or its end is a hole before them. */
    Math.min(wide * u, (crotch - seat - y) * 0.12) - Math.abs(x);
  /* Where cloth hides the legs from above. Skin under it stops short of it, or the two would end in one plane. */
  let clothed = Infinity;

  // skin
  layers.push(
    {
      field: (x, y, z) =>
        Math.max(
          body(x, y, z) + under(x, y),
          y > clothed ? parted(x, y, -0.014 * u, 0.0165) : parted(x, y),
          sleeve(x, y, wristAt),
          y - collar - 0.03 * u,
          p('leftFoot')[1] - 0.012 * u - y,
        ),
      ...all,
      cell: CELL,
      color: look.skin,
      zone: 'skin',
      roughness: 0.62,
      skin: true,
    },
    {
      field: faceField,
      ...box(on(-0.075, -0.16, -0.085), on(0.075, 0.085, 0.085)),
      cell: 0.005 * h,
      color: (x, y, z) => {
        const cheek =
          Math.hypot(Math.abs(x) - 0.031 * h, y - (c[1] - 0.02 * h), z - (c[2] + 0.04 * h)) / h;
        return blended(look.skin, '#c4503e', Math.max(0, 0.16 - cheek * 5));
      },
      zone: 'skin',
      roughness: 0.55,
      skin: true,
    },
  );
  if (look.shoes === 'none')
    layers.push({
      field: (x, y, z) => Math.max(foot(x, y, z), y - p('leftFoot')[1] - 0.034 * u),
      ...box([-0.12 * u, -0.005 * u, -0.06 * u], [0.12 * u, 0.09 * u, 0.15 * u]),
      cell: 0.0062 * u,
      color: look.skin,
      zone: 'skin',
      roughness: 0.62,
      skin: true,
    });
  for (const [side, name] of [
    [1, 'left'],
    [-1, 'right'],
  ] as const) {
    const parts = hands[name];
    const hand = blend(parts);
    const wrist = p(`${name}Hand`);
    const ends = [wrist[0] + side * 0.12 * u, wrist[0] - side * 0.05 * u];
    const around = box(
      [Math.min(...ends), wrist[1] - 0.12 * u, -0.06 * u],
      [Math.max(...ends), wrist[1] + 0.06 * u, 0.07 * u],
    );
    const field: Distance = (x, y, z) =>
      Math.max(hand(x, y, z), (armReach - INSIDE - alongArm(x, y)) * u);
    if (look.hands === 'mitts') {
      const fist = [
        wrist[0] + side * SIN * 0.05 * u,
        wrist[1] - COS * 0.05 * u,
        0.004 * u,
      ] as const;
      const mitt = [
        egg(`${name}Hand`, fist, 0.031, 0.047, 0.042, 0.02, side),
        egg(
          `${name}Hand`,
          [fist[0] - side * 0.01 * u, fist[1] + 0.02 * u, 0.034 * u],
          0.016,
          0.03,
          0.017,
          0.012,
          side,
        ),
        limb(
          `${name}Hand`,
          [wrist[0] - side * SIN * 0.035 * u, wrist[1] + COS * 0.035 * u, 0],
          wrist,
          0.0265,
          0.027,
          0.02,
        ),
      ];
      layers.push({
        field: (x, y, z) => distanceOf(mitt, x, y, z),
        ...around,
        cell: 0.006 * u,
        color: (x, y) => (alongArm(x, y) < armReach + 0.002 ? look.accent : look.handsColor),
        zone: 'hands',
        roughness: 0.38,
        joint: `${name}Hand`,
        covers: true,
      });
    } else if (look.hands === 'gloves')
      layers.push({
        field: (x, y, z) =>
          Math.max(hand(x, y, z) - 0.0032 * u, (wristAt - 0.02 - alongArm(x, y)) * u),
        ...around,
        cell: 0.0038 * u,
        color: look.handsColor,
        zone: 'hands',
        roughness: 0.7,
      });
    else
      layers.push({
        field,
        ...around,
        cell: 0.0037 * u,
        color: look.skin,
        zone: 'skin',
        roughness: 0.6,
        skin: true,
      });
  }

  // legs
  const legAt = (name: JointName, t: number): number => {
    const [a, b] = [p('leftUpperLeg')[1], p(name)[1]];
    return a + (b - a) * t;
  };
  const ankleY = p('leftFoot')[1];
  if (look.bottoms !== 'none' && look.bottoms !== 'skirt') {
    const cut =
      look.bottoms === 'shorts'
        ? legAt('leftLowerLeg', 0.72)
        : ankleY + (look.shoes === 'boots' ? 0.078 : -0.004) * u;
    clothed = cut + 0.012 * u;
    const loose = look.bottoms === 'loose' ? 0.016 : look.bottoms === 'shorts' ? 0.011 : 0.0055;
    const seat = look.bottoms === 'loose' ? 0.022 * u : 0.004 * u;
    const legs = (x: number, y: number, z: number, gap: number): number => {
      const low = Math.max(0, Math.min(1, (waist - y) / (0.2 * u)));
      const d = Math.min(
        body(x, y, z),
        y < ankleY + 0.1 * u ? foot(x, y, z) - 0.004 * u : Infinity,
      );
      const fold =
        Math.sin(y * (46 / u) + Math.abs(x) * (30 / u)) * Math.sin(z * (38 / u)) * 0.0011 * u * low;
      return Math.max(
        d - (0.0055 + (loose - 0.0055) * low) * u - fold,
        gap,
        y - waist,
        cut - y,
        Math.abs(x) - 0.155 * u,
      );
    };
    layers.push({
      field: (x, y, z) => legs(x, y, z, parted(x, y, seat)),
      /* Where it opens it is lit as the front of them: two walls that face each other over a finger are a hole. */
      shade: (x, y, z) =>
        legs(x, y, z, y > crotch - seat - 0.08 * u ? -Infinity : parted(x, y, seat)),
      ...box([-0.17 * u, cut - 0.02 * u, -deep], [0.17 * u, waist + 0.02 * u, deep]),
      cell: CELL,
      color: look.bottomsColor,
      zone: 'bottoms',
      roughness: 0.88,
      covers: true,
    });
  }
  if (look.bottoms === 'skirt' || look.top === 'coat') {
    const coat = look.top === 'coat';
    const top = waist + 0.004 * u;
    const hem = legAt('leftLowerLeg', coat ? 1.18 : 0.78);
    const flare: Distance = (x, y, z) => {
      const t = Math.max(0, Math.min(1, (top - y) / (top - hem)));
      const rx = (0.08 * (1 + f * 0.5) + (coat ? 0.052 : 0.07) * t ** 0.8 + 0.014) * u;
      const rz = (0.062 * (1 + f * 0.6) + (coat ? 0.044 : 0.066) * t ** 0.8 + 0.012) * u;
      const k = Math.hypot(x / rx, z / rz);
      const wave = Math.sin(Math.atan2(z, x) * 9) * 0.004 * u * t;
      const d = (k - 1) * Math.min(rx, rz) + wave;
      const shell = Math.abs(d) - 0.0082 * u;
      return Math.max(
        shell,
        y - top,
        hem - y,
        coat ? Math.min(0.012 * u + t * 0.02 * u - Math.abs(x), z) : -Infinity,
      );
    };
    layers.push({
      field: flare,
      ...box([-0.2 * u, hem - 0.02 * u, -0.18 * u], [0.2 * u, top + 0.02 * u, 0.18 * u]),
      cell: CELL * 0.86,
      color: coat ? look.topColor : look.bottomsColor,
      zone: coat ? 'top' : 'bottoms',
      roughness: 0.85,
    });
  }

  // feet
  if (look.shoes !== 'none') {
    const tall = look.shoes === 'boots' ? ankleY + 0.1 * u : ankleY + 0.012 * u;
    const shafts = legs.filter((_, i) => i % 4 >= 2);
    const shoe: Distance = (x, y, z) => {
      const d = foot(x, y, z);
      const upper =
        look.shoes === 'boots' && y > ankleY - 0.02 * u
          ? Math.min(d, distanceOf(shafts, x, y, z))
          : d;
      /* The sole goes out a little and is flat underneath, which is what says it is a shoe and not a sock. */
      const sole = Math.max(d - 0.0098 * u, y - 0.0125 * u);
      return Math.max(Math.min(upper - 0.0068 * u, sole), y - tall, 0.0005 * u - y);
    };
    layers.push({
      field: shoe,
      ...box([-0.14 * u, -0.012 * u, -0.07 * u], [0.14 * u, tall + 0.015 * u, 0.16 * u]),
      cell: 0.0062 * u,
      color: (_, y) =>
        y < 0.0115 * u ? (look.shoes === 'boots' ? '#1d1a18' : '#f1efe9') : look.shoesColor,
      zone: 'shoes',
      roughness: look.shoes === 'boots' ? 0.5 : 0.7,
      covers: true,
    });
  }

  // over the chest
  if (look.top !== 'none') {
    const thick = {
      none: 0,
      vest: 0.0055,
      tshirt: 0.0075,
      shirt: 0.0075,
      jacket: 0.014,
      coat: 0.0155,
      plates: 0.0125,
    }[look.top];
    const cut =
      look.top === 'vest'
        ? 0.012
        : look.top === 'tshirt'
          ? 0.094
          : look.top === 'plates'
            ? 0.045
            : wristAt - 0.004;
    const hem =
      look.top === 'coat'
        ? waist - 0.012 * u
        : look.top === 'plates'
          ? waist - 0.016 * u
          : /* A vest is as thin as what it would lie over, so it is tucked in. */
            look.top === 'vest' && look.bottoms !== 'none'
            ? waist - 0.012 * u
            : hips[1] + (look.top === 'jacket' ? 0.004 : -0.008) * u;
    const open = look.top === 'jacket' || look.top === 'coat';
    const cloth: Distance = (x, y, z) => {
      const below = Math.max(0, Math.min(1, (chest[1] + 0.03 * u - y) / (0.14 * u)));
      const fold = Math.sin(y * (52 / u) + x * (24 / u)) * 0.0009 * u * below;
      const d = body(x, y, z) - (thick + (look.top === 'vest' ? 0.001 : 0.005) * below) * u - fold;
      const throatCut = neckline(
        x,
        y,
        z,
        look.top === 'vest' ? 0.064 : open ? 0.05 : 0.045,
        open ? -0.004 : 0,
      );
      const front = open
        ? Math.min(0.0065 * u + Math.max(0, y - chest[1]) * 0.42 - Math.abs(x), z)
        : -Infinity;
      return Math.max(
        rounded(rounded(d, hem - y), Math.max(sleeve(x, y, cut), throatCut), ROUNDS * 1.7),
        front,
        y - neck[1] - 0.012 * u,
      );
    };
    layers.push({
      field: cloth,
      ...box([-reach, hem - 0.02 * u, -deep], [reach, neck[1] + 0.03 * u, deep]),
      cell: CELL * 0.95,
      color: look.topColor,
      zone: 'top',
      roughness: look.top === 'plates' ? 0.42 : 0.86,
      covers: true,
    });
    if (open) {
      const inner: Distance = (x, y, z) =>
        Math.max(
          body(x, y, z) - 0.0052 * u,
          hem + 0.006 * u - y,
          neckline(x, y, z, 0.047),
          Math.abs(x) - 0.06 * u,
          -z,
        );
      layers.push({
        field: inner,
        ...box([-0.08 * u, hem, -0.01 * u], [0.08 * u, neck[1] + 0.03 * u, deep]),
        cell: CELL * 0.95,
        color: look.accent,
        zone: 'trim',
        roughness: 0.88,
        covers: true,
      });
    }
    if (look.top === 'plates') {
      const plates = [1, -1].flatMap((side) => [
        egg('chest', off(chest, side * 0.034, 0.06, 0.03), 0.05, 0.046, 0.036, 0.014),
        egg('chest', off(chest, side * 0.034, 0.05, -0.028), 0.05, 0.056, 0.034, 0.014),
      ]);
      layers.push({
        field: (x, y, z) => distanceOf(plates, x, y, z) - 0.006 * u,
        ...box([-0.12 * u, chest[1] - 0.03 * u, -deep], [0.12 * u, chest[1] + 0.14 * u, deep]),
        cell: CELL * 0.8,
        color: look.accent,
        zone: 'trim',
        roughness: 0.3,
        covers: true,
      });
      for (const [side, name] of [
        [1, 'left'],
        [-1, 'right'],
      ] as const) {
        const at = off(p(`${name}UpperArm`), side * 0.01, 0.006, 0);
        const pad = [egg(`${name}UpperArm`, at, 0.056, 0.047, 0.054, 0.01, side)];
        layers.push({
          field: (x, y, z) =>
            Math.max(distanceOf(pad, x, y, z), at[1] - 0.018 * u - y - side * (x - at[0]) * 0.6),
          ...box(
            [at[0] - 0.08 * u, at[1] - 0.08 * u, -0.08 * u],
            [at[0] + 0.08 * u, at[1] + 0.08 * u, 0.08 * u],
          ),
          cell: CELL * 0.7,
          color: look.accent,
          zone: 'trim',
          roughness: 0.3,
          joint: `${name}UpperArm`,
        });
      }
    }
  }
  /* Nobody sees the belt under a shirt that hangs over it, until they run and it comes through. */
  if (look.bottoms !== 'none' && look.top !== 'tshirt' && look.top !== 'shirt') {
    const at = waist - 0.012 * u;
    layers.push({
      field: (x, y, z) =>
        Math.max(body(x, y, z) - 0.0098 * u, Math.abs(y - at) - 0.0105 * u, Math.abs(x) - 0.15 * u),
      ...box([-0.16 * u, at - 0.025 * u, -deep], [0.16 * u, at + 0.025 * u, deep]),
      cell: 0.0062 * u,
      color: (x, _, z) => (z > 0 && Math.abs(x) < 0.013 * u ? '#cfc7b4' : look.accent),
      zone: 'trim',
      roughness: 0.6,
    });
  }

  // ---------------------------------------------------------------- hair and hats
  layers.push({
    field: (x, y, z) => distanceOf(mouth, x, y, z),
    ...box(on(-0.024, -0.05, 0.03), on(0.024, -0.026, 0.08)),
    cell: 0.0019 * h,
    color: blended(look.skin, '#93332f', 0.42 + g * 0.3),
    zone: 'skin',
    roughness: 0.4,
    joint: 'head',
  });
  const brow = (side: number): Part[] => [
    bone(
      laid(side * 0.0102, 0.0195, 0.0002),
      laid(side * 0.0215, 0.0232, 0.0002),
      0.003 - g * 0.0009,
      0.0028 - g * 0.0008,
      0.002,
    ),
    bone(
      laid(side * 0.0215, 0.0232, 0.0002),
      laid(side * 0.0335, 0.0182, 0.0002),
      0.0028 - g * 0.0008,
      0.0013,
      0.002,
    ),
  ];
  const brows: readonly [Part[], Part[]] = [brow(1), brow(-1)];
  const top = c[1];
  const dome: Distance = (x, y, z) => distanceOf(skull, x, y, z);
  /** Below nought where hair grows: over the crown, down the back, and not over the face or the ears. */
  const scalp = (x: number, y: number, z: number): number => {
    const fore = z - c[2];
    const side = Math.abs(x) / h;
    /* A fringe that is not a ruler's edge, a temple that goes back, and a little down in front of the ear. */
    const line =
      fore > 0
        ? 0.0405 -
          side * 0.05 +
          Math.sin((x / h) * 210) * 0.0017 +
          (side > 0.04 ? (0.04 - side) * 2.4 : 0)
        : -0.02 + Math.min(0, fore / h) * 0.5;
    const ear = Math.abs(fore) < 0.026 * h ? 0.01 : -1;
    return (top + (fore > -0.012 * h ? Math.max(line, ear) : line) * h - y) * 0.8;
  };
  const headBox = box(on(-0.1, -0.12, -0.14), on(0.1, 0.13, 0.11));
  const hairLayer = (field: Distance, more: Partial<Layer> = {}): void =>
    void layers.push({
      field,
      ...headBox,
      cell: 0.0048 * h,
      color: look.hairColor,
      zone: 'hair',
      roughness: 0.58,
      joint: 'head',
      ...more,
    });
  const strand = (x: number, y: number, z: number, deepness: number): number =>
    Math.sin(Math.atan2(x, z - c[2] + 0.02 * h) * 26 + y * (40 / h)) * deepness * h;
  const worn = look.headwear === 'cap' || look.headwear === 'hat' || look.headwear === 'helmet';
  if (look.hair !== 'none') {
    const thick =
      {
        none: 0,
        buzz: 0.0024,
        short: 0.0105,
        swept: 0.0115,
        curly: 0.02,
        long: 0.0115,
        ponytail: 0.0062,
        bun: 0.0062,
        crest: 0.0024,
      }[look.hair] * (worn ? 0.35 : 1);
    const cap: Distance = (x, y, z) => {
      const styled = look.hair === 'short' || look.hair === 'swept';
      /* Cut close at the sides and fuller on top, and to one side of where it is parted. */
      const up = Math.max(0, Math.min(1, (y - top + 0.012 * h) / (0.05 * h)));
      const rise = styled
        ? thick * (0.32 + 0.68 * up - 1) +
          Math.max(0, (y - top) / h) * 0.13 +
          Math.max(0, (z - c[2]) / h) * up * (look.hair === 'swept' ? 0.3 : 0.12) +
          Math.max(-0.02, x / h) * up * 0.07
        : 0;
      const lump =
        look.hair === 'curly'
          ? Math.sin(x * (95 / h)) * Math.sin(y * (88 / h)) * Math.sin(z * (91 / h)) * 0.0075 * h
          : strand(x, y, z, look.hair === 'buzz' || look.hair === 'crest' ? 0 : 0.0011);
      return Math.max(dome(x, y, z) - (thick + (worn ? 0 : rise)) * h - lump, scalp(x, y, z));
    };
    hairLayer(cap);
    const tail = (parts: readonly Part[], carried: JointName | undefined, low = 0.3): void =>
      hairLayer((x, y, z) => distanceOf(parts, x, y, z) - strand(x, y, z, 0.0012), {
        ...box(on(-0.1, -low, -0.16), on(0.1, 0.1, 0.06)),
        ...(carried === undefined ? { joint: undefined } : { joint: carried }),
      });
    if (look.hair === 'long')
      tail(
        [
          bone(on(0, 0, -0.045), on(0, -0.13, -0.052), 0.05, 0.042, 0.02),
          bone(on(0.045, 0.01, -0.02), on(0.048, -0.1, -0.02), 0.017, 0.014, 0.02),
          bone(on(-0.045, 0.01, -0.02), on(-0.048, -0.1, -0.02), 0.017, 0.014, 0.02),
        ],
        'head',
      );
    if (look.hair === 'ponytail')
      tail(
        [
          bone(on(0, 0.035, -0.07), on(0, 0.03, -0.098), 0.013, 0.02, 0.01),
          bone(on(0, 0.03, -0.098), on(0, -0.11, -0.108), 0.021, 0.009, 0.02),
        ],
        'head',
      );
    if (look.hair === 'bun')
      tail([ball(on(0, 0.052, -0.068), 0.026, 0.025, 0.025, 0.01)], 'head', 0.05);
    if (look.hair === 'crest')
      hairLayer((x, y, z) =>
        Math.max(
          dome(x, y, z) - 0.042 * h - strand(x, y, z, 0.004),
          Math.abs(x) - 0.0095 * h,
          top - 0.004 * h - y,
          scalp(x, y, z),
        ),
      );
    for (const side of [1, -1])
      hairLayer((x, y, z) => distanceOf(brows[side === 1 ? 0 : 1], x, y, z), {
        ...box(on(side * 0.022 - 0.02, 0.004, 0.03), on(side * 0.022 + 0.02, 0.032, 0.07)),
        cell: 0.002 * h,
      });
  }
  if (look.beard)
    hairLayer(
      (x, y, z) =>
        Math.max(
          distanceOf(face.slice(1, 4), x, y, z) - 0.0058 * h - strand(x, y, z, 0.0011),
          y - top + 0.0265 * h,
          c[2] + 0.002 * h - z,
          0.0085 * h - Math.hypot(x * 0.5, y - (top - 0.0375 * h)),
        ),
      { ...box(on(-0.06, -0.1, -0.01), on(0.06, -0.01, 0.08)), cell: 0.0036 * h },
    );
  if (look.headwear === 'band')
    hairLayer(
      (x, y, z) =>
        Math.max(
          Math.min(dome(x, y, z), distanceOf(face.slice(0, 2), x, y, z)) - 0.0142 * h,
          Math.abs(y - top - 0.031 * h) - 0.0085 * h,
        ),
      { color: look.headwearColor, roughness: 0.8, zone: 'headwear' },
    );
  if (worn) {
    const line = look.headwear === 'helmet' ? -0.012 : 0.024;
    const visor =
      look.headwear === 'cap'
        ? [ball(on(0, 0.027, 0.062), 0.044, 0.005, 0.046, 0.008)]
        : look.headwear === 'hat'
          ? [ball(on(0, 0.028, -0.004), 0.108, 0.0055, 0.112, 0.012)]
          : [];
    const crown: Distance = (x, y, z) => {
      const shell = Math.max(
        dome(x, y, z) - (look.headwear === 'helmet' ? 0.0165 : 0.0125) * h,
        top + (line + (look.headwear === 'helmet' && z > c[2] + 0.02 * h ? 0.045 : 0)) * h - y,
      );
      return visor.length === 0 ? shell : joinedOver(shell, distanceOf(visor, x, y, z), 0.006 * h);
    };
    hairLayer(crown, {
      ...box(on(-0.13, -0.04, -0.14), on(0.13, 0.12, 0.13)),
      color: look.headwearColor,
      zone: 'headwear',
      roughness: look.headwear === 'helmet' ? 0.28 : 0.82,
    });
  }
  return {
    focus: (x, y, z, r) => {
      for (const one of blends) one.focus(x, y, z, r);
    },
    crotch,
    parts: [...main, ...feet, ...hands.left, ...hands.right, throat, ...face],
    layers,
  };
}

const joinedOver = (a: number, b: number, soft: number): number => {
  const k = Math.max(0, soft - Math.abs(a - b)) / soft;
  return Math.min(a, b) - (k * k * soft) / 4;
};

const channel = (hex: string, at: number): number => Number.parseInt(hex.slice(at, at + 2), 16);
/** One colour some of the way to another. */
export function blended(a: string, b: string, t: number): string {
  if (t <= 0) return a;
  return `#${[1, 3, 5]
    .map((at) =>
      Math.round(channel(a, at) + (channel(b, at) - channel(a, at)) * t)
        .toString(16)
        .padStart(2, '0'),
    )
    .join('')}`;
}

/** Where the eyes are, and how large, for whoever draws them. */
export function eyesOf(rig: Rig): { readonly at: readonly Point[]; readonly radius: number } {
  const h = rig.unit * rig.proportions.head;
  const head = rig.at[indexOf('head')] as Point;
  return {
    at: [1, -1].map((side): Point => [
      side * 0.0208 * h,
      head[1] + (0.062 + 0.0005) * h,
      head[2] + (0.004 + 0.0438) * h,
    ]),
    radius: 0.0122 * h,
  };
}
