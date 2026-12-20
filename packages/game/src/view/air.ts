/**
 * The sky, the sun, the haze and the weather of a scene, as the engine wants them told.
 *
 * A real sky is worked out from the hour: the table of what air does to light is made once, in a worker, and until it
 * arrives the scene is lit by the same plain colours a scene without one uses, so nothing waits for it.
 */
import {
  BoltPool,
  Clouds,
  RainField,
  advanceWindField,
  bloomThresholdFor,
  celestialStateAt,
  createCelestialState,
  createEnvironment,
  createSkylight,
  createWindField,
  easeExposure,
  moonIllumination,
  resolveSkylight,
} from '@driftengine/core';
import type {
  BoltHandle,
  Camera,
  Environment,
  LineHandle,
  RendererApi,
  SkyAir,
  SkyColors,
  Vec3,
  WindProfile,
} from '@driftengine/core';
import { airTableInWorker, cloudNoiseInWorker } from '@driftengine/core/skyWorkers';
import { RADIANS, linearColor } from '../runtime/math.ts';
import { WIND_BEARING, windSpeed } from '../runtime/sea.ts';
import type { CloudCare } from '../quality.ts';
import type { Play } from '../runtime/play.ts';
import { lastStrike, strikePlace } from './lightning.ts';
import type { ReadSky } from './panorama.ts';

/** Midsummer at forty-five degrees north: a high sun, a long evening and a night that is a night. */
const DAY = Date.UTC(2026, 5, 21);
const SITE = { latitudeDeg: 45, longitudeDeg: 0, utcOffsetHours: 0 };
/**
 * How much stronger the sun and the shade are than the sky they come from. By the book the sky outshines the ground it
 * lights, and a picture exposed for that sky has a dark world under it: here the ground is what is looked at.
 */
const SUN = 1.5;
/** Over this much of white a thing has a halo. */
const HALO = 1.1;
const SHADE = 1.9;
const MOON: Vec3 = [0.3, 0.32, 0.36];
/**
 * The least a night gives, over the moon and the stars it really has: a moonless night is black, and a game at night
 * is still looked at. What it gives up is a night dark enough to hide in, which a scene gets from its exposure.
 */
const NIGHT_LIGHT: Vec3 = [0.026, 0.036, 0.062];
const NIGHT_SHADE: Vec3 = [0.01, 0.015, 0.028];
/** Where that light comes from while the moon is under the ground. */
const NIGHT_FROM: Vec3 = [0.38, 0.78, 0.5];
const IDENTITY = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);

let table: Promise<SkyAir['table']> | null = null;

export class Air {
  readonly env: Environment;
  readonly sky: SkyColors;
  /** From 0 by day to 1 at night, for lamps that wait for the dark. */
  night = 0;
  readonly wind = createWindField();
  private readonly profile: WindProfile = {
    /* The sea is built by this bearing too, with no wander in it: `boats.ts`. */
    directionX: WIND_BEARING[0],
    directionZ: WIND_BEARING[1],
    baseSpeed: 2,
    gustSpeed: 1,
    directionWander: 0.3,
    cycleSeconds: 24,
    phase: 0,
  };
  private readonly celestial = createCelestialState();
  private readonly light = createSkylight();
  private air: SkyAir | null = null;
  private readonly moonlight: Vec3 = [0, 0, 0];
  private readonly under: Vec3 = [0, 0, 0];
  private exposure = 1;
  private clouds: Clouds | null = null;
  private cover = -1;
  private rain: RainField | null = null;
  private drops: LineHandle | null = null;
  private falling = '';
  private readonly tint: [number, number, number] = [1, 1, 1];
  /** A storm's arcs, made the first time one strikes, and the last strike drawn. */
  private bolts: BoltPool | null = null;
  private boltBatch: BoltHandle | null = null;
  private struck = -1;
  /** How much of a strike's light is still on everything, 1 as it strikes. */
  private flash = 0;
  private seconds = 0;

