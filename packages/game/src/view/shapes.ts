/**
 * Every simple shape in the scene, drawn in as few draws as there are different ones.
 *
 * Things of one shape, one size and one surface are one batch with a placement and a colour each, so a wall of a
 * thousand bricks is a draw. A batch is filled again only when something in it moved or changed.
 */
import { anisotropicModel, createMeshInstances, finishModel } from '@driftengine/core';
import type {
  GlassOptions,
  InstancedHandle,
  MeshHandle,
  MeshInstances,
  RendererApi,
  ShadowCasterSink,
  SurfaceMaterial,
  SurfaceModel,
  SurfaceTextureHandle,
} from '@driftengine/core';
import { linearColor } from '../runtime/math.ts';
import type { Play } from '../runtime/play.ts';
import type { Thing } from '../runtime/thing.ts';
import type { Images, PatternMaps } from './images.ts';
import { between, moved } from './placing.ts';
import { shapeMesh, shiningMesh } from './solidsMesh.ts';
import { roams, wanted } from './still.ts';
import type { Casting } from './still.ts';

interface SharedMesh {
  readonly mesh: MeshHandle;
  users: number;
}

interface Batch {
  readonly meshKey: string;
  readonly mesh: MeshHandle;
  handle: InstancedHandle;
  data: MeshInstances;
  readonly things: Thing[];
  readonly opacity: number;
  /** Null for anything but glass. */
  readonly glass: GlassOptions | null;
  readonly maps: Readonly<Record<(typeof MAPS)[number], string | null>>;
  readonly relief: number;
  readonly glow: number;
  readonly shining: [number, number, number];
  readonly shadow: boolean;
  readonly roaming: boolean;
  readonly texture: string | null;
  readonly pattern: string;
  readonly tiling: number;
  readonly material: SurfaceMaterial<SurfaceTextureHandle>;
  /** Draws again from the thing's own matrices until nothing in it has moved for a frame. */
  dirty: boolean;
}

const MAPS = ['bumps', 'surfaceMap', 'glowMap'] as const;
/** What makes two shapes look different other than their size and their colour: things alike in all of it are one draw. */
const LOOKS = [
  'kind',
  'pattern',
  'texture',
  'roughness',
  'metalness',
  'finish',
  'coat',
  'sheen',
  'brushing',
  'frost',
  ...MAPS,
  'relief',
  'glow',
] as const;

/** A finish of a shape as the engine's own model of it, or null for a surface that is only rough and only coloured. */
function finishOf(c: Readonly<Record<string, unknown>>): SurfaceModel | null {
  const much = Number(c['coat']);
  switch (c['finish']) {
    case 'lacquer':
      return finishModel({ coat: much });
    case 'cloth': {
      const [r, g, b] = linearColor(String(c['sheen']));
      return finishModel({ sheen: [r * much, g * much, b * much], sheenRoughness: 0.45 });
    }
    case 'brushed':
      return anisotropicModel({
        strength: much,
        rotation: (Number(c['brushing']) * Math.PI) / 180,
      });
    default:
      return null;
  }
}

const tint: [number, number, number] = [1, 1, 1];
const round = (value: number): string => value.toFixed(3);

/** Put a pattern on a material at its true size, or so many times smaller. */
export function wear(
  material: SurfaceMaterial<SurfaceTextureHandle>,
  maps: PatternMaps,
  tiling: number,
): void {
  material.albedo = maps.albedo;
  material.normal = maps.normal;
  material.orm = maps.orm;
  material.uScale = tiling / maps.metres[0];
  material.vScale = tiling / maps.metres[1];
  if (maps.emissive !== null) {
    material.emissive = maps.emissive;
    material.emissiveScale = material.emissiveScale ?? [1, 1, 1];
  }
}

export class Shapes {
  /** How much of a night it is, from 0 to 1. */
  night = 0;
  private readonly meshes = new Map<string, SharedMesh>();
  private batches = new Map<string, Batch>();
  private census = -1;
  private last: Play | null = null;
  private looks = -1;

  constructor(
    private readonly renderer: RendererApi,
    private readonly images: Images,
  ) {}

