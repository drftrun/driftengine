/**
 * Every simple shape in the scene, drawn in as few draws as there are different ones.
 *
 * Things of one shape, one size and one surface are one batch with a placement and a colour each, so a wall of a
 * thousand bricks is a draw. A batch is filled again only when something in it moved or changed.
 */
import { createMeshInstances } from '@driftengine/core';
import type {
  Camera,
  InstancedHandle,
  MeshHandle,
  MeshInstances,
  MirrorHandle,
  RendererApi,
  ShadowCasterSink,
  SurfaceMaterial,
  SurfaceTextureHandle,
} from '@driftengine/core';
import { linearColor } from '../runtime/math.ts';
import type { ComponentData } from '../project/types.ts';
import type { Play } from '../runtime/play.ts';
import type { Thing } from '../runtime/thing.ts';
import type { Baked, LitCopy } from './baked.ts';
import { lookOfShape } from '../light/looks.ts';
import type { Images } from './images.ts';
import { surfaceOf } from '../project/surfaceTable.ts';
import { Dressed } from './dressed.ts';
import { facing, flatAxis, flatSide } from './mirrors.ts';
import type { FlatSide, Mirrors } from './mirrors.ts';
import type { Shading } from './shading.ts';
import { between, moved } from './placing.ts';
import { shapeMesh, shiningMesh } from './solidsMesh.ts';
import { roams, wanted } from './still.ts';
import type { Casting } from './still.ts';
import { WEATHER_ON_MOVERS } from './weather.ts';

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
  readonly surface: Dressed;
  readonly shadow: boolean;
  readonly roaming: boolean;
  /** Draws again from the thing's own matrices until nothing in it has moved for a frame. */
  dirty: boolean;
  /** Which of its axes it is flat along and the side that is seen, where it is to show the game itself. */
  readonly flat: 0 | 1 | 2 | null;
  readonly side: FlatSide;
  readonly mirror: { of: MirrorHandle; readonly strength: number };
  /** Which places its things were last drawn at: one put somewhere at once never moved, and is there all the same. */
  stood: number;
  /** Which of the lit meshes it is drawn with, for things that wear baked light. */
  readonly worn: number | null;
}

const MAPS = ['bumps', 'surfaceMap', 'glowMap', 'heights'] as const;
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
  'depth',
  'puddles',
  'mirror',
  'glow',
] as const;

/** Room for so many, with a place on a page of light for each where they wear one. */
const roomFor = (capacity: number, isLit: boolean): MeshInstances => ({
  ...createMeshInstances(capacity),
  ...(isLit ? { lightmapRegions: new Float32Array(capacity * 4) } : {}),
});

const tint: [number, number, number] = [1, 1, 1];
const round = (value: number): string => value.toFixed(3);