  constructor(private readonly renderer: RendererApi) {
    this.env = createEnvironment({
      fogHeightFalloff: 0.02,
      ambientGround: [0.1, 0.1, 0.1],
      nightFactor: 1,
      emissiveGain: 1,
      shadowStrength: 0.9,
    });
    this.sky = {
      top: [0.2, 0.4, 0.8],
      horizon: [0.6, 0.75, 0.9],
      deep: [0.3, 0.33, 0.36],
      sunDir: [0, 1, 0],
      sunColor: [1.8, 1.6, 1.3],
      sunAngularRadius: 0.012,
      moonDir: [0, -1, 0],
      moonColor: [0.9, 0.92, 1],
      moonAngularRadius: 0.018,
      moonPhase: 0.4,
      nightFactor: 0,
      cloudOffsetX: 0,
      cloudOffsetZ: 0,
      clouds: 0,
    };
    table ??= airTableInWorker({ altitude: 120 });
    void table.then((made) => {
      this.air = {
        table: made,
        sunlight: [4, 4, 4],
        moonlight: this.moonlight,
        starlight: [0.007, 0.009, 0.016],
      };
    });
  }

  /** How much the picture is brightened before it is shown, for what is drawn over it and wants its own colour. */
  get brightness(): number {
    return this.exposure;
  }

  /**
   * How bright a thing has to be to have a halo: brighter than white would be in this light, so paint and clouds have none
   * however low the sun. What glows a little has one at night and none at noon, as a lamp does. Raising it by day until it
   * had was tried, and gold went white long before it shone.
   */
  get halo(): number {
    return bloomThresholdFor(this.env, HALO);
  }

  /** Whether the next frame is the first of a shot: an eye that has been there is used to its light already. */
  private fresh = true;

  /** The next frame is of somewhere else, or of the first moment of a game. */
  cut(): void {
    this.fresh = true;
  }

  private settle(to: number, dt: number): void {
    this.exposure = this.fresh ? to : easeExposure(this.exposure, to, dt, 1.2);
    this.fresh = false;
  }

  /** Whether the sky that is drawn is the one that was asked for, and not what stands in until that is worked out. */
  settled(play: Play): boolean {
    return play.world['sky'] !== 'day' || this.air !== null;
  }

  /** The colour behind everything, for the clear and the edge of the world. */
  get horizon(): Vec3 {
    return this.sky.horizon;
  }

