/**
 * 3D models: read once each, drawn as often as the scene has them, and posed where they have a skeleton.
 *
 * **A model stands on its place.** Its feet are at the thing's own height and its middle over it, wherever the file
 * put its origin, because a person who drops a tree on a hill means the tree to stand on the hill.
 */
import { chooseRegions, drawRegions, worldOf } from './regions.ts';
import type { World } from './regions.ts';
import {
  JointFollowers,
  Skeleton,
  blendPoses,
  createPose,
  sampleClip,
} from '@driftengine/animation';
import type { AnimationClip, JointLimits, Pose } from '@driftengine/animation';
import { jointsGo, keepBut, limitsOfModel } from '../people/limits.ts';
import { DrftLoader, extensionOf, readerFor, writePartMaterial } from '@driftengine/assets';
import type { DrftPart } from '@driftengine/assets';
import { coatedPage, createMeshInstances } from '@driftengine/core';
import type {
  Camera,
  InstancedHandle,
  MeshHandle,
  MeshInstances,
  RendererApi,
  ShadowCasterSink,
  SurfaceMaterial,
  SurfaceTextureHandle,
} from '@driftengine/core';
import { MOTIONS, motionNamed, sampleMotion } from '../people/motions.ts';
import { gripOfJoint, gripsOfHuman, placeNamed } from '../people/grips.ts';
import type { Grip, Grips } from '../people/grips.ts';
import {
  CHANNELS,
  applyRow,
  applyTurns,
  createPlaced,
  layOver,
  mirrored,
} from '../people/posture.ts';
import {
  handMadeFor,
  momentIn,
  morphAt,
  morphsSaid,
  noTurns,
  poseBones,
  turnsAt,
} from '../people/handMade.ts';
import { animated, stateNamed } from './animator.ts';
import type { Q } from '../people/handMade.ts';
import type { Placed, Row } from '../people/posture.ts';
import {
  poseHuman,
  readHuman,
  restOf,
  standingOf,
  stepIn,
  understand,
} from '../people/retarget.ts';
import type { Human, Standing } from '../people/retarget.ts';
import { JOINTS } from '../people/rig.ts';
import type { JointName } from '../people/rig.ts';
import { linearColor } from '../runtime/math.ts';
import { modelFit } from '../runtime/outline.ts';
import type { ModelFacts } from '../runtime/outline.ts';
import type { Play } from '../runtime/play.ts';
import type { Thing } from '../runtime/thing.ts';
import { fileOf } from './doing.ts';
import type { During } from './doing.ts';
import type { AssetSource, Images } from './images.ts';
import { materialOf, partsOf } from '../project/surfaceTable.ts';
import type { AnimationData, ProjectData } from '../project/types.ts';
import type { Baked } from './baked.ts';
import { Dressed } from './dressed.ts';
import { LitModels } from './litModels.ts';
import type { LitBatch } from './litModels.ts';
import type { Shading } from './shading.ts';
import { bare, namesOf } from './dressable.ts';
import { actingOf, clipCalled, free, momentOf, nameOf, seenDoing } from './acting.ts';
import { armsOf } from './held.ts';
import type { Holder } from './held.ts';
import { between } from './placing.ts';
import { roams, wanted } from './still.ts';
import type { Casting } from './still.ts';
import type { ConvertReply } from './convert.ts';
import { moverOf } from './movers.ts';
import type { PastPose, Posed } from './replay.ts';
import { WEATHER_ON_MOVERS } from './weather.ts';

/** Triangles past which a model collides as its box: a mesh that large is scenery somebody should cut up. */
const MOST_SOLID_TRIANGLES = 150_000;

interface PartBatch {
  handle: InstancedHandle;
  data: MeshInstances;
}

interface Loaded {
  /** Whether any of its copies moves: they are one draw, so then all of them are drawn again for a lamp. */
  roaming: boolean;
  readonly path: string;
  readonly loader: DrftLoader;
  facts: ModelFacts | null;
  /** By what its things wear: two copies of one model in two colours are two sets of draws. */
  readonly batches: Map<string, Map<DrftPart, PartBatch>>;
  /** What each part is called, in the order of `loader.parts`, no two of them the same. */
  names: readonly string[];
  /** The same parts with nothing on them, for those that wear a material: see `dressable.ts`. Null until one does. */
  bare: DrftLoader | null;
  /** What its things wear, as one draws with it, by what their field says. */
  readonly worn: Map<string, readonly (Dressed | null)[]>;
  /** Those of its batches that are one thing's with a shader on it, by what the batch is kept under. */
  readonly shaded: Map<string, Thing>;
  wornOf: unknown;
  readonly clips: readonly AnimationClip[];
  failed: string | null;
  triangles: number;
  /** Its skeleton understood as a person's, or what it is short of, or null where it has none. */
  human: Human | { readonly missing: readonly JointName[] } | null;
  /** Where it takes hold of things, worked out the first time it does. */
  grips?: Grips;
  readonly joints: Map<string, Grip | null>;
  /** Room to pose it in while a clip of it is lent to somebody else. */
  lent?: Pose;
  /** Where each of its clips stands against its body, found the first time it is played. */
  readonly standings: Map<AnimationClip, Standing>;
}

interface Rig {
  readonly skeleton: Skeleton;
  /** The pose it was drawn in last, which is one of those below, and where. */
  shown: Pose;
  at: Float32Array;
  readonly pose: Pose;
  readonly from: Pose;
  readonly now: Pose;
  /** What is being played: a clip, or a motion of the library by name. */
  playing: unknown;
  serial: number;
  time: number;
  blend: number;
  fade: number;
  /** Where it is drawn for the clip it plays, and where it was for the last: across, up and ahead, as people stand. */
  readonly step: [number, number, number];
  readonly was: [number, number, number];
  /** A posture on this body, where its skeleton is a person's. */
  readonly placed: Placed | null;
  readonly row: Row;
  readonly flipped: Row;
  /** How far its joints go, where that is known, and those that go along with others. */
  readonly limits: JointLimits | null;
  readonly followers: JointFollowers | null;
  /** How it was bound, and its joints' names, for an animation made by hand for its bones. */
  readonly rest: Pose;
  readonly names: readonly string[];
  /** A person's turns and move as an animation made by hand for a person has them, where its skeleton is a person's. */
  readonly turns: Q[];
  readonly move: [number, number, number];
  /** The animation made by hand it plays, and how far into it, for its morph targets as it is drawn. */
  madeNow: AnimationData | null;
  madeAt: number;
}

const place = new Float32Array(16);
const local = new Float32Array(16);
const tint: [number, number, number] = [1, 1, 1];

