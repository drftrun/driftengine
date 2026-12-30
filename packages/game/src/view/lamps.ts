/** The scene's lamps, as the engine's point and spot lights. */
import {
  createAreaLightBuffer,
  createPointLightBuffer,
  selectAreaLights,
  selectPointLights,
} from '@driftengine/core';
import { lampsHanded } from './lampsHanded.ts';
import type {
  AreaLightSource,
  Camera,
  Environment,
  PointLightBuffer,
  PointLightSource,
  RendererApi,
  ShadowCasters,
} from '@driftengine/core';
import { activeCamera, cameraTarget } from '../runtime/aim.ts';
import { LAMP_ARM, LAMP_HEIGHT, streetLamps } from '../road/lamps.ts';
import { roadOf } from '../road/roads.ts';
import { wheelOf } from '../runtime/carShape.ts';
import { linearColor } from '../runtime/math.ts';
import type { Play } from '../runtime/play.ts';
import type { Thing } from '../runtime/thing.ts';
import { lookOfLamp } from '../light/looks.ts';
import type { Baked } from './baked.ts';
import type { Fixtures } from './fixtures.ts';

const color: [number, number, number] = [1, 1, 1];

export class Lamps {
  readonly sources: PointLightSource[] = [];
  private chosen: PointLightBuffer;

  private readonly panels: AreaLightSource[] = [];
  private readonly sheets = createAreaLightBuffer();

  constructor(
    private readonly renderer: RendererApi,
    private readonly fixtures: Fixtures,
    private readonly baked: Baked | null = null,
  ) {
    this.chosen = createPointLightBuffer(renderer.shadedLights);
  }

  /** How many places the lamps a maker put down have: those that are off or not there yet keep theirs. */
  private room = 0;

  update(play: Play, env: Environment, camera: Camera, seconds: number, night: number): void {
    const lamps = play.having('light');
    /*
     * A lamp's shadow is kept under its place in the list, so a lamp that goes out may not move the others up: it stays,
     * reaching nowhere. The places grow by eights, since making room forgets what was kept.
     */
    if (lamps.length > this.room) this.room = Math.ceil(lamps.length / 8) * 8;
    for (let i = 0; i < this.room; i += 1) {
      const thing = lamps[i];
      const on = thing?.on('light', 'night') === true ? Math.min(1, night * night * 1.5) : 1;
      const strength = thing?.shown === true ? thing.number('light', 'strength') * on : 0;
      if (thing === undefined || strength <= 0 || thing.text('light', 'kind') === 'panel')
        this.at(i).radius = 0;
      else this.write(i, thing, strength);
    }
    this.hang(lamps, night);
    env.areaLights = selectAreaLights(this.panels, this.sheets);
    let n = this.alongRoads(play, camera, night, this.room);
    n = this.ofCars(play, night, n);
    this.sources.length = n;
    /* As many as the frame can take now: see `lampsHanded`. The profile can change while the game runs. */
    const handed = lampsHanded(
      this.renderer.quality.clusteredLights,
      this.renderer.shadedLights,
      n,
    );
    if (this.chosen.radii.length !== Math.max(1, handed))
      this.chosen = createPointLightBuffer(handed);
    const p = camera.position;
    selectPointLights(
      this.sources,
      p[0] as number,
      p[1] as number,
      p[2] as number,
      this.chosen,
      seconds,
      400,
      ...this.middle(play, camera),
    );
    env.lightCount = this.chosen.count;
    env.lightPositions = this.chosen.positions;
    env.lightColors = this.chosen.colors;
    env.lightRadii = this.chosen.radii;
    env.lightSourceRadii = this.chosen.sourceRadii;
    env.lightWeights = this.chosen.weights;
    env.lightDirections = this.chosen.directions;
    env.lightConeCos = this.chosen.coneCos;
    env.lightFalloffExponents = this.chosen.falloffExponents;
    env.lightChannels = this.chosen.channels;
    env.lightIesProfiles = this.chosen.iesProfiles;
    env.activeLightWorldIndices = this.chosen.sourceIndex;
    /* A picture is thrown with its right to the spot's own right, and one that is told no way round is not thrown. */
    for (let slot = 0; slot < this.chosen.count; slot += 1) {
      const thing = lamps[this.chosen.sourceIndex[slot] as number];
      const spot =
        thing?.components.has('light') === true && thing.text('light', 'kind') === 'spot';
      env.lightCookies[slot] = spot
        ? this.fixtures.picture(thing.data('light')['throws'] as string | null)
        : -1;
      const m = thing?.drawn;
      for (let i = 0; i < 3; i += 1) env.lightIesAxes[slot * 3 + i] = spot ? (m?.[i] ?? 0) : 0;
    }
  }

  private readonly about: [number, number, number] = [0, 0, 0];

