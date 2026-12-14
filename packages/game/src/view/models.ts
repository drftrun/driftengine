/**
 * 3D models: read once each, drawn as often as the scene has them, and posed where they have a skeleton.
 *
 * **A model stands on its place.** Its feet are at the thing's own height and its middle over it, wherever the file
 * put its origin, because a person who drops a tree on a hill means the tree to stand on the hill.
 */
import { Skeleton, blendPoses, createPose, sampleClip } from '@driftengine/animation';
import type { AnimationClip, Pose } from '@driftengine/animation';
import { DrftLoader, extensionOf, readerFor, writePartMaterial } from '@driftengine/assets';
import type { DrftPart } from '@driftengine/assets';
import { createMeshInstances } from '@driftengine/core';
import type {
  InstancedHandle,
  MeshInstances,
  RendererApi,
  ShadowCasterSink,
  SurfaceMaterial,
  SurfaceTextureHandle,
} from '@driftengine/core';
import { MOTIONS, motionNamed, sampleMotion } from '../people/motions.ts';
import { gripOfJoint, gripsOfHuman, placeNamed } from '../people/grips.ts';
import type { Grip, Grips } from '../people/grips.ts';
import { CHANNELS, applyRow, createPlaced, layOver, mirrored } from '../people/posture.ts';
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
import type { AssetSource } from './images.ts';
import { actingOf, clipCalled, free, nameOf, seenDoing } from './acting.ts';
import { armsOf } from './held.ts';
import type { Holder } from './held.ts';
import { between } from './placing.ts';
import { roams, wanted } from './still.ts';
import type { Casting } from './still.ts';
import type { ConvertReply } from './convert.ts';
import { moverOf } from './movers.ts';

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
  readonly batches: Map<DrftPart, PartBatch>;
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