  update(play: Play, seconds: number, frameDt: number, panorama: ReadSky | null = null): void {
    const w = play.world;
    const { env } = this;
    const weather = String(w['weather']);
    const wet = weather === 'rain' ? 0.7 : weather === 'storm' ? 1 : 0;
    const gloom = weather === 'storm' ? 0.75 : weather === 'clear' ? 0 : 0.45;
    const gust = windSpeed(w);
    this.profile.baseSpeed = gust;
    this.profile.gustSpeed = gust * 0.45;
    advanceWindField(this.wind, this.profile, seconds, frameDt, 1);
    this.sky.cloudOffsetX = this.wind.driftX;
    this.sky.cloudOffsetZ = this.wind.driftZ;
    env.wetness = wet;
    env.surfaceTime = seconds;

    const strength = Number(w['sun']) * (1 - gloom * 0.8);
    const ambient = Number(w['ambient']) * (1 - gloom * 0.35);
    if (w['sky'] === 'day' && this.air !== null)
      this.fromAir(
        this.air,
        Number(w['hour']),
        Number(w['north']),
        strength,
        ambient,
        gloom,
        frameDt,
      );
    else if (w['sky'] === 'day')
      this.plain(
        linearColor('#5b8fd9'),
        linearColor('#c5d8ee'),
        [0.4, 0.8, 0.45],
        '#fff1dc',
        strength,
        ambient,
      );
    else if (w['sky'] === 'picture' && panorama !== null) {
      const bright = Number(w['skyStrength']);
      this.plain(
        panorama.above.map((one) => one * bright) as Vec3,
        panorama.horizon.map((one) => one * bright) as Vec3,
        w['skySun'] === true ? panorama.sun : (w['sunAt'] as unknown as Vec3),
        String(w['sunColor']),
        strength,
        ambient,
      );
    } else
      this.plain(
        linearColor(String(w['top'])),
        linearColor(String(w['horizon'])),
        w['sunAt'] as unknown as Vec3,
        String(w['sunColor']),
        strength,
        ambient,
      );

    /* A strike lights everything at once, bluish, and is gone in a few tenths of a second. */
    this.flash *= Math.exp(-frameDt * 6);
    if (this.flash > 0.004)
      for (let c = 0; c < 3; c += 1) {
        env.ambient[c] = (env.ambient[c] as number) + this.flash * (c === 2 ? 1.6 : 1.3);
        (env.ambientGround as Vec3)[c] =
          ((env.ambientGround as Vec3)[c] as number) + this.flash * 0.8;
      }
    this.seconds = seconds;

    /* Haze is a person's 0 to 1. Squared, so the low half of the dial is where most scenes live. */
    const haze = Number(w['fog']);
    env.fogDensity = haze * haze * 0.05 + gloom * 0.004;
    /* As far as the picture is measured and brought to its middle by itself, the sky's own brightness is not made up for. */
    const left = 1 - Number(w['adapt']);
    /* And the sky with it: a strike is seen in the whole of the picture, not only on what it lights. */
    this.renderer.setOutputExposure(
      this.exposure ** left * Number(w['exposure']) * (1 + this.flash * 0.7),
    );
  }

  private fromAir(
    air: SkyAir,
    hour: number,
    north: number,
    strength: number,
    ambient: number,
    gloom: number,
    dt: number,
  ): void {
    const { env, sky, celestial, light } = this;
    celestialStateAt(DAY + hour * 3_600_000, -Math.PI / 2 + north * RADIANS, celestial, SITE);
    const full = moonIllumination(celestial.moonPhase);
    for (let c = 0; c < 3; c += 1) this.moonlight[c] = (MOON[c] as number) * full;
    resolveSkylight(air, celestial.sunDir, celestial.moonDir, light);
    const bySun = light.sunColor[1] >= light.moonColor[1];
    const night = celestial.nightFactor;
    const moonless = !bySun && celestial.moonDir[1] < 0.15;
    env.directionalDir = bySun ? celestial.sunDir : moonless ? NIGHT_FROM : celestial.moonDir;
    for (let c = 0; c < 3; c += 1) {
      const sent = (bySun ? light.sunColor[c] : moonless ? 0 : light.moonColor[c]) as number;
      env.directionalColor[c] =
        (bySun ? sent * SUN : Math.max(sent, (NIGHT_LIGHT[c] as number) * night)) * strength;
      const least = (NIGHT_SHADE[c] as number) * night;
      env.ambient[c] = ((light.ambient[c] as number) * SHADE + least) * ambient;
      (env.ambientGround as Vec3)[c] =
        ((light.ambientGround[c] as number) * SHADE + least * 0.6) * ambient;
      env.fogColor[c] = (light.fogColor[c] as number) * (1 - gloom * 0.35);
    }
    env.fogSunGlow = { color: light.fogGlow, exponent: 8, direction: celestial.sunDir };
    sky.air = air;
    sky.top = light.skyTop;
    sky.horizon = light.skyHorizon;
    /* What is under the horizon where no ground is: haze, so a scene that floats or ends is over mist and not mud. */
    for (let c = 0; c < 3; c += 1) this.under[c] = (light.skyHorizon[c] as number) * 0.8;
    sky.deep = this.under;
    sky.sunDir = celestial.sunDir;
    sky.moonDir = celestial.moonDir;
    sky.moonPhase = celestial.moonPhase;
    /* Brighter than an eye would settle: a game is looked into by day and has to be readable at night. */
    const bright = Math.max(light.level, 1e-4) / 1.4;
    const settled = Math.min(0.86 / bright ** (bright > 1 ? 0.95 : 0.7), 5.5);
    this.settle(settled, dt);
    sky.nightFactor = celestial.nightFactor / Math.max(this.exposure, 1);
    this.night = celestial.nightFactor;
  }

