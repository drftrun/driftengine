/**
 * What hangs of somebody's clothes, as cloth: the skirt of a long coat or a skirt, laid out as a sheet where it was modelled, and what it is
 * drawn with bound to it.
 *
 * A garment here is a surface that bends with the legs, which is right for trousers and wrong for a coat: it opened like a book as they
 * walked and stood in the air behind whoever fell. So a sheet is laid through it, ring by ring from the hips to the hem, a solver moves that
 * (`view/drapes.ts`), and each point of the coat goes with the bit of sheet it lies on.
 *
 * What it gives up is all of a garment above the hips, and a second one under it: of a coat over a skirt the coat hangs.
 */
import {
  CLOTHS,
  bindToSheet,
  clothFitted,
  clothFloor,
  clothSheet,
  limbColliders,
} from '@driftengine/physics';
import type { ClothCollider, Limb, SheetBinding, SkinnedClothSetup } from '@driftengine/physics';
import type { MeshData } from '@driftengine/drft';
import type { Figure } from './figure.ts';
import type { Look } from './look.ts';
import { JOINTS, indexOf } from './rig.ts';
import type { JointName, Rig } from './rig.ts';
import { zonesMesh } from './zones.ts';
import type { Zone, ZoneRun } from './zones.ts';

/** The cloths something can be made of. */
export type ClothName = keyof typeof CLOTHS;
export const isCloth = (name: string): name is ClothName => Object.hasOwn(CLOTHS, name);
/** What of somebody's hangs, by what it is made of, or null where nothing does. */
export const clothOf = ({ hangs, top, bottoms }: Look): ClothName | null =>
  isCloth(hangs) && (top === 'coat' || bottoms === 'skirt') ? hangs : null;

export interface Drape {
  /** All that a solver takes. The last of its colliders is a floor, wherever whoever wears it stands. */
  readonly setup: SkinnedClothSetup;
  /** What each mesh somebody is drawn with goes by: all of them, all but their skin, the garment by itself, and what casts a real one's shadow. */
  readonly whole: SheetBinding;
  readonly rest: SheetBinding | null;
  readonly piece: SheetBinding | null;
  readonly zone: Zone;
  readonly shade: SheetBinding | null;
}

/** Points round a skirt, and how far apart the rings of it are, in metres. */
const ROUND = 28;
const APART = 0.05;
/**
 * How much wider a skirt is at its hem as cloth than as it was modelled, which is a straight tube that stretched with the legs like rubber. Cloth does
 * not: in a wide stance a tube goes up to the waist, since lower down it is not long enough to go round both legs.
 */
const FLARE = 0.3;
/** Over so much below where it is held the garment goes over from the body to the cloth. */
const OVER = 0.05;
/** A ring is one where so much of it is there. */
const MOSTLY = 0.7;
/** How near the sheet something of a shadow is to be the coat's. */
const NEAR = 0.03;
const ARMS: ReadonlySet<number> = new Set(
  JOINTS.flatMap((name, j) => (/Arm|Hand|Fingers/.test(name) ? [j] : [])),
);

