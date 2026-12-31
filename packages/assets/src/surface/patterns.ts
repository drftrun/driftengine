/**
 * Surfaces made from numbers: planks, bricks, asphalt and the rest, as the three pictures a material takes.
 *
 * A picture of a brick wall is a file somebody has to find, and most first games have none. These are drawn when the first
 * one is asked for and cost a download nothing. **Each is nearly white**, so the colour of a wall stays the one that was
 * picked and the pattern is what its joints and grain do to it. Every edge meets the opposite one, and every size is in
 * metres: a brick is as long on a garden wall as on a tower.
 *
 * Another seed is another wall of the same bricks, and wear is what years do to it: edges go pale and rough, dirt lies in the hollows, and
 * rain leaves streaks under whatever sticks out.
 */
import {
  between,
  cells as stones,
  chance as pick,
  hollowsOf,
  layered as layers_,
  noise as smoothNoise,
  normalsOf,
  scratches,
  step,
  streaks,
} from './maps.ts';
import type { PatternName } from './patternNames.ts';

/** A surface made from numbers: its colour, its relief and how rough it is, ready for a material. */
export interface Pattern {
  readonly size: number;
  /** Metres one repeat covers, across and up. */
  readonly metres: readonly [number, number];
  /** RGBA: the share of the surface's own colour. */
  readonly color: Uint8ClampedArray<ArrayBuffer>;
  /** Which way each place faces, and in its alpha how high it stands, from the lowest there is to the highest. */
  readonly normal: Uint8ClampedArray<ArrayBuffer>;
  /** Occlusion, roughness and metalness, each a share of the surface's own. */
  readonly orm: Uint8ClampedArray<ArrayBuffer>;
  /** What gives off light at night, where anything does. */
  readonly light: Uint8ClampedArray<ArrayBuffer> | null;
}

/** One place of a surface: how high it stands in metres, its share of the colour, how rough and how metal, and its light. */
interface Place {
  h: number;
  r: number;
  g: number;
  b: number;
  rough: number;
  metal: number;
  lit: number;
}

const part = (t: number): number => t - Math.floor(t);

/* Another number is another wall of the same bricks: every choice in a pattern is made with it. Nought is the wall there always was. */
let other = 0;
const chance = (a: number, b: number, seed: number): number => pick(a, b, seed + other * 1009);
const noise = (u: number, v: number, across: number, up: number, seed: number): number =>
  smoothNoise(u, v, across, up, seed + other * 1009);
const layered = (
  u: number,
  v: number,
  across: number,
  up: number,
  layers: number,
  seed: number,
): number => layers_(u, v, across, up, layers, seed + other * 1009);
const cells = (u: number, v: number, n: number, seed: number): ReturnType<typeof stones> =>
  stones(u, v, n, seed + other * 1009);

const grey = (to: Place, tone: number): void => {
  to.r = to.g = to.b = tone;
};
/** Grain along u, as in a sawn board. */
const grain = (u: number, v: number, seed: number, up: number): number => {
  const bend = noise(u, v, 2, 6, seed) * 0.9;
  return (
    noise(u, part(v + bend * 0.02), 4, up, seed + 3) * 0.6 + noise(u, v, 12, up * 3, seed + 4) * 0.4
  );
};

type Draw = (u: number, v: number, to: Place) => void;
interface Recipe {
  readonly metres: readonly [number, number];
  readonly draw: Draw;
  /** How much of what blows about stays in it, over years: all of it in a joint, a little on plaster, and none on snow. 1 where absent. */
  readonly gathers?: number;
  readonly lit?: boolean;
}

/**
 * How high the yarn of a plain knit stands at a place of one stitch, 0 to 1: two legs that lean to each other and meet where the next stitch is drawn through. `x` and `y` run from 0 to 1 over it, and each leg reaches a little into the
 * stitch over it and under it.
 */
const stitch = (x: number, y: number): number => {
  let most = 0;
  for (const row of [-1, 0, 1])
    for (const side of [-1, 1]) {
      const t = (y - row + 0.2) / 1.4;
      if (t < 0 || t > 1) continue;
      const middle = 0.5 + side * (0.09 + 0.23 * t);
      const off = Math.abs(x - middle) / 0.2;
      const end = Math.min(1, Math.min(t, 1 - t) * 6);
      if (off < 1) most = Math.max(most, Math.sqrt(1 - off * off) * end * (0.82 + 0.18 * t));
    }
  return most;
};

