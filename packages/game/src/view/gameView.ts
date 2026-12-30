/**
 * A scene as a picture: everything a running scene has, drawn once a frame in the order that makes it right.
 *
 * The editor draws with this very class, from a scene that is not stepped, so what stands in the viewport while a
 * person works is what a player gets.
 */
import { Birds } from './birds.ts';
import { prepareBurning } from '../runtime/burning.ts';
import { Captures } from './captures.ts';
import { Cloths } from './cloth.ts';
import { Marks } from './marks.ts';
import { Mirrors } from './mirrors.ts';
import type { MirrorCare } from './mirrors.ts';
import { Camera, computeLightMatrix, createDryHulls } from '@driftengine/core';
import type { RendererApi, ShadowCasterSink, ShadowCasters } from '@driftengine/core';
import { activeCamera, cameraTarget } from '../runtime/aim.ts';
import { PATTERNS } from '../project/patternNames.ts';
import type { PatternName } from '../project/patternNames.ts';
import type { GameCode, Stage } from '../code/contract.ts';
import { OwnView } from '../code/host.ts';
import type { CodeReport } from '../code/host.ts';
import type { ProjectData } from '../project/types.ts';
import { cloudsFor, dropsFor, mirrorsFor } from '../quality.ts';
import type { CloudCare, Grade } from '../quality.ts';
import type { ComponentData } from '../project/types.ts';
import type { Fineness } from '../people/real/hair.ts';
import { placeNamed } from '../people/grips.ts';
import type { Cue } from '../runtime/cues.ts';
import { STEP } from '../runtime/play.ts';
import type { Play } from '../runtime/play.ts';
import type { Thing } from '../runtime/thing.ts';
import { seaWind } from '../runtime/sea.ts';
import { Air } from './air.ts';
import { Held, endOfHeld } from './held.ts';
import type { Holder } from './held.ts';
import { Images } from './images.ts';
import { People } from './people.ts';
import type { AssetSource } from './images.ts';
import type { During } from './doing.ts';
import { Fixtures } from './fixtures.ts';
import { Lamps } from './lamps.ts';
import { Lens } from './lens.ts';
import { Looks } from './looks.ts';
import { follow } from './movers.ts';
import { Panorama } from './panorama.ts';
import { Surroundings } from './surroundings.ts';
import { Still, standing } from './still.ts';
import type { Casting } from './still.ts';
import { Models } from './models.ts';
import type { Gathered, ModelMeshes } from '../light/gather.ts';
import { lookOfLamp, lookOfModel, lookOfShape, skySaid } from '../light/looks.ts';
import { Baked } from './baked.ts';
import { Beams } from './beams.ts';
import type { Interface } from '../interface/layer.ts';
import { drawsInterface } from '../project/screenTable.ts';
import { Bounce } from './bounce.ts';
import { Boats } from './boats.ts';
import { Wakes } from './wakes.ts';
import { Cars } from './cars.ts';
import { Nature } from './nature.ts';
import { Underwater } from './underwater.ts';
import { Replay } from './replay.ts';
import { Ropes } from './ropes.ts';
import { Roads } from './roads.ts';
import { Streets } from './streets.ts';
import { Pictures } from './pictures.ts';
import { Shading } from './shading.ts';
import { Shapes } from './shapes.ts';
import { Sparks } from './sparks.ts';
import { Wheels } from './wheels.ts';

/** What a view is given: its renderer, the game, and where its files are. */
export interface ViewOptions {
  /** Whether light bounces from one thing to another. See `quality.ts`. */
  readonly bounced?: boolean;
  /** How much of what is costly there is many of: 0 leaves the grass out, 1 is all of it, and the water marked furthest. */
  readonly detail?: number;
  /** How closely clouds are walked through, or null to paint them on the sky. See `cloudsFor` in `quality.ts`. */
  readonly clouds?: CloudCare | null;
  /** How many of the drops and flakes there are, 1 for all. See `dropsFor` in `quality.ts`. */
  readonly drops?: number;
  /** How many flat things may show the game itself at once. See `mirrorsFor` in `quality.ts`. */
  readonly mirrors?: MirrorCare;
  /** How finely real people are made. See `finenessFor` in `quality.ts`. */
  readonly people?: Fineness;
  readonly report?: (message: string) => void;
  readonly siblings?: (path: string) => readonly string[];
  /** Told of whatever takes a moment to be there, and handed the work itself. */
  readonly during?: During;
}

