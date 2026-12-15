/**
 * People, drawn: one body for each look there is, and one posture for each of them.
 *
 * A body takes a moment to make, so it is made once for a look and shared by everybody who has it. Until it is there its
 * owner is not seen, which is a frame or two at the start of a scene and never in the middle of one that was prepared.
 *
 * Somebody whose look changes keeps the body they had until the new one is made, and that holds across a scene that is
 * built again, where everybody in it is a new object: an editor builds it again at every step of a slider.
 */
import { limpOf } from '../runtime/limp.ts';
import { Skeleton, blendPoses, createPose, sampleClip } from '@driftengine/animation';
import type { AnimationClip, Pose } from '@driftengine/animation';
import { skinModel } from '@driftengine/core';
import type {
  MeshHandle,
  RendererApi,
  ShadowCasterSink,
  SurfaceMaterial,
  SurfaceTextureHandle,
} from '@driftengine/core';
import { figureMaker } from '../people/maker.ts';
import { lookFrom } from '../people/look.ts';
import type { Look } from '../people/look.ts';
import { MOTIONS, motionNamed, sampleMotion } from '../people/motions.ts';
import type { Motion } from '../people/motions.ts';
import {
  CHANNELS,
  aimRow,
  applyRow,
  applyTurns,
  createPlaced,
  layOver,
  mirrored,
  mix,
} from '../people/posture.ts';
import type { Placed, Row } from '../people/posture.ts';
import { readHuman } from '../people/retarget.ts';
import { JOINTS, SKELETON_JOINTS } from '../people/rig.ts';
import type { Rig } from '../people/rig.ts';
import type { Play } from '../runtime/play.ts';
import type { Thing } from '../runtime/thing.ts';
import type { AnimationData, ComponentData, ProjectData } from '../project/types.ts';
import { handMadeFor, noTurns, turnsAt } from '../people/handMade.ts';
import type { Q } from '../people/handMade.ts';
import { actingOf, aimingOf, free, nameOf, seenDoing } from './acting.ts';
import { animated, stateNamed } from './animator.ts';
import type { Aiming } from './acting.ts';
import type { During } from './doing.ts';
import type { Shading } from './shading.ts';
import type { Models } from './models.ts';
import type { Images } from './images.ts';
import { materialOf, partsOf } from '../project/surfaceTable.ts';
import { ZONES, centred, zoneMesh, zonesMesh } from '../people/zones.ts';
import type { Zone } from '../people/zones.ts';
import { bare } from './dressable.ts';
import { Dressed } from './dressed.ts';
import { gripsOfRig } from '../people/grips.ts';
import type { Grips, PlaceName } from '../people/grips.ts';
import { armsOf } from './held.ts';
import type { Holder } from './held.ts';
import { between } from './placing.ts';
import { moverOf } from './movers.ts';

interface Piece {
  readonly zone: Zone;
  readonly own: MeshHandle;
  readonly bare: MeshHandle;
}

interface Made {
  readonly rig: Rig;
  readonly grips: Grips;
  readonly mesh: MeshHandle;
  /** The same body in pieces, each as it is and with nothing on it, for who wears a material on one of them. */
  pieces: readonly Piece[] | null;
  /** Its skin and all the rest of it, so the skin is drawn as skin: light that goes into it and comes out red. */
  readonly skin: MeshHandle | null;
  readonly rest: MeshHandle | null;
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
  readonly aiming: Aiming;
  /** How much of the last motion is left, from 1 down, and how fast it goes. */
  left: number;
  fade: number;
  readonly at: Float32Array;
  /** A clip out of somebody's file, where one is being played, and what is left of the pose before it. */
  clip: AnimationClip | null;
  /** An animation made by hand, where one is being played, with each bone's turn and the root's move as it is read. */
  handMade: AnimationData | null;
  readonly turns: Q[];
  readonly move: [number, number, number];
  readonly last: Pose;
  readonly shown: Pose;
  carried: number;
  /** The last frame it was worn. */
  worn: number;
}