/** A cable of a jumper: where its middle is, how far its two strands go to either side, how wide each is, how often they go round in a repeat and which way. Metres. */
interface Cable {
  readonly at: number;
  readonly sways: number;
  readonly half: number;
  readonly turns: number;
  readonly way: 1 | -1;
}
/** One down the middle and one half way to the next, which twists the other way, and a thin one between any two of them. */
const CABLES: readonly Cable[] = [
  { at: 0, sways: 0.0085, half: 0.0095, turns: 3, way: 1 },
  { at: 0.08, sways: 0.0085, half: 0.0095, turns: 3, way: -1 },
  { at: 0.04, sways: 0.003, half: 0.0042, turns: 8, way: 1 },
  { at: -0.04, sways: 0.003, half: 0.0042, turns: 8, way: -1 },
];
/** How wide a repeat of them is, and how deep the ground lies beside them, in metres. */
const CABLED = 0.16;
/** Two strands that go round each other as those of a rope do: how high the nearer of them stands at a place, 0 to 1, and how its stitches lie. Nought beside them. */
const cabled = (x: number, v: number): { readonly high: number; readonly yarn: number } => {
  let [high, yarn] = [0, 0];
  for (const { at, sways, half, turns, way } of CABLES) {
    const from = x - at;
    const off = from - CABLED * Math.round(from / CABLED);
    if (Math.abs(off) > sways + half) continue;
    for (const strand of [0, 1]) {
      const turn = (v * turns + strand / 2) * Math.PI * 2;
      const beside = (off - way * sways * Math.sin(turn)) / half;
      if (Math.abs(beside) >= 1) continue;
      const round = Math.sqrt(1 - beside * beside);
      /* Over the other one where it comes round to the front, and under it where it goes behind. */
      const own = (0.35 + 0.65 * round) * (0.62 + 0.38 * Math.cos(turn));
      if (own <= high) continue;
      high = own;
      yarn = stitch(part((beside + 1) * (half > 0.006 ? 1.5 : 1)), part(v * 40));
    }
  }
  return { high, yarn };
};