/** Something drawn over the world and under nothing, such as the editor's handles. */
export type Overlay = (renderer: RendererApi, camera: Camera) => void;

/** How far round the camera the finer of the sun's two maps reaches, in metres, and the steps it grows by. */
const NEAR_SHADOW = 9;

/** The sea's wind for this frame, written in place. */
const sea: [number, number] = [0, 0];

/** What was changed in a scene since its light was baked, by the ids of its things. */
export interface LightAge {
  readonly changed: readonly string[];
  /** Still things that are not in it at all. */
  readonly fresh: readonly string[];
  readonly lamps: readonly string[];
  readonly isSkyOld: boolean;
}

/** What draws a run: the meshes, the lights, the sky and the water, brought up to date once a frame. */
export class GameView {
  readonly camera = new Camera();
  readonly air: Air;
  readonly images: Images;
  readonly people: People;
  readonly models: Models;
  /** The light that was baked for the scene, where it has any. */
  readonly baked: Baked;
  readonly sparks: Sparks;
  private readonly birds: Birds;
  private readonly marks: Marks;
  private readonly captures: Captures;
  private readonly cloths: Cloths;
  /** The game's own shaders: `shading.use` gives them. */
  readonly shading: Shading;
  readonly lens = new Lens();
  /** The game's screens, and its HUD where the engine draws it. Null in a game with neither, which never fetches it. */
  interface: Interface | null = null;
  overlay: Overlay | null = null;
  /** The same, after the frame is done: nothing in the scene can stand in front of it. */
  onTop: Overlay | null = null;
  private own: OwnView | null = null;
  private readonly held = new Held();
  private readonly holder = (thing: Thing, held: Thing): Holder | null => {
    const where = held.text('held', 'at');
    const place = placeNamed(where);
    return (
      (place === null ? null : this.people.holder(thing, place)) ??
      this.models.holder(thing, where, held.text('held', 'joint'))
    );
  };
  private readonly shapes: Shapes;
  private readonly lamps: Lamps;
  private readonly fixtures: Fixtures;
  private readonly nature: Nature;
  private readonly underwater = new Underwater();
  private readonly beams: Beams;
  private readonly ropes: Ropes;
  private readonly cars: Cars;
  private readonly boats: Boats;
  /** What moved through the water this frame, as ripples it draws. */
  private readonly wakes: Wakes;
  /** The hulls the water keeps dry inside this frame. */
  private readonly dry = createDryHulls();
  private readonly roads: Roads;
  private readonly streets: Streets;
  private readonly pictures: Pictures;
  private readonly wheels: Wheels;
  private readonly bodies: readonly [People, Models];
  private readonly lightMatrix = new Float32Array(16);
  private readonly nearMatrix = new Float32Array(16);
  /** How far the near map reaches now. It goes in steps: a map whose texels change size a little every frame crawls. */
  private nearReach = 0;
  private seconds = 0;

  /** How long it has been drawing, the clock the weather keeps: what is heard of a storm keeps it too. */
  get clock(): number {
    return this.seconds;
  }
  private census = -1;
  private last: Play | null = null;
  private readonly looks: Looks;
  private readonly panorama: Panorama;
  private readonly surroundings: Surroundings;
  private readonly bounce: Bounce | null;
  private detail: number;
  private clouds: CloudCare | null;
  private readonly mirrors: Mirrors;