function multiply(a: Float32Array, b: Float32Array, out: Float32Array, at: number): void {
  for (let c = 0; c < 4; c += 1) {
    for (let r = 0; r < 4; r += 1) {
      out[at + c * 4 + r] =
        (a[r] as number) * (b[c * 4] as number) +
        (a[4 + r] as number) * (b[c * 4 + 1] as number) +
        (a[8 + r] as number) * (b[c * 4 + 2] as number) +
        (a[12 + r] as number) * (b[c * 4 + 3] as number);
    }
  }
}

const STILL: Standing = { lift: 0, from: [0, 0], travels: [0, 0] };

/** A file that was brought in, for whoever says what it is. */
export interface AboutModel {
  /** Whether there is anything of it to see. A file may be motions and nothing else. */
  readonly visible: boolean;
  readonly triangles: number;
  readonly parts: number;
  /** What each part is called, for giving it another material by. */
  readonly names: readonly string[];
  readonly pictures: number;
  /** Metres high as its numbers stand. */
  readonly tall: number;
  readonly joints: number;
  readonly clips: readonly string[];
  /** Whether its skeleton is a person's, what it is short of by name where it is not, or null where it has none. */
  readonly human: true | readonly string[] | null;
  /** How far round it faces from the way everything here does, in degrees. */
  readonly faces: number;
}

/**
 * The skeleton of a model with shapes and no bones of its own: one joint where it stands. It is what draws such a model one
 * thing at a time, with each thing's weights, as a skeleton's model is drawn; batched, every copy would take one's. Its shadow
 * is cast in its shape at rest, because the shadow pass reads no weights.
 */
const SHAPED_SKIN = {
  joints: [{ parent: -1, name: 'root' }],
  inverseBind: new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]),
};

export class Models {
  private readonly lit: LitModels | null;
  private readonly loaded = new Map<string, Loaded>();
  private readonly reading = new Map<string, Promise<void>>();
  private readonly material: SurfaceMaterial<SurfaceTextureHandle> = {};
  private readonly shadowMaterial: SurfaceMaterial<SurfaceTextureHandle> = {};

  constructor(
    private readonly renderer: RendererApi,
    private readonly source: AssetSource,
    private readonly report: (message: string) => void,
    /** Every file of the project beside a model, for the formats that keep their pictures outside themselves. */
    private readonly siblings: (path: string) => readonly string[] = () => [],
    /** Where the pictures of a material come from. */
    private readonly images: Images | null = null,
    private readonly during: During = (_, work) => work,
    /** The shaders of the game, which any of them may wear. */
    private readonly shading: Shading | null = null,
    baked: Baked | null = null,
  ) {
    this.lit = baked === null ? null : new LitModels(renderer, baked);
  }

  /** How much of a night it is, from 0 to 1, for windows that come on with it. */
  night = 0;
  /** The models something of which is dressed. */
  private readonly dressed = new Set<string>();

  /** Told before anything is read which models are dressed, so that none is seen undressed first. */
  expect(project: ProjectData): void {
    const all = [...Object.values(project.scenes), ...Object.values(project.prefabs)];
    for (const { entities } of all)
      for (const one of Object.values(entities)) {
        const model = one.components?.['model'];
        const file = model?.['file'];
        if (typeof file === 'string' && partsOf(model?.['wears']).size > 0) this.dressed.add(file);
      }
  }

  /** The clips of a model by name, for the editor's list. */
  clipsOf(path: string): readonly string[] {
    return this.loaded.get(path)?.clips.map((one) => one.name) ?? [];
  }

  /**
   * The animations made by hand that a file can do, as clips of its own joints, thirty keys a second: those made for people
   * where its skeleton is a person's, and those made for its own bones. What a file is downloaded with.
   */
  clipsMade(project: ProjectData, path: string): AnimationClip[] {
    const one = this.loaded.get(path);
    const skin = one?.loader.skins[0];
    if (one === undefined || skin === undefined) return [];
    const human = one.human !== null && 'rig' in one.human ? one.human : null;
    const names = skin.joints.map((joint) => joint.name);
    const rest = restOf(skin.joints, skin.inverseBind);
    const pose = createPose(skin.joints.length);
    const placed = createPlaced(createPose(JOINTS.length));
    const turns = noTurns(JOINTS.length);
    const move: [number, number, number] = [0, 0, 0];
    const made: AnimationClip[] = [];
    for (const data of Object.values(project.animations)) {
      const person = data.skeleton === 'person';
      if (person ? human === null : data.skeleton !== path) continue;
      const count = Math.max(1, Math.round(data.length * 30));
      const times = new Float32Array(count + 1);
      const rotations = skin.joints.map(() => new Float32Array((count + 1) * 4));
      const places = skin.joints.map(() => new Float32Array((count + 1) * 3));
      for (let i = 0; i <= count; i += 1) {
        const t = (i / count) * data.length;
        times[i] = t;
        if (person && human !== null) {
          for (const turn of turns) turn.splice(0, 4, 0, 0, 0, 1);
          move.fill(0);
          turnsAt(data, t, JOINTS, turns, move);
          applyTurns(human.rig, turns, move, placed);
          pose.translation.set(rest.translation);
          pose.rotation.set(rest.rotation);
          pose.scale.set(rest.scale);
          poseHuman(human, placed, pose);
        } else poseBones(data, t, names, rest, pose);
        skin.joints.forEach((_, j) => {
          (rotations[j] as Float32Array).set(pose.rotation.subarray(j * 4, j * 4 + 4), i * 4);
          (places[j] as Float32Array).set(pose.translation.subarray(j * 3, j * 3 + 3), i * 3);
        });
      }
      made.push({
        name: data.name,
        durationSec: data.length,
        tracks: skin.joints.flatMap((joint, j) => [
          { joint: j, path: 'rotation' as const, times, values: rotations[j] as Float32Array },
          ...(joint.parent === -1
            ? [{ joint: j, path: 'translation' as const, times, values: places[j] as Float32Array }]
            : []),
        ]),
      });
    }
    return made;
  }

