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
import {
  BodyTouch,
  Skeleton,
  blendPoses,
  KeptApart,
  createPose,
  personHands,
  restWeight,
  sampleClip,
} from '@driftengine/animation';
import type {
  AnimationClip,
  BodySolid,
  JointLimits,
  LimitMode,
  Pose,
  Rest,
} from '@driftengine/animation';
import { hairModel, skinModel } from '@driftengine/core';
import { createRayHit } from '@driftengine/physics';
import type { ClothCollider, ClothObstacles, QueryFilter } from '@driftengine/physics';
import type {
  Environment,
  MeshHandle,
  RendererApi,
  ShadowCasterSink,
  SurfaceMaterial,
  SurfaceTextureHandle,
} from '@driftengine/core';
import type { Comb, Figure } from '../people/figure.ts';
import { figureMaker } from '../people/maker.ts';
import type { Fineness } from '../people/real/hair.ts';
import { hairLight } from '../people/real/light.ts';
import { knownFighter } from '../fight/pair.ts';
import { aimedAt, keepOff, limbsOf } from './apart.ts';
import { strikerOf } from './bearing.ts';
import type { Parted } from './apart.ts';
import { KnockedOut } from './knockedOut.ts';
import { PERSON_PARTS, bodyLimits, jointsGo, keepBut, restOfRig } from '../people/limits.ts';
import { barsOf } from '../people/doll.ts';
import { clothOf } from '../people/drape.ts';
import { ORDINARY, lookFrom } from '../people/look.ts';
import type { Look } from '../people/look.ts';
import { gaitOf, ontoSlope, roundOf } from '../people/gait.ts';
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
  unspun,
} from '../people/posture.ts';
import type { Placed, Posture, Row } from '../people/posture.ts';
import { readHuman } from '../people/retarget.ts';
import { JOINTS, SKELETON_JOINTS, indexOf } from '../people/rig.ts';
import type { Rig } from '../people/rig.ts';
import type { Play } from '../runtime/play.ts';
import type { Thing } from '../runtime/thing.ts';
import type { AnimationData, ComponentData, ProjectData } from '../project/types.ts';
import { handMadeFor, momentIn, noTurns, turnsAt } from '../people/handMade.ts';
import type { Q } from '../people/handMade.ts';
import { Extremities } from './extremities.ts';
import { actingOf, aimingOf, free, momentOf, nameOf, seenDoing } from './acting.ts';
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
import { Alive, asideOf } from './alive.ts';
import type { Posed } from './alive.ts';
import type { Drapes, Hung, Part } from './drapes.ts';
import type { Drape } from '../people/drape.ts';
import { SEEN, SOLID } from '../runtime/solids.ts';
import { Strands } from './strands.ts';
import type { Combed } from './strands.ts';
import { between, carriedOver, putElsewhere } from './placing.ts';
import { moverOf } from './movers.ts';
import type { PastPose, Posed as Drawn } from './replay.ts';
import { WEATHER_ON_MOVERS } from './weather.ts';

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
  /** Them as something solid, once a hand is kept out of them or laid on them. */
  solid: BodySolid | null;
  /** What hangs of a coat or a skirt of theirs, where it is of some cloth. */
  readonly drape: Drape | null;
  /** What of them somebody else's clothes are kept out of, once somebody is near whose hang. */
  bars: readonly ClothCollider[] | null;
  /** Its skin and all the rest of it, so the skin is drawn as skin: light that goes into it and comes out red. */
  readonly skin: MeshHandle | null;
  readonly rest: MeshHandle | null;
  /** Their joints beyond the ones everybody has, and their hair: a real person's. */
  readonly real: {
    readonly names: readonly string[];
    readonly inverseBind: Float32Array;
    readonly hair: MeshHandle | null;
    /** How their hair takes light, which is by its colour: made when it is first drawn. */
    strands: SurfaceMaterial<SurfaceTextureHandle> | null;
    readonly hairColor: string;
    /** Whether any of it hangs free of the head. */
    readonly swings: boolean;
    /** What it is grown from hair by hair, once somebody who looks so has it drawn that way. */
    comb: Comb | null;
  } | null;
  /** The last frame somebody wore it. */
  used: number;
}

/** How near something is to somebody to be in the way of what they wear, from their hips, and how tall anybody is. */
const CLOSE = 1.3;
const TALLEST = 2.2;
/** What the bones of those who are near are known by, past what any body is. */
const SOMEBODY = 1 << 30;
const BONES = 64;
const UNDER = createRayHit();
/** What stops somebody's clothes: what is solid, and not themselves or their own body on the ground, whose bones admit nobody who looks. */
const solidTo = ({ body }: Thing): QueryFilter => ({
  mask: SOLID,
  layer: SEEN,
  ...(body < 0 ? {} : { ignore: body }),
});

/** Where somebody's hips are in the world. */
function hipsOf({ at, skeleton: { world } }: Body): readonly [number, number, number] {
  const row = (r: number): number =>
    (at[r] as number) * (world[12] as number) +
    (at[4 + r] as number) * (world[13] as number) +
    (at[8 + r] as number) * (world[14] as number) +
    (at[12 + r] as number);
  return [row(0), row(1), row(2)];
}

/** As many looks as are kept whether or not anybody has them. */
const KEPT = 24;