  constructor(
    readonly renderer: RendererApi,
    private readonly source: AssetSource,
    private readonly options: ViewOptions = {},
  ) {
    const report = options.report ?? (() => undefined);
    const during = options.during ?? ((_, work) => work);
    this.detail = options.detail ?? 1;
    this.wakes = new Wakes(this.detail >= 1);
    this.clouds = options.clouds === undefined ? cloudsFor('high') : options.clouds;
    this.mirrors = new Mirrors(renderer, options.mirrors ?? mirrorsFor('high'));
    this.air = new Air(renderer, options.drops);
    this.looks = new Looks(renderer);
    this.panorama = new Panorama(renderer, source, report, during);
    this.surroundings = new Surroundings(renderer, options.bounced === true);
    this.bounce = renderer.quality.indirectLight ? new Bounce(renderer) : null;
    this.images = new Images(renderer, source, report, during);
    this.marks = new Marks(renderer, source);
    this.captures = new Captures(renderer, source, report);
    this.shading = new Shading(renderer, this.images, source, report, during);
    const { images, shading } = this;
    this.baked = new Baked(renderer, source, report, during);
    const { baked } = this;
    this.models = new Models(
      renderer,
      source,
      report,
      options.siblings,
      images,
      during,
      shading,
      baked,
    );
    this.people = new People(renderer, this.models, images, during, shading, options.people ?? 0);
    this.bodies = [this.people, this.models];
    this.shapes = new Shapes(renderer, images, shading, baked);
    this.fixtures = new Fixtures(renderer, source, report);
    this.lamps = new Lamps(renderer, this.fixtures, baked);
    this.nature = new Nature(renderer, this.images);
    this.roads = new Roads(renderer, this.images);
    this.cars = new Cars(renderer);
    this.boats = new Boats(renderer);
    this.beams = new Beams(renderer);
    this.ropes = new Ropes(renderer);
    this.streets = new Streets(renderer, this.images);
    this.pictures = new Pictures(renderer, this.images);
    this.sparks = new Sparks(renderer);
    this.birds = new Birds(renderer);
    this.cloths = new Cloths(renderer);
    this.wheels = new Wheels(renderer);
    this.air.env.lightViewProj = this.lightMatrix;
  }

  /**
   * What a grade says of the view's own work, while it draws: how much of nature and wakes is drawn, the clouds and the
   * mirrors. People's fineness and light that bounces are made once, when the view is, and a new grade reaches them at the
   * next start.
   */
  setGrade(grade: Grade, settings: Readonly<ComponentData> = {}): void {
    this.detail = grade === 'high' || grade === 'extra' ? 1 : grade === 'medium' ? 0.5 : 0;
    this.clouds = cloudsFor(grade, settings);
    this.air.weather.share = dropsFor(grade);
    this.mirrors.setCare(mirrorsFor(grade, settings));
  }

  /** Let a game's own code draw beside everything here, in place of what drew before. Null for none. */
  useCode(
    code: GameCode | null,
    stage: Omit<Stage, 'renderer' | 'view'>,
    report: CodeReport,
  ): void {
    this.own?.call('dispose');
    this.own =
      code?.view === undefined
        ? null
        : new OwnView(code, { ...stage, renderer: this.renderer, view: this }, report);
    this.editing = stage.editing;
  }

  private editing = false;

  private fetching: Promise<void> | null = null;
  private gone = false;

  /** Fetch what draws a game's screens, where it has any. An editor asks again as one is made. */
  prepareInterface(project: ProjectData): Promise<void> {
    if (this.interface !== null || !drawsInterface(project)) return Promise.resolve();
    return (this.fetching ??= import('../interface/layer.ts').then((made) => {
      if (this.gone) return;
      const report = this.options.report ?? (() => undefined);
      this.interface = new made.Interface(this.renderer, this.source, report);
    }));
  }

  /** A file was put over the one of that name: what was made of the old one is made again. */
  renew(path: string): void {
    this.interface?.renew(path);
    this.images.renew(path);
    this.marks.renew(path);
    this.captures.renew(path);
    this.shading.renew(path);
    this.panorama.renew(path);
    this.baked.renew(path);
    this.fixtures.renew(path);
    this.models.forget(path);
  }

