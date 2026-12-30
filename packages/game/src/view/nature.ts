/** Ground, water and everything strewn over them. */
import type { LiquidBody } from '@driftengine/core';
import { isUntouched, madeOf } from '../runtime/liquids.ts';
import {
  createInstanceData,
  createMeshInstances,
  hashToUnit,
  writeInstance,
} from '@driftengine/core';
import type {
  RippleField,
  DryHulls,
  Camera,
  CausticsHandle,
  Environment,
  InstanceData,
  InstancedHandle,
  MeshData,
  MeshHandle,
  MeshInstances,
  RendererApi,
  ScatterHandle,
  ShadowCasterSink,
  SurfaceMaterial,
  SurfaceTextureHandle,
  WaterBody,
  WaterHandle,
} from '@driftengine/core';
import type { Ground } from '../runtime/ground.ts';
import { linearColor } from '../runtime/math.ts';
import type { Play } from '../runtime/play.ts';
import { standings } from '../runtime/scatter.ts';
import type { Thing } from '../runtime/thing.ts';
import type { Images } from './images.ts';
import { wear } from './dressed.ts';
import { worldly } from './placing.ts';
import { bladeMesh, growthMesh } from './solidsMesh.ts';

/** A field as a mesh, coloured low, high and steep, with a little of each in the next so no line shows. */
export function groundMesh(
  ground: Ground,
  colors: readonly [string, string, string],
  height: number,
): MeshData {
  const { width, depth, spacingM, heights, origin } = ground;
  const count = width * depth;
  const positions = new Float32Array(count * 3);
  const normals = new Float32Array(count * 3);
  const colours = new Float32Array(count * 3);
  const [low, high, steep] = [
    linearColor(colors[0]),
    linearColor(colors[1]),
    linearColor(colors[2]),
  ];
  const at = (x: number, z: number): number =>
    heights[
      Math.max(0, Math.min(depth - 1, z)) * width + Math.max(0, Math.min(width - 1, x))
    ] as number;
  for (let z = 0; z < depth; z += 1) {
    for (let x = 0; x < width; x += 1) {
      const i = (z * width + x) * 3;
      const y = at(x, z);
      positions[i] = (origin[0] as number) + x * spacingM;
      positions[i + 1] = (origin[1] as number) + y;
      positions[i + 2] = (origin[2] as number) + z * spacingM;
      const nx = at(x - 1, z) - at(x + 1, z);
      const nz = at(x, z - 1) - at(x, z + 1);
      const ny = 2 * spacingM;
      const length = Math.sqrt(nx * nx + ny * ny + nz * nz);
      normals[i] = nx / length;
      normals[i + 1] = ny / length;
      normals[i + 2] = nz / length;
      const speck = hashToUnit(z * 7919 + x) * 0.16 - 0.08;
      const up = Math.min(1, Math.max(0, (y / Math.max(1, height)) * 1.5 + 0.15 + speck));
      const bare = Math.min(1, Math.max(0, (0.86 + speck * 0.3 - ny / length) * 7));
      const shade = 1 + speck * 0.8;
      for (let c = 0; c < 3; c += 1) {
        const grown = (low[c] as number) + ((high[c] as number) - (low[c] as number)) * up * up;
        colours[i + c] = (grown + ((steep[c] as number) - grown) * bare) * shade;
      }
    }
  }
  const indices = new Uint32Array((width - 1) * (depth - 1) * 6);
  let n = 0;
  for (let z = 0; z < depth - 1; z += 1) {
    for (let x = 0; x < width - 1; x += 1) {
      const a = z * width + x;
      indices.set([a, a + width, a + 1, a + 1, a + width, a + width + 1], n);
      n += 6;
    }
  }
  const roughness = new Float32Array(count).fill(0.95);
  const uvs = new Float32Array(count * 2);
  for (let i = 0; i < count; i += 1) {
    uvs[i * 2] = positions[i * 3] as number;
    uvs[i * 2 + 1] = positions[i * 3 + 2] as number;
  }
  return {
    positions,
    uvs,
    normals,
    colors: colours,
    emissive: new Float32Array(count),
    roughness,
    indices,
  };
}