export function drapeOf(
  { mesh, zones, rig, real }: Pick<Figure, 'mesh' | 'zones' | 'rig' | 'real'>,
  look: Look,
): Drape | null {
  const cloth = clothOf(look);
  if (cloth === null) return null;
  const zone: Zone = look.top === 'coat' ? 'top' : 'bottoms';
  const corners = cornersOf(mesh, zones, zone);
  const middle = placeOf(rig, 'hips');
  const laid = laidOut(mesh, corners, middle, rig.unit);
  if (laid === null) return null;
  const sheet = clothSheet(laid, CLOTHS[cloth]);

  const count = sheet.positions.length / 3;
  const hips = indexOf('hips');
  const joints = new Float32Array(count * 4).map((_, i) => (i % 4 === 0 ? hips : 0));
  const held = new Float32Array(count * 4).map((_, i) => (i % 4 === 0 ? 1 : 0));

  /* How much of each point hangs, and the body without what does, which is what it hangs over. */
  const points = mesh.positions.length / 3;
  const hangs = new Float32Array(points);
  for (const v of new Set(corners)) {
    const down = (laid.top - (mesh.positions[v * 3 + 1] as number)) / OVER;
    hangs[v] = Math.min(1, Math.max(0, down));
  }
  const body = {
    positions: mesh.positions,
    joints: mesh.joints as Float32Array,
    weights: (mesh.weights as Float32Array).map((w, i) => (hangs[i >> 2] === 0 ? w : 0)),
  };
  /* Nothing of them is so thick that it moves the garment off where it was modelled. */
  const over = {
    positions: sheet.positions.filter((_, i) => sheet.inverseMass[Math.floor(i / 3)] !== 0),
    gap: sheet.limits.thickness?.[0] ?? 0,
  };
  const setup = clothFitted({
    positions: sheet.positions,
    normals: sheet.normals,
    inverseMass: sheet.inverseMass,
    distance: sheet.distance,
    tethers: sheet.tethers,
    limits: { ...sheet.limits, backstop: kept(sheet.positions, middle) },
    parameters: sheet.parameters,
    joints,
    weights: held,
    inverseBind: rig.inverseBind,
    colliders: [
      ceiling(middle, laid.top + LEVEL * rig.unit),
      /* A trunk is broader than it is deep, so it is told and not measured. */
      ...limbColliders(
        NOBODY,
        rig.inverseBind,
        [aside(limb('hips', 'spine', 0.064 * rig.unit))],
        over,
      ),
      ...limbColliders(body, rig.inverseBind, limbsOf(rig.unit), over),
      clothFloor(-1000),
    ],
  });
  /* A mesh of some of somebody keeps what it is told of each of its points: what hangs is told as if it were how rough it is. */
  const told = { ...mesh, roughness: hangs };
  const wide = (at: Float32Array): Float32Array =>
    laid.isClosed ? widened(at, middle, laid.top, laid.hem) : at;
  const bound = (some: MeshData | null): SheetBinding | null =>
    some === null
      ? null
      : bindToSheet(wide(some.positions), sheet, some.roughness ?? new Float32Array(0));
  return {
    setup,
    whole: bindToSheet(wide(mesh.positions), sheet, hangs),
    rest: bound(zonesMesh(told, zones, (one) => one !== 'skin')),
    piece: bound(zonesMesh(told, zones, (one) => one === zone)),
    zone,
    shade: real === undefined ? null : shadeOf(wide(real.shade.positions), sheet, laid.top),
  };
}

/** What is drawn of a skirt as wide as its sheet is, so that each point of it is on it. */
function widened(
  at: Float32Array,
  [x, , z]: readonly [number, number, number],
  top: number,
  hem: number,
): Float32Array {
  const out = at.slice();
  for (let v = 0; v < out.length; v += 3) {
    const down = (top - (out[v + 1] as number)) / (top - hem);
    if (down <= 0) continue;
    const by = FLARE * Math.min(1, down);
    out[v] = (out[v] as number) + ((out[v] as number) - x) * by;
    out[v + 2] = (out[v + 2] as number) + ((out[v + 2] as number) - z) * by;
  }
  return out;
}

/** So large a ball is flat over the width of anybody. */
const FLAT = 3;
/**
 * What keeps each point on its own side of who wears it: a wall through their middle, which it is before. A throw turned somebody over and the
 * front of their skirt went between their legs to the back, where it stayed.
 */
function kept(positions: Float32Array, [x, , z]: readonly [number, number, number]): Float32Array {
  const out = new Float32Array((positions.length / 3) * 2);
  for (let v = 0; v < out.length / 2; v += 1)
    out.set(
      [Math.hypot((positions[v * 3] as number) - x, (positions[v * 3 + 2] as number) - z), FLAT],
      v * 2,
    );
  return out;
}

/** How far above where it is held a skirt may be, as a share of how tall they are: over a thigh that is up in front, and no higher. */
const LEVEL = 0;
/**
 * What a skirt does not go up past, wherever the hips are turned: it flies out level. Thrown up like an umbrella it stayed round the waist, where
 * its rings are narrower than what they would have to come down over. The first of them all, so a leg that goes higher takes it along.
 */
const ceiling = (hips: readonly [number, number, number], height: number): ClothCollider => ({
  joint: indexOf('hips'),
  plane: true,
  friction: 0,
  frame: Float32Array.from([1, 0, 0, 0, 0, 0, 1, 0, 0, -1, 0, 0, 0, height - hips[1], 0, 1]),
});

