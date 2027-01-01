/**
 * A level as its file has it, made into what light is baked for, and a file with the light in it.
 *
 * What a surface gives back is what the frame shows of it: its vertices' colour times its picture, holes where the picture has them,
 * less what of it is metal. A material's own colour is in the vertices already, as every reader puts it there: a file written by hand
 * that has it in the material alone is drawn white, and whoever bakes it is told. Lamps come from the file in the units a file has, candela, and are turned into the engine's; or from
 * whoever bakes, in the terms the game draws with, which is better since the game knows how bright it draws them.
 */
import {
  type DrftAsset,
  type DrftData,
  type DrftMaterial,
  type DrftSource,
  cornerLightName,
  isCornerLight,
  sourceOf,
} from '@driftengine/drft';
import type { CornerLight } from './corners.ts';
import type { BakedLight } from './bake.ts';
import { blockerOf } from './blockers.ts';
import type { BakeBlocker } from './blockers.ts';
import { lampsShort } from './lampsShort.ts';
import { checkPlan } from './planWords.ts';
import { samePlane, tellsPlanes } from './samePlane.ts';
import type {
  BakeLamp,
  BakeMesh,
  BakeOpening,
  BakePanel,
  BakePicture,
  BakeScene,
  BakeSky,
  BakeSun,
} from './scene.ts';
import type { PointLightFalloff } from '@driftengine/core';

/** What may be said of one mesh. */
export type MeshSaid = Pick<BakeMesh, 'role' | 'density' | 'layout' | 'sun'>;

/** What is to shine, and what is special about which mesh: a file of this is `--lights`. */
export interface LightPlan {
  readonly sun?: BakeSun;
  readonly sky?: BakeSky;
  readonly lamps?: readonly BakeLamp[];
  readonly panels?: readonly BakePanel[];
  readonly openings?: readonly BakeOpening[];
  /** What is shut while it is baked and moves in the game, as boxes: a door, a shutter. None of it is in what comes of it. */
  readonly blockers?: readonly BakeBlocker[];
  readonly falloff?: PointLightFalloff;
  /** The lamps the file itself has, times this: 1 for a candela as a candela. Absent, they are left out where `lamps` names others. */
  readonly fileLamps?: number;
  /** By a mesh's name or its material's, `*` for any letters: the last one that fits has its say. */
  readonly meshes?: Readonly<Record<string, MeshSaid>>;
  /**
   * What becomes of a mesh the file builds out of the pieces of a kit. `kept`, which it is where left out, leaves it as it is, and it gets no light of
   * its own: one piece is in many places, and has one place on a page. `opened` makes a mesh of its own of each, with a place on a page
   * for all of it, and the file is larger by what the kit saved.
   */
  readonly kits?: 'kept' | 'opened';
  /** Glow by the same names, over what the file says a surface shines with. */
  readonly glow?: Readonly<Record<string, number>>;
}

/** A picture by its number in the file, decoded; null for one that cannot be. */
export type Pictures = (texture: number) => BakePicture | null;

/** A level ready to be baked, and what somebody should know of it first. */
export interface LevelToBake {
  readonly scene: BakeScene;
  /** What somebody should know: what gets no light and why. */
  readonly notes: readonly string[];
  readonly names: readonly string[];
}