const RECIPES: Readonly<Record<PatternName, Recipe>> = {
  planks: {
    metres: [2.4, 1.12],
    draw: (u, v, to) => {
      const row = Math.floor(v * 8);
      const along = part(u + chance(row, 1, 3));
      const board = row + (along < 0.5 ? 0 : 40);
      const across = part(v * 8);
      const gap = Math.min(
        step(0, 0.035, across),
        step(0, 0.035, 1 - across),
        step(0, 0.0018, part(along * 2) / 2),
        step(0, 0.0018, 0.5 - part(along * 2) / 2),
      );
      const lines = grain(part(u + chance(board, 2, 4)), v, board % 7, 64);
      const tone = between(0.66, 0.98, chance(board, 5, 1)) * (0.86 + lines * 0.2);
      to.h = gap * 0.0035 + lines * 0.0004;
      grey(to, tone * between(0.3, 1, gap));
      to.rough = between(1, 0.78, gap) + lines * 0.08;
    },
  },
  wood: {
    metres: [1.6, 0.8],
    gathers: 0.3,
    draw: (u, v, to) => {
      const lines = grain(u, v, 2, 40);
      const rings = Math.abs(part(noise(u, v, 2, 4, 8) * 5 + v * 6) - 0.5) * 2;
      to.h = lines * 0.0003;
      grey(to, 0.74 + lines * 0.14 + rings * 0.1);
      to.rough = 0.82 + lines * 0.16;
    },
  },
  bricks: {
    metres: [0.96, 0.9],
    draw: (u, v, to) => {
      const row = Math.floor(v * 12);
      const x = part(u + (row % 2 === 0 ? 0 : 0.125)) * 4;
      const [a, b] = [part(x), part(v * 12)];
      const rough = layered(u, v, 24, 24, 3, 2);
      const edge = Math.min(a, 1 - a) * 0.24;
      const side = Math.min(b, 1 - b) * 0.075;
      const on = step(0.004, 0.0085, Math.min(edge, side) + (rough - 0.5) * 0.003);
      const tone = between(0.7, 1, chance(Math.floor(x), row, 4));
      to.h = on * 0.006 + rough * 0.0016;
      grey(to, between(0.62, tone * (0.84 + rough * 0.2), on));
      to.g *= between(1, 0.97, on);
      to.rough = 0.9 + rough * 0.1;
    },
  },
  cobbles: {
    metres: [1.2, 1.2],
    draw: (u, v, to) => {
      const { near, joint, which } = cells(u, v, 9, 6);
      const on = step(0.04, 0.2, joint);
      const rough = layered(u, v, 30, 30, 2, 7);
      to.h = on * 0.016 * (1 - near * 0.45) + rough * 0.0016;
      grey(to, between(0.42, between(0.68, 1, which), on) * (0.88 + rough * 0.14));
      to.rough = between(1, 0.74, on) + rough * 0.1;
    },
  },
  tiles: {
    metres: [1.2, 1.2],
    draw: (u, v, to) => {
      const [a, b] = [part(u * 4), part(v * 4)];
      const on = step(0.004, 0.013, Math.min(a, 1 - a, b, 1 - b));
      const cloud = layered(u, v, 5, 5, 3, 3);
      to.h = on * 0.0022;
      grey(
        to,
        between(
          0.55,
          0.9 + chance(Math.floor(u * 4), Math.floor(v * 4), 6) * 0.08 + cloud * 0.04,
          on,
        ),
      );
      to.rough = between(1, 0.3 + cloud * 0.12, on);
    },
  },
  concrete: {
    metres: [3, 3],
    gathers: 0.35,
    draw: (u, v, to) => {
      const cloud = layered(u, v, 4, 4, 5, 2);
      const fine = layered(u, v, 90, 90, 2, 9);
      const pit = step(0.86, 0.95, noise(u, v, 210, 210, 4));
      to.h = cloud * 0.004 + fine * 0.0008 - pit * 0.0012;
      grey(to, (0.74 + cloud * 0.28 + (fine - 0.5) * 0.08) * (1 - pit * 0.22));
      to.rough = 0.88 + fine * 0.12;
    },
  },
  plaster: {
    metres: [2.4, 2.4],
    gathers: 0.3,
    draw: (u, v, to) => {
      const cloud = layered(u, v, 5, 5, 3, 12);
      const fine = layered(u, v, 48, 48, 3, 13);
      to.h = cloud * 0.003 + fine * 0.0015;
      grey(to, 0.87 + cloud * 0.1 + (fine - 0.5) * 0.06);
      to.rough = 0.92 + fine * 0.08;
    },
  },
  asphalt: {
    metres: [2.5, 2.5],
    gathers: 0.4,
    draw: (u, v, to) => {
      const stone = cells(u, v, 110, 3);
      const cloud = layered(u, v, 4, 4, 4, 21);
      const on = step(0.06, 0.4, stone.joint);
      to.h = on * 0.0009 + cloud * 0.002;
      grey(to, (0.66 + cloud * 0.22) * between(0.82, between(0.86, 1.2, stone.which), on));
      to.rough = between(1, 0.84, on * stone.which);
    },
  },
  plates: {
    metres: [2, 2],
    draw: (u, v, to) => {
      const [a, b] = [part(u * 2), part(v * 2)];
      const edge = Math.min(a, 1 - a, b, 1 - b);
      const on = step(0.004, 0.012, edge);
      const bolt = Math.hypot(Math.abs(a - 0.5) - 0.455, Math.abs(b - 0.5) - 0.455);
      const head = 1 - step(0.012, 0.017, bolt);
      const worn = layered(u, v, 6, 6, 5, 5);
      const brushed = noise(u, v, 6, 170, 6);
      to.h = on * 0.003 + head * 0.003;
      grey(to, between(0.4, 0.82 + worn * 0.14 + (brushed - 0.5) * 0.05 - head * 0.04, on));
      to.rough = between(1, 0.5 + worn * 0.36 + brushed * 0.1, on);
    },
  },
  /* The side of a container, a shed or a fence: folds as deep as a finger is long, and rust that has run down out of them. */
  corrugated: {
    metres: [4.48, 2.8],
    draw: (u, v, to) => {
      const fold = Math.abs(part(u * 16) - 0.5);
      const out = 1 - step(0.15, 0.28, fold);
      const worn = layered(u, v, 9, 6, 5, 15);
      const run = noise(u, v, 70, 2, 16) * 0.6 + noise(u, v, 190, 3, 17) * 0.4;
      const rust = step(0.7, 0.9, worn * 0.66 + run * 0.5) * 0.7;
      to.h = out * 0.034 + worn * 0.0006;
      const tone = (0.78 + worn * 0.2) * between(0.82, 1, out) * between(1, 0.94, run);
      to.r = tone * between(1, 0.96, rust);
      to.g = tone * between(1, 0.66, rust);
      to.b = tone * between(1, 0.5, rust);
      to.rough = between(0.62 + worn * 0.26, 1, rust);
      to.metal = 1 - rust;
    },
  },
  grass: {
    metres: [2.2, 2.2],
    gathers: 0,
    draw: (u, v, to) => {
      const blade = noise(u, v, 160, 46, 2) * 0.6 + noise(u, v, 70, 130, 3) * 0.4;
      const patch = layered(u, v, 5, 5, 4, 4);
      to.h = blade * 0.012 + patch * 0.01;
      const tone = 0.48 + blade * 0.36 + patch * 0.22;
      to.r = tone * (0.86 + patch * 0.24);
      to.g = tone;
      to.b = tone * 0.84;
      to.rough = 1;
    },
  },
  dirt: {
    metres: [2.6, 2.6],
    gathers: 0,
    draw: (u, v, to) => {
      const cloud = layered(u, v, 6, 6, 5, 31);
      const stone = cells(u, v, 22, 8);
      const on = stone.which > 0.72 ? 1 - step(0.12, 0.3, stone.near) : 0;
      to.h = cloud * 0.02 + on * 0.008;
      grey(to, (0.58 + cloud * 0.42) * between(1, 1.16, on));
      to.rough = between(1, 0.86, on);
    },
  },
  sand: {
    metres: [3, 3],
    gathers: 0,
    draw: (u, v, to) => {
      const bend = layered(u, v, 3, 3, 3, 41);
      const ripple = 0.5 + 0.5 * Math.sin((v * 14 + bend * 3) * Math.PI * 2);
      const fine = noise(u, v, 220, 220, 42);
      to.h = ripple * 0.008 + fine * 0.0006;
      grey(to, 0.84 + ripple * 0.09 + (fine - 0.5) * 0.1);
      to.rough = 1;
    },
  },
  rock: {
    metres: [4, 4],
    gathers: 0.45,
    draw: (u, v, to) => {
      const ridge = 1 - Math.abs(layered(u, v, 5, 5, 5, 51) * 2 - 1);
      const fine = layered(u, v, 34, 34, 3, 52);
      const bed = layered(u, v, 3, 12, 3, 53);
      to.h = ridge * 0.09 + fine * 0.012 + bed * 0.04;
      grey(to, 0.5 + ridge * 0.26 + fine * 0.16 + bed * 0.12);
      to.rough = 0.88 + fine * 0.12;
    },
  },
  cloth: {
    metres: [0.16, 0.16],
    gathers: 0.4,
    draw: (u, v, to) => {
      const [x, y] = [u * 32, v * 32];
      const over = (Math.floor(x) + Math.floor(y)) % 2 === 0;
      const along = over ? part(y) : part(x);
      const across = over ? part(x) : part(y);
      const thread = Math.sin(across * Math.PI) * (0.65 + 0.35 * Math.sin(along * Math.PI));
      to.h = thread * 0.0005;
      grey(to, 0.7 + thread * 0.26 + (noise(u, v, 40, 40, 61) - 0.5) * 0.08);
      to.rough = 1;
    },
  },
  check: {
    metres: [1, 1],
    gathers: 0.3,
    draw: (u, v, to) => {
      grey(to, (Math.floor(u * 2) + Math.floor(v * 2)) % 2 === 0 ? 1 : 0.32);
      to.rough = 0.7;
      to.h = 0;
    },
  },
  rooftiles: {
    metres: [1.2, 1.4],
    draw: (u, v, to) => {
      const row = Math.floor(v * 5);
      const x = part(u + (row % 2 === 0 ? 0 : 1 / 12)) * 6;
      const [a, b] = [part(x), part(v * 5)];
      const round = Math.sin(a * Math.PI);
      const rough = layered(u, v, 20, 20, 3, 71);
      to.h = round * 0.018 + (1 - b) * 0.022 + rough * 0.002;
      grey(
        to,
        between(0.6, 1, chance(Math.floor(x), row, 72)) *
          (0.72 + round * 0.26) *
          between(0.5, 1, step(0, 0.1, 1 - b)),
      );
      to.rough = 0.86 + rough * 0.14;
    },
  },
  /* Dressed stone in courses, each block its own length and none of them quite even. */
  blocks: {
    metres: [3.2, 2],
    draw: (u, v, to) => {
      const row = Math.floor(v * 4);
      const b = part(v * 4);
      const count = 4 + (row % 2);
      const x = part(u + chance(row, 0, 101)) * count;
      const which = Math.floor(x);
      const lean = (n: number): number =>
        (chance((which + n + count) % count, row, 102) - 0.5) * 0.3;
      const [left, right] = [lean(0), 1 + lean(1)];
      const a = (part(x) - left) / (right - left);
      const wide = (3.2 / count) * (right - left);
      const inside = a >= 0 && a <= 1;
      const own = inside ? which : a < 0 ? which - 1 : which + 1;
      const side = inside
        ? Math.min(a, 1 - a) * wide
        : Math.min(Math.abs(a), Math.abs(a - 1)) * wide;
      const edge = Math.min(side, Math.min(b, 1 - b) * 0.5);
      const rough = layered(u, v, 16, 10, 5, 103);
      const chip = noise(u, v, 40, 26, 104);
      const on = step(0.004, 0.016 + chip * 0.012, edge + (rough - 0.5) * 0.008);
      const tone = between(0.74, 1, chance((own + count) % count, row, 105));
      to.h = on * 0.014 + rough * 0.006 - (1 - step(0, 0.07, edge)) * 0.004;
      grey(to, between(0.5, tone * (0.78 + rough * 0.26), on));
      to.b *= 0.97;
      to.rough = 0.88 + rough * 0.12;
    },
  },
  gravel: {
    metres: [1.4, 1.4],
    draw: (u, v, to) => {
      const [large, small] = [cells(u, v, 16, 111), cells(u, v, 41, 112)];
      const on = step(0.05, 0.34, large.joint) * (large.which > 0.3 ? 1 : 0);
      const under = step(0.04, 0.3, small.joint);
      to.h = on * 0.02 * (1.1 - large.near * 0.7) + under * 0.006 * (1 - small.near * 0.5);
      const tone = on > 0.4 ? between(0.6, 1, large.which) : between(0.5, 0.88, small.which);
      grey(to, tone * between(0.55, 1, Math.max(on, under * 0.8)));
      to.r *= between(1, 0.96, large.which);
      to.rough = 0.86 + layered(u, v, 60, 60, 2, 113) * 0.14;
    },
  },
  snow: {
    metres: [4, 4],
    gathers: 0,
    draw: (u, v, to) => {
      const drift = layered(u, v, 3, 4, 4, 121);
      const crust = layered(u, v, 40, 40, 3, 122);
      const glint = step(0.93, 0.98, noise(u, v, 300, 300, 123));
      to.h = drift * 0.06 + crust * 0.004;
      grey(to, 0.9 + drift * 0.08 + (crust - 0.5) * 0.04);
      to.r *= 0.97 + drift * 0.03;
      to.g *= 0.985 + drift * 0.015;
      to.rough = between(0.82 + crust * 0.18, 0.25, glint);
    },
  },
  marble: {
    metres: [2.4, 2.4],
    gathers: 0.25,
    draw: (u, v, to) => {
      const cloud = layered(u, v, 3, 3, 5, 131);
      const bend = layered(u, v, 4, 4, 4, 132);
      const vein = (seed: number, thin: number): number => {
        const line = Math.abs(part(noise(u, v, 2, 3, seed) * 2 + bend * 1.5) - 0.5) * 2;
        return (1 - step(0, thin, line)) * step(0.22, 0.5, noise(u, v, 5, 5, seed + 1));
      };
      const lines = Math.min(
        1,
        vein(133, 0.09) + vein(136, 0.04) * 0.8 + vein(139, 0.02) * 0.6 + vein(142, 0.25) * 0.22,
      );
      to.h = 0;
      grey(to, between(0.8 + cloud * 0.2, 0.42, lines * 0.85));
      to.b = Math.min(1, to.b * (1 + lines * 0.05));
      to.rough = 0.16 + cloud * 0.1;
    },
  },
  leather: {
    metres: [0.5, 0.5],
    gathers: 0.5,
    draw: (u, v, to) => {
      const [grain_, fine] = [cells(u, v, 58, 141), cells(u, v, 120, 142)];
      const crease = Math.abs(layered(u, v, 5, 5, 4, 143) * 2 - 1);
      const fold = 1 - step(0, 0.05, crease);
      const on = step(0.02, 0.3, grain_.joint);
      to.h = on * 0.0006 + step(0.02, 0.3, fine.joint) * 0.0002 - fold * 0.0009;
      grey(
        to,
        (0.74 + layered(u, v, 4, 4, 3, 144) * 0.24) * between(0.72, 1, on) * between(1, 0.82, fold),
      );
      to.rough = between(0.86, 0.5, on) + fold * 0.12;
    },
  },
  rust: {
    metres: [1.6, 1.6],
    gathers: 0.3,
    draw: (u, v, to) => {
      const patch = layered(u, v, 5, 5, 6, 151);
      const bubble = cells(u, v, 34, 152);
      const eaten = step(0.42, 0.6, patch);
      const blister = eaten * (1 - step(0.1, 0.55, bubble.near)) * step(0.4, 0.8, bubble.which);
      const fine = layered(u, v, 80, 80, 3, 153);
      to.h = (1 - eaten) * 0.0016 + blister * 0.0018 + fine * eaten * 0.0012;
      const deep = eaten * (0.45 + fine * 0.55);
      to.r = between(0.8, 0.86, eaten) * between(1, 0.55, deep * (1 - blister));
      to.g = between(0.8, 0.47, eaten) * between(1, 0.5, deep * (1 - blister));
      to.b = between(0.82, 0.26, eaten) * between(1, 0.5, deep * (1 - blister));
      to.rough = between(0.42 + fine * 0.16, 1, eaten);
      to.metal = 1 - eaten;
    },
  },
  windows: {
    metres: [16, 26],
    lit: true,
    gathers: 0.6,
    draw: (u, v, to) => {
      const [x, y] = [u * 8, v * 8];
      const [a, b] = [part(x), part(y)];
      const inside = Math.min(
        step(0.14, 0.155, a),
        step(0.14, 0.155, 1 - a),
        step(0.26, 0.275, b),
        step(0.1, 0.115, 1 - b),
      );
      const bar = inside * (1 - Math.max(0, 1 - Math.abs(a - 0.5) / 0.018 > 0 ? 1 : 0));
      const floor = step(0, 0.03, b);
      const cloud = layered(u, v, 10, 10, 3, 81);
      const who = chance(Math.floor(x), Math.floor(y), 82);
      to.h = (1 - inside) * 0.12 + floor * 0.03;
      grey(to, between((0.78 + cloud * 0.2) * between(0.7, 1, floor), 0.07 + who * 0.04, bar));
      to.rough = between(0.94, 0.08, bar);
      to.lit =
        bar *
        (who > 0.56
          ? between(0.35, 1, chance(Math.floor(x), Math.floor(y), 83))
          : who > 0.5
            ? 0.12
            : 0.006);
      /* A lit room is lighter below than at its ceiling's edge, and one in three is cold light. */
      to.lit *= 0.8 + 0.2 * (1 - b);
    },
  },
  /* A stitch is five millimetres across and four high, as in a jumper. */
  knit: {
    metres: [0.08, 0.08],
    gathers: 0.4,
    draw: (u, v, to) => {
      const yarn = stitch(part(u * 16), part(v * 20));
      const fibre = noise(u, v, 96, 96, 71) - 0.5;
      to.h = yarn * 0.0013 + fibre * 0.00018;
      grey(to, 0.52 + yarn * 0.42 + fibre * 0.12);
      to.rough = 1;
    },
  },
  /* What cuffs are made of: every rib a column of stitches, and as wide a hollow beside it. */
  rib: {
    metres: [0.08, 0.08],
    gathers: 0.5,
    draw: (u, v, to) => {
      const x = part(u * 10);
      const rib = Math.max(0, Math.cos((x - 0.5) * Math.PI * 2) * 0.62 + 0.38);
      const yarn = stitch(Math.max(0, Math.min(1, (x - 0.2) / 0.6)), part(v * 20));
      const fibre = noise(u, v, 96, 96, 73) - 0.5;
      to.h = rib * 0.0017 + yarn * rib * 0.0006 + fibre * 0.00015;
      grey(to, 0.42 + rib * 0.38 + yarn * rib * 0.16 + fibre * 0.1);
      to.rough = 1;
    },
  },
  /* A fisherman's jumper: cables down it, on a ground of the backs of stitches. The middle of a repeat's edge is the middle of a chest. */
  cables: {
    metres: [CABLED, CABLED],
    gathers: 0.5,
    draw: (u, v, to) => {
      const { high, yarn } = cabled(u * CABLED, v);
      const fibre = noise(u, v, 192, 192, 79) - 0.5;
      /* The back of a knit: a short bow over every stitch, each row set off by half of one. */
      const row = Math.floor(v * 40);
      const bow =
        Math.sin(part(v * 40) * Math.PI) *
        (0.55 + 0.45 * Math.sin(part(u * 32 + (row % 2) * 0.5) * Math.PI));
      if (high > 0) {
        to.h = 0.0011 + high * 0.0034 + yarn * 0.0006 + fibre * 0.00015;
        grey(to, 0.4 + high * 0.38 + yarn * 0.18 + fibre * 0.1);
      } else {
        to.h = bow * 0.0008 + fibre * 0.00015;
        grey(to, 0.34 + bow * 0.3 + fibre * 0.1);
      }
      to.rough = 1;
    },
  },
  /* Jeans and work trousers: lines that climb to the right, a little over a millimetre from one to the next. */
  twill: {
    metres: [0.06, 0.06],
    gathers: 0.4,
    draw: (u, v, to) => {
      const across = part(u * 40 + v * 24);
      const ridge = Math.sin(across * Math.PI);
      const thread = 0.75 + 0.25 * Math.sin(part(v * 72 + across * 0.5) * Math.PI);
      const slub = noise(u, v, 12, 90, 77) - 0.5;
      to.h = ridge * thread * 0.0005;
      grey(to, 0.6 + ridge * thread * 0.34 + slub * 0.14);
      to.rough = 0.95;
    },
  },
};