function lookOf(data: Readonly<ComponentData>): { readonly key: string; readonly look: Look } {
  const look = lookFrom(data);
  return { key: JSON.stringify(look), look };
}

const flipped = new Float32Array(CHANNELS);
const IDENTITY = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
/** How long one motion takes to become another. */
const BLEND = 0.14;

export class People {
  private readonly made = new Map<string, Made>();
  private readonly asked = new Map<string, Promise<void>>();
  private readonly cutting = new Map<string, Promise<void>>();
  private readonly worn = new Map<string, ReadonlyMap<string, Dressed>>();
  private wornOf: unknown = null;
  /** How much of a night it is, from 0 to 1. */
  night = 0;
  private readonly maker = figureMaker();
  private readonly bodies = new WeakMap<Thing, Body>();
  /** The same bodies by whose they are in the file, which outlives the thing when a scene is built again. */
  private readonly named = new Map<string, Body>();
  /** The look somebody is waiting for. One at a time: those a slider passed meanwhile are never made. */
  private readonly waiting = new Map<string, string>();
  private frame = 0;
  private disposed = false;
  private readonly seen: Body[] = [];
  /** Whose each of those is. */
  private readonly whose: Thing[] = [];
  private readonly shadows: Body[] = [];
  private readonly plain: SurfaceMaterial<SurfaceTextureHandle> = {};
  /** Skin as skin: what light goes into, is reddened under and comes out of a little way off, and through an ear. */
  private readonly skinned: SurfaceMaterial<SurfaceTextureHandle> = { model: skinModel() };

  constructor(
    private readonly renderer: RendererApi,
    /** Where a clip out of somebody else's file comes from. */
    private readonly models: Models,
    /** And the pictures of what they wear. */
    private readonly images: Images,
    private readonly during: During = (_, work) => work,
    private readonly shading: Shading | null = null,
  ) {}

  /** Make everybody a game can have before it starts, so that nobody walks on late. */
  async prepare(project: ProjectData): Promise<void> {
    const all = [...Object.values(project.scenes), ...Object.values(project.prefabs)]
      .flatMap((one) => Object.values(one.entities))
      .flatMap((one) =>
        one.components?.['person'] === undefined ? [] : [one.components['person']],
      );
    await Promise.all(
      all.map(async (data) => {
        const wanted = lookOf(data);
        await this.ask(wanted);
        if (partsOf(data['wears']).size > 0) await this.cut(wanted.key);
      }),
    );
  }

  /** Cut a body into what can be dressed by itself. It is made again for that: what was drawn is on the device and not here. */
  private cut(key: string): Promise<void> {
    const known = this.cutting.get(key);
    if (known !== undefined) return known;
    const cutting = this.during('Dressing a person', this.maker.make(JSON.parse(key) as Look)).then(
      ({ mesh, zones }) => {
        const made = this.made.get(key);
        if (made === undefined || this.disposed) return;
        made.pieces = (Object.keys(ZONES) as Zone[]).flatMap((zone) => {
          const own = zoneMesh(mesh, zones, zone);
          return own === null
            ? []
            : [
                {
                  zone,
                  own: this.renderer.createMesh(own),
                  bare: this.renderer.createMesh(bare(own, centred(own))),
                },
              ];
        });
      },
    );
    this.cutting.set(key, cutting);
    return cutting;
  }

  /** The materials somebody wears, by what they are on, or null for who wears none. */
  private wornBy(play: Play, thing: Thing): ReadonlyMap<string, Dressed> | null {
    const said = thing.text('person', 'wears');
    if (said === '') return null;
    if (this.wornOf !== play.project.materials) {
      this.wornOf = play.project.materials;
      this.worn.clear();
    }
    let worn = this.worn.get(said);
    if (worn === undefined) {
      worn = new Map(
        [...partsOf(said)].flatMap(([name, id]) => {
          const surface = materialOf(play.project, id);
          return surface === null
            ? []
            : [[name, new Dressed(this.images, surface, { litMesh: true, middle: true })] as const];
        }),
      );
      this.worn.set(said, worn);
    }
    return worn.size === 0 ? null : worn;
  }