interface Land {
  readonly key: string;
  readonly mesh: MeshHandle;
}

interface Grown {
  readonly key: string;
  readonly grass: { readonly handle: ScatterHandle; readonly data: InstanceData } | null;
  readonly stands: {
    readonly mesh: MeshHandle;
    readonly handle: InstancedHandle;
    readonly data: MeshInstances;
    /** Where each stands, for one that is still coming up. */
    readonly home: Float32Array;
    moved: boolean;
  } | null;
}

interface Lake {
  /** What it is made of with a stain of somebody's choosing, and which liquid that was filled from. */
  readonly liquid: { stain: number; stainColor: [number, number, number] };
  liquidOf: LiquidBody | null | undefined;
  readonly body: WaterBody;
  /** What it does where it meets things, as the lake's settings say it. */
  readonly edge: { foam: number; wet: number; shallows: number; dries: number };
  /** The light its waves throw on the floor under it, and what it was made for: made again when that changes. */
  caustics: CausticsHandle | null;
  floorKey: string;
}

/** The two colours of a body of water, linear: its own as it was given them, or its liquid's where nobody has. */
export function colorsOf(
  lake: Thing,
  deep: [number, number, number],
  shallow: [number, number, number],
): void {
  const made = madeOf(lake);
  const said = [lake.text('water', 'deep'), lake.text('water', 'shallow')] as const;
  linearColor(said[0], deep);
  linearColor(said[1], shallow);
  if (made === null) return;
  for (let c = 0; c < 3; c++) {
    if (isUntouched(lake, 'deep', said[0])) deep[c] = made.deepColor[c] as number;
    if (isUntouched(lake, 'shallow', said[1])) shallow[c] = made.shallowColor[c] as number;
  }
}

export class Nature {
  /** By the thing's id, so a scene built again from its file finds the ground it had. */
  private readonly lands = new Map<string, Land>();
  private readonly growths = new Map<string, Grown>();
  private readonly lakes = new Map<string, Lake>();
  private water: WaterHandle | null = null;

  private readonly landMaterial: SurfaceMaterial<SurfaceTextureHandle> = {};

  constructor(
    private readonly renderer: RendererApi,
    private readonly images: Images,
  ) {}

  private landOf(play: Play, thing: Thing): Land | null {
    const c = thing.data('terrain');
    const key = [
      c['size'],
      c['height'],
      c['hills'],
      c['flat'],
      c['seed'],
      c['low'],
      c['high'],
      c['steep'],
      thing.x,
      thing.y,
      thing.z,
    ].join();
    const known = this.lands.get(thing.id);
    if (known?.key === key) return known;
    if (known !== undefined) this.renderer.disposeMesh(known.mesh);
    const ground = play.ground(thing);
    if (ground === undefined) return null;
    const made = {
      key,
      mesh: this.renderer.createMesh(
        groundMesh(
          ground,
          [String(c['low']), String(c['high']), String(c['steep'])],
          Number(c['height']),
        ),
        { label: 'ground' },
      ),
    };
    this.lands.set(thing.id, made);
    return made;
  }

  /** The ground of every landscape, as it is drawn. */
  grounds(play: Play): MeshData[] {
    return play.having('terrain').flatMap((thing) => {
      const ground = thing.shown ? play.ground(thing) : undefined;
      const c = thing.data('terrain');
      return ground === undefined
        ? []
        : [
            groundMesh(
              ground,
              [String(c['low']), String(c['high']), String(c['steep'])],
              Number(c['height']),
            ),
          ];
    });
  }

