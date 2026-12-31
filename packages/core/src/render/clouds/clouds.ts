/**
 * Clouds with a body: flown through, stood under, lit by the sun from any side and shading the ground.
 *
 * Built on `registerPass` and nothing the renderer knows of, so a game that draws none pays nothing for them.
 * Each frame they walk every line of sight through the sky into a picture of their own, smaller than the frame,
 * before the frame is begun; and lay it over the frame where it is asked, behind what stands in front of them.
 * Every few frames the same is done from the sun, which is the shadow they throw on each other and on the world.
 *
 * **What it gives up.** Their light does not light the world, only takes the sun from it, by multiplying the frame:
 * a lamp under a cloud is dimmed with the ground it lights. And they cost the same whatever is in front of them,
 * since the picture is made before the frame knows.
 */
import type { PassContext, PassDevice, PassHandle, PrepareContext } from '../pass.ts';
import type { Camera } from '../camera.ts';
import { CloudsGl } from './cloudsGl.ts';
import { CloudsGpu } from './cloudsGpu.ts';
import { SHADOW_SIZE } from '../shaders/clouds/field.ts';
import type { CloudNoise } from './cloudNoise.ts';
import {
  createCloudValues,
  writeCover,
  writeDepth,
  writeFrame,
  writeView,
  type CloudCover,
  type CloudFrame,
  type CloudValues,
} from './cloudState.ts';
import type { MassMap } from './cloudMasses.ts';

/** How much is spent on clouds. */
export interface CloudDetail {
  /** How large their own picture is beside the frame, each way. 0.5 unless stated; 0.25 for a phone. */
  readonly resolution?: number;
  /** How finely a line of sight is followed, 1 unless stated. Half is about twice as fast, and coarser. */
  readonly fineness?: number;
}

/**
 * Four levels of it, the lightest first, for a `LevelGovernor` or a menu: `clouds.tune(CLOUD_LEVELS[level])`. A sky full of heaps over the
 * example's sea took a phone of 2023 fifty milliseconds a frame at the last of them, twenty-two at the third, and sixteen at the second.
 */
export const CLOUD_LEVELS: readonly Required<CloudDetail>[] = [
  { resolution: 0.25, fineness: 0.5 },
  { resolution: 0.25, fineness: 0.7 },
  { resolution: 0.35, fineness: 0.8 },
  { resolution: 0.5, fineness: 1 },
];

/** What clouds are made with. */
export interface CloudOptions extends CloudDetail {
  /** The noise they are carved from, `buildCloudNoise`'s, or a promise of it from a worker. */
  readonly noise: CloudNoise | Promise<CloudNoise>;
  /** Whether they shade the world under them. True unless stated; each other they always shade. */
  readonly shadows?: boolean;
  /** How far about the camera their shadow reaches, in metres. 20,000 unless stated. */
  readonly shadowReach?: number;
}

/** What a renderer gives them: the part of `RendererApi` they use. */
export interface CloudRenderer {
  registerPass(definition: {
    label: string;
    reads?: readonly ['depthSnapshot'];
    init(device: PassDevice): void;
    prepare(ctx: PrepareContext): void;
    draw(ctx: PassContext): void;
    dispose(): void;
    ready?(): Promise<unknown>;
  }): PassHandle;
  unregisterPass(handle: PassHandle): void;
  drawPass(handle: PassHandle): void;
  readonly sceneWidth: number;
  readonly sceneHeight: number;
}

/** A shadow is drawn again this many frames after the last at the soonest: it moves a metre or two in that. */
const SHADOW_EVERY = 4;
/** The sun's sine below which there is no shadow map: its lines would cross the sky for ever. */
const LOW_SUN = 0.05;

/**
 * The clouds of one sky: `set` says what there is, `update` before `beginFrame` where the camera and the light
 * are, and `draw` after `drawSky` lays them over the frame. `dispose` lets their textures go.
 */