  private ask({ key, look }: { readonly key: string; readonly look: Look }): Promise<void> {
    const known = this.asked.get(key);
    if (known !== undefined) return known;
    const asked = this.during('Making a person', this.maker.make(look)).then(
      ({ rig, mesh, zones }) => {
        if (this.disposed) return;
        const skin = zonesMesh(mesh, zones, (zone) => zone === 'skin');
        const rest = zonesMesh(mesh, zones, (zone) => zone !== 'skin');
        this.made.set(key, {
          rig,
          grips: gripsOfRig(rig),
          mesh: this.renderer.createMesh(mesh),
          pieces: null,
          skin: skin === null || rest === null ? null : this.renderer.createMesh(skin),
          rest: skin === null || rest === null ? null : this.renderer.createMesh(rest),
          used: this.frame,
        });
      },
    );
    this.asked.set(key, asked);
    return asked;
  }

  /** Somebody's body, or the one they had until a new one is made, or nothing yet. */
  /**
   * A person's joints as last drawn, for an editor that shows and picks them: each in the body's own space, and the body
   * in the world. Null where nobody has drawn them yet.
   */
  jointsOf(thing: Thing): { readonly placed: Placed; readonly world: Float32Array } | null {
    const body = this.bodies.get(thing);
    return body === undefined ? null : { placed: body.placed, world: body.at };
  }

  private bodyOf(thing: Thing): Body | undefined {
    const wanted = lookOf(thing.components.get('person') ?? {});
    let known = this.bodies.get(thing) ?? this.named.get(thing.id);
    /* One nobody wore for long enough may have been given back. */
    if (known !== undefined && this.made.get(known.key) !== known.made) known = undefined;
    if (known?.key === wanted.key) return this.wear(thing, known);
    const waited = this.waiting.get(thing.id);
    const came = waited === undefined ? undefined : this.made.get(waited);
    if (waited !== undefined && came === undefined && known !== undefined)
      return this.wear(thing, known);
    this.waiting.delete(thing.id);
    const made = this.made.get(wanted.key);
    if (made !== undefined) return this.wear(thing, this.dress(wanted.key, made, known));
    this.waiting.set(thing.id, wanted.key);
    void this.ask(wanted);
    /* What came is not what is wanted any more, and it is nearer to it than what they have on. */
    if (waited !== undefined && came !== undefined)
      return this.wear(thing, this.dress(waited, came, known));
    return known === undefined ? undefined : this.wear(thing, known);
  }

  private wear(thing: Thing, body: Body): Body {
    body.worn = this.frame;
    this.bodies.set(thing, body);
    this.named.set(thing.id, body);
    return body;
  }

  /** A new body doing what the old one was. */
  private dress(key: string, made: Made, known: Body | undefined): Body {
    return {
      key,
      made,
      skeleton: new Skeleton(SKELETON_JOINTS, made.rig.inverseBind),
      placed: createPlaced(createPose(JOINTS.length)),
      row: new Float32Array(CHANNELS),
      now: known?.now ?? new Float32Array(CHANNELS),
      from: known?.from ?? new Float32Array(CHANNELS),
      motion: known?.motion ?? MOTIONS.stand,
      seconds: known?.seconds ?? 0,
      serial: known?.serial ?? 0,
      aiming: known?.aiming ?? { aside: 0, up: 0, way: 1 },
      left: known?.left ?? 0,
      fade: known?.fade ?? BLEND,
      at: new Float32Array(16),
      clip: known?.clip ?? null,
      handMade: known?.handMade ?? null,
      turns: noTurns(JOINTS.length),
      move: [0, 0, 0],
      last: createPose(JOINTS.length),
      shown: createPose(JOINTS.length),
      carried: 0,
      worn: this.frame,
    };
  }