  /**
   * Set the weights of a morphed part as this thing has them: its `morphs` field, and the keys of the animation it plays
   * over that. Answers whether it set any, so that they are taken away again after the part.
   */
  private morphed(thing: Thing, rig: Rig, part: DrftPart): boolean {
    const morph = part.morph;
    if (morph === undefined) return false;
    const said = morphsSaid(thing.text('model', 'morphs'));
    const keyed = rig.madeNow?.morphs;
    if (said.size === 0 && keyed === undefined) return false;
    const all = thing.remember('morphs', () => new Map<DrftPart, Float32Array>());
    let weights = all.get(part);
    if (weights === undefined) {
      weights = new Float32Array(morph.count);
      all.set(part, weights);
    }
    morph.names.forEach((name, k) => {
      const keys = keyed?.[name];
      (weights as Float32Array)[k] =
        keys !== undefined && keys.length > 0 ? morphAt(keys, rig.madeAt) : (said.get(name) ?? 0);
    });
    this.renderer.setMorphWeights(weights);
    return true;
  }

  /** What each morphed part of a file is: its targets' names, for an editor that keys them. */
  morphNamesOf(path: string): readonly string[] {
    const one = this.loaded.get(path);
    if (one === undefined) return [];
    return [
      ...new Set(
        one.loader.parts.flatMap((part) => part.morph?.names ?? []).filter((name) => name !== ''),
      ),
    ];
  }

  /** A clip of a file by its name, as it was read: for an editor that makes it into an animation of its own. */
  clipOf(path: string, name: string): AnimationClip | null {
    return this.loaded.get(path)?.clips.find((one) => one.name === name) ?? null;
  }

  facts(path: string): ModelFacts | undefined {
    return this.loaded.get(path)?.facts ?? undefined;
  }

  /** Read a model now and resolve when it can be drawn and stood on. One that cannot be read is said and left out. */
  load(path: string): Promise<void> {
    if (path === '') return Promise.resolve();
    /* Whoever asks while it is being read waits for the same reading. */
    const known = this.reading.get(path);
    if (known !== undefined) return known;
    const reading = this.during(`Reading ${fileOf(path)}`, this.read(path));
    this.reading.set(path, reading);
    return reading;
  }

  /** Let go of a model whose file is another one now. */
  forget(path: string): void {
    const one = this.loaded.get(path);
    this.reading.delete(path);
    this.loaded.delete(path);
    if (one === undefined) return;
    this.release(one);
  }

  private release(one: Loaded): void {
    for (const worn of one.batches.values())
      for (const batch of worn.values()) this.renderer.disposeInstanced(batch.handle);
    one.loader.dispose();
    one.bare?.dispose();
  }

  private async read(path: string): Promise<void> {
    const clips: AnimationClip[] = [];
    const positions: Float32Array[] = [];
    const indices: Uint32Array[] = [];
    const loader = new DrftLoader(this.renderer, {
      uploadsPerFrame: 64,
      revealSec: 0,
      outline: false,
      /* Each surface its file has a name for can be given another material by it. */
      named: true,
      transform: (mesh) => {
        positions.push(mesh.positions);
        indices.push(mesh.indices);
        return mesh;
      },
    });
    const one: Loaded = {
      path,
      loader,
      facts: null,
      batches: new Map(),
      names: [],
      bare: null,
      worn: new Map(),
      shaded: new Map(),
      wornOf: null,
      clips,
      failed: null,
      triangles: 0,
      human: null,
      standings: new Map(),
      joints: new Map(),
      roaming: false,
    };
    this.loaded.set(path, one);
    try {
      const drft = await this.container(path);
      const again = this.dressed.has(path) ? drft.slice(0) : null;
      await arrive(loader, drft);
      if (again !== null) one.bare = await this.strip(again);
      clips.push(...loader.clips);
      one.names = namesOf(loader.parts);
      one.triangles = indices.reduce((sum, each) => sum + each.length / 3, 0);
      const said = loader.modelBounds;
      one.facts = {
        bounds:
          said.length >= 6
            ? (said.slice(0, 6) as unknown as ModelFacts['bounds'])
            : boundsOf(positions),
        /* A model that repeats a mesh places its copies itself, and their triangles are not in the mesh's. */
        ...(loader.parts.some((part) => part.instances !== null) ? {} : joined(positions, indices)),
      };
      const skin = loader.skins[0];
      if (skin !== undefined)
        one.human = understand(
          skin.joints,
          skin.inverseBind,
          positions.length > 0 ? one.facts.bounds[1] : undefined,
        );
    } catch (error) {
      one.failed = error instanceof Error ? error.message : String(error);
      this.report(`${path} cannot be shown: ${one.failed}`);
    }
  }

  /** The same file with nothing on its meshes. */
  private async strip(drft: ArrayBuffer): Promise<DrftLoader> {
    const loader = new DrftLoader(this.renderer, {
      uploadsPerFrame: 64,
      revealSec: 0,
      outline: false,
      named: true,
      pictures: false,
      transform: (mesh) => bare(mesh),
    });
    await arrive(loader, drft);
    return loader;
  }

  /** Something of it is dressed that was not as it was read: by a rule, or by somebody in an editor a moment ago. */
  private async undress(one: Loaded): Promise<void> {
    if (this.dressed.has(one.path)) return;
    this.dressed.add(one.path);
    const made = await this.strip(await this.container(one.path));
    if (this.loaded.get(one.path) !== one) {
      made.dispose();
      return;
    }
    one.bare = made;
    one.worn.clear();
    /* What was drawn meanwhile was drawn with its own meshes. */
    for (const [wears, batches] of one.batches) {
      if (wears === '') continue;
      for (const batch of batches.values()) this.renderer.disposeInstanced(batch.handle);
      one.batches.delete(wears);
    }
  }

  /** A model's file as a container, whatever it was made in. */
  bytesOf(path: string): Promise<ArrayBuffer> {
    return this.container(path);
  }

  /** Where a thing's model stands, or null while it is not there or where a skeleton moves it. */
  standsAt(thing: Thing): Float32Array | null {
    const one = this.loaded.get(thing.text('model', 'file'));
    return one === undefined || one.facts === null || one.loader.skins.length > 0
      ? null
      : this.placed(thing, one.facts, 1);
  }

  private async container(path: string): Promise<ArrayBuffer> {
    const blob = await this.source.read(path);
    if (blob === null) throw new Error('it is not in the project.');
    const bytes = await blob.arrayBuffer();
    const extension = extensionOf(path);
    if (extension === '.drft') return bytes;
    if (readerFor(extension) === undefined)
      throw new Error(`${extension} is not a model the engine reads.`);
    const beside: Record<string, ArrayBuffer> = {};
    for (const other of this.siblings(path)) {
      const near = await this.source.read(other);
      if (near !== null) beside[other.split('/').at(-1) ?? other] = await near.arrayBuffer();
    }
    const request = { name: path.split('/').at(-1) ?? path, bytes, beside };
    try {
      return await new Promise<ArrayBuffer>((resolve, reject) => {
        // platform: browser default — with no worker it is read where it stands, below
        const worker = new Worker(new URL('./convertWorker.ts', import.meta.url), {
          type: 'module',
        });
        worker.onmessage = (event: MessageEvent<ConvertReply>) => {
          worker.terminate();
          if (event.data.ok) resolve(event.data.drft);
          else reject(new Error(event.data.reason, { cause: 'model' }));
        };
        worker.onerror = () => {
          worker.terminate();
          reject(new Error('no worker'));
        };
        /* Copied and not handed over: without a worker the same bytes are read here. */
        worker.postMessage(request);
      });
    } catch (error) {
      if (error instanceof Error && error.cause === 'model') throw error;
      const { convertModel } = await import('./convert.ts');
      return convertModel(request);
    }
  }