/** The plane a flat thing lies in, as a name that whatever else lies in it has too. One that moves has its own. */
function lying(thing: Thing, kind: string, size: readonly [number, number, number]): string {
  const axis = flatAxis(kind, size);
  if (axis === null) return '';
  if (roams(thing)) return thing.id;
  const at = thing.node.worldMatrix;
  const way = [0, 1, 2].map((i) => at[axis * 4 + i] as number);
  const long = Math.hypot(...way) || 1;
  /* Either way along it is the same plane, so the largest of the three is taken to be above nothing. */
  const most = way.reduce((a, b) => (Math.abs(b) > Math.abs(a) ? b : a), 0);
  const n = way.map((one) => (one / long) * (most < 0 ? -1 : 1));
  const off = n.reduce((sum, one, i) => sum + one * (at[12 + i] as number), 0);
  /* Whole hundredths, so nothing is told from nothing by a sign. */
  return [...n, off].map((one) => Math.round(one * 100) + 0).join(',');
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
    private readonly shading: Shading,
    private readonly baked: Baked | null = null,
  ) {}

  /** Where on the baked light a thing is, or null for one that is lit live. */
  private litOf(play: Play, thing: Thing): LitCopy | null {
    const [copy] = this.baked?.of(thing.id) ?? [];
    if (copy === undefined || this.baked === null || this.shading.on(thing) !== null) return null;
    const look = lookOfShape(play.project, thing);
    return look !== null && this.baked.isAsLit(copy, look, thing.node.worldMatrix) ? copy : null;
  }

  private keyOf(play: Play, thing: Thing): string {
    const c = surfaceOf(play.project, thing.data('shape'));
    const size = thing.triple('shape', 'size');
    const opacity = Number(c['opacity']);
    const lit = this.litOf(play, thing);
    return [
      /* What wears baked light is drawn with a mesh of its own, whose corners say where on a page they are. */
      lit === null ? '' : `lit ${this.baked?.version} ${lit.worn}`,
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
      /* What shows the game itself is one draw with whatever lies in the same plane. */
      Number(c['mirror']) > 0 ? lying(thing, String(c['kind']), size) : '',
      /* What wears a shader of the game's has settings of its own, and is drawn alone. */
      this.shading.on(thing) === null ? '' : thing.id,
    ].join('|');
  }

  /** Sort the scene into batches again, where a thing came, went, was hidden or changed its looks. */
  private gather(play: Play): void {
    const groups = new Map<string, Thing[]>();
    for (const thing of play.having('shape')) {
      if (!thing.shown) continue;
      const key = this.keyOf(play, thing);
      const group = groups.get(key);
      if (group === undefined) groups.set(key, [thing]);
      else group.push(thing);
    }
    const next = new Map<string, Batch>();
    for (const [key, things] of groups) {
      const old = this.batches.get(key);
      this.batches.delete(key);
      next.set(key, this.batchFor(play, key, things, old));
    }
    for (const old of this.batches.values()) this.release(old);
    this.batches = next;
  }

  private batchFor(
    play: Play,
    key: string,
    things: readonly Thing[],
    old: Batch | undefined,
  ): Batch {
    if (old !== undefined) {
      old.things.length = 0;
      old.things.push(...things);
      old.dirty = true;
      if (old.data.capacity < things.length) {
        this.renderer.disposeInstanced(old.handle);
        old.data = roomFor(Math.ceil(things.length * 1.5), old.worn !== null);
        old.handle = this.renderer.createInstanced(old.mesh, old.data.capacity);
      }
      return old;
    }
    const first = things[0] as Thing;
    const c = surfaceOf(play.project, first.data('shape'));
    const size = first.triple('shape', 'size');
    const surface = new Dressed(this.images, c, { doubleSided: c['kind'] === 'plane' });
    const { lit } = surface;
    const inLight = this.litOf(play, first);
    const worn = inLight === null ? undefined : this.baked?.worn[inLight.worn];
    if (worn !== undefined) {
      const room = roomFor(Math.max(4, Math.ceil(things.length * 1.25)), true);
      surface.wearLight(worn);
      return {
        ...this.plainBatch(c, size, surface, first, things),
        meshKey: '',
        mesh: worn.mesh,
        data: room,
        handle: this.renderer.createInstanced(worn.mesh, room.capacity, { cull: true }),
        worn: inLight?.worn ?? null,
      };
    }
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
    return {
      ...this.plainBatch(c, size, surface, first, things),
      meshKey,
      mesh: shared.mesh,
      data,
      handle: this.renderer.createInstanced(shared.mesh, data.capacity, { cull: true }),
      worn: null,
    };
  }

  /** What a batch is whatever it is drawn with. */
  private plainBatch(
    c: Readonly<ComponentData>,
    size: readonly [number, number, number],
    surface: Dressed,
    first: Thing,
    things: readonly Thing[],
  ): Omit<Batch, 'meshKey' | 'mesh' | 'data' | 'handle' | 'worn'> {
    return {
      things: [...things],
      surface,
      shadow: c['shadow'] === true,
      roaming: roams(first),
      flat: Number(c['mirror']) > 0 ? flatAxis(String(c['kind']), size) : null,
      /* Bare metal is nothing but its reflection, and anything else a few hundredths of one from above. */
      side: flatSide(
        Number(c['mirror']) *
          (0.2 + 0.8 * Number(c['metalness'])) *
          (1 - 0.9 * Number(c['roughness'])),
      ),
      mirror: { of: {}, strength: Number(c['mirror']) },
      dirty: true,
      stood: 0,
    };
  }

  /** Every flat thing that is to show the game itself asks for a mirror, for where it is drawn this frame. */
  askMirrors(mirrors: Mirrors, camera: Camera): void {
    for (const batch of this.batches.values()) {
      if (batch.flat === null) continue;
      batch.side.shown = null;
      const size = (batch.things[0] as Thing).triple('shape', 'size');
      let all = 0;
      /* The first says where the plane is, and the farthest of them how far it goes. */
      for (let i = 0; i < batch.data.count; i += 1) {
        const at = batch.data.models;
        all = Math.max(
          all,
          Math.hypot(
            (at[i * 16 + 12] as number) - (at[12] as number),
            (at[i * 16 + 13] as number) - (at[13] as number),
            (at[i * 16 + 14] as number) - (at[14] as number),
          ),
        );
      }
      if (batch.data.count === 0) continue;
      if (!facing(batch.data.models, 0, size, batch.flat, camera.position, batch.side)) continue;
      batch.side.reach += all;
      mirrors.ask(batch.side);
    }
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
    looks +=
      this.shading.version * 101 +
      (this.baked?.version ?? 0) * 1009 +
      (this.baked?.isOff === true ? 13 : 0);
    if (play !== this.last || play.census !== this.census || looks !== this.looks) {
      this.last = play;
      this.census = play.census;
      this.looks = looks;
      this.gather(play);
    }
    for (const batch of this.batches.values()) {
      let moving = false;
      let stood = 0;
      for (const thing of batch.things) {
        stood = (Math.imul(stood, 31) + thing.node.worldRevision) | 0;
        moving ||= moved(thing);
      }
      if (!moving && !batch.dirty && stood === batch.stood) continue;
      /* Something in it was put somewhere else, so it wears that light no more: sorted again for the next picture. */
      if (batch.worn !== null && stood !== batch.stood && batch.stood !== 0) this.looks = -1;
      batch.dirty = moving;
      batch.stood = stood;
      const { data } = batch;
      data.count = batch.things.length;
      for (let i = 0; i < batch.things.length; i += 1) {
        const thing = batch.things[i] as Thing;
        between(thing, moving ? alpha : 1, data.models, i * 16);
        const { color } = surfaceOf(play.project, thing.data('shape'));
        linearColor(String(color), tint);
        data.tints.set(tint, i * 3);
        if (batch.worn === null || data.lightmapRegions === undefined) continue;
        const copy = this.baked?.of(thing.id)[0]?.copy ?? 0;
        const regions = this.baked?.worn[batch.worn]?.piece.regions;
        if (regions !== undefined)
          data.lightmapRegions.set(regions.subarray(copy * 4, copy * 4 + 4), i * 4);
      }
      this.renderer.uploadInstanced(batch.handle, data);
    }
  }

  cast(sink: ShadowCasterSink, casting: Casting = 'all'): void {
    for (const batch of this.batches.values())
      if (
        batch.shadow &&
        batch.surface.opacity >= 0.5 &&
        wanted(casting, batch.roaming) &&
        /* What shines by itself is the lamp: it does not stand in the way of its own light. */
        (casting === 'all' || batch.surface.glow <= 0)
      )
        sink.instanced?.(
          batch.handle,
          batch.data,
          batch.surface.glass === null ? undefined : { glass: batch.surface.glass },
        );
  }

  /** What a batch is made of: its surface, or a shader of the game's over that. */
  private material(batch: Batch): SurfaceMaterial<SurfaceTextureHandle> {
    const thing = batch.things[0] as Thing;
    const worn = this.shading.on(thing);
    const material = batch.surface.now(this.night);
    material.weathered = batch.roaming ? WEATHER_ON_MOVERS : 1;
    const { shown } = batch.side;
    if (batch.flat !== null) {
      if (shown !== null) batch.mirror.of = shown;
      material.mirror = shown === null ? null : batch.mirror;
    }
    return worn === null ? material : this.shading.over(material, worn, thing);
  }

  private clear(batch: Batch): boolean {
    return batch.surface.clear || this.shading.on(batch.things[0] as Thing)?.shader.clear === true;
  }

  draw(casting: Casting = 'all'): void {
    for (const batch of this.batches.values()) {
      if (this.clear(batch) || !wanted(casting, batch.roaming)) continue;
      this.renderer.setMaterial(this.material(batch));
      this.renderer.drawInstanced(batch.handle, batch.data);
    }
    this.renderer.setMaterial(null);
  }

  /** What can be seen through, after everything that cannot. */
  drawBlended(): void {
    for (const batch of this.batches.values()) {
      if (!this.clear(batch) || batch.surface.opacity <= 0) continue;
      this.renderer.setMaterial(this.material(batch));
      this.renderer.drawTranslucentInstanced(
        batch.handle,
        batch.data,
        batch.surface.opacity,
        batch.surface.glass === null ? undefined : { glass: batch.surface.glass },
      );
    }
    this.renderer.setMaterial(null);
  }

  dispose(): void {
    for (const batch of this.batches.values()) this.release(batch);
    this.batches.clear();
  }
}