  /** Everything a game can show that takes a moment to make, made before it starts: people, and surfaces from numbers. */
  async prepareProject(project: ProjectData): Promise<void> {
    const worn = new Set<string>();
    const look = (one: unknown): void => {
      if (typeof one !== 'object' || one === null) return;
      for (const [key, value] of Object.entries(one)) {
        if (/pattern$/i.test(key) && typeof value === 'string') worn.add(value);
        else look(value);
      }
    };
    for (const one of [...Object.values(project.scenes), ...Object.values(project.prefabs)]) {
      look(one);
      if (Object.values(one.entities).some((thing) => thing.components?.['road'] !== undefined))
        worn.add('asphalt').add('concrete');
      if (Object.values(one.entities).some((thing) => thing.components?.['terrain'] !== undefined))
        worn.add('grass');
      if (
        Object.values(one.entities).some((thing) => thing.components?.['buildings'] !== undefined)
      )
        worn.add('windows').add('concrete');
    }
    await Promise.all([
      prepareBurning(project),
      this.prepareInterface(project),
      this.people.prepare(project),
      ...[...worn]
        .filter((name): name is PatternName => Object.hasOwn(PATTERNS, name))
        .map((name) => this.images.drawn(name)),
    ]);
  }

  /**
   * Everything of the scene that is shown which light is baked for, and what shines on it: for an editor, which bakes it. `modelOf` says what is in a model's file; `bytesOf` of `models` has the file.
   */
  async gatherLight(
    play: Play,
    modelOf: (path: string) => Promise<ModelMeshes>,
  ): Promise<Gathered> {
    const { gatherLight } = await import('../light/gather.ts');
    return gatherLight(
      play,
      {
        env: this.air.env,
        isShaded: (thing) => this.shading.on(thing) !== null,
        placed: (thing) => this.models.standsAt(thing),
        averageOf: (surface) => this.images.averageOf(surface),
        lampOf: (thing) => this.lamps.sourceOf(thing),
        grounds: (one) => this.nature.grounds(one),
        falloff: this.renderer.quality.pointLightFalloff,
      },
      modelOf,
    );
  }

  /**
   * What of the scene is not as it was when its light was baked: things that were changed or moved, lamps, and the sun and the sky. Null where the scene has no baked light.
   */
  lightAge(play: Play): LightAge | null {
    const { baked } = this;
    if (baked.light === null) return null;
    const changed = new Set<string>();
    const fresh: string[] = [];
    const judge = (
      thing: Thing,
      look: string | null,
      at: ArrayLike<number>,
      isShape: boolean,
    ): void => {
      const copies = baked.of(thing.id);
      if (look === null || !thing.shown) return;
      if (copies.length === 0) fresh.push(thing.id);
      else if (
        !(isShape
          ? copies.every((one) => baked.isAsLit(one, look, at))
          : copies.every(({ worn, copy }) => baked.worn[worn]?.piece.looks[copy] === look))
      )
        changed.add(thing.id);
    };
    for (const thing of play.having('shape'))
      if (this.shading.on(thing) === null)
        judge(thing, lookOfShape(play.project, thing), thing.node.worldMatrix, true);
    for (const thing of play.having('model')) {
      const at = this.shading.on(thing) === null ? this.models.standsAt(thing) : null;
      if (at !== null) judge(thing, lookOfModel(thing, at), at, false);
    }
    const lamps = play.having('light').flatMap((thing) => {
      const [was, is] = [baked.light?.lamps[thing.id], thing.shown ? lookOfLamp(thing) : null];
      return (was ?? null) === is ? [] : [thing.id];
    });
    for (const id of Object.keys(baked.light.lamps))
      if (!play.things.some((thing) => thing.id === id)) lamps.push(id);
    const sky = skySaid(
      this.air.env,
      play.world['bakeSun'] !== false,
      play.world['bakeSky'] !== false,
    );
    return { changed: [...changed], fresh, lamps, isSkyOld: sky !== baked.light.sky };
  }