  private rigOf(thing: Thing, one: Loaded): Rig | null {
    const skin =
      one.loader.skins[0] ??
      (one.loader.parts.some((part) => part.morph !== undefined) ? SHAPED_SKIN : undefined);
    if (skin === undefined) return null;
    return thing.remember(`rig|${one.path}`, () => {
      const rest = restOf(skin.joints, skin.inverseBind);
      return {
        skeleton: new Skeleton(skin.joints, skin.inverseBind),
        shown: rest,
        at: new Float32Array(16),
        pose: restOf(skin.joints, skin.inverseBind),
        from: createPose(skin.joints.length),
        now: createPose(skin.joints.length),
        playing: null,
        serial: 0,
        time: 0,
        blend: 1,
        fade: 0.14,
        step: [0, 0, 0],
        was: [0, 0, 0],
        placed:
          one.human !== null && 'rig' in one.human ? createPlaced(createPose(JOINTS.length)) : null,
        row: new Float32Array(CHANNELS),
        flipped: new Float32Array(CHANNELS),
        limits: limitsOfModel(
          skin.joints,
          rest,
          skin.limits,
          one.human !== null && 'rig' in one.human ? one.human : null,
        ),
        followers:
          skin.follows === undefined ? null : new JointFollowers(skin.joints, rest, skin.follows),
        rest,
        names: skin.joints.map((joint) => joint.name),
        turns: noTurns(JOINTS.length),
        move: [0, 0, 0],
        madeNow: null,
        madeAt: 0,
      };
    });
  }

  /** Whether a model's skeleton is a person's: what it is short of, or nothing, or null where it has no skeleton. */
  humanOf(path: string): Human | { readonly missing: readonly JointName[] } | null {
    return this.loaded.get(path)?.human ?? null;
  }

  /** What a file is, once it has been read: or why it could not be, in words. */
  about(path: string): AboutModel | string {
    const one = this.loaded.get(path);
    if (one === undefined) return 'It has not been read.';
    if (one.failed !== null || one.facts === null) return one.failed ?? 'It could not be read.';
    const { facts, loader, human } = one;
    const [x0, y0, z0, x1, y1, z1] = facts.bounds;
    const pictures = new Set<unknown>();
    for (const part of loader.parts)
      for (const map of [part.albedo, part.normal, part.orm, part.emissive])
        if (map !== null && map !== undefined) pictures.add(map);
    return {
      visible: Math.max(x1 - x0, y1 - y0, z1 - z0) > 0.001,
      triangles: one.triangles,
      parts: loader.parts.length,
      names: one.names,
      pictures: pictures.size,
      tall: y1 - y0,
      joints: loader.skins[0]?.joints.length ?? 0,
      clips: one.clips.map((clip) => clip.name),
      human: human === null ? null : 'missing' in human ? human.missing : true,
      faces: human !== null && 'rig' in human ? human.faces : 0,
    };
  }

  private standing(one: Loaded, clip: AnimationClip): Standing {
    const known = one.standings.get(clip);
    const skin = one.loader.skins[0];
    if (known !== undefined || skin === undefined) return known ?? STILL;
    const human = one.human !== null && 'rig' in one.human ? one.human : null;
    const found = standingOf(
      skin.joints,
      skin.inverseBind,
      restOf(skin.joints, skin.inverseBind),
      human,
      (part, out) => {
        sampleClip(clip, part * clip.durationSec, out);
      },
    );
    one.standings.set(clip, found);
    return found;
  }

  /** A clip out of a file for a name, and the person whose it is: what plays on any other person. */
  borrowed(
    path: string,
    name: string,
  ): {
    readonly clip: AnimationClip;
    readonly human: Human;
    readonly pose: Pose;
    readonly lift: number;
  } | null {
    if (path === '') return null;
    const one = this.loaded.get(path);
    if (one === undefined) {
      void this.load(path);
      return null;
    }
    const { human } = one;
    if (human === null || 'missing' in human) return null;
    const clip = clipCalled(one.clips, name);
    if (clip === null) return null;
    one.lent ??= createPose(human.joints.length);
    return { clip, human, pose: one.lent, lift: this.standing(one, clip).lift };
  }

