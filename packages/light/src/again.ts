/**
 * What of a level has to be traced again after somebody moved a wall: what is near it, what lies in a shadow that it throws or threw, and what is near to that.
 *
 * **A texel is the same one as before where it is at the same place and faces the same way**, whatever page it is on now, so a level that was laid out anew keeps the light of all that stayed. What did change is told by the meshes and
 * the lamps themselves, each by a number for all that is in it.
 *
 * What it gives up is light that has gone a long way round: a red curtain at one end of a hall tints the other end a little, and that end keeps the old tint. So this is for the hours in which a level is worked on, and the bake that goes
 * out to players is a whole one. What would make it wrong is a sun or a sky that has changed, which is everywhere, and there it says that all has to be traced.
 */
import type { BakeLamp, BakeMesh, BakePanel, BakePicture, BakeScene } from './scene.ts';
import type { Placed, Texels } from './texels.ts';
import { GATHERED, PLACE } from './traceData.ts';

/** What a bake leaves for the next one. */
export interface LightBefore {
  /** Everything that lights all of it, and how it was traced: another one of these and nothing is kept. */
  readonly whole: string;
  readonly things: readonly Thing[];
  /** By texel: six numbers of where it is and how it faces, and what was traced there before it was cleaned, `GATHERED` numbers a part. */
  readonly places: Float32Array;
  readonly marks: Uint8Array;
  readonly parts: readonly string[];
  readonly light: readonly Float32Array[];
}
/** Something that stands somewhere, by all that is in it, and the box round it. */
interface Thing {
  readonly print: number;
  readonly box: readonly [number, number, number, number, number, number];
  /** How far it shines, for a lamp. */
  readonly shines?: number;
}
type Box = Thing['box'];

const PRIME = 0x01000193;
const printOf = (words: ArrayLike<number>, from = 0x811c9dc5): number => {
  let hash = from;
  for (let i = 0; i < words.length; i += 1) hash = Math.imul(hash ^ (words[i] as number), PRIME);
  return hash >>> 0;
};
const wordsOf = (list: ArrayBufferView): ArrayLike<number> =>
  list.byteOffset % 4 === 0 && list.byteLength % 4 === 0
    ? new Uint32Array(list.buffer, list.byteOffset, list.byteLength / 4)
    : new Uint8Array(list.buffer, list.byteOffset, list.byteLength);
const textPrint = (text: string, from: number): number =>
  printOf(
    [...text].map((letter) => letter.charCodeAt(0)),
    from,
  );

/** Everything in a level as things, and what lights all of it as text. */
export function thingsOf(
  level: BakeScene,
  placed: readonly Placed[],
  traced: unknown,
): Pick<LightBefore, 'whole' | 'things'> {
  const pictures = new Map<BakePicture, number>();
  const things: Thing[] = placed.map(({ mesh, positions, normals, indices }) => {
    const { mesh: own, material: { picture, ...material } = {} } = level.meshes[mesh] as BakeMesh;
    if (picture != null && !pictures.has(picture))
      pictures.set(picture, printOf(wordsOf(picture.rgba), picture.width));
    let print = picture == null ? 1 : (pictures.get(picture) as number);
    for (const list of [positions, normals, indices, own.colors, own.uvs])
      if (list !== undefined) print = printOf(wordsOf(list), print);
    const box: number[] = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity];
    for (let i = 0; i < positions.length; i += 1) {
      const c = i % 3;
      box[c] = Math.min(box[c] as number, positions[i] as number);
      box[c + 3] = Math.max(box[c + 3] as number, positions[i] as number);
    }
    return { print: textPrint(JSON.stringify(material), print), box: box as unknown as Box };
  });
  const about = (one: BakeLamp | BakePanel, size: number, far: number): Thing => {
    const { x, y, z } = one;
    return {
      print: textPrint(
        JSON.stringify(one, (_, value: unknown) =>
          ArrayBuffer.isView(value) ? printOf(wordsOf(value)) : value,
        ),
        7,
      ),
      box: [x - size, y - size, z - size, x + size, y + size, z + size],
      shines: far,
    };
  };
  for (const lamp of level.lamps ?? []) things.push(about(lamp, lamp.sourceRadius, lamp.radius));
  for (const panel of level.panels ?? [])
    things.push(about(panel, Math.hypot(panel.halfWidth, panel.halfHeight), PANEL_FAR));
  const { sun = null, sky = null, falloff = null } = level;
  const picture = sky?.picture === undefined ? null : printOf(wordsOf(sky.picture.light));
  return {
    whole: JSON.stringify([
      sun,
      sky === null ? null : [sky.above, sky.below],
      picture,
      falloff,
      traced,
    ]),
    things,
  };
}
/** A panel's light has no end; past this a change to one is a change to everything within it. */
const PANEL_FAR = 30;