  /** Where the shadows matter most: whom the camera looks at, or a little before it. */
  private middle(play: Play, camera: Camera): [number, number, number] {
    const thing = activeCamera(play);
    const target = thing === undefined ? undefined : cameraTarget(play, thing);
    const flat = Math.cos(camera.pitch) * 4;
    const p = camera.position;
    this.about[0] = target?.drawn[12] ?? (p[0] as number) + Math.sin(camera.yaw) * flat;
    this.about[1] = target?.drawn[13] ?? (p[1] as number) + Math.sin(camera.pitch) * 4;
    this.about[2] = target?.drawn[14] ?? (p[2] as number) - Math.cos(camera.yaw) * flat;
    return this.about;
  }

  private prepared = -1;
  private hung = 0;

  /** Draw what the lamps that cast shadows need this frame. After `update`, and before the frame begins. */
  cast(dt: number, still: ShadowCasters, roaming: ShadowCasters, renewed: boolean): void {
    if (this.room === 0) return;
    const sheets = this.panels.reduce((sum, one) => sum + (one.castsShadow === true ? 1 : 0), 0);
    if (this.prepared !== this.room || sheets > this.hung) {
      if (sheets === 0 && !this.sources.some((one) => one.castsShadow !== false)) return;
      this.prepared = this.room;
      this.hung = sheets;
      this.renderer.prepareStaticPointShadows(this.sources.slice(0, this.room), this.panels);
    }
    if (renewed) this.renderer.renewPointShadows();
    const { chosen, about } = this;
    this.renderer.updatePointShadows(
      this.sources,
      chosen.sourceIndex,
      chosen.count,
      about[0],
      about[1],
      about[2],
      dt,
      still,
      roaming,
      chosen.shadowIndex,
      chosen.shadowCount,
      this.panels,
    );
  }

  private readonly rank = new Map<Thing, number>();

  /** The panels, the nearest first: a surface is lit by a few of them, and those far away are the ones to do without. */
  private hang(lamps: readonly Thing[], night: number): void {
    const { panels, about, rank } = this;
    rank.clear();
    const lit: Thing[] = [];
    for (const thing of lamps) {
      if (!thing.shown || thing.text('light', 'kind') !== 'panel') continue;
      const m = thing.drawn;
      rank.set(
        thing,
        ((m[12] as number) - about[0]) ** 2 +
          ((m[13] as number) - about[1]) ** 2 +
          ((m[14] as number) - about[2]) ** 2,
      );
      lit.push(thing);
    }
    if (lit.length > 1) lit.sort((a, b) => (rank.get(a) as number) - (rank.get(b) as number));
    panels.length = 0;
    for (const thing of lit) {
      const on = thing.on('light', 'night') ? Math.min(1, night * night * 1.5) : 1;
      const strength = thing.number('light', 'strength') * on;
      if (strength > 0) this.panelOf(thing, strength);
    }
  }

  private panelOf(thing: Thing, strength: number): void {
    const { panels } = this;
    const m = thing.drawn;
    linearColor(thing.text('light', 'color'), color);
    const long = (i: number): number =>
      Math.hypot(m[i] as number, m[i + 1] as number, m[i + 2] as number) || 1;
    const [rx, uy] = [long(0), long(4)];
    panels.push({
      x: m[12] as number,
      y: m[13] as number,
      z: m[14] as number,
      r: color[0] * strength,
      g: color[1] * strength,
      b: color[2] * strength,
      /* It lights along its own -z as a spot does, so seen from the front its right is its own left. */
      rightX: -(m[0] as number) / rx,
      rightY: -(m[1] as number) / rx,
      rightZ: -(m[2] as number) / rx,
      upX: (m[4] as number) / uy,
      upY: (m[5] as number) / uy,
      upZ: (m[6] as number) / uy,
      halfWidth: thing.number('light', 'width') / 2,
      halfHeight: thing.number('light', 'tall') / 2,
      twoSided: thing.on('light', 'both'),
      castsShadow: thing.on('light', 'shadow'),
      shadowRange: thing.number('light', 'range'),
      inLightmap: this.isBaked(thing),
    });
  }

  /** One lamp as the renderer is given it, for whoever bakes its light. */
  sourceOf(thing: Thing): PointLightSource | AreaLightSource | null {
    const strength = thing.number('light', 'strength');
    if (strength <= 0) return null;
    if (thing.text('light', 'kind') === 'panel') {
      const at = this.panels.length;
      this.panelOf(thing, strength);
      return this.panels.splice(at)[0] ?? null;
    }
    const i = this.sources.length;
    this.write(i, thing, strength);
    return this.sources.splice(i)[0] ?? null;
  }

  /** Whether still things have this lamp's light on them already. */
  private isBaked(thing: Thing): boolean {
    if (this.baked === null || this.baked.light === null) return false;
    const look = lookOfLamp(thing);
    return look !== null && this.baked.hasLamp(thing.id, look);
  }