const NOBODY = { positions: new Float32Array(0), joints: [], weights: [] };
const limb = (from: JointName, to: JointName, radius: number): Limb => ({
  from: indexOf(from),
  to: indexOf(to),
  radius,
});
/**
 * What only pushes it to a side. A coat thrown over a forearm or up onto its own hips slides off again, and borne there it stayed: 40 cm up
 * after a fall, on whoever had long stood up.
 */
const aside = (one: Limb): Limb => ({ ...one, isAside: true });

/** What pushes a coat about: the seat, a bar from hip to hip that stays where it is when a leg goes up, the legs, and an arm as far as its fingers. */
function limbsOf(unit: number): Limb[] {
  const seat = aside({
    ...limb('leftUpperLeg', 'leftLowerLeg', 0.05 * unit),
    on: indexOf('hips'),
    isBall: true,
    across: { from: indexOf('rightUpperLeg'), to: indexOf('rightLowerLeg') },
  });
  const sides = (['left', 'right'] as const).flatMap((side) => [
    { ...limb(`${side}UpperLeg`, `${side}LowerLeg`, 0.05 * unit), isHalved: true },
    { ...limb(`${side}LowerLeg`, `${side}Foot`, 0.035 * unit), isHalved: true },
    aside(limb(`${side}LowerArm`, `${side}Hand`, 0.026 * unit)),
    aside(limb(`${side}Hand`, `${side}Fingers`, 0.026 * unit)),
  ]);
  return [seat, ...sides];
}

/** Where a joint is on the body as it was modelled: every joint of these is turned by nothing there. */
const placeOf = (rig: Rig, joint: JointName): readonly [number, number, number] => {
  const o = indexOf(joint) * 16 + 12;
  const { inverseBind: m } = rig;
  return [-(m[o] as number), -(m[o + 1] as number), -(m[o + 2] as number)];
};

/** The corners of a zone's triangles, but those of a sleeve. */
function cornersOf(mesh: MeshData, zones: readonly ZoneRun[], zone: Zone): number[] {
  const { indices, joints = new Float32Array(0), weights = new Float32Array(0) } = mesh;
  const isArm = (v: number): boolean => {
    let much = 0;
    for (let q = v * 4; q < v * 4 + 4; q += 1)
      if (ARMS.has(joints[q] as number)) much += weights[q] as number;
    return much > 0.3;
  };
  const out: number[] = [];
  for (const run of zones) {
    if (run.zone !== zone) continue;
    for (let i = run.from; i < run.from + run.count; i += 3) {
      const three = [indices[i], indices[i + 1], indices[i + 2]] as [number, number, number];
      if (!three.some(isArm)) out.push(...three);
    }
  }
  return out;
}

interface Laid {
  readonly positions: Float32Array;
  readonly across: number;
  readonly down: number;
  readonly isClosed: boolean;
  /** Where it is held, and where it ends. */
  readonly top: number;
  readonly hem: number;
}