export class Clouds {
  private readonly handle: PassHandle;
  private readonly values: CloudValues = createCloudValues();
  private resolution = 0.5;
  private readonly shadows: boolean;
  private device: PassDevice | null = null;
  private gl: CloudsGl | null = null;
  private gpu: CloudsGpu | null = null;
  private noise: CloudNoise | null = null;
  private noiseFresh = false;
  /** Whether they were ever drawn: from then on a frame waits for a program rather than be without them. */
  private wereDrawn = false;
  private map: MassMap | null = null;
  private mapFresh = false;
  private any = false;
  /** Set by `update` and taken by the frame, so that a frame nobody updated draws nothing stale. */
  private ready = false;
  /** Whether this frame's picture of them was made. */
  private isPainted = false;
  private shadowAge = SHADOW_EVERY;
  private shadowNow = true;
  private readonly shadowOf = new Float64Array(8);

  constructor(
    private readonly renderer: CloudRenderer,
    options: CloudOptions,
  ) {
    this.shadows = options.shadows ?? true;
    this.tune({ resolution: options.resolution ?? 0.5, fineness: options.fineness ?? 1 });
    this.values.uShadowPlan[2] = Math.max(options.shadowReach ?? 20_000, 100);
    if (options.noise instanceof Promise) {
      void options.noise.then((noise) => this.carve(noise));
    } else this.carve(options.noise);
    this.handle = renderer.registerPass({
      label: 'clouds',
      reads: ['depthSnapshot'],
      init: (device) => {
        this.device = device;
        this.begin(device);
      },
      ready: async () => (this.gl ?? this.gpu)?.compiled,
      prepare: (ctx) => this.prepare(ctx),
      draw: (ctx) => this.lay(ctx),
      dispose: () => {
        this.gl?.dispose();
        this.gpu?.dispose();
        this.gl = null;
        this.gpu = null;
        this.device = null;
      },
    });
  }

  private carve(noise: CloudNoise): void {
    this.noise = noise;
    this.noiseFresh = true;
  }

  /** Have their programs compiled, whatever else they still wait for. */
  private begin(device: PassDevice): void {
    this.noiseFresh = this.noise !== null;
    this.mapFresh = this.map !== null;
    this.oweShadow();
    if (device.backend === 'webgpu') this.gpu = new CloudsGpu(device);
    else if (device.gl.getExtension('EXT_color_buffer_float') !== null)
      this.gl = new CloudsGl(device.gl);
    else console.warn('clouds: this context cannot draw into half floats, so there are none');
  }

  /** Spend more or less on them from the next frame. What is left out stays as it is. */
  tune({ resolution, fineness }: CloudDetail): void {
    if (resolution !== undefined) this.resolution = Math.min(Math.max(resolution, 0.1), 1);
    if (fineness === undefined) return;
    const fine = Math.min(Math.max(fineness, 0.25), 4);
    this.values.uStride.set([28 / fine, 0.0045 / fine]);
  }

  /** What the sky holds from now on. Not a per-frame call: what is put by hand is worked out here. */
  set(cover: CloudCover): void {
    this.map = writeCover(cover, this.values);
    this.mapFresh = true;
    this.any = (this.values.uHeights[1] as number) > (this.values.uHeights[0] as number);
    this.oweShadow();
  }

  /**
   * This frame's camera, its light and how far the clouds have moved. Before `beginFrame`, with the camera where
   * the frame will have it, since that is where their picture is made.
   */
  update(camera: Camera, frame: CloudFrame): void {
    if (!this.any || this.device === null) return;
    const { values, device } = this;
    const width = Math.max(Math.ceil(this.renderer.sceneWidth * this.resolution), 2);
    const height = Math.max(Math.ceil(this.renderer.sceneHeight * this.resolution), 2);
    writeFrame(frame, values);
    camera.updateMatrices(this.renderer.sceneWidth / Math.max(this.renderer.sceneHeight, 1));
    writeView(camera, height, values);
    const halved = device.backend === 'webgl2' && device.depthCorrection[10] === 1;
    writeDepth(camera, device.depthCorrection, halved, values);
    values.uFlip[0] = device.backend === 'webgl2' ? 1 : -1;
    values.uPictureSize[0] = width;
    values.uPictureSize[1] = height;
    this.planShadow(camera, frame);
    this.ready = true;
  }

