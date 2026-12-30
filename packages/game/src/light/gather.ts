/**
 * Everything in a scene that light is baked for, and what shines on it: its still shapes and models as they stand and as they are coloured, and what only stands in the light's way or gives it back.
 *
 * What comes of it is in the terms of `@driftengine/light` and imports nothing of it, since this is fetched by an editor and by nobody who plays.
 */
import type { AreaLightSource, Environment, PointLightSource } from '@driftengine/core';
import type { MeshData } from '@driftengine/drft';
import { materialOf, partsOf, surfaceOf } from '../project/surfaceTable.ts';
import type { ComponentData } from '../project/types.ts';
import { linearColor } from '../runtime/math.ts';
import type { Play } from '../runtime/play.ts';
import type { Thing } from '../runtime/thing.ts';
import { bare } from '../view/dressable.ts';
import { shapeMesh, shiningMesh } from '../view/solidsMesh.ts';
import { roams } from '../view/still.ts';
import { lookOfLamp, lookOfModel, lookOfShape, skySaid, three } from './looks.ts';
import type { Colour } from './looks.ts';

/** A mesh for the baker: see `BakeMesh` of `@driftengine/light`. */
export interface GatheredMesh {
  readonly mesh: MeshData;
  readonly material?: object;
  readonly copies?: readonly Float32Array[];
  readonly role?: 'lit' | 'around' | 'only';
}
/** A model's file as the baker takes it, and which surface each of its meshes is. */
export interface ModelMeshes {
  readonly meshes: readonly GatheredMesh[];
  readonly surfaces: readonly string[];
}
/** What of a view this reads. */
export interface LitBy {
  readonly env: Environment;
  readonly isShaded: (thing: Thing) => boolean;
  /** Where a thing's model stands, or null while it is not there, moves with a skeleton or cannot be shown. */
  readonly placed: (thing: Thing) => Float32Array | null;
  /** The middle of a picture's or a pattern's colour, linear. */
  readonly averageOf: (surface: Readonly<ComponentData>) => Promise<Colour>;
  readonly lampOf: (thing: Thing) => PointLightSource | AreaLightSource | null;
  readonly grounds: (play: Play) => readonly MeshData[];
  readonly falloff: string;
}
/** Everything of a scene that keeps its light: its meshes as they stand, the lamps and the sky, ready for `bakeLight`. */
export interface Gathered {
  readonly scene: {
    readonly meshes: readonly GatheredMesh[];
    readonly sun: { readonly toward: Colour; readonly color: Colour } | null;
    readonly sky: { readonly above: Colour; readonly below: Colour } | null;
    readonly lamps: readonly PointLightSource[];
    readonly panels: readonly AreaLightSource[];
    readonly falloff: string;
  };
  /** For each mesh that is lit: what it is of, and whose each of its copies is. */
  readonly pieces: ReadonlyMap<
    number,
    { readonly of: string; readonly things: readonly string[]; readonly looks: readonly string[] }
  >;
  readonly lamps: Readonly<Record<string, string>>;
  readonly sky: string;
  /** How many points of light to a metre the scene asks for. */
  readonly density: number;
}