  /**
   * Pose a model for this frame. Its own clip for what it is doing comes first, then one out of the file it borrows from,
   * and then the motion every person has, where its skeleton is a person's.
   */
  private animate(
    play: Play,
    thing: Thing,
    one: Loaded,
    rig: Rig,
    alpha: number,
    dt: number,
  ): void {
    /* Held as it was bound, for an editor that paints its skin: what is drawn is then where its points are in its file. */
    if (thing.memory.get('atRest') === true) {
      rig.madeNow = null;
      rig.step.fill(0);
      rig.was.fill(0);
      rig.skeleton.applyPose((rig.shown = rig.rest));
      return;
    }
    const acting = actingOf(thing);
    const moment = acting === undefined ? null : momentOf(acting, alpha);
    const asked = thing.text('model', 'animation');
    const human = one.human !== null && 'rig' in one.human ? one.human : null;
    const tall =
      human === null
        ? 1
        : (human.rig.unit *
            modelFit(one.facts as ModelFacts, thing.number('model', 'height')).scale) /
          1.75;
    const seen = acting === undefined ? seenDoing(thing, tall) : { motion: acting.motion, rate: 0 };
    /* What it is seen doing, as its animator says that is done, where it was asked for nothing itself. */
    const state = acting === undefined && asked === '' ? nameOf(seen.motion) : '';
    const chosen = stateNamed(thing, state);
    const name =
      acting === undefined
        ? asked === ''
          ? chosen !== ''
            ? chosen
            : nameOf(seen.motion)
          : asked
        : acting.clip !== undefined && acting.clip !== ''
          ? acting.clip
          : nameOf(acting.motion);
    /* One made by hand comes first: for a person, where this is one, or for the bones of this very file. */
    const handMade = handMadeFor(play.project, name, (data) =>
      data.skeleton === 'person' ? human !== null : data.skeleton === one.path,
    );
    const own = clipCalled(one.clips, name);
    const lent =
      own === null && human !== null ? this.borrowed(thing.text('model', 'clips'), name) : null;
    const motion =
      acting?.motion ?? (asked === '' ? (motionNamed(chosen) ?? seen.motion) : motionNamed(asked));
    /* A model that moves in some way of its own and was asked for nothing shows its first clip, as it always has. */
    const clip =
      own ?? lent?.clip ?? (human === null || motion === undefined ? (one.clips[0] ?? null) : null);
    const playing = handMade ?? clip ?? (human === null ? null : (motion ?? MOTIONS.stand));
    if (playing === null) {
      /* Nothing to play: it stands as it was bound. A palette nothing was posed into is every vertex at one point, and a
         rigged prop with no clips was drawn as nothing at all. */
      rig.madeNow = null;
      rig.skeleton.applyPose((rig.shown = rig.rest));
      return;
    }
    if (playing !== rig.playing || (acting !== undefined && acting.serial !== rig.serial)) {
      for (const key of ['translation', 'rotation', 'scale'] as const)
        rig.from[key].set(rig.now[key]);
      const before = rig.blend;
      rig.blend = rig.playing === null ? 1 : 0;
      for (let k = 0; k < 3; k += 1)
        rig.was[k] =
          (rig.was[k] as number) +
          ((rig.step[k] as number) - (rig.was[k] as number)) * Math.min(1, before);
      rig.fade = Math.max(0.001, acting?.blend ?? 0.14);
      rig.playing = playing;
      rig.serial = acting?.serial ?? 0;
      rig.time = 0;
    }
    const speed = thing.number('model', 'speed');
    rig.time += dt * speed * (clip === null && handMade === null ? seen.rate || 1 : 1);
    rig.blend = Math.min(1, rig.blend + dt / rig.fade);
    rig.madeNow = handMade;
    if (handMade !== null) {
      rig.step.fill(0);
      const seconds = moment ?? rig.time;
      rig.madeAt = momentIn(handMade, seconds);
      if (handMade.skeleton === 'person' && human !== null) {
        for (const turn of rig.turns) turn.splice(0, 4, 0, 0, 0, 1);
        rig.move.fill(0);
        turnsAt(handMade, seconds, JOINTS, rig.turns, rig.move);
        applyTurns(human.rig, rig.turns, rig.move, rig.placed as Placed);
        poseHuman(human, rig.placed as Placed, rig.pose);
      } else poseBones(handMade, seconds, rig.names, rig.rest, rig.pose);
    } else if (clip !== null) {
      const length = clip.durationSec;
      const part = acting === undefined ? 0 : (moment ?? 0) / acting.motion.seconds;
      const at =
        length <= 0
          ? 0
          : acting === undefined
            ? rig.time % length
            : acting.motion.loop
              ? (part % 1) * length
              : Math.min(0.999, part) * length;
      if (lent === null) {
        sampleClip(clip, at, rig.pose);
        const { lift, from, travels } = this.standing(one, clip);
        const part = length <= 0 ? 0 : at / length;
        rig.step[0] = -from[0] - travels[0] * part;
        rig.step[1] = lift;
        rig.step[2] = -from[1] - travels[1] * part;
      } else {
        rig.step.fill(0);
        for (const key of ['translation', 'rotation', 'scale'] as const)
          lent.pose[key].set(lent.human.rest[key]);
        sampleClip(clip, at, lent.pose);
        readHuman(lent.human, lent.pose, (human as Human).rig, rig.placed as Placed, lent.lift);
        poseHuman(human as Human, rig.placed as Placed, rig.pose);
      }
    } else {
      rig.step.fill(0);
      const wanted = playing as typeof MOTIONS.stand;
      const seconds = moment ?? (wanted.loop ? rig.time : rig.time % (wanted.seconds + 0.7));
      sampleMotion(wanted, seconds, rig.row);
      const row = acting?.mirrored === true ? mirrored(rig.row, rig.flipped) : rig.row;
      if (acting === undefined && free(wanted)) layOver(row, armsOf(thing));
      applyRow((human as Human).rig, row, rig.placed as Placed);
      poseHuman(human as Human, rig.placed as Placed, rig.pose);
    }
    /* An animator with something to mix poses a person's skeleton again: walking into running, an upper body over the legs. */
    if (acting === undefined && human !== null && state !== '') {
      const long = handMade?.length ?? (motion ?? MOTIONS.stand).seconds;
      const pace = seen.rate * (state === 'walk' ? 1.42 : state === 'run' ? 4.3 : 0) * tall;
      if (
        animated(
          play,
          thing,
          human.rig,
          state,
          name,
          (((rig.time % long) + long) % long) / long,
          pace,
          tall,
          rig.time,
          rig.placed as Placed,
        )
      )
        poseHuman(human, rig.placed as Placed, rig.pose);
    }
    if (rig.blend < 1)
      blendPoses(rig.from, rig.pose, rig.blend * rig.blend * (3 - 2 * rig.blend), rig.now);
    else
      for (const key of ['translation', 'rotation', 'scale'] as const)
        rig.now[key].set(rig.pose[key]);
    const mode = jointsGo(thing.text('model', 'joints'));
    if (mode !== null && rig.limits !== null) {
      keepBut(rig.limits, mode, handMade?.free);
      rig.limits.apply(rig.now);
    }
    rig.followers?.apply(rig.now);
    rig.skeleton.applyPose((rig.shown = rig.now));
  }

  /** A thing's model in the world: its feet on its place, at the height it was told to be, turned as it was told. */
  private placed(thing: Thing, facts: ModelFacts, alpha: number): Float32Array {
    const { scale } = modelFit(facts, thing.number('model', 'height'));
    const [x0, y0, z0, x1, , z1] = facts.bounds;
    const turn = (thing.number('model', 'turn') * Math.PI) / 180;
    const [s, c] = [Math.sin(turn) * scale, Math.cos(turn) * scale];
    const [mx, mz] = [(x0 + x1) / 2, (z0 + z1) / 2];
    local.set([
      c,
      0,
      -s,
      0,
      0,
      scale,
      0,
      0,
      s,
      0,
      c,
      0,
      -(mx * c + mz * s),
      -y0 * scale,
      mx * s - mz * c,
      1,
    ]);
    between(thing, alpha, place, 0);
    const out = new Float32Array(16);
    multiply(place, local, out, 0);
    return out;
  }

