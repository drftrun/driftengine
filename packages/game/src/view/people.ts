/**
 * People, drawn: one body for each look there is, and one posture for each of them.
 *
 * A body takes a moment to make, so it is made once for a look and shared by everybody who has it. Until it is there its
 * owner is not seen, which is a frame or two at the start of a scene and never in the middle of one that was prepared.
 */
import { Skeleton, blendPoses, createPose, sampleClip } from '@driftengine/animation';
import type { AnimationClip, Pose } from '@driftengine/animation';
import type {
  MeshHandle,
  RendererApi,
  ShadowCasterSink,
  SurfaceMaterial,
  SurfaceTextureHandle,
} from '@driftengine/core';
import { figureMaker } from '../people/maker.ts';
import { ORDINARY } from '../people/look.ts';
import type { Look } from '../people/look.ts';
import { MOTIONS, motionNamed, sampleMotion } from '../people/motions.ts';
import type { Motion } from '../people/motions.ts';
import { CHANNELS, applyRow, createPlaced, layOver, mirrored, mix } from '../people/posture.ts';
import type { Placed, Row } from '../people/posture.ts';
import { readHuman } from '../people/retarget.ts';
import { JOINTS, SKELETON_JOINTS } from '../people/rig.ts';
import type { Rig } from '../people/rig.ts';
import type { Play } from '../runtime/play.ts';
import type { Thing } from '../runtime/thing.ts';
import type { ComponentData, ProjectData } from '../project/types.ts';
import { actingOf, free, nameOf, seenDoing } from './acting.ts';
import type { Models } from './models.ts';
import { gripsOfRig } from '../people/grips.ts';
import type { Grips, PlaceName } from '../people/grips.ts';
import { armsOf } from './held.ts';
import type { Holder } from './held.ts';
import { between } from './placing.ts';
import { moverOf } from './movers.ts';

interface Made {
  readonly rig: Rig;
  readonly grips: Grips;
  readonly mesh: MeshHandle;
  /** The last frame somebody wore it. */
  used: number;
}

/** As many looks as are kept whether or not anybody has them. */
const KEPT = 24;

interface Body {
  readonly key: string;
  readonly made: Made;
  readonly skeleton: Skeleton;
  readonly placed: Placed;
  readonly row: Row;
  readonly now: Row;
  readonly from: Row;
  motion: Motion;
  seconds: number;
  serial: number;
  /** How much of the last motion is left, from 1 down, and how fast it goes. */
  left: number;
  fade: number;
  readonly at: Float32Array;
  /** A clip out of somebody's file, where one is being played, and what is left of the pose before it. */
  clip: AnimationClip | null;
  readonly last: Pose;
  readonly shown: Pose;
  carried: number;
}

const LOOK = Object.keys(ORDINARY) as (keyof Look)[];

function lookOf(data: Readonly<ComponentData>): { readonly key: string; readonly look: Look } {
  const look = Object.fromEntries(
    LOOK.map((name) => [name, data[name] ?? ORDINARY[name]]),
  ) as unknown as Look;
  return { key: JSON.stringify(look), look };
}

const flipped = new Float32Array(CHANNELS);
/** How long one motion takes to become another. */
const BLEND = 0.14;

export class People {
  private readonly made = new Map<string, Made>();
  private readonly asked = new Map<string, Promise<void>>();
  private readonly maker = figureMaker();
  private readonly bodies = new WeakMap<Thing, Body>();
  private frame = 0;
  private disposed = false;
  private readonly seen: Body[] = [];
  /** Whose each of those is. */
  private readonly whose: Thing[] = [];
  private readonly shadows: Body[] = [];
  private readonly plain: SurfaceMaterial<SurfaceTextureHandle> = {};

  constructor(
    private readonly renderer: RendererApi,
    /** Where a clip out of somebody else's file comes from. */
    private readonly models: Models,
  ) {}