export async function gatherLight(
  play: Play,
  by: LitBy,
  modelOf: (path: string) => Promise<ModelMeshes>,
): Promise<Gathered> {
  const meshes: GatheredMesh[] = [];
  const pieces = new Map<number, { of: string; things: string[]; looks: string[] }>();
  const groups = new Map<
    string,
    {
      of: string | null;
      make: () => Promise<GatheredMesh>;
      copies: Float32Array[];
      things: string[];
      looks: string[];
    }
  >();
  const add = (
    key: string,
    of: string | null,
    thing: Thing,
    look: string,
    at: Float32Array,
    make: () => Promise<GatheredMesh>,
  ): void => {
    let group = groups.get(key);
    if (group === undefined)
      groups.set(key, (group = { of, make, copies: [], things: [], looks: [] }));
    group.copies.push(Float32Array.from(at));
    group.things.push(thing.id);
    group.looks.push(look);
  };

  for (const thing of play.having('shape')) {
    /* What moves is lit as it goes and shades nothing that stays. */
    if (!thing.shown || roams(thing)) continue;
    const c = surfaceOf(play.project, thing.data('shape'));
    const look = by.isShaded(thing) ? null : lookOfShape(play.project, thing);
    const said = look ?? JSON.stringify([thing.triple('shape', 'size'), c]);
    add(
      `${look === null ? 'around' : 'lit'} ${said}`,
      look === null ? null : 'shape',
      thing,
      said,
      thing.node.worldMatrix,
      async () => {
        /* One that gives light has to say so in its mesh as well: it is drawn with this one. */
        const mesh = (Number(c['glow'] ?? 0) > 0 ? shiningMesh : shapeMesh)(
          String(c['kind']),
          thing.triple('shape', 'size'),
        );
        return { mesh: painted(mesh, colourOf(c)), material: await materialFor(c, by) };
      },
    );
  }

  for (const thing of play.having('model')) {
    if (!thing.shown || roams(thing)) continue;
    const at = by.placed(thing);
    if (at === null) continue;
    const path = thing.text('model', 'file');
    const wears = thing.text('model', 'wears');
    const look = by.isShaded(thing) ? null : lookOfModel(thing, at);
    const { meshes: own, surfaces } = await modelOf(path);
    const [tint, worn] = [linearColor(thing.text('model', 'tint')), partsOf(wears)];
    for (const [i, one] of own.entries()) {
      if (one.mesh.positions.length === 0) continue;
      const surface = surfaces[i] ?? '';
      const over = materialOf(play.project, worn.get(surface));
      const isLit =
        look !== null &&
        one.role === undefined &&
        (over === null || Number(over['opacity'] ?? 1) >= 1);
      const key = [isLit ? 'lit' : 'around', path, i, wears, tint.join()].join(' ');
      const make = async (): Promise<GatheredMesh> => {
        const colour = over === null ? tint : times(tint, colourOf(over));
        const { copies: _, ...rest } = one;
        return {
          ...rest,
          mesh: painted(over === null ? one.mesh : bare(one.mesh), colour),
          ...(over === null ? {} : { material: await materialFor(over, by) }),
        };
      };
      for (const inside of one.copies ?? [null])
        add(
          key,
          isLit ? `${path}|${surface}` : null,
          thing,
          look ?? '',
          inside === null ? at : product(at, inside),
          make,
        );
    }
  }

  for (const { of, make, copies, things, looks } of groups.values()) {
    const { role, ...one } = await make();
    if (of !== null) pieces.set(meshes.length, { of, things, looks });
    meshes.push({ ...one, copies, ...(of === null ? { role: role ?? 'around' } : {}) });
  }
  for (const mesh of by.grounds(play)) meshes.push({ mesh, role: 'around' });

  const lamps: PointLightSource[] = [];
  const panels: AreaLightSource[] = [];
  const said: Record<string, string> = {};
  for (const thing of play.having('light')) {
    const look = thing.shown ? lookOfLamp(thing) : null;
    const lamp = look === null ? null : by.lampOf(thing);
    if (look === null || lamp === null) continue;
    said[thing.id] = look;
    if ('halfWidth' in lamp) panels.push(lamp);
    else lamps.push(lamp);
  }
  const { env, falloff } = by;
  const [bakesSun, bakesSky] = [play.world['bakeSun'] !== false, play.world['bakeSky'] !== false];
  const shines = (list: ArrayLike<number> | undefined): boolean =>
    three(list).some((x) => x > 1e-4);
  return {
    scene: {
      meshes,
      sun:
        bakesSun && shines(env.directionalColor)
          ? { toward: three(env.directionalDir), color: three(env.directionalColor) }
          : null,
      sky:
        bakesSky && (shines(env.ambient) || shines(env.ambientGround))
          ? { above: three(env.ambient), below: three(env.ambientGround) }
          : null,
      lamps,
      panels,
      falloff,
    },
    pieces,
    lamps: said,
    sky: skySaid(env, bakesSun, bakesSky),
    density: Number(play.world['bakeTexels'] ?? 8),
  };
}

const times = (a: ArrayLike<number>, b: ArrayLike<number>): Colour =>
  [0, 1, 2].map((c) => (a[c] as number) * (b[c] as number)) as unknown as Colour;
const colourOf = (c: Readonly<ComponentData>): Colour =>
  linearColor(String(c['color'] ?? '#ffffff'));
const onScreen = (x: number): number =>
  Math.round(255 * (x <= 0.0031308 ? x * 12.92 : 1.055 * x ** (1 / 2.4) - 0.055));

/** What light meets there. The middle of its picture stands for all of it: light that was given back by a wall says nothing of its bricks. */
async function materialFor(
  c: Readonly<ComponentData>,
  by: LitBy,
): Promise<Readonly<Record<string, unknown>>> {
  const [opacity, glow] = [Number(c['opacity'] ?? 1), Number(c['glow'] ?? 0)];
  const color = linearColor(String(c['color'] ?? '#ffffff'));
  /* What of it is metal gives nothing back that goes every way. */
  const matt = 1 - Number(c['metalness'] ?? 0);
  const middle = (await by.averageOf(c)).map((x) => onScreen(Math.min(1, Math.max(0, x * matt))));
  return {
    picture: { width: 1, height: 1, rgba: Uint8Array.from([...middle, 255]) },
    ...(c['kind'] === 'plane' ? { twoSided: true } : {}),
    ...(c['finish'] === 'glass'
      ? { through: 0.9, tint: [...color] }
      : opacity < 1
        ? { through: 1 - opacity }
        : {}),
    ...(glow > 0 ? { glow: color.map((x) => x * glow) } : {}),
  };
}

/** A mesh in a colour. Its own array each time: one that is lit is drawn with it. */
function painted(mesh: MeshData, by: ArrayLike<number>): MeshData {
  const colors = new Float32Array(mesh.colors.length);
  for (let i = 0; i < colors.length; i += 1)
    colors[i] = (mesh.colors[i] as number) * (by[i % 3] as number);
  return { ...mesh, colors };
}

function product(a: ArrayLike<number>, b: ArrayLike<number>): Float32Array {
  const out = new Float32Array(16);
  for (let c = 0; c < 4; c += 1)
    for (let r = 0; r < 4; r += 1)
      for (let k = 0; k < 4; k += 1)
        out[c * 4 + r] =
          (out[c * 4 + r] as number) + (a[k * 4 + r] as number) * (b[c * 4 + k] as number);
  return out;
}