  private growthOf(play: Play, thing: Thing, detail: number): Grown {
    const c = thing.data('scatter');
    const key = [
      c['kind'],
      c['count'],
      c['area'],
      c['clear'],
      c['size'],
      c['color'],
      c['seed'],
      thing.x,
      thing.y,
      thing.z,
      detail,
    ].join();
    const known = this.growths.get(thing.id);
    if (known?.key === key) return known;
    if (known !== undefined) this.release(known);
    const kind = String(c['kind']);
    const tint = linearColor(String(c['color']));
    const places = standings(play, thing);
    let made: Grown;
    if (kind === 'grass' || kind === 'flowers') {
      const most = Math.max(1, Math.round(places.length * detail));
      const data = createInstanceData(most);
      data.count = Math.min(most, places.length);
      for (let i = 0; i < data.count; i += 1) {
        const one = places[i] as (typeof places)[number];
        const petal =
          kind === 'flowers'
            ? (
                [
                  [1, 0.82, 0.25],
                  [1, 0.4, 0.5],
                  [0.75, 0.6, 1],
                  [1, 1, 1],
                ] as const
              )[Math.floor(one.shade * 4) % 4]
            : null;
        const shade = 0.78 + one.shade * 0.44;
        writeInstance(
          data,
          i,
          one.x,
          one.y - 0.02,
          one.z,
          one.size,
          one.turn,
          tint[0] * (petal?.[0] ?? shade),
          tint[1] * (petal?.[1] ?? shade),
          tint[2] * (petal?.[2] ?? shade * 0.9),
          0.35,
          0.3,
          one.shade * 6.28,
        );
      }
      const handle = this.renderer.createScatter(bladeMesh(kind === 'flowers'), data);
      this.renderer.uploadScatter(handle, data);
      made = { key, grass: { handle, data }, stands: null };
    } else {
      const data = createMeshInstances(Math.max(1, places.length));
      data.count = places.length;
      places.forEach((one, i) => {
        const [s, k] = [Math.sin(one.turn) * one.size, Math.cos(one.turn) * one.size];
        const tall = one.size * (0.85 + one.shade * 0.35);
        data.models.set([k, 0, -s, 0, 0, tall, 0, 0, s, 0, k, 0, one.x, one.y, one.z, 1], i * 16);
        const shade = 0.82 + one.shade * 0.36;
        data.tints.set([tint[0] * shade, tint[1] * shade, tint[2] * shade], i * 3);
      });
      const mesh = this.renderer.createMesh(growthMesh(kind), { label: kind });
      const handle = this.renderer.createInstanced(mesh, data.capacity, { cull: true });
      this.renderer.uploadInstanced(handle, data);
      made = {
        key,
        grass: null,
        stands: { mesh, handle, data, home: data.models.slice(), moved: false },
      };
    }
    this.growths.set(thing.id, made);
    return made;
  }

  /** Trees that come into the picture with the ground they stand on, and are left where they grew once they are in it. */
  private sprout(thing: Thing, { stands }: Grown): void {
    if (stands === null || (thing.carried === null && !stands.moved)) return;
    const { data, home, handle } = stands;
    stands.moved = thing.carried !== null;
    if (stands.moved) {
      const m = worldly(thing);
      for (let i = 0; i < data.count * 16; i += 4)
        for (let r = 0; r < 4; r += 1) {
          let sum = 0;
          for (let k = 0; k < 4; k += 1) sum += (m[k * 4 + r] as number) * (home[i + k] as number);
          data.models[i + r] = sum;
        }
    } else data.models.set(home);
    this.renderer.uploadInstanced(handle, data);
  }

  private release(one: Grown): void {
    if (one.grass !== null) this.renderer.disposeScatter(one.grass.handle);
    if (one.stands !== null) {
      this.renderer.disposeInstanced(one.stands.handle);
      this.renderer.disposeMesh(one.stands.mesh);
    }
  }