/** Make a scene to bake out of a file and a plan of what shines in it. */
export function levelOf(asset: DrftAsset, plan: LightPlan, pictures: Pictures): LevelToBake {
  checkPlan(plan);
  const notes: string[] = [];
  const names = asset.meshes.map((_, i) => {
    const node = asset.nodes.find(({ mesh }) => mesh === i)?.name;
    return node === undefined || node === '' ? (asset.materials[i]?.name ?? '') : node;
  });
  const props = new Map(
    asset.nodes.filter(({ mesh }) => mesh >= 0).map(({ mesh, props: own = {} }) => [mesh, own]),
  );
  const kit = new Set(asset.kit);
  const copies = new Map(asset.instances.map(({ mesh, transforms }) => [mesh, transforms]));
  for (const { instances } of asset.regions)
    for (const { mesh, transforms } of instances)
      if (!copies.has(mesh)) copies.set(mesh, transforms);
  const left: Record<string, number> = {};
  const count = (why: string): void => {
    left[why] = (left[why] ?? 0) + 1;
  };
  const nothing = {
    positions: new Float32Array(0),
    normals: new Float32Array(0),
    colors: new Float32Array(0),
    emissive: new Float32Array(0),
    indices: new Uint32Array(0),
  };
  const meshes = asset.meshes.map((mesh, i): BakeMesh => {
    const material = asset.materials[i];
    /* A piece is only drawn in what it is copied into, and somebody who moves shades nothing that stands still. */
    if (kit.has(i)) return { mesh: nothing, role: 'only' };
    if (mesh.joints !== undefined) {
      count('moves with a skeleton');
      return { mesh: nothing, role: 'only' };
    }
    const placed = copies.get(i);
    const own = props.get(i) ?? {};
    const said = Object.entries(plan.meshes ?? {})
      .filter(([name]) => fits(name, names[i] ?? '') || fits(name, material?.name ?? ''))
      .reduce<MeshSaid>((all, [, one]) => ({ ...all, ...one }), {});
    const isGlass =
      material !== undefined &&
      ((material.transmission ?? 0) > 0 || material.opacity < 1 || material.blend === true);
    let role = said.role ?? (own.lightRole as BakeMesh['role']);
    if (role === undefined && isGlass) {
      count('is glass');
      role = 'around';
    }
    if (asset.assemblies.has(i) && plan.kits !== 'opened') {
      count('is built out of a kit (`"kits": "opened"` in the lights gives it some)');
      role = 'around';
    }
    const density =
      said.density ?? (own.lightDensity === undefined ? undefined : Number(own.lightDensity));
    const layout = said.layout ?? (own.lightLayout as BakeMesh['layout']);
    const sun = said.sun ?? (own.lightSun as BakeMesh['sun']);
    const glows = Object.entries(plan.glow ?? {}).filter(
      ([name]) => fits(name, names[i] ?? '') || fits(name, material?.name ?? ''),
    );
    return {
      /* Coordinates of light that was baked before are where on its page they were: worked out again. */
      mesh:
        asset.lightBinds.some((bind) => bind.mesh === i) || layout === 'charts'
          ? without(mesh)
          : mesh,
      ...(material === undefined
        ? {}
        : { material: surfaceOf(material, mesh, pictures, isGlass, glows.at(-1)?.[1] ?? 1) }),
      ...(placed === undefined
        ? {}
        : {
            copies: Array.from({ length: placed.length / 16 }, (_, k) =>
              placed.subarray(k * 16, k * 16 + 16),
            ),
          }),
      ...(role === undefined ? {} : { role }),
      ...(density === undefined ? {} : { density }),
      ...(layout === undefined ? {} : { layout }),
      ...(sun === undefined ? {} : { sun }),
    };
  });
  for (const [why, many] of Object.entries(left))
    notes.push(
      `${many} ${many === 1 ? 'mesh gets' : 'meshes get'} no light of its own, since it ${why}`,
    );
  /* With a picture, white points are how a surface is written whose colours are all in that. */
  const unpainted = asset.meshes.flatMap(({ colors }, i) => {
    const material = asset.materials[i];
    if (material === undefined || material.albedo >= 0 || colors.length === 0) return [];
    const isLost = colors.every((c) => c > 0.999) && material.color.some((c) => c >= 0 && c < 0.98);
    return isLost ? [names[i] || `mesh ${i}`] : [];
  });
  if (unpainted.length > 0)
    notes.push(
      `the material of ${unpainted.slice(0, 5).join(', ')}${unpainted.length > 5 ? ` and ${unpainted.length - 5} more` : ''} has a colour ` +
        'and the points are white, so light comes back as from white: what is drawn is the colour of the points. ' +
        'Write the colour on the points',
    );
  const strength = plan.fileLamps ?? (plan.lamps === undefined ? 1 : 0);
  const fromFile = strength > 0 ? asset.lights : [];
  const suns = fromFile.filter(({ kind }) => kind === 'directional');
  const lamps: BakeLamp[] = fromFile
    .filter(({ kind }) => kind !== 'directional')
    .map(
      ({
        kind,
        position: [x, y, z],
        direction,
        color,
        intensity,
        range,
        innerConeRad,
        outerConeRad,
        name,
      }) => {
        const [r, g, b] = color.map((c) => (c * intensity * strength) / Math.PI) as [
          number,
          number,
          number,
        ];
        return {
          x,
          y,
          z,
          r,
          g,
          b,
          radius: range > 0 ? range : Math.max(1, Math.sqrt(Math.max(r, g, b) / 0.002)),
          sourceRadius: 0.05,
          ...(kind === 'spot'
            ? {
                dirX: direction[0],
                dirY: direction[1],
                dirZ: direction[2],
                coneInnerDeg: (innerConeRad * 180) / Math.PI,
                coneOuterDeg: (outerConeRad * 180) / Math.PI,
              }
            : {}),
          ...(name.includes(':') ? { group: name.slice(0, name.indexOf(':')) } : {}),
        };
      },
    );
  const sun =
    plan.sun ??
    (suns[0] === undefined
      ? null
      : {
          toward: suns[0].direction.map((x) => -x) as [number, number, number],
          color: suns[0].color.map((c) => (c * suns[0]!.intensity * strength) / Math.PI) as [
            number,
            number,
            number,
          ],
        });
  const all = [...(plan.lamps ?? []), ...lamps];
  const lit = meshes.map((one) =>
    one.role === undefined || one.role === 'lit' ? one : { ...one, mesh: nothing },
  );
  notes.push(...tellsPlanes(samePlane(lit), names));
  const dark = lampsShort(all, meshes);
  if (dark !== null) notes.push(dark);
  if (suns.length > 1 && plan.sun === undefined)
    notes.push(`the file has ${suns.length} suns and the first is taken`);
  return {
    scene: {
      /* After the file's own, whose numbers the pages go by. */
      meshes: [...meshes, ...(plan.blockers ?? []).map((one, i) => blockerOf(one, ordinal(i)))],
      sun,
      sky: plan.sky ?? null,
      lamps: all,
      panels: plan.panels ?? [],
      openings: plan.openings ?? [],
      falloff: plan.falloff ?? (lamps.length > 0 ? 'inverseSquare' : 'smooth'),
    },
    notes,
    names,
  };
}