/** Where each texel is and how it faces: its first place. */
export function placesIn({ first, places, at }: Texels): Float32Array {
  const out = new Float32Array(at.length * 6);
  for (let i = 0; i < at.length; i += 1) {
    const from = (first[i] as number) * PLACE;
    out.set(places.subarray(from, from + 6), i * 6);
  }
  return out;
}

/**
 * By texel: the one of before whose light it keeps, or -1 where it has to be traced. Null where all of it has to be.
 *
 * `reach` is how far round a change light is looked for again, in metres.
 */
export function keptFrom(
  before: LightBefore,
  now: Pick<LightBefore, 'whole' | 'things' | 'places' | 'parts'>,
  sun: BakeScene['sun'],
  reach: number,
): Int32Array | null {
  if (before.whole !== now.whole || before.parts.join('\n') !== now.parts.join('\n')) return null;
  const changed = [...without(before.things, now.things), ...without(now.things, before.things)];
  const count = now.places.length / 6;
  const from = sameAs(before.places, now.places);
  if (changed.length === 0) return from;

  /* A grid of cubes: those near a change, those a change shades or shaded, and all that is near to those. */
  const side = Math.max(0.25, reach / 4);
  const touched = new Set<number>();
  const cube = (x: number, y: number, z: number): number =>
    (Math.floor(x / side) + 2048) * 0x1000000 +
    (Math.floor(y / side) + 2048) * 0x1000 +
    (Math.floor(z / side) + 2048);
  const lamps = [...now.things, ...changed].filter((one) => one.shines !== undefined);
  const shaded = shadersOf(changed, lamps, sun);
  for (let i = 0; i < count; i += 1) {
    const at = i * 6;
    const [x, y, z] = [now.places[at], now.places[at + 1], now.places[at + 2]] as [
      number,
      number,
      number,
    ];
    const key = cube(x, y, z);
    if (!touched.has(key) && (from[i] === -1 || shaded(x, y, z))) touched.add(key);
  }
  const near = new Set<number>();
  const steps = Math.ceil(reach / side);
  for (const key of touched)
    for (let dx = -steps; dx <= steps; dx += 1)
      for (let dy = -steps; dy <= steps; dy += 1)
        for (let dz = -steps; dz <= steps; dz += 1)
          if (dx * dx + dy * dy + dz * dz <= steps * steps)
            near.add(key + dx * 0x1000000 + dy * 0x1000 + dz);
  for (let i = 0; i < count; i += 1) {
    if (from[i] === -1) continue;
    const at = i * 6;
    if (
      near.has(
        cube(now.places[at] as number, now.places[at + 1] as number, now.places[at + 2] as number),
      ) ||
      changed.some((one) => away(one.box, now.places, at) < reach)
    )
      from[i] = -1;
  }
  return from;
}

/** The things of `a` that are not in `b`, each as often as it is missing. */
function without(a: readonly Thing[], b: readonly Thing[]): Thing[] {
  const left = new Map<number, number>();
  for (const { print } of b) left.set(print, (left.get(print) ?? 0) + 1);
  return a.filter(({ print }) => {
    const many = left.get(print) ?? 0;
    left.set(print, many - 1);
    return many <= 0;
  });
}