interface Body {
  readonly key: string;
  readonly made: Made;
  readonly skeleton: Skeleton;
  /** What more of them moves than their motion says, where they are a real person. */
  readonly ends: Extremities | null;
  readonly placed: Placed;
  readonly row: Row;
  readonly now: Row;
  readonly from: Row;
  motion: Motion;
  seconds: number;
  /** How much faster their rounds go than on a floor, on stairs, where each is shorter. */
  hurries: number;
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
  /** What keeps their joints to how far they go, and the pose it keeps, where they are kept. */
  limits: JointLimits | null;
  kept: Pose | null;
  /** What keeps their hands out of them and lays them on them, once they are solid. */
  touch: BodyTouch | null;
  /** Their arms and legs as they are kept off whom they fight, and the pose they are moved in for it. */
  parted: Parted | null;
  fended: Pose | null;
  aside: KeptApart | null;
  /** How far over the ground from where they stand they were drawn for that in the last frame, which their feet know of. */
  asideX: number;
  asideZ: number;
  /** How they fall when they are knocked out, where that is as a body does. */
  out: KnockedOut | null;
  /** The pose they were drawn in: the one shown, with the feet kept and the weight and the head's look in it. */
  drawn: Pose;
  /** The pose a picture of them has them in, and where they stand while it is in the place of that. */
  past: { readonly pose: Pose; readonly stands: Float32Array; shows: boolean } | null;
  carried: number;
  /** The last frame it was worn. */
  worn: number;
}

/** A look and its name. Nothing hangs that is not to: whoever wears no coat is the same person whatever it would be of. */
function lookOf(
  data: Readonly<ComponentData>,
  canHang: boolean,
): { readonly key: string; readonly look: Look } {
  const said = lookFrom(data);
  const look = canHang && clothOf(said) !== null ? said : { ...said, hangs: ORDINARY.hangs };
  return { key: JSON.stringify(look), look };
}

/** The joints a body is drawn by. */
const paletteOf = (body: Body): Float32Array => body.ends?.palette ?? body.skeleton.palette;

/** Where a head's place is among a skeleton's matrices. */
const HEAD = indexOf('head') * 16 + 12;
const posed = {} as Posed;
/** What is done with both hands on something. */
const HOLDS: ReadonlySet<Motion> = new Set([MOTIONS.row, MOTIONS.carry, MOTIONS.aim]);
const NOTHING: readonly Posture[] = [];

/**
 * The lamps a person is lit by at the lowest detail, the four nearest the camera, where everything else keeps them all.
 *
 * Each lamp is a turn of the lit loop for every pixel, and on a phone's GPU a turn costs far more than on a desk's: a
 * consumer measured the people of a game at most of its main pass on one, under sixteen lamps. A person seen near
 * covers much of a small screen, and the lamps nearest the camera are the ones near whoever it follows. **What it gives
 * up** is a fifth lamp onward on people at Low, which a lamp-lit night with many shows as people a little darker than the
 * ground around them.
 */
const LAMPS_AT_LOW = 4;
const flipped = new Float32Array(CHANNELS);
/** A number out of a name, the same every time. */
const seedOf = (name: string): number => {
  let n = 7;
  for (let i = 0; i < name.length; i += 1) n = (n * 31 + name.charCodeAt(i)) % 1000003;
  return n;
};
/** What an animation says of one hand, handed on: written over for each, since a body keeps none of it but what is in it. */
const RESTS: { -readonly [K in keyof Rest]: Rest[K] } = { on: [], fingers: undefined, weight: 1 };
const NO_RESTS: readonly never[] = [];
const IDENTITY = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
const eased = (left: number): number => left * left * (3 - 2 * left);
/** Which hand is on top where an animation has two arms crossed, which is the one that comes to rest last, and null where it has not. */
function onTopOf(rests: NonNullable<AnimationData['rests']>): 'left' | 'right' | null {
  for (const [i, one] of rests.entries())
    for (const other of rests.slice(i + 1)) {
      const isOn = (a: typeof one, b: typeof one): boolean =>
        a.on.includes(`${b.hand}UpperArm`) && a.from < b.to;
      if (one.hand !== other.hand && isOn(one, other) && isOn(other, one))
        return one.from > other.from ? one.hand : other.hand;
    }
  return null;
}
/** How long one motion takes to become another. */
const BLEND = 0.14;
/**
 * As fast as a hand or a foot is ever seen to go from one motion to the next, in metres a second. Whoever is hit with a leg up has it a metre from where they reel with it: told to be there in a twenty fifth of a second it was in two
 * pictures, at sixty metres a second.
 */
const FASTEST = 14;
const ENDS = (['leftHand', 'rightHand', 'leftFoot', 'rightFoot', 'head'] as const).map((name) =>
  indexOf(name),
);
const ALONE = createPlaced(createPose(JOINTS.length));
/** How long somebody takes from how they were drawn last to where a motion has them, in seconds, by whatever of them has farthest to go. */
function takes({ world }: Skeleton, at: ArrayLike<number>): number {
  let most = 0;
  for (const j of ENDS) {
    const x = (world[j * 16 + 12] as number) - (at[j * 3] as number);
    const y = (world[j * 16 + 13] as number) - (at[j * 3 + 1] as number);
    const z = (world[j * 16 + 14] as number) - (at[j * 3 + 2] as number);
    most = Math.max(most, Math.sqrt(x * x + y * y + z * z));
  }
  /* What eases in and out is half as fast again in its middle. */
  return (most * 1.5) / FASTEST;
}

/** Whether somebody who fights has a place of their own on the ground: not held, not lying, not over the other. */
const stands = (thing: Thing | undefined): boolean => {
  const state = thing === undefined ? undefined : knownFighter(thing)?.state;
  return (
    state !== undefined &&
    state !== 'held' &&
    state !== 'holding' &&
    state !== 'down' &&
    state !== 'rising'
  );
};