  private lakeOf(thing: Thing): Lake {
    let known = this.lakes.get(thing.id);
    if (known === undefined) {
      known = {
        body: { level: 0, deepColor: [0, 0, 0], shallowColor: [0, 0, 0] },
        edge: { foam: 0, wet: 0, shallows: 0, dries: 0 },
        caustics: null,
        floorKey: '',
        liquid: { stain: 0, stainColor: [0, 0, 0] },
        liquidOf: undefined,
      };
      this.lakes.set(thing.id, known);
    }
    const { body, edge } = known;
    const size = thing.number('water', 'size');
    body.level = thing.y;
    const made = madeOf(thing);
    colorsOf(
      thing,
      body.deepColor as [number, number, number],
      body.shallowColor as [number, number, number],
    );
    /** A setting of the water's, or what this liquid has where nobody has touched it. */
    const own = (field: string, liquids: number | undefined): number => {
      const value = thing.number('water', field);
      return liquids !== undefined && isUntouched(thing, field, value) ? liquids : value;
    };
    const density = made?.density;
    body.liquid = made?.liquid;
    /* What it leaves, where somebody has said: an object of this lake's own, filled in place. */
    const { liquid } = known;
    liquid.stain = own('stain', made?.liquid?.stain);
    const leaves = thing.text('water', 'stainColor');
    if (liquid.stain > 0 && !isUntouched(thing, 'stainColor', leaves)) {
      linearColor(leaves, liquid.stainColor);
      if (known.liquidOf !== made)
        Object.assign(liquid, {
          ...made?.liquid,
          stain: liquid.stain,
          stainColor: liquid.stainColor,
        });
      known.liquidOf = made;
      body.liquid = liquid;
    }
    body.density = 1 - own('clarity', density === undefined ? undefined : 1 - density);
    body.mirror = thing.number('water', 'mirror');
    edge.foam = own('edgeFoam', made?.edge?.foam);
    edge.wet = own('wets', made?.edge?.wet);
    edge.shallows = own('shallows', made?.edge?.shallows);
    edge.dries = own('dries', made?.edge?.dries);
    body.edge = edge;
    body.chop = thing.number('water', 'chop');
    body.waveScale = thing.number('water', 'waves');
    body.bounds = size > 0 ? { centreX: thing.x, centreZ: thing.z, halfM: size / 2 } : undefined;
    return known;
  }

  /** The height of the first water in the scene, for a mirror, or null. */
  mirror(play: Play): number | null {
    return play.having('water').find((one) => one.shown)?.y ?? null;
  }

  cast(play: Play, sink: ShadowCasterSink, detail: number): void {
    for (const thing of play.having('terrain')) {
      const land = thing.shown ? this.landOf(play, thing) : null;
      if (land !== null) sink.mesh(land.mesh, worldly(thing));
    }
    for (const thing of play.having('scatter')) {
      const grown = thing.shown ? this.growthOf(play, thing, detail) : null;
      if (grown !== null) this.sprout(thing, grown);
      if (grown !== null && grown.stands !== null)
        sink.instanced?.(grown.stands.handle, grown.stands.data);
    }
  }

  draw(
    play: Play,
    camera: Camera,
    env: Environment,
    seconds: number,
    windX: number,
    windZ: number,
    detail: number,
  ): void {
    for (const thing of play.having('terrain')) {
      const land = thing.shown ? this.landOf(play, thing) : null;
      if (land === null) continue;
      const maps = this.images.pattern(thing.text('terrain', 'pattern'));
      if (maps !== null) wear(this.landMaterial, maps, 1);
      this.renderer.setMaterial(maps === null ? null : this.landMaterial);
      this.renderer.drawMesh(land.mesh, worldly(thing));
    }
    this.renderer.setMaterial(null);
    for (const thing of play.having('scatter')) {
      if (!thing.shown) continue;
      const grown = this.growthOf(play, thing, detail);
      if (grown.stands !== null)
        this.renderer.drawInstanced(grown.stands.handle, grown.stands.data);
      if (grown.grass !== null)
        this.renderer.drawScatter(
          grown.grass.handle,
          grown.grass.data,
          camera,
          env,
          windX,
          windZ,
          0.3,
          seconds,
        );
    }
  }

