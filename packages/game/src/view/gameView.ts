/**
 * A scene as a picture: everything a running scene has, drawn once a frame in the order that makes it right.
 *
 * The editor draws with this very class, from a scene that is not stepped, so what stands in the viewport while a
 * person works is what a player gets.
 */
import { Camera, computeLightMatrix } from '@driftengine/core';
import type { RendererApi, ShadowCasterSink, ShadowCasters } from '@driftengine/core';
import { activeCamera } from '../runtime/aim.ts';
import { PATTERNS } from '../project/patternNames.ts';
import type { PatternName } from '../project/patternNames.ts';
import type { ProjectData } from '../project/types.ts';
import { placeNamed } from '../people/grips.ts';
import type { Play } from '../runtime/play.ts';
import type { Thing } from '../runtime/thing.ts';
import { Air } from './air.ts';
import { Held } from './held.ts';
import type { Holder } from './held.ts';
import { Images } from './images.ts';
import { People } from './people.ts';
import type { AssetSource } from './images.ts';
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
import { Beams } from './beams.ts';
import { Bounce } from './bounce.ts';
import { Cars } from './cars.ts';
import { Nature } from './nature.ts';
import { Roads } from './roads.ts';
import { Streets } from './streets.ts';
import { Pictures } from './pictures.ts';
import { Shapes } from './shapes.ts';
import { Sparks } from './sparks.ts';
import { Wheels } from './wheels.ts';

/** What a view is given: its renderer, the game, and where its files are. */
export interface ViewOptions {
  /** Whether light bounces from one thing to another. See `quality.ts`. */
  readonly bounced?: boolean;
  /** How much of what is costly to draw: 0 leaves clouds out and thins the grass, 1 is everything. */
  readonly detail?: number;
  readonly report?: (message: string) => void;
  readonly siblings?: (path: string) => readonly string[];
}

/** Something drawn over the world and under nothing, such as the editor's handles. */
export type Overlay = (renderer: RendererApi, camera: Camera) => void;

/** What draws a run: the meshes, the lights, the sky and the water, brought up to date once a frame. */
export class GameView {
  readonly camera = new Camera();
  readonly air: Air;
  readonly images: Images;
  readonly people: People;
  readonly models: Models;
  readonly sparks: Sparks;
  readonly lens = new Lens();
  overlay: Overlay | null = null;
  /** The same, after the frame is done: nothing in the scene can stand in front of it. */
  onTop: Overlay | null = null;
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
  private readonly beams: Beams;
  private readonly cars: Cars;
  private readonly roads: Roads;
  private readonly streets: Streets;
  private readonly pictures: Pictures;
  private readonly wheels: Wheels;
  private readonly lightMatrix = new Float32Array(16);
  private seconds = 0;
  private census = -1;
  private last: Play | null = null;
  private readonly looks: Looks;
  private readonly panorama: Panorama;
  private readonly surroundings: Surroundings;
  private readonly bounce: Bounce | null;
  private readonly detail: number;

  constructor(
    readonly renderer: RendererApi,
    source: AssetSource,
    options: ViewOptions = {},
  ) {
    const report = options.report ?? (() => undefined);
    this.detail = options.detail ?? 1;
    this.air = new Air(renderer);
    this.looks = new Looks(renderer);
    this.panorama = new Panorama(renderer, source, report);
    this.surroundings = new Surroundings(renderer, options.bounced === true);
    this.bounce = renderer.quality.indirectLight ? new Bounce(renderer) : null;
    this.images = new Images(renderer, source, report);
    this.models = new Models(renderer, source, report, options.siblings);
    this.people = new People(renderer, this.models);
    this.shapes = new Shapes(renderer, this.images);
    this.fixtures = new Fixtures(renderer, source, report);
    this.lamps = new Lamps(renderer, this.fixtures);
    this.nature = new Nature(renderer, this.images);
    this.roads = new Roads(renderer, this.images);
    this.cars = new Cars(renderer);
    this.beams = new Beams(renderer);
    this.streets = new Streets(renderer, this.images);
    this.pictures = new Pictures(renderer, this.images);
    this.sparks = new Sparks(renderer);
    this.wheels = new Wheels(renderer);
    this.air.env.lightViewProj = this.lightMatrix;
  }

