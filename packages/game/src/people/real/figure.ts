/**
 * A real person as meshes: the shared body in their own shape, painted from the colours they were given, dressed in what
 * they wear, with eyes that turn, lids that close and hair that swings.
 *
 * It answers the same thing a simple person's maker does (`../figure.ts`), so whoever poses, dresses and draws people does not
 * know which kind somebody is. What is more is said beside it: joints after the ones every person has, and hair as a mesh
 * of its own, because strands are cut out of a picture and nothing else on them is.
 */
import { withSkinCurvature } from '@driftengine/core';
import type { MeshData } from '@driftengine/drft';
import { linearColor } from '../../runtime/math.ts';
import { JOINTS } from '../rig.ts';
import type { Figure } from '../figure.ts';
import { clothOf } from '../drape.ts';
import type { Look } from '../look.ts';
import { supportOf } from '../support.ts';
import type { Zone, ZoneRun } from '../zones.ts';
import { coveredBy, insideOf, turnedIn } from './cloth.ts';
import { cuffed } from './cuffs.ts';
import { followLegs } from './follow.ts';
import { ROOTS } from './cut.ts';
import { HAIR_JOINTS, hairOf, shellOf } from './hair.ts';
import { locksOf, skullOf } from './locks.ts';
import type { Fineness } from './hair.ts';
import type { PersonFile } from './file.ts';
import { doesOf } from './does.ts';
import { laidOver } from './belt.ts';
import { amountsOf, dice, facing, mixed, stanceOf, stood } from './shape.ts';

type Colour = [number, number, number];

/** What of a wardrobe each part of it is drawn with: the cloth of its zone, the trim, or the sole of a shoe. */
const PARTS = ['own', 'trim', 'sole', 'dark'] as const;

const linear = (hex: string): Colour => {
  const out: Colour = [0, 0, 0];
  linearColor(hex, out);
  return out;
};
const mix = (a: Colour, b: readonly number[], t: number): Colour => [
  a[0] + ((b[0] as number) - a[0]) * t,
  a[1] + ((b[1] as number) - a[1]) * t,
  a[2] + ((b[2] as number) - a[2]) * t,
];

class Made {
  readonly positions: number[] = [];
  readonly normals: number[] = [];
  readonly colors: number[] = [];
  readonly roughness: number[] = [];
  readonly joints: number[] = [];
  readonly weights: number[] = [];
  readonly uvs: number[] = [];
  readonly indices: number[] = [];
  readonly zones: ZoneRun[] = [];
  /** Which point of the surface each corner is. */
  readonly pointOf: number[] = [];

  /** Triangles of a surface, with the points they use and no others. */
  add(
    zone: Zone,
    corners: ArrayLike<number>,
    from: {
      readonly points: Float32Array;
      readonly normals: Float32Array;
      readonly joints: ArrayLike<number>;
      readonly weights: ArrayLike<number>;
      readonly uvs?: Float32Array;
      /** Which point a copy of one is, where a surface has any: the same place, on another piece of the sheet. */
      readonly origin?: (i: number) => number;
      readonly skips?: (a: number, b: number, c: number) => boolean;
      readonly paint: (i: number) => readonly [Colour, number];
    },
  ): void {
    const now = new Map<number, number>();
    const start = this.indices.length;
    const origin = from.origin ?? ((i: number): number => i);
    const put = (copy: number): number => {
      let at = now.get(copy);
      if (at !== undefined) return at;
      at = this.positions.length / 3;
      now.set(copy, at);
      const i = origin(copy);
      this.pointOf.push(zone === 'skin' ? i : -1);
      for (let k = 0; k < 3; k += 1) {
        this.positions.push(from.points[i * 3 + k] as number);
        this.normals.push(from.normals[i * 3 + k] as number);
      }
      const [color, rough] = from.paint(i);
      this.colors.push(...color);
      this.roughness.push(rough);
      this.uvs.push(from.uvs?.[copy * 2] ?? 0, from.uvs?.[copy * 2 + 1] ?? 0);
      for (let k = 0; k < 4; k += 1) {
        this.joints.push(from.joints[i * 4 + k] as number);
        this.weights.push((from.weights[i * 4 + k] as number) / 255);
      }
      return at;
    };
    for (let t = 0; t < corners.length; t += 3) {
      const [a, b, c] = [corners[t] as number, corners[t + 1] as number, corners[t + 2] as number];
      if (from.skips?.(origin(a), origin(b), origin(c)) === true) continue;
      this.indices.push(put(a), put(b), put(c));
    }
    this.zones.push({ zone, from: start, count: this.indices.length - start });
  }