/** A sheet through the outside of a garment, from the hips to its hem, and round it or from one front edge of a coat to the other. */
function laidOut(
  mesh: MeshData,
  corners: readonly number[],
  [x, y, z]: readonly [number, number, number],
  unit: number,
): Laid | null {
  let [low, high] = [Infinity, -Infinity];
  for (const v of corners) {
    const at = mesh.positions[v * 3 + 1] as number;
    low = Math.min(low, at);
    high = Math.max(high, at);
  }
  const top = Math.min(high - 0.01 * unit, y + 0.03 * unit);
  const ring = (at: number): Float32Array => crossed(mesh, corners, at, x, z);
  const degrees = Math.PI / 180;
  const thereOf = (one: Float32Array): number => {
    let there = 0;
    for (let i = 0; i < ROUND; i += 1)
      if (outermost(one, ((i + 0.5) / ROUND) * Math.PI * 2) > 0) there += 1;
    return there / ROUND;
  };
  let hem = low + 0.004;
  while (hem < top && thereOf(ring(hem)) < MOSTLY) hem += 0.004;
  if (top - hem < 3 * APART) return null;
  const down = Math.max(5, Math.round((top - hem) / APART) + 1);
  const rings = Array.from({ length: down }, (_, j) => ring(top + ((hem - top) * j) / (down - 1)));

  /* How far to a side its front edge is: nothing for what goes all the way round. */
  const edge = (side: 1 | -1): number => {
    for (let a = 0; a < 60; a += 1) {
      const there = rings.filter((one) => outermost(one, side * a * degrees) > 0).length;
      if (there >= down * MOSTLY) return a;
    }
    return 60;
  };
  const [left, right] = [edge(1), edge(-1)];
  const isClosed = left + right <= 1;
  const across = ROUND;
  const from = isClosed ? 0 : left + 0.5;
  const span = isClosed ? 360 : 360 - left - right - 1;
  const positions = new Float32Array(across * down * 3);
  for (let i = 0; i < across; i += 1) {
    const angle = (from + (span * i) / (isClosed ? across : across - 1)) * degrees;
    const out = rings.map((one) => outermost(one, angle));
    /* Where a ring has a gap it is as wide as the one above it, or below for the first. */
    const known = out.find((r) => r > 0);
    if (known === undefined) return null;
    for (let j = 0, last = known; j < down; j += 1) {
      last = (out[j] as number) > 0 ? (out[j] as number) : last;
      const r = isClosed ? last * (1 + (FLARE * j) / (down - 1)) : last;
      positions[(j * across + i) * 3] = x + Math.sin(angle) * r;
      positions[(j * across + i) * 3 + 1] = top + ((hem - top) * j) / (down - 1);
      positions[(j * across + i) * 3 + 2] = z + Math.cos(angle) * r;
    }
  }
  return { positions, across, down, isClosed, top, hem };
}

/** Where a surface crosses a height: lines of four numbers each, from a middle. */
function crossed(
  { positions }: MeshData,
  corners: readonly number[],
  height: number,
  x: number,
  z: number,
): Float32Array {
  const out: number[] = [];
  for (let t = 0; t < corners.length; t += 3) {
    const cut: number[] = [];
    for (let k = 0; k < 3 && cut.length < 4; k += 1) {
      const a = (corners[t + k] as number) * 3;
      const b = (corners[t + ((k + 1) % 3)] as number) * 3;
      const [ay, by] = [positions[a + 1] as number, positions[b + 1] as number];
      if (ay > height === by > height) continue;
      const s = (height - ay) / (by - ay);
      const between = (c: number): number =>
        (positions[a + c] as number) +
        ((positions[b + c] as number) - (positions[a + c] as number)) * s;
      cut.push(between(0) - x, between(2) - z);
    }
    if (cut.length === 4) out.push(...cut);
  }
  return Float32Array.from(out);
}

/** How far out along an angle, from ahead to the left, the farthest of those lines is. None is 0. */
function outermost(lines: Float32Array, angle: number): number {
  const [s, c] = [Math.sin(angle), Math.cos(angle)];
  let far = 0;
  for (let i = 0; i < lines.length; i += 4) {
    const [ax, az, bx, bz] = lines.subarray(i, i + 4) as unknown as [
      number,
      number,
      number,
      number,
    ];
    /* How far each end is to a side of the line that goes out. */
    const [a, b] = [ax * c - az * s, bx * c - bz * s];
    if (a > 0 === b > 0) continue;
    const t = a / (a - b);
    far = Math.max(far, (ax + (bx - ax) * t) * s + (az + (bz - az) * t) * c);
  }
  return far;
}

/** What casts a real person's shadow has no zones, so what of it lies on the sheet goes with it. */
function shadeOf(
  positions: Float32Array,
  sheet: Parameters<typeof bindToSheet>[1],
  top: number,
): SheetBinding {
  const weights = new Float32Array(positions.length / 3);
  for (let v = 0; v < weights.length; v += 1) {
    const at = positions[v * 3 + 1] as number;
    if (at >= top) continue;
    for (let p = 0; p < sheet.positions.length && weights[v] === 0; p += 3) {
      const far = Math.hypot(
        (sheet.positions[p] as number) - (positions[v * 3] as number),
        (sheet.positions[p + 1] as number) - at,
        (sheet.positions[p + 2] as number) - (positions[v * 3 + 2] as number),
      );
      if (far < NEAR + APART / 2) weights[v] = Math.min(1, (top - at) / OVER);
    }
  }
  const bound = bindToSheet(positions, sheet, weights);
  for (let v = 0; v < weights.length; v += 1)
    if (Math.abs(bound.offsets[v] as number) > NEAR) weights[v] = 0;
  return bound;
}