export class Models {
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
  ) {}

  /** The clips of a model by name, for the editor's list. */
  clipsOf(path: string): readonly string[] {
    return this.loaded.get(path)?.clips.map((one) => one.name) ?? [];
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
    const reading = this.read(path);
    this.reading.set(path, reading);
    return reading;
  }

  /** Let go of a model whose file is another one now. */
  forget(path: string): void {
    const one = this.loaded.get(path);
    this.reading.delete(path);
    this.loaded.delete(path);
    if (one === undefined) return;
    for (const batch of one.batches.values()) this.renderer.disposeInstanced(batch.handle);
    one.loader.dispose();
  }

  private async read(path: string): Promise<void> {
    const clips: AnimationClip[] = [];
    const positions: Float32Array[] = [];
    const indices: Uint32Array[] = [];
    const loader = new DrftLoader(this.renderer, {
      uploadsPerFrame: 64,
      revealSec: 0,
      outline: false,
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
      clips.push(...loader.clips);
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
    const skin = one.loader.skins[0];
    if (skin === undefined) return null;
    return thing.remember(`rig|${one.path}`, () => ({
      skeleton: new Skeleton(skin.joints, skin.inverseBind),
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
    }));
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
  private animate(thing: Thing, one: Loaded, rig: Rig, dt: number): void {
    const acting = actingOf(thing);
    const asked = thing.text('model', 'animation');
    const human = one.human !== null && 'rig' in one.human ? one.human : null;
    const tall =
      human === null
        ? 1
        : (human.rig.unit *
            modelFit(one.facts as ModelFacts, thing.number('model', 'height')).scale) /
          1.75;
    const seen = acting === undefined ? seenDoing(thing, tall) : { motion: acting.motion, rate: 0 };
    const name =
      acting === undefined
        ? asked === ''
          ? nameOf(seen.motion)
          : asked
        : acting.clip !== undefined && acting.clip !== ''
          ? acting.clip
          : nameOf(acting.motion);
    const own = clipCalled(one.clips, name);
    const lent =
      own === null && human !== null ? this.borrowed(thing.text('model', 'clips'), name) : null;
    const motion = acting?.motion ?? (asked === '' ? seen.motion : motionNamed(asked));
    /* A model that moves in some way of its own and was asked for nothing shows its first clip, as it always has. */
    const clip =
      own ?? lent?.clip ?? (human === null || motion === undefined ? (one.clips[0] ?? null) : null);
    const playing = clip ?? (human === null ? null : (motion ?? MOTIONS.stand));
    if (playing === null) return;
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
    rig.time += dt * speed * (clip === null ? seen.rate || 1 : 1);
    rig.blend = Math.min(1, rig.blend + dt / rig.fade);
    if (clip !== null) {
      const length = clip.durationSec;
      const part = acting === undefined ? 0 : acting.seconds / acting.motion.seconds;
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
      const seconds =
        acting?.seconds ?? (wanted.loop ? rig.time : rig.time % (wanted.seconds + 0.7));
      sampleMotion(wanted, seconds, rig.row);
      const row = acting?.mirrored === true ? mirrored(rig.row, rig.flipped) : rig.row;
      if (acting === undefined && free(wanted)) layOver(row, armsOf(thing));
      applyRow((human as Human).rig, row, rig.placed as Placed);
      poseHuman(human as Human, rig.placed as Placed, rig.pose);
    }
    if (rig.blend < 1)
      blendPoses(rig.from, rig.pose, rig.blend * rig.blend * (3 - 2 * rig.blend), rig.now);
    else
      for (const key of ['translation', 'rotation', 'scale'] as const)
        rig.now[key].set(rig.pose[key]);
    rig.skeleton.applyPose(rig.now);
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
    for (const thing of play.having('model')) {
      const path = thing.text('model', 'file');
      const one = this.loaded.get(path);
      if (one === undefined && path !== '') void this.load(path);
      if (one === undefined || one.facts === null || !thing.shown) continue;
      const rig = this.rigOf(thing, one);
      if (rig === null) continue;
      this.animate(thing, one, rig, dt);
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
    const groups = new Map<Loaded, Thing[]>();
    for (const thing of play.having('model')) {
      const path = thing.text('model', 'file');
      const one = this.loaded.get(path);
      if (one === undefined || one.facts === null || !thing.shown) continue;
      const rig = this.rigOf(thing, one);
      if (rig !== null) {
        if (thing.carried !== null) this.stand(thing, one, one.facts, rig, alpha);
        continue;
      }
      const group = groups.get(one);
      if (group === undefined) groups.set(one, [thing]);
      else group.push(thing);
    }
    for (const one of this.loaded.values()) {
      const things = groups.get(one) ?? [];
      one.roaming = things.some(roams);
      for (const part of one.loader.parts) this.fill(one, part, things, alpha);
    }
  }

  private fill(one: Loaded, part: DrftPart, things: readonly Thing[], alpha: number): void {
    const own = part.instances?.data;
    const each = own?.count ?? 1;
    const count = things.length * each;
    let batch = one.batches.get(part);
    if (batch === undefined || batch.data.capacity < count) {
      if (count === 0) return;
      if (batch !== undefined) this.renderer.disposeInstanced(batch.handle);
      const data = createMeshInstances(Math.max(2, Math.ceil(count * 1.5)));
      batch = {
        data,
        handle: this.renderer.createInstanced(part.mesh, data.capacity, { cull: true }),
      };
      one.batches.set(part, batch);
    }
    const { data } = batch;
    data.count = count;
    if (count === 0) return;
    things.forEach((thing, i) => {
      const at = this.placed(thing, one.facts as ModelFacts, alpha);
      linearColor(thing.text('model', 'tint'), tint);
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

  cast(play: Play, sink: ShadowCasterSink, casting: Casting = 'all'): void {
    for (const one of this.loaded.values()) {
      if (!wanted(casting, one.roaming)) continue;
      for (const [part, batch] of one.batches) {
        if (batch.data.count === 0 || (part.blend && part.glass === null)) continue;
        sink.instanced?.(
          batch.handle,
          batch.data,
          writePartMaterial(part, one.loader.textures, this.shadowMaterial),
        );
      }
    }
    if (casting === 'still') return;
    this.eachPosed(play, (thing, one, rig, at) => {
      if (!thing.on('model', 'shadow')) return;
      for (const part of one.loader.parts)
        sink.skinnedMesh(
          part.mesh,
          at,
          rig.skeleton.palette,
          writePartMaterial(part, one.loader.textures, this.shadowMaterial),
        );
    });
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

  draw(play: Play, blended: boolean, casting: Casting = 'all'): void {
    const see = (part: DrftPart): boolean => part.blend || part.opacity < 1;
    const options = { depthWrite: false } as const;
    for (const one of this.loaded.values()) {
      if (!wanted(casting, one.roaming)) continue;
      for (const [part, batch] of one.batches) {
        if (batch.data.count === 0 || see(part) !== blended) continue;
        this.renderer.setMaterial(writePartMaterial(part, one.loader.textures, this.material));
        this.renderer.setSurfaceReflectivity(part.reflectivity);
        if (blended)
          this.renderer.drawTranslucentInstanced(
            batch.handle,
            batch.data,
            part.opacity,
            part.glass === null ? options : { ...options, glass: part.glass },
          );
        else this.renderer.drawInstanced(batch.handle, batch.data);
      }
    }
    if (casting === 'still') return;
    this.eachPosed(play, (thing, one, rig, at) => {
      linearColor(thing.text('model', 'tint'), tint);
      this.renderer.setSkinPalette(rig.skeleton.palette);
      for (const part of one.loader.parts) {
        if (see(part) !== blended) continue;
        this.renderer.setMaterial(writePartMaterial(part, one.loader.textures, this.material));
        this.renderer.setSurfaceReflectivity(part.reflectivity);
        if (blended) this.renderer.drawTranslucentMesh(part.mesh, at, part.opacity, options);
        else
          this.renderer.drawMesh(
            part.mesh,
            at,
            0,
            tint,
            moverOf(thing, one.loader.parts.indexOf(part)),
          );
      }
      this.renderer.setSkinPalette(null);
    });
    this.renderer.setMaterial(null);
    this.renderer.setSurfaceReflectivity(0);
  }

  dispose(): void {
    for (const one of this.loaded.values()) {
      for (const batch of one.batches.values()) this.renderer.disposeInstanced(batch.handle);
      one.loader.dispose();
    }
    this.loaded.clear();
    this.reading.clear();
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