  /** Pose everything that has a skeleton, and put each where it stands. First of all, because others hang from them. */
  pose(play: Play, alpha: number, dt: number): void {
    this.shownAgain = false;
    for (const thing of play.having('model')) {
      const path = thing.text('model', 'file');
      const one = this.loaded.get(path);
      if (one === undefined && path !== '') void this.load(path);
      if (one === undefined || one.facts === null || !thing.shown) continue;
      const rig = this.rigOf(thing, one);
      if (rig === null) continue;
      this.animate(play, thing, one, rig, alpha, dt);
      this.stand(thing, one, one.facts, rig, alpha);
    }
  }

  private stand(thing: Thing, one: Loaded, facts: ModelFacts, rig: Rig, alpha: number): void {
    const at = this.placed(thing, facts, alpha);
    const human = one.human !== null && 'rig' in one.human ? one.human : null;
    const step = stepIn(
      human,
      [0, 1, 2].map(
        (k) =>
          (rig.was[k] as number) + ((rig.step[k] as number) - (rig.was[k] as number)) * rig.blend,
      ) as [number, number, number],
    );
    for (let k = 0; k < 3; k += 1)
      at[12 + k] =
        (at[12 + k] as number) +
        (at[k] as number) * step[0] +
        (at[4 + k] as number) * step[1] +
        (at[8 + k] as number) * step[2];
    thing.memory.set('modelAt', at);
    rig.at = at;
    this.rigged.set(thing, rig);
  }

  /** The skeletons there are, by whose they are. */
  private readonly rigged = new WeakMap<Thing, Rig>();
  /** Posed out of a picture this frame, so that nothing is to be stood where it is now. */
  private shownAgain = false;

  /** A model with a skeleton as it was drawn last, for whoever keeps pictures of it. */
  posed(thing: Thing): Posed | null {
    return this.rigged.get(thing) ?? null;
  }

  /** Everything that has a skeleton as a picture of it has it, in place of as it is: see `People.again`. */
  again(play: Play, past: PastPose): void {
    this.shownAgain = true;
    for (const thing of play.having('model')) {
      const one = this.loaded.get(thing.text('model', 'file'));
      if (one === undefined || one.facts === null || !thing.shown) continue;
      const rig = this.rigOf(thing, one);
      if (rig === null || !past(thing, rig.now, rig.at)) continue;
      rig.skeleton.applyPose((rig.shown = rig.now));
      thing.memory.set('modelAt', rig.at);
    }
  }

  /**
   * Where a thing's model is in the world: the matrix that carries a point of its file, as it was read, to where it is drawn.
   * Null until the file is read. For an editor that marks places on it.
   */
  placeOf(thing: Thing): Float32Array | null {
    const one = this.loaded.get(thing.text('model', 'file'));
    return one === undefined || one.facts === null
      ? null
      : this.placed(thing, one.facts, 1).slice();
  }

  /** A place on a model that was posed this frame, or a joint of it by its name, for what hangs there. */
  holder(thing: Thing, where: string, joint: string): Holder | null {
    const one = this.loaded.get(thing.text('model', 'file'));
    const at = thing.memory.get('modelAt') as Float32Array | undefined;
    const skin = one?.loader.skins[0];
    if (one === undefined || one.facts === null || at === undefined || skin === undefined)
      return null;
    const rig = this.rigOf(thing, one);
    const place = placeNamed(where);
    let grip: Grip | null = null;
    if (place === null) {
      if (!one.joints.has(joint))
        one.joints.set(joint, gripOfJoint(skin.joints, skin.inverseBind, joint));
      grip = one.joints.get(joint) ?? null;
    } else if (one.human !== null && 'rig' in one.human)
      grip = (one.grips ??= gripsOfHuman(one.human, skin.inverseBind))[place];
    return rig === null || grip === null ? null : { at, palette: rig.skeleton.palette, grip };
  }

  /** How many have been read and can be seen. */
  get arrived(): number {
    let n = 0;
    for (const one of this.loaded.values()) if (one.facts !== null) n += 1;
    return n;
  }

  /** Ready every model for this frame that has no skeleton, after what is held is where it is held. */
  update(play: Play, alpha: number): void {
    this.lit?.gather(play.having('model'), (thing) => {
      const facts = this.loaded.get(thing.text('model', 'file'))?.facts;
      return facts == null ? null : this.placed(thing, facts, 1);
    });
    const groups = new Map<Loaded, Map<string, Thing[]>>();
    for (const thing of play.having('model')) {
      const path = thing.text('model', 'file');
      const one = this.loaded.get(path);
      if (one === undefined || one.facts === null || !thing.shown) continue;
      const rig = this.rigOf(thing, one);
      if (rig !== null) {
        if (thing.carried !== null && !this.shownAgain)
          this.stand(thing, one, one.facts, rig, alpha);
        continue;
      }
      /* What wears a shader of the game's has settings of its own, and is a batch of its own. */
      const wears =
        thing.text('model', 'wears') +
        (this.shading === null || this.shading.on(thing) === null ? '' : `\0${thing.id}`);
      let worn = groups.get(one);
      if (worn === undefined) groups.set(one, (worn = new Map()));
      const group = worn.get(wears);
      if (group === undefined) worn.set(wears, [thing]);
      else group.push(thing);
    }
    for (const one of this.loaded.values()) {
      const worn = groups.get(one);
      one.roaming = false;
      for (const [wears, things] of worn ?? []) {
        one.roaming ||= things.some(roams);
        this.dress(play, one, wears);
        if (wears.includes('\0')) one.shaded.set(wears, things[0] as Thing);
        one.loader.parts.forEach((part, i) => this.fill(one, wears, part, i, things, alpha));
      }
      for (const [wears, batches] of one.batches)
        if (worn?.has(wears) !== true) for (const batch of batches.values()) batch.data.count = 0;
    }
  }

  /** The materials a model's parts wear in place of their own, in the order of its parts. */
  private dress(play: Play, one: Loaded, wears: string): readonly (Dressed | null)[] {
    if (one.wornOf !== play.project.materials) {
      one.wornOf = play.project.materials;
      one.worn.clear();
    }
    const known = one.worn.get(wears);
    if (known !== undefined) return known;
    const { images } = this;
    const said = images === null ? new Map<string, string>() : partsOf(wears.split('\0')[0]);
    const made = one.loader.parts.map((part, i) => {
      const surface = materialOf(play.project, said.get(one.names[i] as string));
      if (surface === null || images === null) return null;
      if (one.bare === null) {
        void this.undress(one);
        return null;
      }
      return new Dressed(images, surface, { doubleSided: part.doubleSided, litMesh: true });
    });
    one.worn.set(wears, made);
    return made;
  }