  /** Every model a scene uses, read before it starts: what stands on one has to know how large it is. */
  async prepare(paths: Iterable<string>): Promise<void> {
    await Promise.all([...paths].map((path) => this.models.load(path)));
  }

  /**
   * Draw a frame. `alpha` is how far it is between the last two steps, and `aim` false leaves the camera where the
   * caller put it.
   */
  draw(play: Play, alpha: number, frameDt: number, aim = true): void {
    const { replay } = this;
    if (aim && replay.showing) {
      /* The moment shown has its own step, so there is nothing between two to be at: see `Replay.enter`. */
      replay.during(play, () => this.paint(play, 0, frameDt * replay.pace, true));
      return;
    }
    this.paint(play, alpha, frameDt, aim);
    if (aim) replay.keep(play, alpha, this.camera, this.shot, this.bodies);
  }

  /** The last seconds, kept as they are drawn for a game that asks for them, and shown again when it does. */
  readonly replay = new Replay();
  /** Whether the frame being drawn is a new shot. */
  private shot = false;

  private paint(play: Play, alpha: number, frameDt: number, aim: boolean): void {
    const { renderer, camera, air, replay } = this;
    const again = aim && replay.showing;
    this.seconds += frameDt;
    const { seconds } = this;
    const aspect = renderer.cssHeight > 0 ? renderer.cssWidth / renderer.cssHeight : 1;
    if (aim) {
      camera.near = 0.08;
      camera.far = 4000;
      const { lens } = this;
      const shot = again
        ? replay.aim(play, camera, frameDt, seconds, aspect)
        : lens.aim(play, camera, alpha, frameDt, seconds, aspect);
      this.shot = replay.takeCut() || shot;
      /* Whatever remembers the last frame has to be told that this one is of somewhere else. */
      if (this.shot) {
        renderer.cameraCut();
        air.cut();
      }
    }
    if (this.own !== null) this.ownUpdate(this.own, play, alpha, frameDt, aim);
    camera.updateMatrices(aspect);

    /* Bodies first: what they hold is drawn, shines and smokes where their hands are. */
    this.people.alive.eye = camera.position;
    if (again) {
      this.people.again(play, replay.posed, frameDt, this.shot);
      this.models.again(play, replay.posed);
    } else {
      this.people.update(play, alpha, frameDt);
      this.models.pose(play, alpha, frameDt);
    }
    this.models.chooseRegions(play, camera, renderer.sceneHeight, frameDt);
    /* What is held is where it was drawn, and in a picture it has a place of its own. */
    if (!again) this.held.update(play, this.holder);

    this.baked.want(play.world['bakedLight'] as string | null);
    const pictured = play.world['sky'] === 'picture';
    this.panorama.want(pictured ? (play.world['skyPicture'] as string | null) : null);
    air.update(play, seconds, frameDt, this.panorama.sky);
    air.prepare(play, camera, seconds, frameDt, this.clouds);
    this.lamps.update(play, air.env, camera, seconds, air.night);
    if (this.shot) this.people.byHair.cut();
    this.people.comb(camera, air.env, frameDt, [air.wind.velocityX, air.wind.velocityZ]);
    this.people.hang(play, camera.position, frameDt, [air.wind.velocityX, air.wind.velocityZ]);
    this.sparks.update(play, frameDt, air.wind.velocityX, air.wind.velocityZ, camera.position);
    this.cloths.update(play, frameDt, air.wind.velocityX, air.wind.velocityZ, seconds);
    this.shading.update(play, camera, air.env, seconds, renderer.cssWidth, renderer.cssHeight);
    this.shapes.update(play, alpha);
    this.models.update(play, alpha);
    this.wheels.update(play, alpha);
    this.cars.update(play, alpha);
    this.boats.update(play, alpha);
    if (play !== this.last || play.census !== this.census) {
      this.last = play;
      this.census = play.census;
      this.nature.sweep(play);
      this.roads.sweep(play);
      this.streets.sweep(play);
    }
    this.shapes.night = this.models.night = this.people.night = air.night;
    this.looks.tell(play, camera, air.halo, seconds, frameDt, aim);
    this.interface?.update(play, camera, alpha, this.interfaceDt ?? frameDt);

    this.playing = play;
    this.castSun(play, this.casters);
    air.weather.shelter(this.standing);
    const { pointShadows, reflectionProbeSize } = renderer.quality;
    /* Only what is kept from frame to frame has to know that the world it was made of is another. */
    const renewed =
      (pointShadows || reflectionProbeSize > 0) && this.still.changed(play, this.models.arrived);
    if (pointShadows) this.lamps.cast(frameDt, this.standing, this.roaming, renewed);
    this.surroundings.update(
      play,
      this.panorama.sky,
      renewed,
      air.settled(play) && this.images.settled,
      frameDt,
      air.horizon,
      this.stands,
      this.drawStill,
    );

    const { env } = air;
    seaWind(play.world, sea);
    this.underwater.tell(play, camera.position, env, (play.tick - 1 + alpha) * STEP, sea);
    renderer.beginFrame(air.horizon);
    this.alpha = alpha;
    this.marks.lay(play, camera);
    const level = this.nature.mirror(play);
    if (level !== null && (camera.position[1] as number) > level) {
      const mirrored = renderer.beginPlanarReflection(camera, level, air.horizon);
      if (mirrored !== null) {
        this.world(mirrored, 'all');
        renderer.endPlanarReflection();
      }
    }
    if (this.mirrors.any) {
      this.shapes.askMirrors(this.mirrors, camera);
      this.mirrors.draw(camera, air.horizon, this.drawAll);
    }
    this.bounce?.declare(play, camera.position, alpha);
    follow(renderer.quality.temporalAa || renderer.quality.reconstruction > 0);
    this.world(camera, 'all');
    follow(false);
    this.marks.draw(play);
    this.captures.draw(play, camera, renderer.sceneWidth, renderer.sceneHeight);
    /* A sky of the game's own is the whole of it, clouds and all. */
    if (!this.shading.hasSky) air.drawClouds();
    /*
     * The sea from the run's clock and its wind with no gust in it, which is what a boat rides (`boats.ts`): drawn between
     * the last two steps, as everything on it is.
     */
    seaWind(play.world, sea);
    this.boats.dry(play, camera.position[0] ?? 0, camera.position[2] ?? 0, this.dry);
    this.wakes.update(play, camera, frameDt);
    this.nature.drawWater(
      play,
      camera,
      env,
      (play.tick - 1 + alpha) * STEP,
      sea[0],
      sea[1],
      this.dry,
      this.wakes.field.calm ? undefined : this.wakes.field,
    );
    renderer.bindMeshPass(camera, env);
    this.shapes.drawBlended();
    this.models.draw(play, true);
    this.ropes.draw(play, camera, env, alpha);
    this.beams.draw(play, camera, env, alpha, air.brightness);
    this.sparks.draw(camera, env, seconds);
    this.own?.call('blended', camera);
    this.interface?.drawWorld(camera, air.brightness);
    air.drawWeather(camera);
    if (this.shading.covers) this.interface?.drawUnder(air.brightness);
    this.shading.drawPictures();
    this.overlay?.(renderer, camera);
    renderer.endFrame();
    this.interface?.drawOver();
    this.own?.call('over', camera);
    this.onTop?.(renderer, camera);
  }