  /** Bodies nobody has worn for a while are given back: a slider leaves one behind at every step. */
  private tidy(): void {
    for (const [id, body] of this.named)
      if (this.frame - body.worn > 240) {
        this.named.delete(id);
        this.waiting.delete(id);
      }
    if (this.made.size <= KEPT) return;
    const old = [...this.made]
      .filter(([, one]) => this.frame - one.used > 240)
      .sort(([, a], [, b]) => a.used - b.used);
    for (const [key, one] of old.slice(0, this.made.size - KEPT)) {
      this.give(one);
      this.made.delete(key);
      this.asked.delete(key);
      this.cutting.delete(key);
    }
  }

  /**
   * What somebody does: their motion where one is set; or what they are seen doing, as their animator says it is done.
   * `state` is what they are seen doing, `asked` the name of what is done, and `pace` how fast they go in metres a second.
   */
  private doing(thing: Thing): {
    readonly motion: Motion;
    readonly rate: number;
    readonly state: string;
    readonly asked: string;
    readonly pace: number;
  } {
    const set = thing.text('person', 'motion');
    const asked = motionNamed(set);
    const speed = thing.number('person', 'speed');
    if (set !== '')
      return { motion: asked ?? MOTIONS.stand, rate: speed, state: '', asked: set, pace: 0 };
    const tall = thing.number('person', 'height') / 1.75;
    const seen = seenDoing(thing, tall);
    const state = nameOf(seen.motion);
    const pace = seen.rate * (state === 'walk' ? 1.42 : state === 'run' ? 4.3 : 0) * tall;
    const chosen = stateNamed(thing, state);
    return {
      motion: motionNamed(chosen) ?? seen.motion,
      rate: seen.rate * speed,
      state,
      asked: chosen,
      pace,
    };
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
      const limp = limpOf(thing);
      if (limp !== undefined) {
        /* Fallen limp: drawn as the world holds the body, its middle where the hips lie and no motion of its own. */
        limp.doll.writePose(body.shown);
        body.shown.translation.fill(0, 0, 3);
        body.skeleton.applyPose(body.shown);
        body.at.set(IDENTITY);
        body.at[12] = limp.doll.rootX();
        body.at[13] = limp.doll.rootY();
        body.at[14] = limp.doll.rootZ();
        this.seen.push(body);
        this.whose.push(thing);
        if (thing.on('person', 'shadow')) this.shadows.push(body);
        continue;
      }
      const acting = actingOf(thing);
      const does =
        acting === undefined
          ? this.doing(thing)
          : { motion: acting.motion, rate: 0, state: '', asked: acting.clip ?? '', pace: 0 };
      const { motion, rate } = does;
      /* A name that is none of ours is a clip of the file their motions come from. */
      const asked = does.asked;
      const named = asked !== '' && motionNamed(asked) === undefined ? asked : nameOf(motion);
      const lent = this.models.borrowed(thing.text('person', 'clips'), named);
      const clip = lent?.clip ?? null;
      const handMade = handMadeFor(play.project, asked, (one) => one.skeleton === 'person');
      if (
        motion !== body.motion ||
        clip !== body.clip ||
        handMade !== body.handMade ||
        (acting !== undefined && acting.serial !== body.serial)
      ) {
        /* Between two postures it is the angles that are mixed, and the feet stay on the ground. A clip has no angles, so
           to and from one it is the joints. */
        if (clip !== null || body.clip !== null || handMade !== null || body.handMade !== null) {
          for (const key of ['translation', 'rotation', 'scale'] as const)
            body.last[key].set(body.shown[key]);
          body.carried = 1;
        }
        body.clip = clip;
        body.handMade = handMade;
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
      const aims = acting === undefined && aimingOf(play, thing, body.aiming, dt);
      /* One made by hand goes at the speed it is told, and not at the pace somebody is seen to walk. */
      const pace = handMade === null ? rate : thing.number('person', 'speed');
      body.seconds = acting?.seconds ?? body.seconds + dt * pace * (aims ? body.aiming.way : 1);
      if (body.seconds < 0) body.seconds += motion.seconds;
      /* One that ends begins again after a rest, so that it can be watched in the editor. */
      const rest = motion.seconds + 0.7;
      sampleMotion(
        motion,
        motion.loop || acting !== undefined ? body.seconds : body.seconds % rest,
        body.row,
      );
      if (acting?.mirrored === true) body.row.set(mirrored(body.row, flipped));
      if (acting === undefined && free(motion)) layOver(body.row, armsOf(thing));
      if (aims) aimRow(body.row, body.aiming.aside, body.aiming.up);
      body.left = Math.max(0, body.left - dt / body.fade);
      if (body.left > 0)
        mix(body.row, body.from, body.left * body.left * (3 - 2 * body.left), body.now);
      else body.now.set(body.row);
      if (handMade !== null) {
        for (const turn of body.turns) turn.splice(0, 4, 0, 0, 0, 1);
        body.move.fill(0);
        turnsAt(handMade, body.seconds, JOINTS, body.turns, body.move);
        applyTurns(body.made.rig, body.turns, body.move, body.placed);
      } else if (lent === null) applyRow(body.made.rig, body.now, body.placed);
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
      /* An animator with something to mix poses them again: walking into running, an upper body over the legs. */
      if (acting === undefined) {
        const long = handMade?.length ?? motion.seconds;
        animated(
          play,
          thing,
          body.made.rig,
          does.state,
          asked !== '' ? asked : nameOf(motion),
          (((body.seconds % long) + long) % long) / long,
          does.pace,
          thing.number('person', 'height') / 1.75,
          body.seconds,
          body.placed,
        );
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

  /** Ready the renderer for a body's surface, or for the shader of the game's that somebody wears over it. */
  private wearing(material: SurfaceMaterial<SurfaceTextureHandle>, thing: Thing): void {
    const worn = this.shading?.on(thing) ?? null;
    this.renderer.setMaterial(
      worn === null || this.shading === null ? material : this.shading.over(material, worn, thing),
    );
  }

  draw(play: Play): void {
    if (this.seen.length === 0) return;
    this.seen.forEach((body, i) => {
      const thing = this.whose[i] as Thing;
      this.renderer.setSkinPalette(body.skeleton.palette);
      const worn = this.wornBy(play, thing);
      const { pieces } = body.made;
      if (worn !== null && pieces === null) void this.cut(body.key);
      if (worn === null || pieces === null) {
        const { skin, rest } = body.made;
        this.renderer.setSurfaceReflectivity(0.04);
        if (skin !== null && rest !== null) {
          this.wearing(this.skinned, thing);
          this.renderer.drawMesh(skin, body.at, 0, null, moverOf(thing, 'person skin'));
          this.wearing(this.plain, thing);
          this.renderer.drawMesh(rest, body.at, 0, null, moverOf(thing, 'person'));
          return;
        }
        this.wearing(this.plain, thing);
        this.renderer.drawMesh(body.made.mesh, body.at, 0, null, moverOf(thing, 'person'));
        return;
      }
      for (const piece of pieces) {
        const over = worn.get(ZONES[piece.zone]);
        this.wearing(
          over !== undefined
            ? over.now(this.night)
            : piece.zone === 'skin'
              ? this.skinned
              : this.plain,
          thing,
        );
        this.renderer.setSurfaceReflectivity(over?.reflectivity ?? 0.04);
        this.renderer.drawMesh(
          over === undefined ? piece.own : piece.bare,
          body.at,
          0,
          over?.color ?? null,
          moverOf(thing, `person ${piece.zone}`),
        );
      }
    });
    this.renderer.setSkinPalette(null);
  }

  private give(one: Made): void {
    this.renderer.disposeMesh(one.mesh);
    if (one.skin !== null) this.renderer.disposeMesh(one.skin);
    if (one.rest !== null) this.renderer.disposeMesh(one.rest);
    for (const { own, bare: naked } of one.pieces ?? []) {
      this.renderer.disposeMesh(own);
      this.renderer.disposeMesh(naked);
    }
  }

  dispose(): void {
    this.disposed = true;
    this.maker.dispose();
    for (const one of this.made.values()) this.give(one);
    this.made.clear();
  }
}