export class People {
  private readonly made = new Map<string, Made>();
  private readonly asked = new Map<string, Promise<void>>();
  private readonly cutting = new Map<string, Promise<void>>();
  private readonly hardening = new Map<string, Promise<void>>();
  private readonly combed = new Map<string, Promise<void>>();
  private readonly combs: Combed[] = [];
  private readonly hanging: Hung[] = [];
  /** Coats and skirts as cloth, for whoever is near. */
  /** Null until somebody's coat is to hang, and where the detail is too low for it. */
  private drapes: Drapes | null = null;
  private weaving: Promise<void> | null = null;
  private readonly canHang: boolean;
  /** Hair by hair, for whoever is near. */
  readonly byHair: Strands;
  /** Whether what is drawn now is what the frame is for, and not a mirror's or a photograph's. */
  isForEye = true;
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
  /** Who began a movement as they were put somewhere, and in which step of the run. */
  private readonly put = new WeakMap<Body, number>();
  readonly alive = new Alive((thing, out) => {
    const body = this.bodies.get(thing);
    if (body === undefined) return false;
    const { world } = body.skeleton;
    const [x, y, z] = [world[HEAD] as number, world[HEAD + 1] as number, world[HEAD + 2] as number];
    for (let r = 0; r < 3; r += 1)
      out[r] =
        (body.at[r] as number) * x +
        (body.at[4 + r] as number) * y +
        (body.at[8 + r] as number) * z +
        (body.at[12 + r] as number);
    return true;
  });
  private frame = 0;
  private disposed = false;
  private readonly seen: Body[] = [];
  /** Whose each of those is. */
  private readonly whose: Thing[] = [];
  private readonly shadows: Body[] = [];
  private readonly plain: SurfaceMaterial<SurfaceTextureHandle> = { weathered: WEATHER_ON_MOVERS };
  /** How many lamps light a person, where not all of them: see `LAMPS_AT_LOW`. */
  private readonly lamps: number | undefined;
  /** Skin as skin: what light goes into, is reddened under and comes out of a little way off, and through an ear. */
  private readonly skinned: SurfaceMaterial<SurfaceTextureHandle> = {
    model: skinModel(),
    weathered: WEATHER_ON_MOVERS,
  };
  /** A real person's skin, with its pores, and the strands of their hair: made when the first of them is. */
  private close: {
    readonly skin: SurfaceMaterial<SurfaceTextureHandle>;
    readonly hair: SurfaceMaterial<SurfaceTextureHandle>;
    readonly textures: readonly SurfaceTextureHandle[];
  } | null = null;

  constructor(
    private readonly renderer: RendererApi,
    /** Where a clip out of somebody else's file comes from. */
    private readonly models: Models,
    /** And the pictures of what they wear. */
    private readonly images: Images,
    private readonly during: During = (_, work) => work,
    private readonly shading: Shading | null = null,
    /** How finely real people are made. See `finenessFor` in `quality.ts`. */
    private readonly fineness: Fineness = 0,
  ) {
    this.byHair = new Strands(renderer, fineness === 0);
    this.canHang = fineness !== 2;
    this.lamps = fineness === 2 ? LAMPS_AT_LOW : undefined;
    if (this.lamps !== undefined) this.plain.lampLimit = this.skinned.lampLimit = this.lamps;
  }

  /** Which hands are on top wherever this game has two arms crossed: `BodyTouch.foresee` for whoever is made solid. */
  private readonly onTop = new Set<'left' | 'right'>();

  /** Make everybody a game can have before it starts, so that nobody walks on late. */
  async prepare(project: ProjectData): Promise<void> {
    this.onTop.clear();
    for (const { rests } of Object.values(project.animations)) {
      const top = rests === undefined ? null : onTopOf(rests);
      if (top !== null) this.onTop.add(top);
    }
    const all = [...Object.values(project.scenes), ...Object.values(project.prefabs)]
      .flatMap((one) => Object.values(one.entities))
      .flatMap((one) =>
        one.components?.['person'] === undefined ? [] : [one.components['person']],
      );
    /* Which of them does what is not known before it is played, so where a hand rests at all everybody is made ready for it. */
    const rested = Object.values(project.animations).some(({ rests }) => rests !== undefined);
    await Promise.all(
      all.map(async (data) => {
        const wanted = lookOf(data, this.canHang);
        /* Both at once where both are wanted: they are made out of the same body. */
        const solid = data['solid'] === true || rested;
        await this.ask(wanted, solid);
        if (clothOf(wanted.look) !== null) await this.weave();
        if (solid) await this.harden(wanted.key);
        if (partsOf(data['wears']).size > 0) await this.cut(wanted.key);
        if (this.byHair.can && data['hairDrawn'] === 'strands') await this.combing(wanted.key);
      }),
    );
  }

  /** Make a body solid. Made again for that, as it is to be dressed, and only where a hand is kept out of one or laid on it. */
  private harden(key: string): Promise<void> {
    const known = this.hardening.get(key);
    if (known !== undefined) return known;
    if (this.made.get(key)?.solid != null) return Promise.resolve();
    const hardening = this.during(
      'Making a person solid',
      this.make(JSON.parse(key) as Look, true),
    ).then(({ solid }) => {
      const made = this.made.get(key);
      if (made !== undefined && solid !== undefined) made.solid = solid;
    });
    this.hardening.set(key, hardening);
    return hardening;
  }

  /** Have what somebody's hair is grown from. Made again for that, and only for who has it drawn hair by hair. */
  private combing(key: string): Promise<void> {
    const known = this.combed.get(key);
    if (known !== undefined) return known;
    const look = JSON.parse(key) as Look;
    if (look.body !== 'real') return Promise.resolve();
    const combing = this.during('Combing somebody', this.make(look, false, true)).then(
      ({ real }) => {
        const made = this.made.get(key);
        if (made?.real != null) made.real.comb = real?.comb ?? null;
      },
    );
    this.combed.set(key, combing);
    return combing;
  }