  /** A burst, where it is seen to come from: out of what is in somebody's hand, and not out of the middle of them. */
  burst(play: Play | null, cue: Extract<Cue, { kind: 'burst' }>): void {
    const thing = cue.hand === undefined ? undefined : play?.find(cue.hand);
    const at = (thing === undefined ? null : endOfHeld(thing)) ?? cue.at;
    this.sparks.burst(cue.look, at, cue.amount, cue.color, cue.way);
  }

  /** The code may take the camera in a game, and never out of the hands of somebody who edits one. */
  private ownUpdate(own: OwnView, play: Play, alpha: number, dt: number, aim: boolean): void {
    const { camera, kept } = this;
    for (let i = 0; i < 3; i += 1) kept.position[i] = camera.position[i] as number;
    [kept.yaw, kept.pitch, kept.roll] = [camera.yaw, camera.pitch, camera.roll];
    [kept.fovYDeg, kept.near, kept.far] = [camera.fovYDeg, camera.near, camera.far];
    own.call('update', play, alpha, dt);
    if (aim && !this.editing) return;
    for (let i = 0; i < 3; i += 1) camera.position[i] = kept.position[i] as number;
    [camera.yaw, camera.pitch, camera.roll] = [kept.yaw, kept.pitch, kept.roll];
    [camera.fovYDeg, camera.near, camera.far] = [kept.fovYDeg, kept.near, kept.far];
  }