  private plain(
    top: Vec3,
    horizon: Vec3,
    sunAt: Readonly<Vec3>,
    sunColor: string,
    strength: number,
    ambient: number,
  ): void {
    const { env, sky } = this;
    const length = Math.sqrt(sunAt[0] ** 2 + sunAt[1] ** 2 + sunAt[2] ** 2) || 1;
    env.directionalDir = [sunAt[0] / length, sunAt[1] / length, sunAt[2] / length];
    sky.air = null;
    sky.top = top;
    sky.horizon = horizon;
    sky.deep = [sky.horizon[0] * 0.8, sky.horizon[1] * 0.8, sky.horizon[2] * 0.8];
    sky.sunDir = env.directionalDir;
    sky.nightFactor = 0;
    linearColor(sunColor, this.tint);
    const level = Math.max(
      0.06,
      (sky.top[0] + sky.top[1] + sky.top[2] + sky.horizon[0] + sky.horizon[1] + sky.horizon[2]) / 6,
    );
    for (let c = 0; c < 3; c += 1) {
      env.directionalColor[c] = (this.tint[c] as number) * 2 * strength;
      env.ambient[c] =
        (((sky.top[c] as number) + (sky.horizon[c] as number)) * 0.42 + 0.02) * ambient;
      (env.ambientGround as Vec3)[c] = ((sky.horizon[c] as number) * 0.22 + 0.01) * ambient;
      env.fogColor[c] = sky.horizon[c] as number;
    }
    env.fogSunGlow = undefined;
    this.exposure = 1;
    this.night = Math.max(0, 1 - level * 5);
  }

  /** Clouds and whatever falls, which need the camera as this frame draws it. `care` is the same for as long as this lives. */
  prepare(
    play: Play,
    camera: Camera,
    seconds: number,
    frameDt: number,
    care: CloudCare | null,
  ): void {
    const w = play.world;
    const weather = String(w['weather']);
    const asked =
      w['sky'] === 'day' && this.air !== null
        ? Math.max(Number(w['clouds']), weather === 'clear' ? 0 : weather === 'storm' ? 0.95 : 0.8)
        : 0;
    if (care !== null && asked > 0.01) {
      /*
       * They are seen and do not shade the world: half the sky covered is half the ground dark, and a scene somebody lit
       * for noon went to dusk whenever one passed. Weather darkens the light itself instead, all of it and at once.
       */
      this.clouds ??= new Clouds(this.renderer, {
        noise: cloudNoiseInWorker(),
        shadows: false,
        ...care,
      });
      if (Math.abs(asked - this.cover) > 0.02) {
        this.cover = asked;
        this.clouds.set(
          asked > 0.75
            ? { layers: [{ base: 700, top: 1900, cover: asked, kind: 'sheet' }] }
            : { layers: [{ base: 1100, top: 2500, cover: asked }] },
        );
      }
      this.clouds.update(camera, {
        sunDir: this.celestial.sunDir,
        sun: this.light.cloudSun,
        sky: this.light.ambient,
        ground: this.light.ambientGround,
        driftX: this.wind.driftX * 4,
        driftZ: this.wind.driftZ * 4,
        time: seconds,
      });
    } else if (this.cover >= 0 && asked <= 0.01) {
      this.cover = -1;
      this.clouds?.set({});
    }
    this.sky.clouds = care === null ? asked : 0;

    if (weather !== this.falling) {
      this.falling = weather;
      if (this.drops !== null) this.renderer.disposeLines(this.drops);
      this.drops = null;
      this.rain = null;
      if (weather !== 'clear') {
        const snow = weather === 'snow';
        this.rain = new RainField({
          count: weather === 'storm' ? 2600 : snow ? 1500 : 1600,
          radiusM: snow ? 14 : 18,
          heightM: 14,
          speedMps: snow ? 1.6 : 15,
          streakSec: snow ? 0.02 : 0.035,
          /*
           * A rain streak is half a metre of fall: within a few metres of the eye it crosses a fifth of the frame as a
           * white bar, where any lens focused on the game would have blurred it away. Rain is drawn from 4 m out; it
           * gives up the drops closest to the eye, which a view wanting rain on its lens would have to draw itself.
           */
          clearM: snow ? 1 : 4,
        });
        this.drops = this.renderer.createLines(this.rain.segments.capacity, 'weather');
      }
    }
    const p = camera.position;
    this.lightning(play, p, frameDt, seconds);
    this.rain?.update(
      frameDt,
      p[0] as number,
      p[1] as number,
      p[2] as number,
      this.wind.velocityX,
      this.wind.velocityZ,
    );
  }