  mesh(): MeshData {
    return {
      positions: new Float32Array(this.positions),
      normals: new Float32Array(this.normals),
      colors: new Float32Array(this.colors),
      emissive: new Float32Array(this.positions.length / 3),
      roughness: new Float32Array(this.roughness),
      uvs: new Float32Array(this.uvs),
      joints: new Float32Array(this.joints),
      weights: new Float32Array(this.weights),
      indices: new Uint32Array(this.indices),
    };
  }
}

/** How much of a head each cut darkens between its hairs, at the skin. */
const UNDER: Readonly<Record<string, number>> = { none: 0, buzz: 0.8, crest: 0.22 };
const IRIS = 0.415;

/**
 * How dark the skin is under hair, from how far inside the scalp it is: 0 at its edge, 1 a couple of centimetres in.
 *
 * It begins where hair takes root and is as dark as it gets half a centimetre farther in, under the first of it: what ends a head of hair is its hairs, and
 * not a line drawn on the skin, which is no finer than the mesh.
 */
function rooted(scalp: number): number {
  const t = Math.min(1, Math.max(0, (scalp - ROOTS + 0.06) / 0.26));
  return t * t * (3 - 2 * t);
}

/**
 * How much of a lip's colour a place has, of how much of a lip it is. The points of a face are three millimetres apart there, so what is half a lip between two of them
 * was the colour half the way over the skin round a mouth: a stain, and on dark skin the first thing seen. It ends where the lip does instead. `past` is how far the
 * place is out past where the lips part, 1 at the end of the fold there, which is skin.
 */
export function lipColour(lip: number, past: number): number {
  const t = Math.min(1, Math.max(0, (lip - 0.45) / 0.5));
  const u = Math.min(1, Math.max(0, past / 0.6));
  return t * t * (3 - 2 * t) * (1 - u * u * (3 - 2 * u));
}

/**
 * Skin that is so much covered by hair: each part of it that much of the way in proportion, and not in amount.
 *
 * In amount, black hair over half of a fair skin is a light brown, and a twentieth of the skin left under a full head of it still outshines the hair
 * itself. Both showed as brown patches wherever the hair parted.
 */
const haired = (skin: Colour, hair: Colour, t: number): Colour =>
  skin.map((v, c) => v ** (1 - t) * Math.max(1e-4, hair[c] as number) ** t) as unknown as Colour;

interface Worn {
  readonly piece: string;
  readonly zone: Zone;
  readonly color: string;
  readonly rough: number;
}

/** One mesh of two, for the shadow they cast together: what a shadow map reads of each, and nothing of how they look. */
function withHair(body: MeshData, hair: MeshData | null): MeshData {
  if (hair === null) return body;
  const first = body.positions.length / 3;
  const both = (
    of:
      'positions' | 'normals' | 'colors' | 'emissive' | 'roughness' | 'uvs' | 'joints' | 'weights',
  ): Float32Array => {
    const [a, b] = [body[of] as Float32Array, hair[of] as Float32Array];
    const joined = new Float32Array(a.length + b.length);
    joined.set(a);
    joined.set(b, a.length);
    return joined;
  };
  const [a, b] = [body.indices as Uint32Array, hair.indices as Uint32Array];
  const indices = new Uint32Array(a.length + b.length);
  indices.set(a);
  b.forEach((i, k) => {
    indices[a.length + k] = i + first;
  });
  return {
    positions: both('positions'),
    normals: both('normals'),
    colors: both('colors'),
    emissive: both('emissive'),
    roughness: both('roughness'),
    ...(body.uvs === undefined || hair.uvs === undefined ? {} : { uvs: both('uvs') }),
    joints: both('joints'),
    weights: both('weights'),
    indices,
  };
}

/** Plain, and of no colour anybody chose. */
const UNDERWEAR = '#33363d';

/**
 * What is worn, in the order it lies from the skin outwards. **Nobody real is ever undressed**: where a top or bottoms are
 * chosen to be none, what is under them is what is seen.
 */