  private at(i: number): PointLightSource {
    return (this.sources[i] ??= {
      x: 0,
      y: 0,
      z: 0,
      r: 0,
      g: 0,
      b: 0,
      radius: 1,
      flicker: 0,
      shadowNear: 0.1,
      sourceRadius: 0.08,
    });
  }

  /** The street lamps near enough to light anything that is seen. A street has hundreds, and those far off only glow. */
  private alongRoads(play: Play, camera: Camera, night: number, from: number): number {
    let n = from;
    if (night < 0.15) return n;
    const [ex, , ez] = camera.position as unknown as [number, number, number];
    for (const thing of play.having('road')) {
      if (!thing.shown || thing.number('road', 'lamps') <= 0) continue;
      const all = thing.remember('street lamps', () =>
        streetLamps(roadOf(thing), thing.data('road')),
      );
      linearColor(thing.text('road', 'lampColor'), color);
      for (const one of all) {
        const [x, z] = [one.x + one.inX * LAMP_ARM, one.z + one.inZ * LAMP_ARM];
        if ((x - ex) ** 2 + (z - ez) ** 2 > 130 * 130) continue;
        const source = this.at(n);
        source.x = x;
        source.y = one.y + LAMP_HEIGHT - 0.1;
        source.z = z;
        const strength = 4.6 * night;
        source.r = color[0] * strength;
        source.g = color[1] * strength;
        source.b = color[2] * strength;
        source.radius = 19;
        source.flicker = 0;
        source.castsShadow = false;
        source.dirX = 0;
        source.dirY = -1;
        source.dirZ = 0;
        source.coneOuterDeg = 74;
        source.coneInnerDeg = 30;
        n += 1;
      }
    }
    return n;
  }

  /** The headlamps of every car that has them on: one light for the pair. */
  private ofCars(play: Play, night: number, from: number): number {
    let n = from;
    if (night < 0.15) return n;
    /* The player's own show the road. Everybody else's are seen, and a grid of twenty does not light it twenty times. */
    for (const thing of play.having('car')) {
      if (!thing.shown || !thing.on('car', 'lamps') || !thing.components.has('vehicle')) continue;
      const m = thing.node.worldMatrix;
      const { front } = wheelOf(thing);
      const source = this.at(n);
      const ahead = front + 1.1;
      source.x = (m[12] as number) + (m[8] as number) * ahead + (m[4] as number) * 0.66;
      source.y = (m[13] as number) + (m[9] as number) * ahead + (m[5] as number) * 0.66;
      source.z = (m[14] as number) + (m[10] as number) * ahead + (m[6] as number) * 0.66;
      /* Five pairs of them right behind whoever leads would turn the night into day: near the car, and faint. */
      const own = thing === play.hero;
      const share = night * (own ? 1 : 0.16);
      source.r = 7 * share;
      source.g = 6.5 * share;
      source.b = 5.6 * share;
      source.radius = own ? 48 : 20;
      source.flicker = 0;
      source.castsShadow = false;
      source.dirX = (m[8] as number) - (m[4] as number) * 0.09;
      source.dirY = (m[9] as number) - (m[5] as number) * 0.09;
      source.dirZ = (m[10] as number) - (m[6] as number) * 0.09;
      source.coneOuterDeg = 34;
      source.coneInnerDeg = 10;
      n += 1;
    }
    return n;
  }

  private write(i: number, thing: Thing, strength: number): void {
    linearColor(thing.text('light', 'color'), color);
    const spot = thing.text('light', 'kind') === 'spot';
    const m = thing.drawn;
    const angle = thing.number('light', 'angle') / 2;
    const source = this.at(i);
    source.x = m[12] as number;
    source.y = m[13] as number;
    source.z = m[14] as number;
    source.r = color[0] * strength;
    source.g = color[1] * strength;
    source.b = color[2] * strength;
    source.radius = thing.number('light', 'range');
    source.flicker = thing.number('light', 'flicker');
    source.iesProfile = this.fixtures.profile(thing.data('light')['profile'] as string | null);
    source.castsShadow = thing.on('light', 'shadow');
    source.sourceRadius = thing.number('light', 'bulb');
    source.shadowNear = thing.number('light', 'shadowFrom');
    source.inLightmap = this.isBaked(thing);
    /* A spot shines along its own -z, as a camera looks. */
    source.dirX = spot ? -(m[8] as number) : 0;
    source.dirY = spot ? -(m[9] as number) : 0;
    source.dirZ = spot ? -(m[10] as number) : 0;
    source.coneOuterDeg = spot ? angle : undefined;
    source.coneInnerDeg = spot ? angle * (1 - 0.85 * thing.number('light', 'softness')) : undefined;
  }
}