  drawSky(camera: Camera): void {
    this.renderer.drawSky(camera, this.sky, this.env);
  }

  /** After the sky and before anything that can be seen through. */
  drawClouds(): void {
    if (this.cover > 0) this.clouds?.draw();
  }

  /**
   * A storm's strikes, when the clock says one comes: an arc from high over somewhere round the eye down to the ground,
   * and its light on everything. The thunder is `hud/sound.ts`'s, by the same clock.
   */
  private lightning(play: Play, eye: ArrayLike<number>, frameDt: number, seconds: number): void {
    const often = play.world['weather'] === 'storm' ? Number(play.world['lightning']) : 0;
    const n = lastStrike(seconds, often);
    if (n > this.struck && often > 0) {
      /* A clock that jumped, as a scene begun again, strikes once and not for every one it passed. */
      this.struck = n;
      this.bolts ??= new BoltPool({
        capacity: 3,
        nodes: 33,
        lifeSec: 0.4,
        jitter: 0.08,
        restrikeHz: 16,
      });
      this.boltBatch ??= this.renderer.createBolts(this.bolts.segments.capacity, 'lightning');
      const { bearing, distance } = strikePlace(n);
      const x = (eye[0] as number) + Math.sin(bearing) * distance;
      const z = (eye[2] as number) - Math.cos(bearing) * distance;
      const lean = (strikePlace(n + 1000).distance - 80) * 0.25;
      this.bolts.strike(x, 95, z, x + lean, 0, z + lean * 0.5, n);
      this.flash = 1;
    } else if (n < this.struck) this.struck = n;
    this.bolts?.update(frameDt);
  }

  drawWeather(camera: Camera): void {
    if (this.bolts !== null && this.boltBatch !== null && this.bolts.segments.count > 0)
      this.renderer.drawBolts(
        this.boltBatch,
        this.bolts.segments,
        camera,
        this.env,
        this.seconds,
        [1, 1, 1.3],
        [0.45, 0.55, 1],
        0.9,
        3,
      );
    if (this.rain === null || this.drops === null || this.rain.segments.count === 0) return;
    const snow = this.falling === 'snow';
    this.renderer.drawLines(
      this.drops,
      this.rain.segments,
      IDENTITY,
      camera,
      this.env,
      snow ? [0.9, 0.92, 1] : [0.55, 0.6, 0.68],
      snow ? 0.028 : 0.007,
      snow ? 0.9 : 0.5,
      snow ? 0.6 : 0.4,
    );
  }

  dispose(): void {
    if (this.drops !== null) this.renderer.disposeLines(this.drops);
    if (this.boltBatch !== null) this.renderer.disposeBolts(this.boltBatch);
    this.clouds?.dispose();
  }
}