function wardrobe(look: Look): readonly Worn[] {
  const worn: Worn[] = [];
  const wear = (piece: string, zone: Zone, color: string, rough: number): void => {
    worn.push({ piece, zone, color, rough });
  };
  if (look.bottoms === 'none') wear('underwear', 'bottoms', UNDERWEAR, 0.9);
  if (look.top === 'none' && look.figure > 0.25) wear('underTop', 'top', UNDERWEAR, 0.9);
  if (look.bottoms !== 'none') wear(look.bottoms, 'bottoms', look.bottomsColor, 0.88);
  if (look.bottoms !== 'none' && look.bottoms !== 'skirt' && look.top === 'none')
    wear('belt', 'trim', look.accent, 0.5);
  if (look.shoes !== 'none') wear(look.shoes, 'shoes', look.shoesColor, 0.55);
  if (look.top === 'jacket' || look.top === 'coat') wear('tshirt', 'trim', look.accent, 0.9);
  if (look.top === 'plates') {
    wear('shirt', 'top', look.topColor, 0.9);
    wear('plates', 'trim', look.accent, 0.34);
  } else if (look.top !== 'none') wear(look.top, 'top', look.topColor, 0.88);
  if (look.hands !== 'bare')
    wear(look.hands, 'hands', look.handsColor, look.hands === 'mitts' ? 0.36 : 0.6);
  if (look.headwear !== 'none')
    wear(look.headwear, 'headwear', look.headwearColor, look.headwear === 'helmet' ? 0.3 : 0.86);
  return worn;
}

/** Which way a picture runs across a surface at each point, and any way along it where the picture does not say. */
function tangentsOf(mesh: MeshData): Float32Array {
  const { positions, normals, indices, uvs } = mesh;
  const out = new Float32Array((positions.length / 3) * 4);
  if (uvs !== undefined)
    for (let t = 0; t < indices.length; t += 3) {
      const [a, b, c] = [indices[t] as number, indices[t + 1] as number, indices[t + 2] as number];
      const of = (v: number, k: number): number =>
        (positions[v * 3 + k] as number) - (positions[a * 3 + k] as number);
      const uv = (v: number, k: number): number =>
        (uvs[v * 2 + k] as number) - (uvs[a * 2 + k] as number);
      const size = uv(b, 0) * uv(c, 1) - uv(c, 0) * uv(b, 1);
      if (Math.abs(size) < 1e-9) continue;
      for (const v of [a, b, c])
        for (let k = 0; k < 3; k += 1)
          out[v * 4 + k] =
            (out[v * 4 + k] as number) +
            (of(b, k) * uv(c, 1) - of(c, k) * uv(b, 1)) * Math.sign(size);
    }
  for (let v = 0; v < positions.length / 3; v += 1) {
    const n = [0, 1, 2].map((k) => normals[v * 3 + k] as number) as Colour;
    let t = [0, 1, 2].map((k) => out[v * 4 + k] as number) as Colour;
    const along = (w: Colour): Colour => {
      const d = w[0] * n[0] + w[1] * n[1] + w[2] * n[2];
      return [w[0] - n[0] * d, w[1] - n[1] * d, w[2] - n[2] * d];
    };
    t = along(t);
    if (Math.hypot(...t) < 1e-9) t = along(Math.abs(n[0]) < 0.8 ? [1, 0, 0] : [0, 1, 0]);
    const l = Math.hypot(...t) || 1;
    out.set([t[0] / l, t[1] / l, t[2] / l, 1], v * 4);
  }
  return out;
}

/** Which points of the coat are its belt. */
const beltOf = (file: PersonFile): ((i: number) => boolean) => {
  const part = file.whole('coat.part');
  return (i) => PARTS[part[i] as number] === 'trim';
};

/** A surface a little inside itself. */
const drawnIn = (points: Float32Array, normals: Float32Array, by: number): Float32Array =>
  by === 0 ? points : points.map((one, i) => one - (normals[i] as number) * by);