/** `level`, wearing the light it was baked. */
export function litLevel(
  asset: DrftAsset,
  { pages, binds, samples, layout, meshes, corners }: BakedLight,
): DrftSource {
  return sourceOf(asset, {
    meshes: asset.meshes.map((mesh, i) =>
      layout.meshes[i] == null || layout.meshes[i].isCorners
        ? (asset.assemblies.get(i) ?? mesh)
        : meshes[i]!,
    ),
    lightPages: pages,
    lightBinds: binds,
    data: withCorners(asset.data, corners),
    ...(samples === null ? {} : { lightSamples: samples }),
  });
}

/** A file's own data with light at corners in the place of what there was of that. */
export const withCorners = (
  data: readonly DrftData[],
  corners: readonly CornerLight[],
): readonly DrftData[] => [
  ...data.filter((one) => !isCornerLight(one)),
  ...corners.map(({ mesh, copy, light }) => ({
    name: cornerLightName(mesh, copy),
    values: light,
    width: 3 as const,
  })),
];

function without<T extends { lightmapUvs?: unknown }>(mesh: T): Omit<T, 'lightmapUvs'> {
  const { lightmapUvs: _, ...rest } = mesh;
  return rest;
}

/** The first, the second, and by number from there. */
const ordinal = (i: number): string => ['first', 'second', 'third'][i] ?? `${i + 1}th`;

/** Whether a name fits one with `*` in it. */
function fits(pattern: string, name: string): boolean {
  const parts = pattern.split('*').map((part) => part.replace(/[.+?^${}()|[\]\\]/g, '\\$&'));
  return new RegExp(`^${parts.join('.*')}$`, 'i').test(name);
}

function surfaceOf(
  material: DrftMaterial,
  mesh: DrftAsset['meshes'][number],
  pictures: Pictures,
  isGlass: boolean,
  glow: number,
): NonNullable<BakeMesh['material']> {
  const shine = [0, 0, 0];
  const count = mesh.emissive.length;
  for (let v = 0; v < count; v++) {
    const e = mesh.emissive[v]!;
    if (e <= 0) continue;
    for (let c = 0; c < 3; c++) {
      const own = mesh.emissiveColor?.[v * 3 + c] ?? -1;
      shine[c] = shine[c]! + (e * (own >= 0 ? own : mesh.colors[v * 3 + c]!)) / count;
    }
  }
  const picture = material.albedo >= 0 ? pictures(material.albedo) : null;
  const metal =
    material.ormMap >= 0 ? metalOf(pictures(material.ormMap)) * material.metallicScale : 0;
  const less = 1 - metal;
  return {
    picture: picture === null || less > 0.999 ? picture : dimmed(picture, less),
    cutout: material.cutout,
    twoSided: material.doubleSided === true,
    ...(isGlass
      ? { through: material.transmission ?? 1 - material.opacity, tint: material.tint ?? [1, 1, 1] }
      : {}),
    glow: shine.map((x) => x * glow) as [number, number, number],
  };
}

function metalOf(picture: BakePicture | null): number {
  if (picture === null) return 0;
  let sum = 0;
  let many = 0;
  for (let i = 2; i < picture.rgba.length; i += 4 * 37) {
    sum += picture.rgba[i]!;
    many += 1;
  }
  return sum / many / 255;
}
/** A picture that gives back so much less light. */
function dimmed({ width, height, rgba }: BakePicture, by: number): BakePicture {
  const screen = by ** (1 / 2.2);
  return { width, height, rgba: rgba.map((x, i) => (i % 4 === 3 ? x : x * screen)) };
}

export type { BakedLight };