  /** A file was put over the one of that name: what was made of the old one is made again. */
  renew(path: string): void {
    this.images.renew(path);
    this.panorama.renew(path);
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
      this.people.prepare(project),
      ...[...worn]
        .filter((name): name is PatternName => Object.hasOwn(PATTERNS, name))
        .map((name) => this.images.drawn(name)),
    ]);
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
    const { renderer, camera, air } = this;
    this.seconds += frameDt;
    const { seconds } = this;
    const aspect = renderer.cssHeight > 0 ? renderer.cssWidth / renderer.cssHeight : 1;
    if (aim) {
      camera.near = 0.08;
      camera.far = 4000;
      /* Whatever remembers the last frame has to be told that this one is of somewhere else. */
      if (this.lens.aim(play, camera, alpha, frameDt, seconds, aspect)) {
        renderer.cameraCut();
        air.cut();
      }
    }
    camera.updateMatrices(aspect);

    /* Bodies first: what they hold is drawn, shines and smokes where their hands are. */
    this.people.update(play, alpha, frameDt);
    this.models.pose(play, alpha, frameDt);
    this.held.update(play, this.holder);

    const pictured = play.world['sky'] === 'picture';
    this.panorama.want(pictured ? (play.world['skyPicture'] as string | null) : null);
    air.update(play, seconds, frameDt, this.panorama.sky);
    air.prepare(play, camera, seconds, frameDt, this.detail);
    this.lamps.update(play, air.env, camera, seconds, air.night);
    this.sparks.update(play, frameDt, air.wind.velocityX, air.wind.velocityZ);
    this.shapes.update(play, alpha);
    this.models.update(play, alpha);
    this.wheels.update(play, alpha);
    this.cars.update(play, alpha);
    if (play !== this.last || play.census !== this.census) {
      this.last = play;
      this.census = play.census;
      this.nature.sweep(play);
      this.roads.sweep(play);
      this.streets.sweep(play);
    }
    this.shapes.night = air.night;
    this.looks.tell(play, camera, air.halo, seconds, frameDt, aim);

    this.playing = play;
    this.castSun(play, this.casters);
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
    renderer.beginFrame(air.horizon);
    const [windX, windZ] = [air.wind.velocityX, air.wind.velocityZ];
    this.alpha = alpha;
    const level = this.nature.mirror(play);
    if (level !== null && (camera.position[1] as number) > level) {
      const mirrored = renderer.beginPlanarReflection(camera, level, air.horizon);
      if (mirrored !== null) {
        this.world(mirrored, 'all');
        renderer.endPlanarReflection();
      }
    }
    this.bounce?.declare(play, camera.position, alpha);
    follow(renderer.quality.temporalAa || renderer.quality.reconstruction > 0);
    this.world(camera, 'all');
    follow(false);
    air.drawClouds();
    this.nature.drawWater(play, camera, env, seconds, windX, windZ);
    renderer.bindMeshPass(camera, env);
    this.shapes.drawBlended();
    this.models.draw(play, true);
    this.beams.draw(play, camera, env, alpha, air.brightness);
    this.sparks.draw(camera, env, seconds);
    air.drawWeather(camera);
    this.overlay?.(renderer, camera);
    renderer.endFrame();
    this.onTop?.(renderer, camera);
  }

  private alpha = 1;

  /** Everything that cannot be seen through, and the sky behind it, for an eye: the camera, its mirror, or a photograph. */
  private world(eye: Camera, casting: Casting): void {
    const { renderer, air, playing: play, seconds } = this;
    const { env } = air;
    renderer.bindMeshPass(eye, env);
    this.shapes.draw(casting);
    if (casting === 'all') {
      this.models.draw(play, false);
      this.people.draw();
      this.wheels.draw();
      this.cars.draw();
    } else this.models.draw(play, false, casting);
    this.roads.draw(play);
    this.streets.draw(play, air.night);
    const { velocityX, velocityZ } = air.wind;
    this.nature.draw(play, eye, env, seconds, velocityX, velocityZ, this.detail);
    renderer.bindMeshPass(eye, env);
    if (casting === 'all') this.pictures.draw(play, eye, this.alpha, seconds);
    if (this.panorama.sky === null) air.drawSky(eye);
    else this.panorama.draw(eye, Number(play.world['skyStrength']));
  }

  private readonly stands = (): readonly Thing[] => standing(this.playing);
  private readonly drawStill = (eye: Camera): void => this.world(eye, 'still');
  private readonly still = new Still();
  private playing!: Play;

  private cast(sink: ShadowCasterSink, casting: Casting): void {
    const play = this.playing;
    this.shapes.cast(sink, casting);
    this.models.cast(play, sink, casting);
    if (casting !== 'still') {
      this.people.cast(sink);
      this.wheels.cast(sink);
      this.cars.cast(sink);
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
  }

  /** A place in the world on the page, in CSS pixels, or null behind the camera. */
  project(x: number, y: number, z: number): readonly [number, number] | null {
    const out = [0, 0];
    return this.camera.project(out, x, y, z, this.renderer.cssWidth, this.renderer.cssHeight)
      ? [out[0] as number, out[1] as number]
      : null;
  }

  dispose(): void {
    this.panorama.dispose();
    this.shapes.dispose();
    this.models.dispose();
    this.people.dispose();
    this.images.dispose();
    this.nature.dispose();
    this.roads.dispose();
    this.cars.dispose();
    this.beams.dispose();
    this.streets.dispose();
    this.pictures.dispose();
    this.sparks.dispose();
    this.wheels.dispose();
    this.air.dispose();
  }
}