  /**
   * Hair by hair for whoever is near, before the frame begins: `update` has to have been. `blows` is the wind, across and ahead.
   */
  comb(
    eye: Parameters<Strands['update']>[1],
    env: Environment,
    dt: number,
    blows: readonly [x: number, z: number],
  ): void {
    if (!this.byHair.can) return;
    this.combs.length = 0;
    this.seen.forEach((body, i) => {
      const thing = this.whose[i] as Thing;
      const { real } = body.made;
      if (real === null || body.ends === null || thing.text('person', 'hairDrawn') !== 'strands')
        return;
      if (real.comb === null) {
        void this.combing(body.key);
        return;
      }
      this.combs.push({
        who: thing,
        comb: real.comb,
        at: body.at,
        joints: body.skeleton.world,
        palette: body.ends.palette,
        tips: thing.number('person', 'hairTips'),
        swing: thing.number('person', 'hairSwing'),
        color: real.hairColor,
      });
    });
    this.byHair.update(this.combs, eye, env, this.renderer.sceneHeight, dt, blows);
  }

  /** Coats and skirts as cloth for whoever is near, before the frame begins: `update` has to have been. */
  hang(
    play: Play,
    eye: ArrayLike<number>,
    dt: number,
    blows: readonly [x: number, z: number],
  ): void {
    if (!this.canHang) return;
    this.hanging.length = 0;
    this.seen.forEach((body, i) => {
      const thing = this.whose[i] as Thing;
      const { drape, mesh, rest, pieces, real } = body.made;
      if (drape === null) return;
      this.hanging.push({
        who: thing,
        drape,
        meshes: {
          whole: real === null ? mesh : null,
          rest,
          piece: pieces?.find(({ zone }) => zone === drape.zone)?.own ?? null,
          shade: real === null ? null : mesh,
        },
        at: body.at,
        joints: body.skeleton.world,
        floor: this.floorUnder(play, thing, body),
        round: (found) => this.roundOf(found, play, thing, body),
      });
    });
    if (this.hanging.length > 0) void this.weave();
    this.drapes?.update(this.hanging, eye, dt, blows);
  }

  /** Fetch what has coats hang, which a game without one never asks for. Where it does not come they bend with the legs. */
  private weave(): Promise<void> {
    this.weaving ??= import('./drapes.ts').then(
      ({ Drapes: Made }) => {
        if (!this.disposed) this.drapes = new Made(this.renderer);
      },
      () => undefined,
    );
    return this.weaving;
  }

  /** How high what they stand or lie on is, from their hips down. Far below where there is nothing. */
  private floorUnder(play: Play, thing: Thing, body: Body): number {
    const [x, y, z] = hipsOf(body);
    const isThere = play.solids.world.raycast(x, y + 0.1, z, 0, -1, 0, 4.1, UNDER, solidTo(thing));
    return isThere ? UNDER.y : y - 100;
  }

  /** What is round somebody that their clothes are kept out of: what is solid, and whoever else is as near. */
  private roundOf(found: ClothObstacles, play: Play, thing: Thing, body: Body): void {
    const [x, y, z] = hipsOf(body);
    found.gather(play.solids.world, x, y, z, CLOSE, solidTo(thing));
    this.seen.forEach((other, i) => {
      if (other === body) return;
      const far = Math.hypot(
        (other.at[12] as number) - x,
        (other.at[13] as number) - y,
        (other.at[14] as number) - z,
      );
      if (far > CLOSE + TALLEST) return;
      other.made.bars ??= barsOf(other.made.rig);
      found.addRig(
        other.made.bars,
        other.skeleton.world,
        other.at,
        SOMEBODY + i * BONES,
        x,
        y,
        z,
        CLOSE,
      );
    });
  }

  /** Draw with what a part of somebody hangs by, where it does. */
  private hung(thing: Thing, part: Part, draw: () => void): void {
    const cloth = this.drapes?.over(thing, part) ?? null;
    if (cloth !== null) this.renderer.setCloth(cloth.binding, cloth.particles);
    draw();
    if (cloth !== null) this.renderer.setCloth(null);
  }