  /** The colour a part is drawn in: its material's where it wears one, times what its thing is tinted. */
  private tinted(over: Dressed | null, thing: Thing): void {
    linearColor(thing.text('model', 'tint'), tint);
    if (over === null) return;
    for (let c = 0; c < 3; c += 1) tint[c] = (tint[c] as number) * (over.color[c] as number);
  }

  /** The mesh to draw a part with: its own, or the bare one where it wears something. */
  private meshOf(one: Loaded, i: number, over: Dressed | null): MeshHandle {
    const own = (one.loader.parts[i] as DrftPart).mesh;
    return over === null ? own : (one.bare?.parts[i]?.mesh ?? own);
  }

  private fill(
    one: Loaded,
    wears: string,
    part: DrftPart,
    index: number,
    things: readonly Thing[],
    alpha: number,
  ): void {
    const over = one.worn.get(wears)?.[index] ?? null;
    let batches = one.batches.get(wears);
    if (batches === undefined) one.batches.set(wears, (batches = new Map()));
    const own = part.instances?.data;
    const each = own?.count ?? 1;
    /* What wears baked light is drawn out of the meshes that were lit. */
    if (this.lit !== null)
      things = things.filter((thing) => this.lit?.covers(thing.id, part.name) !== true);
    const count = things.length * each;
    let batch = batches.get(part);
    if (batch === undefined || batch.data.capacity < count) {
      if (count === 0) return;
      if (batch !== undefined) this.renderer.disposeInstanced(batch.handle);
      const data = createMeshInstances(Math.max(2, Math.ceil(count * 1.5)));
      batch = {
        data,
        handle: this.renderer.createInstanced(this.meshOf(one, index, over), data.capacity, {
          cull: true,
        }),
      };
      batches.set(part, batch);
    }
    const { data } = batch;
    data.count = count;
    if (count === 0) return;
    things.forEach((thing, i) => {
      const at = this.placed(thing, one.facts as ModelFacts, alpha);
      this.tinted(over, thing);
      for (let k = 0; k < each; k += 1) {
        const n = i * each + k;
        if (own === undefined) data.models.set(at, n * 16);
        else multiply(at, own.models.subarray(k * 16, k * 16 + 16), data.models, n * 16);
        for (let c = 0; c < 3; c += 1)
          data.tints[n * 3 + c] = (tint[c] as number) * (own?.tints[k * 3 + c] ?? 1);
      }
    });
    this.renderer.uploadInstanced(batch.handle, data);
  }

  /** The part of a model a lit batch wears the material of, or null where it is not there yet. */
  private partOf(
    play: Play,
    { path, surface, thing, data }: LitBatch,
  ): { one: Loaded; part: DrftPart; over: Dressed | null } | null {
    const one = this.loaded.get(path);
    if (one === undefined || thing === null || data.count === 0) return null;
    const i = one.loader.parts.findIndex((part) => part.name === surface);
    const part = one.loader.parts[i];
    return part === undefined
      ? null
      : { one, part, over: this.dress(play, one, thing.text('model', 'wears'))[i] ?? null };
  }

  private drawLit(play: Play): void {
    for (const batch of this.lit?.batches ?? []) {
      const of = this.partOf(play, batch);
      if (of === null) continue;
      const { one, part, over } = of;
      const material =
        over === null
          ? writePartMaterial(part, one.loader.textures, this.material)
          : over.now(this.night);
      material.weathered = 1;
      /* A lacquered part keeps its lacquer: what is under it is lit by the page. */
      material.model = coatedPage(batch.worn.model, material.model);
      material.modelMap = batch.worn.page;
      if (batch.worn.isBare) material.albedo = null;
      this.renderer.setMaterial(material);
      this.renderer.setSurfaceReflectivity(over?.reflectivity ?? part.reflectivity);
      this.renderer.drawInstanced(batch.handle, batch.data);
    }
  }

  cast(play: Play, sink: ShadowCasterSink, casting: Casting = 'all'): void {
    if (casting !== 'roaming')
      for (const batch of this.lit?.batches ?? []) {
        const of = this.partOf(play, batch);
        if (of !== null)
          sink.instanced?.(batch.handle, batch.data, this.shadowOf(of.one, of.part, of.over));
      }
    for (const one of this.loaded.values()) {
      if (!wanted(casting, one.roaming)) continue;
      for (const [wears, batches] of one.batches)
        one.loader.parts.forEach((part, i) => {
          const batch = batches.get(part);
          const over = one.worn.get(wears)?.[i] ?? null;
          if (batch === undefined || batch.data.count === 0) return;
          if (over === null ? part.blend && part.glass === null : over.opacity < 0.5) return;
          sink.instanced?.(batch.handle, batch.data, this.shadowOf(one, part, over));
        });
    }
    if (casting === 'still') return;
    this.eachPosed(play, (thing, one, rig, at) => {
      if (!thing.on('model', 'shadow')) return;
      const worn = this.dress(play, one, thing.text('model', 'wears'));
      one.loader.parts.forEach((part, i) =>
        sink.skinnedMesh(
          this.meshOf(one, i, worn[i] ?? null),
          at,
          rig.skeleton.palette,
          this.shadowOf(one, part, worn[i] ?? null),
        ),
      );
    });
  }

  /** What a part is cut out by, for its shadow. One that wears another material is whole. */
  private shadowOf(
    one: Loaded,
    part: DrftPart,
    over: Dressed | null,
  ): SurfaceMaterial<SurfaceTextureHandle> {
    if (over === null) return writePartMaterial(part, one.loader.textures, this.shadowMaterial);
    return over.now(this.night);
  }

  /** Ready the renderer for a part, in its own material or in another. Answers the glass it is, if it is. */
  private use(
    one: Loaded,
    part: DrftPart,
    over: Dressed | null,
    thing: Thing | undefined,
  ): DrftPart['glass'] {
    const material =
      over === null
        ? writePartMaterial(part, one.loader.textures, this.material)
        : over.now(this.night);
    material.weathered = one.roaming ? WEATHER_ON_MOVERS : 1;
    const worn = thing === undefined ? null : (this.shading?.on(thing) ?? null);
    this.renderer.setMaterial(
      worn === null || thing === undefined || this.shading === null
        ? material
        : this.shading.over(material, worn, thing),
    );
    this.renderer.setSurfaceReflectivity(over?.reflectivity ?? part.reflectivity);
    return over === null ? part.glass : over.glass;
  }