  private readonly kept = {
    position: new Float32Array(3),
    yaw: 0,
    pitch: 0,
    roll: 0,
    fovYDeg: 60,
    near: 0.1,
    far: 1000,
  };

  /** Seconds for what is on the screen where they are not the world's: a menu moves while the game it holds does not. */
  interfaceDt: number | null = null;

  private alpha = 1;

  /** Everything that cannot be seen through, and the sky behind it, for an eye: the camera, its mirror, or a photograph. */
  private world(eye: Camera, casting: Casting): void {
    const { renderer, air, playing: play, seconds } = this;
    const { env } = air;
    renderer.bindMeshPass(eye, env);
    this.people.isForEye = eye === this.camera;
    this.shapes.draw(casting);
    if (casting === 'all') {
      this.models.draw(play, false);
      this.people.draw(play);
      this.wheels.draw();
      this.cars.draw();
      this.boats.draw();
    } else this.models.draw(play, false, casting);
    this.roads.draw(play);
    this.streets.draw(play, air.night);
    const { velocityX, velocityZ } = air.wind;
    this.nature.draw(play, eye, env, seconds, velocityX, velocityZ, this.detail);
    renderer.bindMeshPass(eye, env);
    if (casting === 'all') {
      this.pictures.draw(play, eye, this.alpha, seconds);
      this.birds.draw(play, eye, seconds, velocityX, velocityZ);
      this.cloths.draw();
      if (this.own?.has('draw') === true) {
        renderer.bindMeshPass(eye, env);
        this.own.call('draw', eye);
      }
    }
    if (this.shading.drawSky(eye)) return;
    if (this.panorama.sky === null) air.drawSky(eye);
    else this.panorama.draw(eye, Number(play.world['skyStrength']));
  }

  private readonly stands = (): readonly Thing[] => standing(this.playing);
  private readonly drawStill = (eye: Camera): void => this.world(eye, 'still');
  private readonly drawAll = (eye: Camera): void => this.world(eye, 'all');
  private readonly still = new Still();
  private playing!: Play;

  private cast(sink: ShadowCasterSink, casting: Casting): void {
    const play = this.playing;
    this.shapes.cast(sink, casting);
    this.models.cast(play, sink, casting);
    if (casting !== 'still') {
      this.people.cast(sink);
      this.cloths.cast(sink);
      this.wheels.cast(sink);
      this.cars.cast(sink);
      this.boats.cast(sink);
      this.own?.call('cast', sink);
    }
    if (casting === 'roaming') return;
    this.nature.cast(play, sink, this.detail);
    this.roads.cast(play, sink);
    this.streets.cast(play, sink);
  }

  private readonly casters: ShadowCasters = (sink) => this.cast(sink, 'all');
  private readonly standing: ShadowCasters = (sink) => this.cast(sink, 'still');
  private readonly roaming: ShadowCasters = (sink) => this.cast(sink, 'roaming');