  private keyOf(thing: Thing): string {
    const c = thing.data('shape');
    const size = thing.triple('shape', 'size');
    const opacity = thing.number('shape', 'opacity');
    return [
      size.map(round).join('x'),
      ...LOOKS.map((name) => c[name] ?? ''),
      c['texture'] === null && c['pattern'] === 'none' && !MAPS.some((name) => c[name] != null)
        ? ''
        : c['tiling'],
      opacity < 1 ? round(opacity) : 1,
      /* Glass takes its colour from the draw, and everything else from the copy. */
      c['finish'] === 'glass' ? c['color'] : '',
      c['shadow'] === true ? 's' : '',
      /* What moves is a batch of its own: a lamp keeps the shadows of the others. */
      roams(thing) ? 'r' : '',
    ].join('|');
  }

  /** Sort the scene into batches again, where a thing came, went, was hidden or changed its looks. */
  private gather(play: Play): void {
    const groups = new Map<string, Thing[]>();
    for (const thing of play.having('shape')) {
      if (!thing.shown) continue;
      const key = this.keyOf(thing);
      const group = groups.get(key);
      if (group === undefined) groups.set(key, [thing]);
      else group.push(thing);
    }
    const next = new Map<string, Batch>();
    for (const [key, things] of groups) {
      const old = this.batches.get(key);
      this.batches.delete(key);
      next.set(key, this.batchFor(key, things, old));
    }
    for (const old of this.batches.values()) this.release(old);
    this.batches = next;
  }

  private batchFor(key: string, things: readonly Thing[], old: Batch | undefined): Batch {
    if (old !== undefined) {
      old.things.length = 0;
      old.things.push(...things);
      old.dirty = true;
      if (old.data.capacity < things.length) {
        this.renderer.disposeInstanced(old.handle);
        old.data = createMeshInstances(Math.ceil(things.length * 1.5));
        old.handle = this.renderer.createInstanced(old.mesh, old.data.capacity);
      }
      return old;
    }
    const first = things[0] as Thing;
    const c = first.data('shape');
    const size = first.triple('shape', 'size');
    const glow = Number(c['glow']);
    const pattern = String(c['pattern'] ?? 'none');
    const lit = glow > 0 || pattern === 'windows';
    const meshKey = `${String(c['kind'])}|${size.map(round).join('x')}${lit ? '|lit' : ''}`;
    let shared = this.meshes.get(meshKey);
    if (shared === undefined) {
      shared = {
        mesh: this.renderer.createMesh((lit ? shiningMesh : shapeMesh)(String(c['kind']), size), {
          label: `shape ${meshKey}`,
        }),
        users: 0,
      };
      this.meshes.set(meshKey, shared);
    }
    shared.users += 1;
    const data = createMeshInstances(Math.max(4, Math.ceil(things.length * 1.25)));
    const tiling = Number(c['tiling']);
    const shining: [number, number, number] = [glow, glow, glow];
    return {
      meshKey,
      mesh: shared.mesh,
      data,
      handle: this.renderer.createInstanced(shared.mesh, data.capacity, { cull: true }),
      things: [...things],
      opacity: Number(c['opacity']),
      glass:
        c['finish'] === 'glass'
          ? { transmission: 0.96, frost: Number(c['frost']), tint: linearColor(String(c['color'])) }
          : null,
      maps: {
        bumps: (c['bumps'] as string | null) ?? null,
        surfaceMap: (c['surfaceMap'] as string | null) ?? null,
        glowMap: (c['glowMap'] as string | null) ?? null,
      },
      relief: Number(c['relief']),
      glow,
      shining,
      shadow: c['shadow'] === true,
      roaming: roams(first),
      texture: typeof c['texture'] === 'string' ? c['texture'] : null,
      pattern,
      tiling,
      material: {
        /* How rough and how much a metal it is multiply this map, and without one they are not read at all. */
        orm: this.images.white,
        roughnessScale: Number(c['roughness']),
        metallicScale: Number(c['metalness']),
        reflectivity:
          Number(c['metalness']) > 0.05
            ? 0.4 + 0.6 * Number(c['metalness'])
            : (1 - Number(c['roughness'])) * 0.25,
        uScale: tiling,
        vScale: tiling,
        doubleSided: c['kind'] === 'plane',
        model: finishOf(c),
        ...(lit ? { emissiveScale: shining } : {}),
        ...(glow > 0 ? { emissive: this.images.white } : {}),
      },
      dirty: true,
    };
  }