  /** Make everybody a game can have before it starts, so that nobody walks on late. */
  async prepare(project: ProjectData): Promise<void> {
    const all = [...Object.values(project.scenes), ...Object.values(project.prefabs)]
      .flatMap((one) => Object.values(one.entities))
      .flatMap((one) =>
        one.components?.['person'] === undefined ? [] : [one.components['person']],
      );
    await Promise.all(all.map((data) => this.ask(lookOf(data))));
  }

  private ask({ key, look }: { readonly key: string; readonly look: Look }): Promise<void> {
    const known = this.asked.get(key);
    if (known !== undefined) return known;
    const asked = this.maker.make(look).then(({ rig, mesh }) => {
      if (!this.disposed)
        this.made.set(key, {
          rig,
          grips: gripsOfRig(rig),
          mesh: this.renderer.createMesh(mesh),
          used: this.frame,
        });
    });
    this.asked.set(key, asked);
    return asked;
  }

  /** Somebody's body, or the one they had until a new one is made, or nothing yet. */
  private bodyOf(thing: Thing): Body | undefined {
    const wanted = lookOf(thing.components.get('person') ?? {});
    const known = this.bodies.get(thing);
    if (known?.key === wanted.key) return known;
    const made = this.made.get(wanted.key);
    if (made === undefined) {
      void this.ask(wanted);
      return known;
    }
    const body: Body = {
      key: wanted.key,
      made,
      skeleton: new Skeleton(SKELETON_JOINTS, made.rig.inverseBind),
      placed: createPlaced(createPose(JOINTS.length)),
      row: new Float32Array(CHANNELS),
      now: new Float32Array(CHANNELS),
      from: new Float32Array(CHANNELS),
      motion: known?.motion ?? MOTIONS.stand,
      seconds: known?.seconds ?? 0,
      serial: known?.serial ?? 0,
      left: 0,
      fade: BLEND,
      at: new Float32Array(16),
      clip: known?.clip ?? null,
      last: createPose(JOINTS.length),
      shown: createPose(JOINTS.length),
      carried: 0,
    };
    this.bodies.set(thing, body);
    return body;
  }

  /** Bodies nobody has worn for a while are given back: a slider leaves one behind at every step. */
  private tidy(): void {
    if (this.made.size <= KEPT) return;
    const old = [...this.made]
      .filter(([, one]) => this.frame - one.used > 240)
      .sort(([, a], [, b]) => a.used - b.used);
    for (const [key, one] of old.slice(0, this.made.size - KEPT)) {
      this.renderer.disposeMesh(one.mesh);
      this.made.delete(key);
      this.asked.delete(key);
    }
  }

  private doing(thing: Thing): { readonly motion: Motion; readonly rate: number } {
    const asked = motionNamed(thing.text('person', 'motion'));
    const speed = thing.number('person', 'speed');
    if (asked !== undefined) return { motion: asked, rate: speed };
    const seen = seenDoing(thing, thing.number('person', 'height') / 1.75);
    return { motion: seen.motion, rate: seen.rate * speed };
  }