  private eachPosed(
    play: Play,
    visit: (thing: Thing, one: Loaded, rig: Rig, at: Float32Array) => void,
  ): void {
    for (const thing of play.having('model')) {
      const one = this.loaded.get(thing.text('model', 'file'));
      const at = thing.memory.get('modelAt') as Float32Array | undefined;
      if (one === undefined || one.facts === null || at === undefined || !thing.shown) continue;
      const rig = this.rigOf(thing, one);
      if (rig !== null) visit(thing, one, rig, at);
    }
  }

  /**
   * Choose the level of every region of a world a thing shows, once a frame from the camera: see `regions.ts`. A world
   * is placed as its thing stands when its regions first arrive.
   */
  chooseRegions(play: Play, eye: Camera, heightPx: number, dt: number): void {
    for (const thing of play.having('model')) {
      const one = this.loaded.get(thing.text('model', 'file'));
      if (one === undefined || one.facts === null || !thing.shown) continue;
      const known = (thing.memory.get('world') as World | undefined) ?? null;
      const world = worldOf(one.loader, this.placed(thing, one.facts, 1), known);
      if (world === null) continue;
      if (known === null) thing.memory.set('world', world);
      chooseRegions(world, one.loader, eye, heightPx, dt);
    }
  }

  /** The regions of every world as chosen this frame. */
  private drawWorlds(play: Play): void {
    for (const thing of play.having('model')) {
      const world = thing.memory.get('world') as World | undefined;
      const one = this.loaded.get(thing.text('model', 'file'));
      if (world === undefined || one === undefined || one.facts === null || !thing.shown) continue;
      const at = this.placed(thing, one.facts, 1);
      drawRegions(world, one.loader, this.renderer, (part) => {
        this.use(one, part, null, thing);
        this.renderer.drawMesh(part.mesh, at);
      });
    }
  }

  draw(play: Play, blended: boolean, casting: Casting = 'all'): void {
    if (!blended && casting !== 'roaming') {
      this.drawWorlds(play);
      this.drawLit(play);
    }
    const see = (part: DrftPart, over: Dressed | null, thing: Thing | undefined): boolean =>
      (over === null ? part.blend || part.opacity < 1 : over.clear) ||
      (thing !== undefined && this.shading?.on(thing)?.shader.clear === true);
    for (const one of this.loaded.values()) {
      if (!wanted(casting, one.roaming)) continue;
      for (const [wears, batches] of one.batches)
        one.loader.parts.forEach((part, i) => {
          const batch = batches.get(part);
          const over = one.worn.get(wears)?.[i] ?? null;
          const thing = one.shaded.get(wears);
          if (batch === undefined || batch.data.count === 0 || see(part, over, thing) !== blended)
            return;
          const glass = this.use(one, part, over, thing);
          if (!blended) this.renderer.drawInstanced(batch.handle, batch.data);
          else
            this.renderer.drawTranslucentInstanced(
              batch.handle,
              batch.data,
              over?.opacity ?? part.opacity,
              { depthWrite: false, ...(glass === null ? {} : { glass }) },
            );
        });
    }
    if (casting === 'still') return;
    this.eachPosed(play, (thing, one, rig, at) => {
      const worn = this.dress(play, one, thing.text('model', 'wears'));
      this.renderer.setSkinPalette(rig.skeleton.palette);
      one.loader.parts.forEach((part, i) => {
        const over = worn[i] ?? null;
        if (see(part, over, thing) !== blended) return;
        const glass = this.use(one, part, over, thing);
        this.tinted(over, thing);
        /* A pane or a fading head keeps its expression: what it is seen through changes nothing of its shape. */
        const shaped = part.morph !== undefined && this.morphed(thing, rig, part);
        if (blended)
          this.renderer.drawTranslucentMesh(
            this.meshOf(one, i, over),
            at,
            over?.opacity ?? part.opacity,
            {
              depthWrite: false,
              tint,
              ...(glass === null ? {} : { glass }),
            },
          );
        else this.renderer.drawMesh(this.meshOf(one, i, over), at, 0, tint, moverOf(thing, i));
        if (shaped) this.renderer.setMorphWeights(null);
      });
      this.renderer.setSkinPalette(null);
    });
    this.renderer.setMaterial(null);
    this.renderer.setSurfaceReflectivity(0);
  }

  dispose(): void {
    this.lit?.dispose();
    for (const one of this.loaded.values()) this.release(one);
    this.loaded.clear();
    this.reading.clear();
  }
}

/** Bring a container in, all of it, a little at a time. */
async function arrive(loader: DrftLoader, drft: ArrayBuffer): Promise<void> {
  const done = loader.consume(new Response(drft), { fit: 'none' });
  let failed: unknown = null;
  done.catch((error: unknown) => {
    failed = error;
  });
  for (let turns = 0; loader.progress.phase !== 'ready' && turns < 20_000; turns += 1) {
    loader.update(1 / 60);
    if (failed !== null) throw failed instanceof Error ? failed : new Error(String(failed));
    if (loader.progress.phase === 'failed' || loader.progress.phase === 'absent')
      throw new Error(loader.progress.message);
    await new Promise((resolve) => setTimeout(resolve, 0));
  }
}

function boundsOf(all: readonly Float32Array[]): ModelFacts['bounds'] {
  const out: [number, number, number, number, number, number] = [
    Infinity,
    Infinity,
    Infinity,
    -Infinity,
    -Infinity,
    -Infinity,
  ];
  for (const positions of all) {
    for (let i = 0; i < positions.length; i += 1) {
      const axis = i % 3;
      const value = positions[i] as number;
      if (value < (out[axis] as number)) out[axis] = value;
      if (value > (out[axis + 3] as number)) out[axis + 3] = value;
    }
  }
  return Number.isFinite(out[0]) ? out : [-0.5, 0, -0.5, 0.5, 1, 0.5];
}

function joined(
  positions: readonly Float32Array[],
  indices: readonly Uint32Array[],
): Pick<ModelFacts, 'positions' | 'indices'> {
  const triangles = indices.reduce((sum, one) => sum + one.length / 3, 0);
  if (triangles === 0 || triangles > MOST_SOLID_TRIANGLES) return {};
  const all = new Float32Array(positions.reduce((sum, one) => sum + one.length, 0));
  const corners = new Uint32Array(triangles * 3);
  let at = 0;
  let n = 0;
  positions.forEach((one, i) => {
    all.set(one, at);
    for (const index of indices[i] as Uint32Array) {
      corners[n] = index + at / 3;
      n += 1;
    }
    at += one.length;
  });
  return { positions: all, indices: corners };
}