  private release(batch: Batch): void {
    this.renderer.disposeInstanced(batch.handle);
    const shared = this.meshes.get(batch.meshKey);
    if (shared === undefined) return;
    shared.users -= 1;
    if (shared.users > 0) return;
    this.renderer.disposeMesh(shared.mesh);
    this.meshes.delete(batch.meshKey);
  }

  /** Bring every batch up to this frame. Called before the shadow pass, which draws from the same batches. */
  update(play: Play, alpha: number): void {
    let looks = 0;
    for (const thing of play.having('shape'))
      looks +=
        (thing.memory.has('roams') ? 3 : 0) + thing.look + (thing.shown ? 1 : 0) * 7 + thing.serial;
    if (play !== this.last || play.census !== this.census || looks !== this.looks) {
      this.last = play;
      this.census = play.census;
      this.looks = looks;
      this.gather(play);
    }
    for (const batch of this.batches.values()) {
      let moving = false;
      for (const thing of batch.things) {
        if (moved(thing)) {
          moving = true;
          break;
        }
      }
      if (!moving && !batch.dirty) continue;
      batch.dirty = moving;
      const { data } = batch;
      data.count = batch.things.length;
      for (let i = 0; i < batch.things.length; i += 1) {
        const thing = batch.things[i] as Thing;
        between(thing, moving ? alpha : 1, data.models, i * 16);
        linearColor(thing.text('shape', 'color'), tint);
        data.tints.set(tint, i * 3);
      }
      this.renderer.uploadInstanced(batch.handle, data);
    }
  }

  private surface(batch: Batch): SurfaceMaterial<SurfaceTextureHandle> {
    const { material } = batch;
    /* Windows come on with the night, and what is said to glow does at noon. */
    batch.shining.fill(batch.glow > 0 ? batch.glow : this.night);
    const maps = this.images.pattern(batch.pattern);
    if (maps !== null) wear(material, maps, batch.tiling);
    const { bumps, surfaceMap, glowMap } = batch.maps;
    if (batch.texture !== null || bumps !== null || surfaceMap !== null || glowMap !== null)
      material.uScale = material.vScale = batch.tiling;
    if (batch.texture !== null) material.albedo = this.images.get(batch.texture).texture;
    /* These are numbers and not colours, so they are read as they are. */
    if (bumps !== null) material.normal = this.images.get(bumps, false, true).texture;
    if (surfaceMap !== null)
      material.orm = this.images.get(surfaceMap, false, true).texture ?? this.images.white;
    if (glowMap !== null && batch.glow > 0)
      material.emissive = this.images.get(glowMap).texture ?? this.images.white;
    material.normalStrength = material.normal == null ? undefined : batch.relief;
    return material;
  }

  cast(sink: ShadowCasterSink, casting: Casting = 'all'): void {
    for (const batch of this.batches.values())
      if (
        batch.shadow &&
        batch.opacity >= 0.5 &&
        wanted(casting, batch.roaming) &&
        /* What shines by itself is the lamp: it does not stand in the way of its own light. */
        (casting === 'all' || batch.glow <= 0)
      )
        sink.instanced?.(
          batch.handle,
          batch.data,
          batch.glass === null ? undefined : { glass: batch.glass },
        );
  }

  draw(casting: Casting = 'all'): void {
    for (const batch of this.batches.values()) {
      if (batch.opacity < 1 || batch.glass !== null || !wanted(casting, batch.roaming)) continue;
      this.renderer.setMaterial(this.surface(batch));
      this.renderer.drawInstanced(batch.handle, batch.data);
    }
    this.renderer.setMaterial(null);
  }

  /** What can be seen through, after everything that cannot. */
  drawBlended(): void {
    for (const batch of this.batches.values()) {
      if ((batch.opacity >= 1 && batch.glass === null) || batch.opacity <= 0) continue;
      this.renderer.setMaterial(this.surface(batch));
      this.renderer.drawTranslucentInstanced(
        batch.handle,
        batch.data,
        batch.opacity,
        batch.glass === null ? undefined : { glass: batch.glass },
      );
    }
    this.renderer.setMaterial(null);
  }

  dispose(): void {
    for (const batch of this.batches.values()) this.release(batch);
    this.batches.clear();
  }
}