  update(play: Play, alpha: number, dt: number): void {
    this.seen.length = 0;
    this.whose.length = 0;
    this.shadows.length = 0;
    this.frame += 1;
    if (this.frame % 60 === 0) this.tidy();
    for (const thing of play.having('person')) {
      if (!thing.shown) continue;
      const body = this.bodyOf(thing);
      if (body === undefined) continue;
      body.made.used = this.frame;
      const acting = actingOf(thing);
      const { motion, rate } =
        acting === undefined ? this.doing(thing) : { motion: acting.motion, rate: 0 };
      /* A name that is none of ours is a clip of the file their motions come from. */
      const asked = acting === undefined ? thing.text('person', 'motion') : (acting.clip ?? '');
      const named = asked !== '' && motionNamed(asked) === undefined ? asked : nameOf(motion);
      const lent = this.models.borrowed(thing.text('person', 'clips'), named);
      const clip = lent?.clip ?? null;
      if (
        motion !== body.motion ||
        clip !== body.clip ||
        (acting !== undefined && acting.serial !== body.serial)
      ) {
        /* Between two postures it is the angles that are mixed, and the feet stay on the ground. A clip has no angles, so
           to and from one it is the joints. */
        if (clip !== null || body.clip !== null) {
          for (const key of ['translation', 'rotation', 'scale'] as const)
            body.last[key].set(body.shown[key]);
          body.carried = 1;
        }
        body.clip = clip;
        body.from.set(body.now);
        body.left = 1;
        body.seconds =
          motion.loop && body.motion.loop
            ? (body.seconds / body.motion.seconds) * motion.seconds
            : 0;
        body.motion = motion;
        body.serial = acting?.serial ?? 0;
        body.fade = Math.max(0.001, acting?.blend ?? BLEND);
      }
      body.seconds = acting?.seconds ?? body.seconds + dt * rate;
      /* One that ends begins again after a rest, so that it can be watched in the editor. */
      const rest = motion.seconds + 0.7;
      sampleMotion(
        motion,
        motion.loop || acting !== undefined ? body.seconds : body.seconds % rest,
        body.row,
      );
      if (acting?.mirrored === true) body.row.set(mirrored(body.row, flipped));
      if (acting === undefined && free(motion)) layOver(body.row, armsOf(thing));
      body.left = Math.max(0, body.left - dt / body.fade);
      if (body.left > 0)
        mix(body.row, body.from, body.left * body.left * (3 - 2 * body.left), body.now);
      else body.now.set(body.row);
      if (lent === null) applyRow(body.made.rig, body.now, body.placed);
      else {
        const { durationSec } = lent.clip;
        /* As long as it is in its file, and where nobody says when, again after a rest. */
        const whole = acting === undefined ? Math.max(0.1, durationSec) : motion.seconds;
        const part =
          acting === undefined && !motion.loop
            ? (body.seconds % (whole + 0.7)) / whole
            : body.seconds / whole;
        for (const key of ['translation', 'rotation', 'scale'] as const)
          lent.pose[key].set(lent.human.rest[key]);
        sampleClip(
          lent.clip,
          (motion.loop ? part % 1 : Math.min(0.999, part)) * durationSec,
          lent.pose,
        );
        readHuman(lent.human, lent.pose, body.made.rig, body.placed, lent.lift);
      }
      body.carried = Math.max(0, body.carried - dt / body.fade);
      if (body.carried > 0)
        blendPoses(
          body.last,
          body.placed.pose,
          1 - body.carried * body.carried * (3 - 2 * body.carried),
          body.shown,
        );
      else
        for (const key of ['translation', 'rotation', 'scale'] as const)
          body.shown[key].set(body.placed.pose[key]);
      body.skeleton.applyPose(body.shown);
      between(thing, alpha, body.at, 0);
      this.seen.push(body);
      this.whose.push(thing);
      if (thing.on('person', 'shadow')) this.shadows.push(body);
    }
  }

  /** A hand, a head, a back or a belt of somebody who was posed this frame, for what hangs there. */
  holder(thing: Thing, place: PlaceName): Holder | null {
    const body = this.bodies.get(thing);
    if (body === undefined || !this.seen.includes(body)) return null;
    return { at: body.at, palette: body.skeleton.palette, grip: body.made.grips[place] };
  }

  cast(sink: ShadowCasterSink): void {
    for (const body of this.shadows)
      sink.skinnedMesh(body.made.mesh, body.at, body.skeleton.palette, this.plain);
  }

  draw(): void {
    if (this.seen.length === 0) return;
    this.renderer.setMaterial(this.plain);
    this.renderer.setSurfaceReflectivity(0.04);
    this.seen.forEach((body, i) => {
      this.renderer.setSkinPalette(body.skeleton.palette);
      const mover = moverOf(this.whose[i] as Thing, 'person');
      this.renderer.drawMesh(body.made.mesh, body.at, 0, null, mover);
    });
    this.renderer.setSkinPalette(null);
  }

  dispose(): void {
    this.disposed = true;
    this.maker.dispose();
    for (const { mesh } of this.made.values()) this.renderer.disposeMesh(mesh);
    this.made.clear();
  }
}