/** Whether a place is lit by a lamp that changed, or has something that changed between itself and a lamp or the sun. */
function shadersOf(
  changed: readonly Thing[],
  lamps: readonly Thing[],
  sun: BakeScene['sun'],
): (x: number, y: number, z: number) => boolean {
  const solid = changed.filter((one) => one.shines === undefined);
  const lit = changed.filter((one) => one.shines !== undefined);
  const pairs = lamps.flatMap((lamp) => {
    const [x, y, z] = middle(lamp.box);
    const far = lamp.shines as number;
    const boxes = solid
      .filter(({ box }) => away(box, [x, y, z], 0) < far)
      .map(({ box }) => grown(box, (lamp.box[3] - lamp.box[0]) / 2 + 0.05));
    return boxes.length === 0 ? [] : [{ x, y, z, far, boxes }];
  });
  const toward = sun == null || sun.bake === 'none' ? null : sun.toward;
  const long = toward === null ? 1 : Math.hypot(...toward) || 1;
  const sunny = toward === null ? [] : solid.map(({ box }) => grown(box, 0.15));
  return (x, y, z) => {
    for (const { box, shines } of lit) {
      const [a, b, c] = middle(box);
      if (Math.hypot(x - a, y - b, z - c) < (shines as number)) return true;
    }
    for (const lamp of pairs) {
      const [dx, dy, dz] = [lamp.x - x, lamp.y - y, lamp.z - z];
      if (dx * dx + dy * dy + dz * dz > lamp.far * lamp.far) continue;
      for (const box of lamp.boxes) if (crosses(box, x, y, z, dx, dy, dz, 1)) return true;
    }
    if (toward !== null)
      for (const box of sunny)
        if (crosses(box, x, y, z, toward[0] / long, toward[1] / long, toward[2] / long, Infinity))
          return true;
    return false;
  };
}
const middle = ([a, b, c, d, e, f]: Box): [number, number, number] => [
  (a + d) / 2,
  (b + e) / 2,
  (c + f) / 2,
];
const grown = ([a, b, c, d, e, f]: Box, by: number): Box => [
  a - by,
  b - by,
  c - by,
  d + by,
  e + by,
  f + by,
];
/** How far a place is from a box, nothing inside of it. */
function away(box: Box, list: ArrayLike<number>, at: number): number {
  let sum = 0;
  for (let c = 0; c < 3; c += 1) {
    const x = list[at + c] as number;
    const off = Math.max((box[c] as number) - x, 0, x - (box[c + 3] as number));
    sum += off * off;
  }
  return Math.sqrt(sum);
}
/** Whether a way from a place goes through a box before `most` of it. */
function crosses(
  box: Box,
  x: number,
  y: number,
  z: number,
  dx: number,
  dy: number,
  dz: number,
  most: number,
): boolean {
  let [enters, leaves] = [0, most];
  const [at, way] = [
    [x, y, z],
    [dx, dy, dz],
  ];
  for (let c = 0; c < 3; c += 1) {
    const [low, high] = [
      ((box[c] as number) - (at[c] as number)) / (way[c] as number),
      ((box[c + 3] as number) - (at[c] as number)) / (way[c] as number),
    ];
    if (Number.isNaN(low) || Number.isNaN(high)) continue;
    enters = Math.max(enters, Math.min(low, high));
    leaves = Math.min(leaves, Math.max(low, high));
  }
  return enters <= leaves;
}

/** For every place of `now` which one of `before` is the very same, or -1. */
function sameAs(before: Float32Array, now: Float32Array): Int32Array {
  const [was, is] = [wordsOf(before), wordsOf(now)];
  const count = before.length / 6;
  const room = 2 ** Math.ceil(Math.log2(Math.max(2, count * 2)));
  const table = new Int32Array(room).fill(-1);
  const slot = (list: ArrayLike<number>, i: number): number => {
    let hash = 0x811c9dc5;
    for (let c = 0; c < 6; c += 1) hash = Math.imul(hash ^ (list[i * 6 + c] as number), PRIME);
    return (hash ^ (hash >>> 15)) & (room - 1);
  };
  for (let i = 0; i < count; i += 1) {
    let at = slot(was, i);
    while (table[at] !== -1) at = (at + 1) & (room - 1);
    table[at] = i;
  }
  const out = new Int32Array(now.length / 6).fill(-1);
  for (let i = 0; i < out.length; i += 1)
    for (let at = slot(is, i); table[at] !== -1; at = (at + 1) & (room - 1)) {
      const j = table[at] as number;
      let isSame = true;
      for (let c = 0; c < 6 && isSame; c += 1) isSame = was[j * 6 + c] === is[i * 6 + c];
      if (!isSame) continue;
      out[i] = j;
      break;
    }
  return out;
}

/** The light that is kept put where it belongs now, and what is left to do as stretches of texels. */
export function carriedOver(
  before: LightBefore,
  from: Int32Array,
  light: readonly Float32Array[],
  marks: Uint8Array,
  stretch: number,
): { from: number; count: number }[] {
  const jobs: { from: number; count: number }[] = [];
  for (let i = 0; i < from.length; i += 1) {
    const j = from[i] as number;
    if (j >= 0) {
      marks[i] = before.marks[j] as number;
      for (const [part, list] of light.entries())
        list.set(
          (before.light[part] as Float32Array).subarray(j * GATHERED, (j + 1) * GATHERED),
          i * GATHERED,
        );
      continue;
    }
    const last = jobs.at(-1);
    /* A few that are known in between are sooner traced again than asked for apart. */
    if (last !== undefined && i - (last.from + last.count) < 8 && i - last.from < stretch)
      last.count = i - last.from + 1;
    else jobs.push({ from: i, count: 1 });
  }
  return jobs;
}