/** How fine it is, which one of many, and how old. */
export interface PatternOptions {
  /** Texels a side: 512 where absent. */
  readonly size?: number;
  readonly seed?: number;
  /** What years have done to it, 0 to 1. */
  readonly wear?: number;
}

/** A pattern's pictures. A fifth of a second of arithmetic for 512 a side: off the page's thread, or kept. */
export function surfacePattern(
  name: PatternName,
  { size = 512, seed = 0, wear = 0 }: PatternOptions = {},
): Pattern {
  const recipe = RECIPES[name];
  if (recipe === undefined)
    throw new Error(`there is no pattern "${name}": there are ${Object.keys(RECIPES).join(', ')}`);
  const { metres, draw, lit, gathers = 1 } = recipe;
  other = Math.trunc(seed);
  const [color, orm] = [0, 0].map(() => new Uint8ClampedArray(size * size * 4)) as [
    Uint8ClampedArray<ArrayBuffer>,
    Uint8ClampedArray<ArrayBuffer>,
  ];
  const light = lit === true ? new Uint8ClampedArray(size * size * 4) : null;
  const heights = new Float32Array(size * size);
  const place: Place = { h: 0, r: 1, g: 1, b: 1, rough: 1, metal: 1, lit: 0 };
  for (let y = 0; y < size; y += 1)
    for (let x = 0; x < size; x += 1) {
      const i = y * size + x;
      place.metal = 1;
      place.lit = 0;
      draw((x + 0.5) / size, (y + 0.5) / size, place);
      heights[i] = place.h;
      color.set([place.r * 255, place.g * 255, place.b * 255, 255], i * 4);
      orm.set([255, place.rough * 255, place.metal * 255, 255], i * 4);
      if (light !== null) {
        const cold =
          chance(Math.floor(((x + 0.5) / size) * 8), Math.floor(((y + 0.5) / size) * 8), 84) > 0.68;
        light.set(
          [
            place.lit * (cold ? 190 : 255),
            place.lit * (cold ? 220 : 196),
            place.lit * (cold ? 255 : 116),
            255,
          ],
          i * 4,
        );
      }
    }
  if (wear > 0) worn(heights, color, orm, size, metres, Math.min(1, wear), seed, gathers);
  const normal = normalsOf(heights, size, metres);
  for (let y = 0; y < size; y += 1)
    for (let x = 0; x < size; x += 1) {
      const at = (ox: number, oy: number): number =>
        heights[((y + oy + size) % size) * size + ((x + ox + size) % size)] as number;
      /* Where a place is lower than what is around it, less of the sky reaches it. */
      const round = (at(5, 0) + at(-5, 0) + at(0, 5) + at(0, -5)) / 4 - at(0, 0);
      orm[(y * size + x) * 4] =
        255 * Math.max(0.35, 1 - Math.max(0, round) * (90 / (1 + metres[0] * 2)));
    }
  other = 0;
  return { size, metres, color, normal, orm, light };
}