  /** The sun's map, around what the camera looks at: the nearer half of the distance shadows are asked to reach. */
  private castSun(play: Play, casters: ShadowCasters): void {
    const { renderer, camera, air } = this;
    if (renderer.shadowMapSize <= 0) return;
    const reach = Number(play.world['shadows']);
    const still = activeCamera(play)?.text('camera', 'kind') === 'top';
    const ahead = still ? 0 : reach * 0.6;
    const flat = Math.cos(camera.pitch);
    const x = (camera.position[0] as number) + Math.sin(camera.yaw) * flat * ahead;
    const y = (camera.position[1] as number) + Math.sin(camera.pitch) * ahead;
    const z = (camera.position[2] as number) - Math.cos(camera.yaw) * flat * ahead;
    air.env.shadowDepthSpan = computeLightMatrix(
      air.env.directionalDir,
      x,
      y,
      z,
      reach,
      renderer.shadowMapSize,
      this.lightMatrix,
    );
    renderer.beginShadowPass(this.lightMatrix, 'static');
    renderer.drawShadowCasters(casters);
    renderer.endShadowPass();
    this.castNear(play, casters, reach);
  }

  /**
   * The same sun over what is near, as finely as a second map of the same size makes it: centimetres where the first has
   * ten of them, which is the difference between a shadow and the shadow of fingers. Where this device has no room to read
   * two places the first one is all there is.
   */
  private castNear(play: Play, casters: ShadowCasters, reach: number): void {
    const { renderer, camera, air } = this;
    /* A map this small is what a phone gets, and it has no time to draw everybody twice. */
    if (!renderer.movingSunMatrix || renderer.shadowMapSize < 1500) return;
    const looked = activeCamera(play);
    const target = looked === undefined ? undefined : cameraTarget(play, looked);
    /* Round whoever is looked at, where somebody is and is near enough to be looked at closely. Otherwise before the eye. */
    const [ex, ey, ez] = [0, 1, 2].map((i) => camera.position[i] as number) as [
      number,
      number,
      number,
    ];
    const m = target?.drawn;
    const far =
      m === undefined
        ? NEAR_SHADOW
        : Math.hypot((m[12] as number) - ex, (m[13] as number) - ey, (m[14] as number) - ez);
    const wants = NEAR_SHADOW * Math.max(1, Math.ceil(Math.min(far, 27) / NEAR_SHADOW));
    if (wants > this.nearReach || wants < this.nearReach - NEAR_SHADOW) this.nearReach = wants;
    const wide = this.nearReach;
    if (wide > reach * 0.6) return;
    const flat = Math.cos(camera.pitch);
    const ahead = Math.min(far, wide * 0.6);
    computeLightMatrix(
      air.env.directionalDir,
      ex + Math.sin(camera.yaw) * flat * ahead,
      ey + Math.sin(camera.pitch) * ahead,
      ez - Math.cos(camera.yaw) * flat * ahead,
      wide,
      renderer.shadowMapSize,
      this.nearMatrix,
      /* As far towards the sun as the first one: what casts here may stand a long way off. */
      reach * 3,
    );
    renderer.beginShadowPass(this.nearMatrix, 'near');
    renderer.drawShadowCasters(casters);
    renderer.endShadowPass();
  }

  /** A place in the world on the page, in CSS pixels, or null behind the camera. */
  project(x: number, y: number, z: number): readonly [number, number] | null {
    const out = [0, 0];
    return this.camera.project(out, x, y, z, this.renderer.cssWidth, this.renderer.cssHeight)
      ? [out[0] as number, out[1] as number]
      : null;
  }

  dispose(): void {
    this.own?.call('dispose');
    this.own = null;
    this.gone = true;
    this.interface?.dispose();
    this.interface = null;
    this.panorama.dispose();
    this.shapes.dispose();
    this.mirrors.dispose();
    this.shading.dispose();
    this.models.dispose();
    this.baked.dispose();
    this.birds.dispose();
    this.captures.dispose();
    this.marks.dispose();
    this.cloths.dispose();
    this.people.dispose();
    this.images.dispose();
    this.nature.dispose();
    this.roads.dispose();
    this.cars.dispose();
    this.boats.dispose();
    this.beams.dispose();
    this.ropes.dispose();
    this.streets.dispose();
    this.pictures.dispose();
    this.sparks.dispose();
    this.wheels.dispose();
    this.air.dispose();
  }
}