  /** Lay them over the frame, and their shadow under them. After `drawSky`, with the other blended draws. */
  draw(): void {
    if (this.ready && this.isPainted) this.renderer.drawPass(this.handle);
    this.ready = false;
    this.isPainted = false;
  }

  dispose(): void {
    this.renderer.unregisterPass(this.handle);
  }

  /** Have the shadow map drawn at the next chance, whatever has moved since. */
  private oweShadow(): void {
    this.shadowAge = SHADOW_EVERY;
    this.shadowOf.fill(Number.NaN);
  }

  /** The shadow map follows the camera a texel at a time, so that its shadows do not crawl. */
  private planShadow(camera: Camera, frame: CloudFrame): void {
    const { uShadowPlan, uSunDir } = this.values;
    const texel = (2 * (uShadowPlan[2] as number)) / SHADOW_SIZE;
    const x = Math.round((camera.position[0] as number) / texel) * texel;
    const z = Math.round((camera.position[2] as number) / texel) * texel;
    const up = uSunDir[1] as number;
    const held = this.shadowOf;
    const moved =
      x !== held[0] ||
      z !== held[1] ||
      uSunDir[0] !== held[2] ||
      up !== held[3] ||
      uSunDir[2] !== held[4] ||
      frame.driftX !== held[5] ||
      frame.driftZ !== held[6] ||
      frame.time !== held[7];
    this.shadowAge++;
    this.shadowNow = up >= LOW_SUN && moved && this.shadowAge >= SHADOW_EVERY;
    uShadowPlan[3] = up >= LOW_SUN ? 1 : 0;
    if (!this.shadowNow) return;
    this.shadowAge = 0;
    uShadowPlan[0] = x;
    uShadowPlan[1] = z;
    held[0] = x;
    held[1] = z;
    held[2] = uSunDir[0] as number;
    held[3] = up;
    held[4] = uSunDir[2] as number;
    held[5] = frame.driftX;
    held[6] = frame.driftZ;
    held[7] = frame.time;
  }

  private prepare(ctx: PrepareContext): void {
    const { noise } = this;
    const on = this.gl ?? this.gpu;
    if (!this.ready || on === null) return;
    if (noise === null || (!on.isCompiled && !this.wereDrawn)) {
      this.oweShadow();
      return;
    }
    this.wereDrawn = true;
    this.isPainted = true;
    if (this.noiseFresh) {
      on.setNoise(noise);
      this.noiseFresh = false;
    }
    if (this.mapFresh) {
      on.setMasses(this.map);
      this.mapFresh = false;
    }
    on.resize(this.values.uPictureSize[0] as number, this.values.uPictureSize[1] as number);
    if (ctx.backend === 'webgpu') {
      this.gpu?.depthFrom(ctx.sceneDepth);
      this.values.uDepth[2] = ctx.sceneDepth === null ? 0 : 1;
      /* A reconstructed frame moves its pixels about; what is laid over it moves with them. */
      this.values.uPictureSize[2] = ctx.jitter[0] ?? 0;
      this.values.uPictureSize[3] = ctx.jitter[1] ?? 0;
      on.prepare(this.values, this.shadowNow, ctx.encoder);
    } else on.prepare(this.values, this.shadowNow);
  }

  private lay(ctx: PassContext): void {
    const shades = this.shadows && (this.values.uShadowPlan[3] as number) > 0;
    if (ctx.backend === 'webgl2') {
      this.values.uDepth[2] = ctx.sceneDepth === null ? 0 : 1;
      this.gl?.draw(this.values, shades, ctx, ctx.sceneDepth);
      return;
    }
    const seen = (this.values.uDepth[2] as number) > 0.5;
    this.gpu?.draw(
      ctx.pass,
      this.values,
      shades && seen,
      ctx,
      ctx.format,
      ctx.depthFormat,
      ctx.samples,
      ctx.coversCanvas === true,
    );
  }
}
