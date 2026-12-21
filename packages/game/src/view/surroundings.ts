/**
 * What polished things show of the world around them: photographed from some places spread over the scene, of what stands
 * still, each surface showing those nearest to it.
 *
 * One side of the six is drawn a frame, so it costs a sixth of a picture for a second or two and then nothing. They are
 * taken again when what stands still has changed or the light has, not oftener than every second, and each is shown as it
 * was until its new one is whole. Whoever moves is not in them: that is what reflections of the picture are for.
 */
import type { Camera, RendererApi, Vec3 } from '@driftengine/core';
import type { Play } from '../runtime/play.ts';
import type { Thing } from '../runtime/thing.ts';
import { latticeOf } from './lattice.ts';
import type { Lattice } from './lattice.ts';
import type { ReadSky } from './panorama.ts';

const SIDES = 6;
/** How many places, by how fine the photographs are: at 128 pixels one is a megabyte with its blurred copies. */
const PLACES: Readonly<Record<number, number>> = { 64: 9, 128: 16, 256: 12 };
/** How many places the tracer lights. It goes round them all in six frames or so. */
const TRACED = 30;
/** How often light is followed from wall to wall where it is not traced. */
const BOUNCES = 3;
/** How often the light is looked at, in seconds. */
const GLANCE = 0.25;
/** The least time between two photographs, in seconds. */
const REST = 1;

const LIGHT = [
  'sky',
  'hour',
  'north',
  'sun',
  'ambient',
  'weather',
  'clouds',
  'top',
  'horizon',
  'sunColor',
] as const;

export class Surroundings {
  /** The place being photographed, and how many of its sides are drawn. */
  private place = 0;
  private side = 0;
  private lattice: Lattice | null = null;
  private owed = true;
  private since = REST;
  private lit = '';
  private ready = false;
  private shown: ReadSky | null = null;
  private strength = 0;

  /** `bounced` is whether what they show also lights what stands near them. */
  constructor(
    private readonly renderer: RendererApi,
    private readonly bounced: boolean,
  ) {}

  /** How many times over the scene is photographed by its own light: each turn is one more bounce. */
  private turn = 0;

  private glance = 0;

  /** The renderer's `probeEpoch` when the probes were last filled. */
  private probeEpoch = 0;

  private light(play: Play): void {
    const { world } = play;
    this.glance = 0;
    /* A lamp that goes on or off, or is carried elsewhere, is seen in what is polished as well. */
    let lamps = 0;
    for (const thing of play.having('light')) {
      if (!thing.shown) continue;
      const m = thing.drawn;
      lamps +=
        thing.number('light', 'strength') * 7 +
        Math.round((m[12] as number) + (m[13] as number) * 3 + (m[14] as number) * 5);
    }
    const lit = `${Math.round(lamps)}|${LIGHT.map((name) =>
      name === 'hour' ? Math.round(Number(world[name]) * 4) : String(world[name]),
    ).join('|')}`;
    /* A picture that arrives or a sky that is worked out is another world, though nothing in it has changed. */
    if (lit !== this.lit) this.owed = true;
    this.lit = lit;
  }

  /** Take what is owed. Before the frame begins. `ready` is whether everything in sight has arrived. `draw` draws the still world for an eye. */
  update(
    play: Play,
    sky: ReadSky | null,
    renewed: boolean,
    ready: boolean,
    dt: number,
    clear: Vec3,
    standing: () => readonly Thing[],
    draw: (eye: Camera) => void,
  ): void {
    if (this.renderer.quality.reflectionProbeSize <= 0) return;
    /* A change of detail that layers baked before cannot follow: they are baked again, and a picture is shown again. */
    if (this.renderer.probeEpoch !== this.probeEpoch) {
      this.probeEpoch = this.renderer.probeEpoch;
      this.owed = true;
      this.shown = null;
    }
    const { world } = play;
    this.since += dt;
    if (world['sky'] === 'picture') {
      this.lattice = null;
      const strength = Number(world['skyStrength']);
      if (sky === null || (sky === this.shown && strength === this.strength)) return;
      this.shown = sky;
      this.strength = strength;
      this.renderer.setEnvironmentImage(
        strength === 1
          ? sky.picture
          : { ...sky.picture, data: sky.picture.data.map((v) => v * strength) },
      );
      this.owed = true;
      return;
    }
    this.shown = null;
    /* A day that passes is another light every few seconds and not every frame. */
    this.glance += dt;
    if (this.glance > GLANCE) this.light(play);
    if (renewed || ready !== this.ready) this.owed = true;
    this.ready = ready;
    const { renderer } = this;
    if (this.lattice === null) {
      if (!this.owed || !ready || this.since < REST) return;
      const traced = renderer.quality.indirectLight;
      const most = traced ? TRACED : (PLACES[renderer.quality.reflectionProbeSize] ?? 1);
      const lattice = latticeOf(play, standing(), most);
      if (!renderer.setProbeGrid(lattice)) return;
      if (traced) {
        /* The tracer fills them, and goes on doing so: there is only their places to say. */
        [this.owed, this.since] = [false, 0];
        return;
      }
      if (this.turn > 0) this.turn -= 1;
      else this.turn = this.bounced ? BOUNCES - 1 : 0;
      this.owed = false;
      this.since = 0;
      [this.place, this.side] = [0, 0];
      this.lattice = lattice;
    }
    /*
     * What it lights stays the sky's own unless light was asked to bounce: the light of some points is not that of a
     * whole world, and where they are far apart it can be seen that it is not.
     */
    renderer.bakeProbe(this.place, clear, draw, {
      irradiance: this.bounced,
      bounce: this.bounced,
      faces: [this.side, 1],
    });
    this.side += 1;
    if (this.side < SIDES) return;
    this.side = 0;
    this.place += 1;
    const [x, y, z] = this.lattice.counts;
    if (this.place < x * y * z) return;
    this.lattice = null;
    if (this.turn > 0) [this.owed, this.since] = [true, REST];
  }
}