  drawWater(
    play: Play,
    camera: Camera,
    env: Environment,
    seconds: number,
    windX: number,
    windZ: number,
    dry: DryHulls | undefined = undefined,
    ripples: RippleField | undefined = undefined,
  ): void {
    for (const thing of play.having('water')) {
      if (!thing.shown) continue;
      const lake = this.lakeOf(thing);
      lake.body.dry = dry;
      lake.body.ripples = ripples;
      this.lightFloor(thing, camera, env, seconds, windX, windZ);
      this.water ??= this.renderer.createWater();
      this.renderer.drawWater(this.water, camera, seconds, lake.body, env, windX, windZ);
    }
  }

  /**
   * The web of light a lake's waves throw on the floor under it: a sheet as wide as the lake, as far under the surface as its
   * floor is said to be. Drawn before the water, which is seen over it. A lake that goes on for ever lights a hundred metres
   * round where it stands. What it gives up is the floor's shape: the sheet is flat, so a floor that slopes is lit where a
   * flat one would be, and the depth is the person's to set.
   */
  private lightFloor(
    thing: Thing,
    camera: Camera,
    env: Environment,
    seconds: number,
    windX: number,
    windZ: number,
  ): void {
    const lake = this.lakeOf(thing);
    const strength = thing.number('water', 'caustics');
    const half = (thing.number('water', 'size') || 200) / 2;
    /* Two centimetres over the floor, as the engine's own example hangs its sheet off a deck: on it, the two fight for
       the same depth and each backend settles it its own way. */
    const y = thing.y - thing.number('water', 'floor') + 0.02;
    const key = strength > 0 ? `${thing.x}|${thing.z}|${half}|${y}` : '';
    if (key !== lake.floorKey) {
      if (lake.caustics !== null) this.renderer.disposeCaustics(lake.caustics);
      lake.caustics =
        key === ''
          ? null
          : this.renderer.createCaustics([
              {
                spans: [
                  {
                    x0: thing.x - half,
                    z0: thing.z - half,
                    x1: thing.x + half,
                    z1: thing.z - half,
                    y,
                  },
                  {
                    x0: thing.x - half,
                    z0: thing.z + half,
                    x1: thing.x + half,
                    z1: thing.z + half,
                    y,
                  },
                ],
                waterY: thing.y,
              },
            ]);
      lake.floorKey = key;
    }
    if (lake.caustics !== null)
      this.renderer.drawCaustics(lake.caustics, camera, seconds, env, windX, windZ, strength);
  }

  /** Let go of what belongs to things that are no longer in the scene. */
  sweep(play: Play): void {
    for (const [id, lake] of this.lakes) {
      if (play.find(id) !== undefined) continue;
      if (lake.caustics !== null) this.renderer.disposeCaustics(lake.caustics);
      this.lakes.delete(id);
    }
    for (const [id, land] of this.lands) {
      if (play.find(id) !== undefined) continue;
      this.renderer.disposeMesh(land.mesh);
      this.lands.delete(id);
    }
    for (const [id, grown] of this.growths) {
      if (play.find(id) !== undefined) continue;
      this.release(grown);
      this.growths.delete(id);
    }
  }

  dispose(): void {
    for (const land of this.lands.values()) this.renderer.disposeMesh(land.mesh);
    for (const grown of this.growths.values()) this.release(grown);
    if (this.water !== null) this.renderer.disposeWater(this.water);
    for (const lake of this.lakes.values())
      if (lake.caustics !== null) this.renderer.disposeCaustics(lake.caustics);
    this.lakes.clear();
    this.lands.clear();
    this.growths.clear();
  }
}