/** Years, over what was drawn. */
function worn(
  height: Float32Array,
  color: Uint8ClampedArray,
  orm: Uint8ClampedArray,
  size: number,
  metres: readonly [number, number],
  wear: number,
  seed: number,
  gathers: number,
): void {
  const [hollow, edge] = [hollowsOf(height, size), hollowsOf(height, size, size / 90, true)];
  const wet = streaks(
    edge.map((x) => (x > 0.55 ? x : 0)),
    size,
    seed + 3,
  );
  const lines = scratches(size, Math.round(70 * wear), seed + 11, { long: 0.12 });
  for (let i = 0; i < height.length; i++) {
    const [u, v] = [((i % size) + 0.5) / size, (Math.floor(i / size) + 0.5) / size];
    const patch = layered(u, v, 4, 4, 4, 91);
    /* Not everywhere alike: what is sheltered is as it was, and what is not has had all of it. */
    const here = wear * step(0.28, 0.62, patch + wear * 0.25);
    const rubbed = (edge[i] as number) * here;
    const dirt =
      gathers * Math.min(1, (hollow[i] as number) * 0.85 * wear + (wet[i] as number) * 0.5 * here);
    const scratch = (lines[i] as number) * wear;
    for (let c = 0; c < 3; c++) {
      const was = (color[i * 4 + c] as number) / 255;
      const pale = between(was, Math.min(1, was * 1.22 + 0.05), rubbed);
      /* Dirt is brown where the surface was white, since a pattern is a share of a colour somebody picked. */
      const dark = pale * between(1, [0.5, 0.43, 0.35][c] as number, dirt);
      color[i * 4 + c] = 255 * between(dark, Math.min(1, dark * 1.3), scratch * 0.5);
    }
    orm[i * 4 + 1] =
      255 * Math.min(1, between((orm[i * 4 + 1] as number) / 255, 1, dirt * 0.8 + rubbed * 0.3));
    orm[i * 4 + 2] = (orm[i * 4 + 2] as number) * (1 - dirt * 0.7);
    /* An edge is rounder, and a scratch goes in: a fraction of a millimetre each. */
    height[i] = (height[i] as number) - rubbed * 0.0009 * Math.max(1, metres[0]) - scratch * 0.0003;
  }
}