export function realFigureOf(
  file: PersonFile,
  look: Look,
  fineness: Fineness,
  combed = false,
  face?: PersonFile,
): Figure {
  const amounts = amountsOf(look, file.head.ways);
  const stance = stanceOf(file, look, amounts);
  /* How large they are, where the one everything was made on is 1. */
  const size = stance.takes[JOINTS.indexOf('head') * 12] as number;
  const [joints, weights] = [file.whole('joints'), file.whole('weights')];
  const points = mixed(file, amounts);
  stood(points, joints, weights, stance);
  const copies = file.whole('copies');
  const count = points.length / 3;
  const origin = (i: number): number => (i < count ? i : (copies[i - count] as number));
  const normals = facing(points, Array.from(file.whole('tri'), origin));
  /* Where a coat or a skirt that hangs is held, and which piece that is. */
  const held = (stance.at[0] as readonly [number, number, number])[1];
  const hangs = clothOf(look) === null ? null : look.top === 'coat' ? 'coat' : 'skirt';
  const isLoose = (piece: string): boolean => piece === hangs;
  /* Everything they wear, where it lies on them, and what of each lies under what is worn over it. */
  const worn = wardrobe(look).map((one) => {
    const own = file.whole(`${one.piece}.joints`).slice();
    const share = file.whole(`${one.piece}.weights`).slice();
    const places = mixed(file, amounts, `${one.piece}.`);
    stood(places, own, share, stance);
    if (one.piece === 'mitts') {
      const part = file.whole('mitts.part');
      cuffed({
        points: places,
        isCuff: (i) => PARTS[part[i] as number] === 'trim',
        joints: own,
        weights: share,
        skin: points,
        arms: ['left', 'right'].map((side) => {
          const [forearm, hand] = [`${side}LowerArm`, `${side}Hand`].map((name) =>
            stance.names.indexOf(name),
          ) as [number, number];
          return {
            elbow: stance.at[forearm] as readonly [number, number, number],
            wrist: stance.at[hand] as readonly [number, number, number],
            forearm,
            hand,
          };
        }),
      });
    }
    const corners = file.whole(`${one.piece}.tri`);
    return {
      ...one,
      own,
      share,
      corners,
      points: places,
      normals: facing(places, corners),
      covered: new Uint8Array(places.length / 3),
      ...(one.piece === 'coat' ? { isLaidOn: beltOf(file) } : {}),
    };
  });
  const coat = hangs === null ? worn.find((one) => one.piece === 'coat') : undefined;
  if (coat !== undefined) {
    const thigh = ['left', 'right'].map((side) => stance.names.indexOf(`${side}UpperLeg`));
    const shin = ['left', 'right'].map((side) => stance.names.indexOf(`${side}LowerLeg`));
    followLegs(
      { points: coat.points, joints: coat.own, weights: coat.share, stays: beltOf(file) },
      [
        { points, joints, weights },
        /* And what is over them under it: trousers are a centimetre of a leg. */
        ...worn
          .filter(({ zone }) => zone === 'bottoms')
          .map((one) => ({ points: one.points, joints: one.own, weights: one.share })),
      ],
      stance.at[0] as readonly [number, number, number],
      (stance.at[thigh[0] as number] as readonly [number, number, number])[1],
      (j) => (j === 0 || thigh.includes(j) ? j : (thigh[shin.indexOf(j)] ?? -1)),
    );
  }
  /* After that, since what is under a belt goes with it and not with a leg. */
  for (const { piece, points: places, normals: faces, corners, own, share } of worn) {
    if (piece !== 'coat') continue;
    laidOver({ points: places, corners, joints: own, weights: share }, beltOf(file), 0.003 * size);
    faces.set(facing(places, corners));
  }
  worn.forEach((under, i) => {
    for (const over of worn.slice(i + 1))
      if (over.zone === 'top' || over.piece === 'plates' || over.piece === 'tshirt') {
        const before = isLoose(over.piece) ? under.covered.slice() : null;
        coveredBy(under.points, over, under.covered);
        /* What hangs swings away from what is under it, so all of that is there below where it is held. */
        for (let i = 0; before !== null && i < before.length; i += 1)
          if ((under.points[i * 3 + 1] as number) < held) under.covered[i] = before[i] as number;
      }
  });

  /* ------------------------------------------------------------------ skin */
  const [open, blood, lips, scalp, beard, inside] = [
    'open',
    'blood',
    'lips',
    'scalp',
    'beard',
    'inside',
  ].map((name) => file.real(name)) as [
    Float32Array,
    Float32Array,
    Float32Array,
    Float32Array,
    Float32Array,
    Float32Array,
  ];
  /* A colour picked on a flat patch is more of itself on a face, where light goes in and comes back redder: a little of it is given up. */
  const chosen = linear(look.skin);
  const grey = chosen[0] * 0.3 + chosen[1] * 0.55 + chosen[2] * 0.15;
  const skin = mix(chosen, [grey, grey, grey], 0.16);
  const hair = linear(look.hairColor);
  const shade = look.hair === 'buzz' ? 0.85 : 0.34;
  const shaded: Colour = [hair[0] * shade, hair[1] * shade, hair[2] * shade];
  /* Red under it, and the less of it shows the darker the skin is. */
  const light = Math.min(1, (skin[0] + skin[1] + skin[2]) / 1.2);
  const red: Colour = [
    skin[0] * (1.02 - 0.1 * light),
    skin[1] * (0.74 - 0.24 * light),
    skin[2] * (0.74 - 0.24 * light),
  ];
  const mouth: Colour = [
    skin[0] * 0.8,
    skin[1] * (0.6 - 0.12 * light),
    skin[2] * (0.64 - 0.12 * light),
  ];
  const made_up = Math.min(1, Math.max(0, look.figure * 1.4 - 0.3));
  const under = UNDER[look.hair] ?? 1;
  const hidden = new Uint8Array(open.length);
  for (const { piece } of worn) {
    /* Under what is hardly there the skin is all there, for whoever puts something over it. */
    if (piece === 'underwear' || piece === 'underTop') continue;
    const bits = file.whole(`${piece}.hides`);
    for (let i = 0; i < hidden.length; i += 1)
      if (
        (((bits[i >> 3] as number) >> (i & 7)) & 1) === 1 &&
        !(isLoose(piece) && (points[i * 3 + 1] as number) < held)
      )
        hidden[i] = 1;
  }
  /* Under the hairs of a brow it is darker, as far from the line of it as they grow. */
  const brows = [17, 18, 19, 20, 21, 22, 23, 24, 25, 26].map((k) => {
    const v = (file.head.marks[k] as number) * 3;
    return [points[v] as number, points[v + 1] as number, points[v + 2] as number] as Colour;
  });
  const wide = 0.0052 * (stance.takes[JOINTS.indexOf('head') * 12] as number);
  const browed = (i: number): number => {
    const p = [
      points[i * 3] as number,
      points[i * 3 + 1] as number,
      points[i * 3 + 2] as number,
    ] as const;
    let near = Infinity;
    for (let k = 0; k < 9; k += 1) {
      if (k === 4) continue;
      const [a, b] = [brows[k] as Colour, brows[k + 1] as Colour];
      const way = [b[0] - a[0], b[1] - a[1], b[2] - a[2]] as const;
      const on = (p[0] - a[0]) * way[0] + (p[1] - a[1]) * way[1] + (p[2] - a[2]) * way[2];
      const t = Math.min(1, Math.max(0, on / (way[0] ** 2 + way[1] ** 2 + way[2] ** 2)));
      near = Math.min(
        near,
        Math.hypot(p[0] - a[0] - way[0] * t, p[1] - a[1] - way[1] * t, p[2] - a[2] - way[2] * t),
      );
    }
    return Math.max(0, 1 - near / wide);
  };
  /* Where their lips part on either side, and from there to the end of the fold: see `lipColour`. */
  const folds = [
    [60, 48],
    [64, 54],
  ].map(([part, end]) => {
    const [a, b] = [part, end].map((k) => (file.head.marks[k as number] as number) * 3) as [
      number,
      number,
    ];
    return {
      from: a,
      way: [0, 1, 2].map((c) => (points[b + c] as number) - (points[a + c] as number)),
    };
  });
  const pastLips = (i: number): number =>
    Math.max(
      ...folds.map(({ from, way }) => {
        const [x, y, z] = way as [number, number, number];
        const on =
          x * ((points[i * 3] as number) - (points[from] as number)) +
          y * ((points[i * 3 + 1] as number) - (points[from + 1] as number)) +
          z * ((points[i * 3 + 2] as number) - (points[from + 2] as number));
        return on / (x * x + y * y + z * z);
      }),
    );
  const uvs = file.real('uv');
  const tone = dice(7);
  const grain = Float32Array.from(open, () => tone() - 0.5);
  /** Their skin and what they wear, as finely as `weight` says and drawn in by `inset` metres. */
  const body = (weight: Fineness, inset: number): Made => {
    const made = new Made();
    made.add('skin', file.whole(weight === 0 ? 'tri' : `tri${weight}`), {
      points: drawnIn(points, normals, inset),
      normals,
      joints,
      weights,
      uvs,
      origin,
      skips: (a: number, b: number, c: number): boolean =>
        hidden[a] === 1 && hidden[b] === 1 && hidden[c] === 1,
      paint: (i) => {
        let c = mix(skin, red, (blood[i] as number) * 0.8);
        const lip = lips[i] as number;
        const coloured = lip > 0 ? lipColour(lip, pastLips(i)) : 0;
        c = mix(c, mouth, coloured * (0.72 + 0.28 * made_up));
        const stubble = (beard[i] as number) * (look.beard ? 0.66 : 0.1 * (1 - made_up));
        c = mix(c, hair, stubble);
        c = mix(c, hair, browed(i) * 0.5);
        /* Between the hairs there is little light. */
        c = haired(c, shaded, rooted(scalp[i] as number) * under);
        c = mix(c, [0.03, 0.006, 0.005], (inside[i] as number) * 0.92);
        const shut = 0.34 + 0.66 * (open[i] as number) ** 0.9;
        const own = shut * (1 + (grain[i] as number) * 0.05);
        const rough =
          0.56 -
          0.2 * coloured +
          0.44 * Math.max(stubble * 0.68, rooted(scalp[i] as number) * under) +
          0.3 * (inside[i] as number);
        /* What light goes into comes back redder where it is shut in, and never grey. */
        return [[c[0] * own ** 0.8, c[1] * own ** 1.08, c[2] * own ** 1.12], rough];
      },
    });

    /* ------------------------------------------------------------------ clothes */
    for (const one of worn) {
      const { piece, zone, color, rough, covered } = one;
      const [part, air] = [file.whole(`${piece}.part`), file.real(`${piece}.open`)];
      const cloth = linear(color);
      const colors: Readonly<Record<(typeof PARTS)[number], Colour>> = {
        own: cloth,
        trim: linear(look.accent),
        sole: mix([0.62, 0.62, 0.6], cloth, piece === 'boots' ? 0.75 : 0.12),
        dark: [cloth[0] * 0.35, cloth[1] * 0.35, cloth[2] * 0.35],
      };
      const painted =
        (dim: number) =>
        (i: number): readonly [Colour, number] => {
          const c = colors[PARTS[part[i] as number] ?? 'own'];
          const shut = (0.4 + 0.6 * (air[i] as number)) * dim;
          return [[c[0] * shut, c[1] * shut, c[2] * shut], rough];
        };
      const corners = weight === 0 ? one.corners : file.whole(`${piece}.tri${weight}`);
      const held = {
        joints: one.own,
        weights: one.share,
        skips: (a: number, b: number, c: number): boolean =>
          covered[a] === 1 && covered[b] === 1 && covered[c] === 1,
      };
      made.add(zone, corners, {
        ...held,
        points: drawnIn(one.points, one.normals, inset),
        normals: one.normals,
        paint: painted(1),
      });
      /* A shadow has no inside. */
      if (inset === 0)
        made.add(zone, insideOf(one.points, corners), {
          ...held,
          ...turnedIn(one.points, one.normals),
          paint: painted(0.45),
        });
    }

    return made;
  };
  const made = body(fineness, 0);

  /* ------------------------------------------------------------------ eyes */
  const ball =
    (file.head.ball.male + (file.head.ball.female - file.head.ball.male) * look.figure) *
    size *
    0.985;
  const iris = linear(look.eyes);
  const rings = [0, 0.15, 0.151, 0.2, 0.29, 0.37, IRIS, IRIS + 0.02, IRIS + 0.09, 0.8, 1.3, 2.0];
  const round = [28, 18, 10][fineness] as number;
  for (const side of ['leftEye', 'rightEye']) {
    const joint = stance.names.indexOf(side);
    const at = stance.at[joint] as readonly [number, number, number];
    const spokes = dice(23);
    const streak = Array.from({ length: round }, () => 0.72 + spokes() * 0.62);
    const eye = { points: [] as number[], normals: [] as number[], paint: [] as Colour[] };
    const corners: number[] = [];
    rings.forEach((angle, r) => {
      for (let i = 0; i < round; i += 1) {
        const turn = (i / round) * Math.PI * 2;
        const n = [
          Math.sin(angle) * Math.cos(turn),
          Math.sin(angle) * Math.sin(turn),
          Math.cos(angle),
        ] as const;
        for (let k = 0; k < 3; k += 1) {
          eye.points.push((at[k] as number) + (n[k] as number) * ball);
          eye.normals.push(n[k] as number);
        }
        let c: Colour;
        if (angle <= 0.15) c = [0.004, 0.004, 0.005];
        else if (angle <= IRIS) {
          const t = (angle - 0.15) / (IRIS - 0.15);
          /* Lighter round the pupil, streaked outwards, and dark at its edge. */
          const lit = (streak[i] as number) * (0.95 - 0.42 * t) * (t > 0.95 ? 0.22 : 1);
          c = [iris[0] * lit, iris[1] * lit, iris[2] * lit];
        } else {
          const white = angle < IRIS + 0.03 ? 0.3 : 0.56;
          /* The lids shade it, above more than below. */
          const shade =
            1 - 0.75 * Math.max(0, (n[1] as number) * 2.4 + 0.12) - 0.3 * Math.max(0, angle - 0.7);
          const own = Math.max(0.12, white * shade);
          c = [own, own * 0.93, own * 0.9];
        }
        eye.paint.push(c);
        if (r > 0) {
          const [a, b] = [(r - 1) * round + i, (r - 1) * round + ((i + 1) % round)];
          corners.push(a, a + round, b, b, a + round, b + round);
        }
      }
    });
    const count = eye.paint.length;
    const own = new Uint8Array(count * 4);
    const share = new Uint8Array(count * 4);
    for (let i = 0; i < count; i += 1) {
      own[i * 4] = joint;
      share[i * 4] = 255;
    }
    made.add('eyes', corners, {
      points: new Float32Array(eye.points),
      normals: new Float32Array(eye.normals),
      joints: own,
      weights: share,
      paint: (i) => [eye.paint[i] as Colour, 0.1],
    });
  }

  /* ------------------------------------------------------------------ hair */
  /* Under a helmet or a hat there is no room for much of it. */
  const covered = look.headwear === 'none' || look.headwear === 'band';
  const cut = covered
    ? look.hair
    : look.hair === 'long' || look.hair === 'ponytail'
      ? look.hair
      : look.hair === 'none'
        ? 'none'
        : 'buzz';
  const grown = {
    cut,
    beard: look.beard,
    /* A strand gives back a third of what falls on it, so the colour somebody chose is a strand's own times that. */
    /* Paler all at once, so that it is the colour it was: cut off at white one by one, gold went green. */
    color: hair.map((one) => (one + 0.0023) * Math.min(1.75, 0.8 / Math.max(...hair))),
    tips: look.hairTips,
    fullness: covered ? look.hairFullness : look.hairFullness * 0.6,
    length: look.hairLength,
    swing: look.hairSwing,
  };
  const lashes = { much: 0.62 + 0.5 * made_up };
  const { mesh: cards, from } = hairOf(file, grown, points, normals, stance, fineness, lashes);
  const locks = combed ? locksOf(file, grown, points, normals, stance) : null;
  const comb =
    locks === null
      ? null
      : {
          locks,
          brows: hairOf(file, { ...grown, cut: 'none' }, points, normals, stance, fineness, lashes)
            .mesh,
          skull: skullOf(locks, size),
          color: grown.color as [number, number, number],
        };
  const bound = [...stance.at, from, [from[0], from[1] - 0.12 * size, from[2] - 0.02] as const];
  const inverseBind = new Float32Array(bound.length * 16);
  bound.forEach(([x, y, z], j) => {
    inverseBind.set([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, -x, -y, -z, 1], j * 16);
  });
  const mesh = withSkinCurvature(made.mesh());
  mesh.tangents = tangentsOf(mesh);
  return {
    rig: { ...stance.rig, support: supportOf(mesh, stance.rig.at, stance.names) },
    mesh,
    zones: made.zones,
    real: {
      names: [...stance.names, ...HAIR_JOINTS],
      inverseBind,
      hair: cards,
      /* As light as there is, and a little inside: a cheek's own flat sides would otherwise lie in patches on it. */
      shade: withHair(body(2, 0.004 * size).mesh(), shellOf(file, grown, points, normals, stance)),
      ...(comb === null ? {} : { comb }),
      ...(face === undefined
        ? {}
        : {
            does: doesOf(face, file, stance, points, made.pointOf),
          }),
    },
  };
}