  /** Cut a body into what can be dressed by itself. It is made again for that: what was drawn is on the device and not here. */
  private cut(key: string): Promise<void> {
    const known = this.cutting.get(key);
    if (known !== undefined) return known;
    const cutting = this.during('Dressing a person', this.make(JSON.parse(key) as Look)).then(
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
            : [
                [
                  name,
                  new Dressed(this.images, surface, {
                    litMesh: true,
                    middle: true,
                    ...(this.lamps === undefined ? {} : { lampLimit: this.lamps }),
                  }),
                ] as const,
              ];
        }),
      );
      this.worn.set(said, worn);
    }
    return worn.size === 0 ? null : worn;
  }

  private ask(
    { key, look }: { readonly key: string; readonly look: Look },
    solid = false,
  ): Promise<void> {
    const known = this.asked.get(key);
    if (known !== undefined) return known;
    const asked = this.during('Making a person', this.make(look, solid)).then(
      async ({ rig, mesh, zones, real, solid: hard, drape }) => {
        if (real !== undefined) await this.strands();
        if (this.disposed) return;
        const skin = zonesMesh(mesh, zones, (zone) => zone === 'skin');
        const rest = zonesMesh(mesh, zones, (zone) => zone !== 'skin');
        this.made.set(key, {
          rig,
          grips: gripsOfRig(rig),
          /* A real person is drawn in two parts, and the whole of them is only their shadow. */
          mesh: this.renderer.createMesh(real?.shade ?? mesh),
          pieces: null,
          solid: hard ?? null,
          drape: drape ?? null,
          bars: null,
          skin: skin === null || rest === null ? null : this.renderer.createMesh(skin),
          rest: skin === null || rest === null ? null : this.renderer.createMesh(rest),
          real:
            real === undefined
              ? null
              : {
                  names: real.names,
                  inverseBind: real.inverseBind,
                  hair: real.hair === null ? null : this.renderer.createMesh(real.hair),
                  strands: null,
                  hairColor: look.hairColor,
                  swings:
                    look.hair === 'long' || look.hair === 'ponytail' || (look.hairSwing ?? 0) > 0,
                  comb: null,
                },
          used: this.frame,
        });
      },
    );
    this.asked.set(key, asked);
    return asked;
  }

  /** A figure, with what real people are made of where it is one. */
  private async make(look: Look, solid = false, combed = false): Promise<Figure> {
    const wanted = { look, fineness: this.fineness, solid, combed };
    if (look.body !== 'real') return this.maker.make(wanted);
    const { personBytes } = await import('../people/real/bytes.ts');
    return this.maker.make({ ...wanted, person: await personBytes() });
  }

  /** The pictures real people share, once. */
  private async strands(): Promise<void> {
    if (this.close !== null) return;
    const { strands, pores } = await import('../people/real/pictures.ts');
    if (this.close !== null || this.disposed) return;
    const picture = (made: {
      width: number;
      height: number;
      data: Uint8ClampedArray<ArrayBuffer>;
    }): ImageData => new ImageData(made.data, made.width, made.height);
    const drawn = strands();
    /* Drawn once more where the card lost one, and not kept for that. */
    const hair = this.renderer.createSurfaceTexture(picture(drawn.color), {
      colorSpace: 'srgb',
      wrap: 'clamp',
      again: () => picture(strands().color),
    });
    const way = this.renderer.createSurfaceTexture(picture(drawn.way), {
      wrap: 'clamp',
      again: () => picture(strands().way),
    });
    const skin = this.renderer.createSurfaceTexture(picture(pores()), {
      again: () => picture(pores()),
    });
    this.close = {
      skin: {
        model: skinModel({ radius: 0.007, transmission: 0.22 }),
        normal: skin,
        normalStrength: 0.3,
        weathered: WEATHER_ON_MOVERS,
        ...(this.lamps === undefined ? {} : { lampLimit: this.lamps }),
      },
      hair: {
        albedo: hair,
        cutout: 0.35,
        cutoutMode: 'dithered',
        doubleSided: true,
        roughnessScale: 1,
        environmentGain: 0.6,
        weathered: 0,
        modelMap: way,
        model: hairModel({ shift: 0.07, scatter: 0.13, backlit: 0.35 }),
        ...(this.lamps === undefined ? {} : { lampLimit: this.lamps }),
      },
      textures: [hair, way, skin],
    };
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
    const wanted = lookOf(thing.components.get('person') ?? {}, this.canHang);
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
    if (made !== undefined) return this.wear(thing, this.dress(thing, wanted.key, made, known));
    this.waiting.set(thing.id, wanted.key);
    void this.ask(wanted);
    /* What came is not what is wanted any more, and it is nearer to it than what they have on. */
    if (waited !== undefined && came !== undefined)
      return this.wear(thing, this.dress(thing, waited, came, known));
    return known === undefined ? undefined : this.wear(thing, known);
  }

  private wear(thing: Thing, body: Body): Body {
    body.worn = this.frame;
    this.bodies.set(thing, body);
    this.named.set(thing.id, body);
    return body;
  }

  /** A new body doing what the old one was. */
  private dress(thing: Thing, key: string, made: Made, known: Body | undefined): Body {
    const shown = createPose(JOINTS.length);
    return {
      key,
      made,
      skeleton: new Skeleton(SKELETON_JOINTS, made.rig.inverseBind),
      ends:
        made.real === null
          ? null
          : new Extremities(
              made.real.names,
              made.real.inverseBind,
              seedOf(thing.id),
              made.real.swings,
            ),
      placed: createPlaced(createPose(JOINTS.length)),
      row: new Float32Array(CHANNELS),
      now: known?.now ?? new Float32Array(CHANNELS),
      from: known?.from ?? new Float32Array(CHANNELS),
      motion: known?.motion ?? MOTIONS.stand,
      seconds: known?.seconds ?? 0,
      hurries: known?.hurries ?? 1,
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
      shown,
      limits: null,
      kept: null,
      touch: null,
      parted: null,
      fended: null,
      aside: null,
      asideX: 0,
      asideZ: 0,
      out: null,
      drawn: shown,
      past: null,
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
      this.hardening.delete(key);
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
    this.alive.next();
    if (this.frame % 60 === 0) this.tidy();
    for (const thing of play.having('person')) {
      if (!thing.shown) continue;
      const body = this.bodyOf(thing);
      if (body === undefined) continue;
      body.made.used = this.frame;
      /* A picture of them was in their place. What comes next goes on from where they were. */
      if (body.past?.shows === true) {
        body.at.set(body.past.stands);
        body.past.shows = false;
      }
      const limp = limpOf(thing);
      if (limp !== undefined) {
        /* Fallen limp: drawn as the world holds the body, its middle where the hips lie and no motion of its own. */
        limp.doll.writePose(body.shown);
        body.shown.translation.fill(0, 0, 3);
        /* The floor wins over a joint for a frame or two where a hand comes down on it, and is not drawn doing so. */
        body.drawn = this.within(thing, body, body.shown, undefined, 'hard');
        body.skeleton.applyPose(body.drawn);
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
      const begun =
        motion !== body.motion ||
        clip !== body.clip ||
        handMade !== body.handMade ||
        (acting !== undefined && acting.serial !== body.serial);
      if (begun) {
        /* Between two postures it is the angles that are mixed, and the feet stay on the ground. A clip has no angles, so
           to and from one it is the joints. So it is for somebody who was put somewhere as they began: what they did before
           goes over from where it was seen, and the place itself is the new one at once, or they would go there twice. */
        /* Whoever was never seen comes from nowhere: there is no pose to go over from. */
        const isNew = body.at[15] === 0;
        const put = !isNew && putElsewhere(thing, body.at, dt);
        if (
          !isNew &&
          (put ||
            clip !== null ||
            body.clip !== null ||
            handMade !== null ||
            body.handMade !== null)
        ) {
          for (const key of ['translation', 'rotation', 'scale'] as const)
            body.last[key].set(body.shown[key]);
          body.carried = 1;
        }
        if (put) {
          carriedOver(body.last, body.at, thing.node.worldMatrix as Float32Array);
          this.put.set(body, play.tick);
        }
        body.clip = clip;
        body.handMade = handMade;
        body.from.set(body.now);
        body.left = isNew ? 0 : 1;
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
      body.seconds =
        acting === undefined
          ? body.seconds + dt * pace * (aims ? body.aiming.way : body.hurries)
          : momentOf(acting, alpha);
      if (body.seconds < 0) body.seconds += motion.seconds;
      /* One that ends begins again after a rest, so that it can be watched in the editor. */
      const rest = motion.seconds + 0.7;
      sampleMotion(
        motion,
        motion.loop || acting !== undefined ? body.seconds : body.seconds % rest,
        body.row,
      );
      /* The engine's own walk and run are others on stairs, with shorter rounds: as many more of them as keep the feet with the ground. */
      const gait =
        acting === undefined && handMade === null && lent === null && !aims
          ? gaitOf(motion)
          : undefined;
      const slope = gait === undefined ? 0 : this.alive.slopeOf(body.skeleton);
      body.hurries =
        gait === undefined
          ? 1
          : roundOf(gait) / ontoSlope(gait, body.seconds / motion.seconds, slope, body.row);
      if (acting?.mirrored === true) body.row.set(mirrored(body.row, flipped));
      const arms = acting === undefined && free(motion) ? armsOf(thing) : NOTHING;
      layOver(body.row, arms);
      if (aims) aimRow(body.row, body.aiming.aside, body.aiming.up);
      if (begun) unspun(body.from, body.row);
      if (begun && lent === null && handMade === null && body.at[15] !== 0) {
        applyRow(body.made.rig, body.row, ALONE);
        body.fade = Math.max(body.fade, takes(body.skeleton, ALONE.at));
      }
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
      if (begun && body.carried > 0)
        body.fade = Math.max(body.fade, takes(body.skeleton, body.placed.at));
      /* An animator with something to mix poses them again: walking into running, an upper body over the legs. */
      let mixed = false;
      if (acting === undefined) {
        const long = handMade?.length ?? motion.seconds;
        mixed = animated(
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
          slope,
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
      if (this.put.get(body) === play.tick && thing.carried === null)
        body.at.set(thing.node.worldMatrix as Float32Array);
      else between(thing, alpha, body.at, 0);
      const posture = handMade === null && lent === null && !mixed;
      posed.motion = motion;
      posed.handMade = handMade;
      posed.clip = lent !== null;
      posed.asked = acting === undefined && thing.text('person', 'motion') !== '';
      posed.aims = aims;
      posed.holds = aims || arms.length > 0 || HOLDS.has(motion);
      posed.begun = begun;
      posed.fade = body.fade;
      posed.left = eased(Math.max(body.carried, posture ? body.left : 0));
      posed.row = posture ? body.row : null;
      posed.pose = body.placed.pose;
      posed.shown = body.shown;
      posed.at = body.at;
      posed.asideX = body.asideX;
      posed.asideZ = body.asideZ;
      const lively = this.within(
        thing,
        body,
        this.alive.step(play, thing, body.made.rig, body.skeleton, posed, alpha, dt),
        handMade?.free,
        undefined,
        dt,
      );
      body.drawn = lively;
      if (thing.components.has('fighter') && thing.text('fighter', 'knockedOut') === 'limp')
        body.drawn = (body.out ??= new KnockedOut(body.made.rig)).follow(
          play,
          thing,
          lively,
          body.at,
        );
      body.skeleton.applyPose(body.drawn);
      this.seen.push(body);
      this.whose.push(thing);
      if (thing.on('person', 'shadow')) this.shadows.push(body);
    }
    /* First after their own joints and hands, and then after each other: only what somebody else does to a foot is stepped aside for. */
    for (let i = 0; i < this.seen.length; i += 1) this.stand(i, play, alpha, false);
    this.parted(dt);
    for (let i = 0; i < this.seen.length; i += 1) {
      this.stand(i, play, alpha, true);
      const body = this.seen[i] as Body;
      if (body.out?.isDown === true) continue;
      const thing = this.whose[i] as Thing;
      if (
        this.alive.laid(play, thing, body.skeleton, body.drawn, body.at, this.kept(thing, body), dt)
      )
        body.skeleton.applyPose(body.drawn);
    }
    /* What hangs from them goes by how they are drawn, which nobody is before whom they fight has been posed as well. */
    for (const body of this.seen)
      body.ends?.update(
        body.skeleton.palette,
        body.drawn,
        body.at,
        dt,
        this.alive.sees(body.skeleton),
      );
  }

  /** Two who fight and are both solid, kept out of each other: every pair of them once. */
  private parted(dt: number): void {
    for (const body of this.seen) {
      body.asideX = body.at[12] as number;
      body.asideZ = body.at[14] as number;
    }
    for (let i = 0; i < this.whose.length; i += 1) {
      const thing = this.whose[i] as Thing;
      const foe = knownFighter(thing)?.foe?.thing;
      const k = foe === undefined ? -1 : this.whose.indexOf(foe);
      /* Where each is the other's, the first of them does it for both. */
      if (k < 0 || (k < i && knownFighter(foe as Thing)?.foe?.thing === thing)) continue;
      const one = this.fending(thing, this.seen[i]);
      const two = this.fending(foe, this.seen[k]);
      const body = this.seen[i] as Body;
      if (one === null || two === null) continue;
      const aside = (body.aside ??= new KeptApart());
      aside.step(one, two, dt, stands(thing) && stands(foe));
      keepOff(one, two, dt);
      keepOff(two, one, dt);
    }
    for (const body of this.seen) {
      body.asideX = (body.at[12] as number) - body.asideX;
      body.asideZ = (body.at[14] as number) - body.asideZ;
    }
  }

  /** What somebody's joints are kept to, where they are. */
  private kept(thing: Thing, { limits }: Body): JointLimits | undefined {
    return limits !== null && jointsGo(thing.text('person', 'joints')) !== null
      ? limits
      : undefined;
  }

  /** One of whoever is seen on their feet again, where they stand, after all that was done to them since those were put down. */
  private stand(i: number, play: Play, alpha: number, isPushed: boolean): void {
    const body = this.seen[i] as Body;
    const thing = this.whose[i] as Thing;
    if (body.out?.isDown === true) return;
    const limits = this.kept(thing, body);
    const { skeleton, drawn } = body;
    /* Before the two are drawn out of each other they are where they were in the last frame, or nearly: a leg is bent for that. */
    const x = isPushed ? 0 : body.asideX;
    const z = isPushed ? 0 : body.asideZ;
    if (
      this.alive.putBack(
        play,
        thing,
        skeleton,
        drawn,
        asideOf(body.at, x, z),
        limits,
        isPushed,
        alpha,
      )
    )
      skeleton.applyPose(drawn);
  }

  /** Somebody as `drawApart` takes them, in a pose of their own to be moved in. Null for who is not solid; and with no pose of their own for whom the world has. */
  private fending(thing: Thing | undefined, body: Body | undefined): Parted | null {
    if (thing === undefined || body === undefined || !thing.on('person', 'solid')) return null;
    const { solid } = body.made;
    if (solid === null) return null;
    const parted = (body.parted ??= {
      touch: limbsOf(body.skeleton, solid, body.limits),
      pose: null,
      at: body.at,
      stoppedBy: undefined,
    });
    parted.pose = null;
    parted.stoppedBy = undefined;
    if (body.out?.isDown === true) return parted;
    const pose = (body.fended ??= createPose(JOINTS.length));
    pose.translation.set(body.drawn.translation);
    pose.rotation.set(body.drawn.rotation);
    pose.scale.set(body.drawn.scale);
    body.drawn = pose;
    const fighter = knownFighter(thing);
    parted.pose = pose;
    if (fighter?.move != null && body.clip === null)
      parted.stoppedBy = aimedAt(
        strikerOf(fighter, body.motion, body.handMade),
        fighter.foe?.state === 'guarding',
      );
    return parted;
  }

  /** A pose with its joints where joints go, where whoever has it is kept to that: a pose of its own, since the one it is made from is gone on from. */
  private within(
    thing: Thing,
    body: Body,
    pose: Pose,
    free: readonly string[] | undefined,
    how?: LimitMode,
    dt = 0,
  ): Pose {
    const mode = jointsGo(thing.text('person', 'joints'));
    /* Nobody who has fallen rests a hand on themselves: they lie as the world has them. */
    const rests = how === undefined ? body.handMade?.rests : undefined;
    /* And a hand that lay on them is let go of over a moment, whatever they do next. */
    const isLaid = body.touch?.isLaid === true;
    const isSolid =
      how === undefined && (rests !== undefined || isLaid || thing.on('person', 'solid'));
    if (mode === null && !isSolid) return pose;
    const kept = (body.kept ??= createPose(JOINTS.length));
    kept.translation.set(pose.translation);
    kept.rotation.set(pose.rotation);
    kept.scale.set(pose.scale);
    if (mode !== null) {
      body.limits ??= bodyLimits(body.made.rig);
      keepBut(body.limits, how ?? mode, free);
      body.limits.apply(kept);
    }
    if (isSolid) this.touching(body, mode !== null, rests, kept, dt);
    return kept;
  }

  /** Lay on them what their animation says rests, and keep their hands out of the rest of them. Nothing until they are solid, which takes a second. */
  private touching(
    body: Body,
    isHeld: boolean,
    rests: AnimationData['rests'],
    pose: Pose,
    dt: number,
  ): void {
    const { solid, rig } = body.made;
    if (solid === null) {
      void this.harden(body.key);
      return;
    }
    if (body.touch === null) {
      body.touch = new BodyTouch(
        body.skeleton,
        solid,
        personHands(body.skeleton.joints, restOfRig(rig), PERSON_PARTS),
        isHeld && body.limits !== null ? { limits: body.limits } : {},
      );
      for (const top of this.onTop) body.touch.foresee(top, top === 'left' ? 'right' : 'left');
    }
    /* Held at its end where it does not go round, as its joints are: whoever has won stands there for longer than it takes to. */
    const now = body.handMade === null ? 0 : momentIn(body.handMade, body.seconds);
    for (const { hand, on, from, to, fingers } of rests ?? NO_RESTS) {
      const weight = restWeight(from, to, now) * (1 - eased(Math.max(body.carried, body.left)));
      if (weight <= 0) continue;
      RESTS.on = on;
      RESTS.fingers = fingers;
      RESTS.weight = weight;
      body.touch.rest(hand, RESTS);
    }
    body.touch.settle(pose, dt);
  }

  /** Somebody as they were drawn this frame, for whoever keeps pictures of it. Null for who was not. */
  posed(thing: Thing): Drawn | null {
    const body = this.bodies.get(thing);
    if (body === undefined || !this.seen.includes(body)) return null;
    this.told.shown = body.drawn;
    this.told.at = body.at;
    return this.told;
  }
  /** What `posed` answers, the same one every time. */
  private readonly told: { shown: Pose; at: Float32Array } = {
    shown: createPose(0),
    at: new Float32Array(16),
  };

  /**
   * Everybody as a picture of them has them, in place of as they are. `past` writes somebody's pose and place, or says that
   * they are not in it. What hangs from them goes on from there by `dt`, and at a new shot it has had a second to settle.
   */
  again(play: Play, past: PastPose, dt: number, fresh: boolean): void {
    this.seen.length = 0;
    this.whose.length = 0;
    this.shadows.length = 0;
    this.frame += 1;
    for (const thing of play.having('person')) {
      const body = thing.shown ? this.bodyOf(thing) : undefined;
      if (body === undefined) continue;
      const was = (body.past ??= {
        pose: createPose(JOINTS.length),
        stands: new Float32Array(16),
        shows: false,
      });
      if (!was.shows) was.stands.set(body.at);
      if (!past(thing, was.pose, body.at)) continue;
      was.shows = true;
      body.made.used = this.frame;
      body.skeleton.applyPose(was.pose);
      for (let i = fresh ? 12 : 1; i > 0; i -= 1)
        body.ends?.update(body.skeleton.palette, was.pose, body.at, fresh ? 1 / 12 : dt);
      this.seen.push(body);
      this.whose.push(thing);
      if (thing.on('person', 'shadow')) this.shadows.push(body);
    }
  }

  /** A hand, a head, a back or a belt of somebody who was posed this frame, for what hangs there. */
  holder(thing: Thing, place: PlaceName): Holder | null {
    const body = this.bodies.get(thing);
    if (body === undefined || !this.seen.includes(body)) return null;
    return { at: body.at, palette: paletteOf(body), grip: body.made.grips[place] };
  }

  cast(sink: ShadowCasterSink): void {
    for (const body of this.shadows) {
      const palette = paletteOf(body);
      const cloth = this.drapes?.over(
        this.whose[this.seen.indexOf(body)] as Thing,
        body.made.real === null ? 'whole' : 'shade',
      );
      sink.skinnedMesh(body.made.mesh, body.at, palette, this.plain, cloth ?? undefined);
      const hair = body.made.real?.hair ?? null;
      if (hair !== null && this.close !== null)
        sink.skinnedMesh(hair, body.at, palette, this.close.hair);
    }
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
      this.renderer.setSkinPalette(paletteOf(body));
      this.drawHair(body, thing);
      const worn = this.wornBy(play, thing);
      const { pieces } = body.made;
      if (worn !== null && pieces === null) void this.cut(body.key);
      if (worn === null || pieces === null) {
        const { skin, rest } = body.made;
        this.renderer.setSurfaceReflectivity(0.04);
        if (skin !== null && rest !== null) {
          this.wearing(this.skinOf(body), thing);
          this.renderer.drawMesh(skin, body.at, 0, null, moverOf(thing, 'person skin'));
          this.wearing(this.plain, thing);
          this.hung(thing, 'rest', () =>
            this.renderer.drawMesh(rest, body.at, 0, null, moverOf(thing, 'person')),
          );
          return;
        }
        this.wearing(this.plain, thing);
        this.hung(thing, 'whole', () =>
          this.renderer.drawMesh(body.made.mesh, body.at, 0, null, moverOf(thing, 'person')),
        );
        return;
      }
      for (const piece of pieces) {
        const over = worn.get(ZONES[piece.zone]);
        this.wearing(
          over !== undefined
            ? over.now(this.night)
            : piece.zone === 'skin'
              ? this.skinOf(body)
              : this.plain,
          thing,
        );
        this.renderer.setSurfaceReflectivity(over?.reflectivity ?? 0.04);
        const draw = (): void =>
          this.renderer.drawMesh(
            over === undefined ? piece.own : piece.bare,
            body.at,
            0,
            over?.color ?? null,
            moverOf(thing, `person ${piece.zone}`),
          );
        if (piece.zone === body.made.drape?.zone) this.hung(thing, 'piece', draw);
        else draw();
      }
    });
    this.renderer.setSkinPalette(null);
  }

  private skinOf(body: Body): SurfaceMaterial<SurfaceTextureHandle> {
    return body.made.real === null ? this.skinned : (this.close?.skin ?? this.skinned);
  }

  private drawHair(body: Body, thing: Thing): void {
    const real = body.made.real;
    const hair = real?.hair ?? null;
    if (real === null || hair === null || this.close === null) return;
    real.strands ??= {
      ...this.close.hair,
      model: hairModel({ shift: 0.07, ...hairLight(real.hairColor) }),
    };
    /* To the eye the frame is for, and to no mirror. All of it there, what is left of the cards is the brows. */
    const grown = this.isForEye ? this.byHair.of(thing) : 0;
    if (grown > 0) this.byHair.draw(thing);
    const cards = grown < 1 ? hair : this.byHair.browsOf(thing);
    if (cards === null) return;
    this.renderer.setSurfaceReflectivity(0.04);
    this.wearing(real.strands, thing);
    this.renderer.drawMesh(cards, body.at, 0, null, moverOf(thing, 'person hair'));
  }

  private give(one: Made): void {
    if (one.drape !== null) this.drapes?.forget(one.drape);
    this.renderer.disposeMesh(one.mesh);
    if (one.real?.hair != null) this.renderer.disposeMesh(one.real.hair);
    if (one.skin !== null) this.renderer.disposeMesh(one.skin);
    if (one.rest !== null) this.renderer.disposeMesh(one.rest);
    for (const { own, bare: naked } of one.pieces ?? []) {
      this.renderer.disposeMesh(own);
      this.renderer.disposeMesh(naked);
    }
  }

  dispose(): void {
    this.disposed = true;
    this.byHair.dispose();
    this.drapes?.dispose();
    this.maker.dispose();
    for (const one of this.made.values()) this.give(one);
    for (const one of this.close?.textures ?? []) this.renderer.disposeSurfaceTexture(one);
    this.made.clear();
  }
}
