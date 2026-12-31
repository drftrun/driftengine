/**
 * A head of hair, hair by hair: what a game holds, moves and draws.
 *
 * ```ts
 * const hair = new Hair(locks, { look: { color: [0.3, 0.17, 0.07] } });
 * const handle = renderer.registerPass(hair.pass);
 * await hair.ready;                                   // until then, whatever stood in for it
 * // in each frame, before `beginFrame`:
 * hair.move(head, dtSec, solids);
 * hair.see(camera, env, canvas.height);
 * // and in it, after everything solid:
 * renderer.drawPass(handle);
 * ```
 *
 * **For what is seen near by**: a face, an entrance, somebody who is talked to. It asks for WebGPU, says so where there is none
 * (`hairRefusal`), and a game keeps its cards for the rest.
 *
 * What it does not do: hair does not shade what is behind it by itself, which `hairShell` is for; no lamp's own shadow map is asked, only what
 * the hair and the solids keep from it; and fog, a rectangle's light and what is traced or baked do not reach it but as the ambient the
 * environment says.
 */
import { REVERSED_DEPTH, SCENE_OPAQUE_OVER_PAGE } from '@driftengine/core';
import type {
  Environment,
  PassContext,
  PassDefinition,
  PassDevice,
  PrepareContext,
} from '@driftengine/core';
import { detailOf } from './detail.ts';
import { HairFrame, ORDINARY_HAIR } from './frame.ts';
import type { HairEye, HairLook } from './frame.ts';
import { SEED_FLOATS, growHairs } from './grow.ts';
import type { GrowOptions, Hairs } from './grow.ts';
import { countLocks, lengthOfLock } from './locks.ts';
import type { HairLocks } from './locks.ts';
import type { HairFollowers, HairMoves } from './led.ts';
import { HairMotion } from './motion.ts';
import type { HairMotionOptions, HairSolids } from './motion.ts';
import { drawWgsl } from './shaders/draw.ts';
import { FOLLOW_WGSL } from './shaders/follow.ts';
import { GROW_WGSL } from './shaders/grow.ts';
import { LIGHT_WGSL } from './shaders/light.ts';
import { SHADE_WGSL } from './shaders/shade.ts';
import { CELLS, FRAME, FRAME_FLOATS } from './shaders/shared.ts';
import { COUNT_WGSL, EVEN_WGSL } from './shaders/thickness.ts';
import { VEIL_DEPTHS, VEIL_SIDE, VEIL_WGSL } from './shaders/veil.ts';

/** How a head of hair is made: how it looks, how it swings, and how finely each hair is followed. */
export interface HairOptions extends GrowOptions {
  readonly look?: Partial<HairLook>;
  readonly motion?: HairMotionOptions;
  /** What moves it in place of the engine's own swing, for a game with guides or rules of its own: `led.ts`. */
  readonly moves?: HairMoves;
  /** Places along each hair. Left out, by how long the longest lock is: one every two centimetres, from 6 to 24. */
  readonly places?: number;
  /** How the lamps fall off, which is the renderer's `lightFalloff`. */
  readonly falloff?: 'shaped' | 'inverse-square';
}

/** Why hair cannot be drawn as hair on a backend, in words for whoever asked, or null where it can. */
export function hairRefusal(backend: string): string | null {
  return backend === 'webgpu'
    ? null
    : 'Hair is drawn hair by hair with WebGPU alone: this browser draws with WebGL2, which has no way to work out where sixty thousand of them are. Keep the cards.';
}

/** Usages of a buffer and of a texture, which are not there to be named where there is no device. */
const [UNIFORM, STORAGE, WRITTEN] = [64, 128, 8];

/** The nearest hair in each place of the picture, and how much there is at each depth. */
const VEIL_CELLS = VEIL_SIDE ** 2 * (1 + VEIL_DEPTHS);

interface Made {
  readonly device: GPUDevice;
  readonly correction: Float32Array;
  readonly buffers: readonly GPUBuffer[];
  readonly volumes: readonly GPUTexture[];
  readonly locks: GPUBuffer;
  readonly frame: GPUBuffer;
  readonly lamps: GPUBuffer;
  readonly grade: GPUBuffer;
  readonly steps: Readonly<
    Record<'grow' | 'clear' | 'count' | 'even' | 'light' | 'unveil' | 'nearest' | 'veil', Step>
  >;
  /** Where the locks go after guides: what puts them there, and what it is told. */
  readonly follow: (Step & { readonly gone: GPUBuffer }) | null;
  readonly shade: GPUComputePipeline;
  readonly shadeEntries: readonly GPUBindGroupEntry[];
  readonly noSun: GPUTexture;
  readonly drawn: readonly GPUBindGroupEntry[];
}
interface Step {
  readonly pipeline: GPUComputePipeline;
  readonly group: GPUBindGroup;
}
interface Draws {
  readonly pipeline: GPURenderPipeline;
  readonly group: GPUBindGroup;
  readonly grade: GPUBindGroup;
}

/** A head of hair drawn hair by hair with WebGPU. The top of this file has how it goes into a frame. */
export class Hair {
  readonly look: HairLook;
  /** The engine's own swing. Where `HairOptions.moves` was given it stands still and that one moves the hair. */
  readonly motion: HairMotion;
  /** Done once it can be drawn: its shaders are compiled away from the frame, and until then nothing of it is. */
  readonly ready: Promise<void>;
  /** The most of its hairs that are drawn, from 0 to 1, whatever the distance: less for a weaker card. */
  most = 1;

  private readonly hairs: Hairs;
  private readonly places: number;
  private readonly frame = new HairFrame();
  /** What was said of the lamps last, and to which buffer. */
  private readonly lampsSent = new Float32Array(this.frame.lampFloats.length);
  private lampsSentTo: GPUBuffer | null = null;
  private readonly lockRows: Float32Array;
  /** How far the guides have gone, where the rest go after them. */
  private gone = new Float32Array(0);
  private readonly own: HairMoves | null;
  private readonly grade = new ArrayBuffer(16);
  private readonly falloff: 'shaped' | 'inverse-square';
  private readonly reach: number;
  private made: Made | null = null;
  private readonly draws = new Map<string, Draws>();
  private readonly asked = new Set<string>();
  private isReady: () => void = () => undefined;
  /** The pipelines under way, landed or refused: what a renderer's `ready` waits for. */
  private compiling: Promise<unknown> = Promise.resolve();
  private isGrown = false;
  private isSeen = false;
  private shown = 0;
  private solidsNow: HairSolids | undefined;
  private shadeGroup: GPUBindGroup | null = null;
  private shadedBy: GPUTextureView | null = null;
  private isOverPage = false;
  private isAveraged = false;
  private drawnFrames = 0;

  constructor(
    private readonly locks: HairLocks,
    options: HairOptions = {},
  ) {
    const count = countLocks(locks);
    this.look = { ...ORDINARY_HAIR, ...options.look };
    this.motion = new HairMotion(locks, options.motion);
    this.own = options.moves ?? null;
    this.hairs = growHairs(locks, options);
    this.falloff = options.falloff ?? 'shaped';
    let long = 0;
    let wide = 0;
    for (let k = 0; k < count; k += 1) {
      long = Math.max(long, lengthOfLock(locks, k));
      wide = Math.max(wide, locks.wide[k * 2] as number, locks.wide[k * 2 + 1] as number);
    }
    this.reach = wide + 0.015;
    this.places = Math.round(options.places ?? Math.min(24, Math.max(6, long / 0.02 + 1)));
    if (!(this.places >= 2))
      throw new Error(`hair: a hair has two places at the least, not ${this.places}`);
    this.lockRows = new Float32Array(count * locks.steps * 8);
    for (let k = 0; k < count; k += 1)
      for (let s = 0; s < locks.steps; s += 1) {
        const o = (k * locks.steps + s) * 8;
        this.lockRows.set(locks.line.subarray((o / 8) * 3, (o / 8) * 3 + 3), o);
        this.lockRows.set(locks.out.subarray((o / 8) * 3, (o / 8) * 3 + 3), o + 4);
        this.lockRows[o + 3] = locks.wide[k * 2] as number;
        this.lockRows[o + 7] = locks.wide[k * 2 + 1] as number;
      }
    this.ready = new Promise((done) => {
      this.isReady = done;
    });
  }

  /** How many hairs there are, and how many the last frame drew. */
  get count(): number {
    return this.hairs.count;
  }
  get drawn(): number {
    return this.shown;
  }

  /** What moves it. A game may have put one of its own in place of `motion` as well, which goes on working. */
  private get moves(): HairMoves {
    return this.own ?? this.motion;
  }

  /**
   * So much later, with the head there. `head` is the placement of what the locks were modelled on, `solids` what the hair is kept out of
   * and what keeps light from it, the head itself first; see `HairSolids`.
   */
  move(
    head: ArrayLike<number>,
    dtSec: number,
    solids?: HairSolids,
    wind?: ArrayLike<number>,
  ): void {
    this.moves.step(head, dtSec, solids, wind);
    this.solidsNow = solids;
    this.head.set(head);
  }
  /** Where the joints are that some of it is tied to, before `move`: see `HairMotionOptions.tied` and `tiedJoints`. */
  tell(joints: ArrayLike<number> | null): void {
    this.moves.tell(joints);
  }
  private readonly head = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);

  /** As it was modelled and still, for a cut to another shot. One that puts the head somewhere else does this by itself. */
  reset(): void {
    this.moves.reset();
  }

  /** Who looks at it, in what light. `height` is the picture's in pixels. Before `beginFrame`, in every frame it is drawn in. */
  see(eye: HairEye, env: Environment, height: number): void {
    this.frame.see(eye, this.head, height);
    this.frame.light(env, this.falloff);
    const { share, wide } = detailOf(
      this.look.thick,
      this.frame.pixel,
      Math.min(1, Math.max(0, this.most)),
    );
    const shown = Math.max(1, Math.round(this.hairs.count * share));
    /* Those that were not drawn have not been grown either. */
    if (shown > this.shown) this.isGrown = false;
    this.shown = shown;
    this.frame.look(this.look, wide);
    const { floats } = this.frame;
    floats[FRAME.counts] = shown;
    floats[FRAME.counts + 1] = this.places;
    floats[FRAME.counts + 2] = this.locks.steps;
    floats[FRAME.counts + 3] = this.frame.solids(this.solidsNow);
    this.isSeen = true;
  }

  readonly pass: PassDefinition = {
    label: 'hair',
    ready: () => this.compiling,
    init: (on) => this.init(on),
    reconfigure: (on) => {
      if (on.backend !== 'webgpu') return;
      this.isOverPage = on.overPage === true;
      this.draws.clear();
      this.asked.clear();
      this.ask(on.format, on.depthFormat, on.samples);
    },
    prepare: (ctx) => this.prepare(ctx),
    draw: (ctx) => this.draw(ctx),
    dispose: () => this.dispose(),
  };

  private init(on: PassDevice): void {
    const why = hairRefusal(on.backend);
    if (on.backend !== 'webgpu') throw new Error(why ?? 'hair: no');
    const { device } = on;
    this.isOverPage = on.overPage === true;
    this.isAveraged = on.reconstruction;
    const along = this.hairs.count * this.places;
    const most = Math.min(device.limits.maxStorageBufferBindingSize, device.limits.maxBufferSize);
    if (along * 16 > most)
      throw new Error(
        `hair: ${this.hairs.count} hairs of ${this.places} places are ${along * 16} bytes, and this device binds ${most} at once. Ask for fewer.`,
      );
    const buffer = (label: string, size: number, usage: number): GPUBuffer =>
      device.createBuffer({ label: `hair ${label}`, size, usage: usage | WRITTEN });
    const frame = buffer('frame', FRAME_FLOATS * 4, UNIFORM);
    const lamps = buffer('lamps', this.frame.lampFloats.byteLength, UNIFORM);
    const grade = buffer('grade', 16, UNIFORM);
    const seeds = buffer('seeds', this.hairs.count * SEED_FLOATS * 4, STORAGE);
    const locks = buffer('locks', this.lockRows.byteLength, STORAGE);
    const places = buffer('places', along * 16, STORAGE);
    const shaded = buffer('shaded', along * 8, STORAGE);
    const cells = buffer('cells', CELLS ** 3 * 4, STORAGE);
    const veil = buffer('veil', VEIL_CELLS * 4, STORAGE);
    device.queue.writeBuffer(seeds, 0, this.hairs.seeds as Float32Array<ArrayBuffer>);
    const volume = (label: string, format: GPUTextureFormat): GPUTexture =>
      device.createTexture({
        label: `hair ${label}`,
        dimension: '3d',
        size: [CELLS, CELLS, CELLS],
        format,
        usage: 4 | 8,
      });
    const thick = volume('thickness', 'rgba16float');
    const lights = ['near', 'plus', 'less'].map((name) => volume(`light, ${name}`, 'rgba8unorm'));
    const noSun = device.createTexture({
      label: 'hair no sun map',
      size: [1, 1, 2],
      format: 'depth32float',
      usage: 4 | 16,
    });
    const across = device.createSampler({
      label: 'hair',
      magFilter: 'linear',
      minFilter: 'linear',
    });
    const compute = (
      label: string,
      code: string,
      entryPoint = 'main',
      constants: Record<string, number> = {},
    ): GPUComputePipeline =>
      device.createComputePipeline({
        label: `hair ${label}`,
        layout: 'auto',
        compute: {
          module: device.createShaderModule({ label: `hair ${label}`, code }),
          entryPoint,
          constants,
        },
      });
    const entries = (...all: (GPUBuffer | GPUTextureView | GPUSampler)[]): GPUBindGroupEntry[] =>
      all.map((one, binding) => ({
        binding,
        resource: buffers.includes(one as GPUBuffer)
          ? { buffer: one as GPUBuffer }
          : (one as GPUTextureView),
      }));
    const buffers = [frame, lamps, grade, seeds, locks, places, shaded, cells, veil];
    const step = (pipeline: GPUComputePipeline, bound: GPUBindGroupEntry[]): Step => ({
      pipeline,
      group: device.createBindGroup({ layout: pipeline.getBindGroupLayout(0), entries: bound }),
    });
    const follow = this.followOn(device, buffer, buffers, compute, step, locks);
    const [view, written] = [thick.createView(), thick.createView()];
    const clear = compute('clear', COUNT_WGSL, 'clear');
    this.made = {
      device,
      correction: on.depthCorrection,
      buffers,
      volumes: [thick, ...lights],
      locks,
      frame,
      lamps,
      grade,
      noSun,
      follow,
      steps: {
        grow: step(compute('grow', GROW_WGSL), entries(frame, seeds, locks, places)),
        clear: step(clear, [{ binding: 2, resource: { buffer: cells } }]),
        count: step(compute('count', COUNT_WGSL, 'count'), entries(frame, places, cells)),
        unveil: step(compute('unveil', VEIL_WGSL, 'clear'), [
          { binding: 2, resource: { buffer: veil } },
        ]),
        nearest: step(compute('nearest', VEIL_WGSL, 'nearest'), entries(frame, places, veil)),
        veil: step(compute('veil', VEIL_WGSL, 'count'), entries(frame, places, veil)),
        even: step(compute('even', EVEN_WGSL), entries(frame, cells, written)),
        light: step(
          compute('light', LIGHT_WGSL),
          entries(frame, lamps, view, across, ...lights.map((one) => one.createView())),
        ),
      },
      shade: compute('shade', SHADE_WGSL),
      shadeEntries: entries(
        ...[frame, lamps, places, seeds, shaded, across],
        ...lights.map((one) => one.createView()),
        veil,
      ),
      drawn: entries(frame, places, seeds, shaded),
    };
    this.isGrown = false;
    this.ask(on.format, on.depthFormat, on.samples);
  }

  /**
   * What goes after guides, or null. None as well in a motion that has no word of it: a game may have put one of its own in place of `motion`, which until
   * 4.30.1 was asked for `line`, `out` and `hasMoved` and nothing else. What it gives up is telling somebody who meant to have them that they are missing.
   */
  private get followers(): HairFollowers | null {
    return this.moves.followers ?? null;
  }

  /** What puts the locks where their guides have gone, and the locks as they were modelled, sent once; null where each is worked out by itself. */
  private followOn(
    device: GPUDevice,
    buffer: (label: string, size: number, usage: number) => GPUBuffer,
    buffers: GPUBuffer[],
    compute: (
      label: string,
      code: string,
      entryPoint?: string,
      constants?: Record<string, number>,
    ) => GPUComputePipeline,
    step: (pipeline: GPUComputePipeline, bound: GPUBindGroupEntry[]) => Step,
    locks: GPUBuffer,
  ): Made['follow'] {
    const { followers } = this;
    if (followers === null) return null;
    const ties = followers.ties();
    this.gone = new Float32Array(this.moves.guides.length * this.locks.steps * 8);
    const gone = buffer('gone', this.gone.byteLength, STORAGE);
    const modelled = buffer('modelled', this.lockRows.byteLength, STORAGE);
    const tied = buffer('ties', ties.byteLength, STORAGE);
    buffers.push(gone, modelled, tied);
    const rows = this.lockRows as Float32Array<ArrayBuffer>;
    device.queue.writeBuffer(locks, 0, rows);
    device.queue.writeBuffer(modelled, 0, rows);
    device.queue.writeBuffer(tied, 0, ties);
    const pipeline = compute('follow', FOLLOW_WGSL, 'main', { STEPS: this.locks.steps });
    const bound = [gone, modelled, tied, locks].map((one, binding) => ({
      binding,
      resource: { buffer: one },
    }));
    return { ...step(pipeline, bound), gone };
  }

  /** Have the pipeline for a target made, away from the frame. */
  private ask(format: GPUTextureFormat, depthFormat: GPUTextureFormat, samples: number): void {
    const { made } = this;
    const key = `${format} ${depthFormat} ${samples}`;
    if (made === null || this.asked.has(key)) return;
    this.asked.add(key);
    const { device } = made;
    const module = device.createShaderModule({ label: 'hair', code: drawWgsl(samples) });
    const landed = device
      .createRenderPipelineAsync({
        label: `hair ${key}`,
        layout: 'auto',
        vertex: { module, entryPoint: 'vertex' },
        fragment: {
          module,
          entryPoint: 'fragment',
          targets: [{ format, ...(this.isOverPage ? { blend: SCENE_OPAQUE_OVER_PAGE } : {}) }],
        },
        primitive: { topology: 'triangle-strip' },
        depthStencil: {
          format: depthFormat,
          depthWriteEnabled: true,
          depthCompare: REVERSED_DEPTH ? 'greater' : 'less',
        },
        multisample: { count: samples },
      })
      .then((pipeline) => {
        if (this.made !== made || !this.asked.has(key)) return;
        this.draws.set(key, {
          pipeline,
          group: device.createBindGroup({
            layout: pipeline.getBindGroupLayout(0),
            entries: [...made.drawn],
          }),
          grade: device.createBindGroup({
            layout: pipeline.getBindGroupLayout(1),
            entries: [{ binding: 0, resource: { buffer: made.grade } }],
          }),
        });
        this.isReady();
      })
      .catch((error: unknown) =>
        console.error('[driftengine] hair could not be made ready:', error),
      );
    this.compiling = Promise.all([this.compiling, landed]);
  }

  private prepare(ctx: PrepareContext): void {
    const { made } = this;
    if (made === null || ctx.backend !== 'webgpu' || !this.isSeen || this.draws.size === 0) return;
    const { device, steps } = made;
    const { floats } = this.frame;
    this.frame.sunMap(ctx.sunShadow);
    this.drawnFrames = (this.drawnFrames + 1) % 64;
    floats[FRAME.dims + 2] = this.isAveraged ? (this.drawnFrames * 0.618034) % 1 : 0;
    const hasMoved = this.moves.hasMoved || !this.isGrown;
    if (hasMoved) {
      const { followers } = this;
      if (made.follow !== null && followers !== null) {
        const { guideLine, guideOut } = this.moves;
        this.frame.bound(followers.boxes(this.moves), this.reach);
        followers.send(guideLine, guideOut, this.gone);
        device.queue.writeBuffer(made.follow.gone, 0, this.gone as Float32Array<ArrayBuffer>);
      } else {
        const { line, out } = this.moves;
        this.frame.bound(line, this.reach);
        const rows = this.lockRows;
        for (let i = 0, o = 0; i < line.length; i += 3, o += 8) {
          rows[o] = line[i] as number;
          rows[o + 1] = line[i + 1] as number;
          rows[o + 2] = line[i + 2] as number;
          rows[o + 4] = out[i] as number;
          rows[o + 5] = out[i + 1] as number;
          rows[o + 6] = out[i + 2] as number;
        }
        device.queue.writeBuffer(made.locks, 0, rows as Float32Array<ArrayBuffer>);
      }
    }
    this.frame.clip(made.correction, ctx.jitter);
    const isLit = !this.frame.hasTurned() && !hasMoved;
    device.queue.writeBuffer(made.frame, 0, floats as Float32Array<ArrayBuffer>);
    /* A lamp that stands says the same in every picture. */
    const { lampFloats } = this.frame;
    if (this.lampsSentTo !== made.lamps || lampFloats.some((x, i) => x !== this.lampsSent[i])) {
      this.lampsSentTo = made.lamps;
      this.lampsSent.set(lampFloats);
      device.queue.writeBuffer(made.lamps, 0, lampFloats as Float32Array<ArrayBuffer>);
    }
    const sun = ctx.sunShadow?.view ?? null;
    if (this.shadeGroup === null || this.shadedBy !== sun) {
      this.shadedBy = sun;
      this.shadeGroup = device.createBindGroup({
        label: 'hair shade',
        layout: made.shade.getBindGroupLayout(0),
        entries: [
          ...made.shadeEntries,
          { binding: 10, resource: sun ?? made.noSun.createView({ dimension: '2d-array' }) },
        ],
      });
    }
    const pass = ctx.encoder.beginComputePass({ label: 'hair' });
    const groups = Math.ceil((this.shown * this.places) / 64);
    const run = ({ pipeline, group }: Step, x: number, y = 1, z = 1): void => {
      pass.setPipeline(pipeline);
      pass.setBindGroup(0, group);
      pass.dispatchWorkgroups(x, y, z);
    };
    if (hasMoved) {
      if (made.follow !== null && this.followers !== null)
        run(made.follow, Math.ceil((this.followers.count * this.locks.steps) / 64));
      run(steps.grow, groups);
      run(steps.clear, CELLS ** 3 / 64);
      run(steps.count, groups);
      run(steps.even, CELLS / 4, CELLS / 4, CELLS / 4);
    }
    if (!isLit) run(steps.light, CELLS / 4, CELLS / 4, CELLS / 4);
    run(steps.unveil, Math.ceil(VEIL_CELLS / 64));
    run(steps.nearest, groups);
    run(steps.veil, groups);
    pass.setPipeline(made.shade);
    pass.setBindGroup(0, this.shadeGroup);
    pass.dispatchWorkgroups(groups);
    pass.end();
    this.isGrown = true;
  }

  private draw(ctx: PassContext): void {
    const { made } = this;
    if (made === null || ctx.backend !== 'webgpu' || !this.isGrown || !this.isSeen) return;
    const found = this.draws.get(`${ctx.format} ${ctx.depthFormat} ${ctx.samples}`);
    if (found === undefined) {
      this.ask(ctx.format, ctx.depthFormat, ctx.samples);
      return;
    }
    const grade = new DataView(this.grade);
    if (
      grade.getInt32(0, true) !== ctx.outputTransform ||
      grade.getFloat32(4, true) !== ctx.outputExposure
    ) {
      grade.setInt32(0, ctx.outputTransform, true);
      grade.setFloat32(4, ctx.outputExposure, true);
      made.device.queue.writeBuffer(made.grade, 0, this.grade);
    }
    ctx.pass.setPipeline(found.pipeline);
    ctx.pass.setBindGroup(0, found.group);
    ctx.pass.setBindGroup(1, found.grade);
    ctx.pass.draw(this.places * 2, this.shown);
  }

  private dispose(): void {
    const { made } = this;
    this.made = null;
    this.draws.clear();
    this.asked.clear();
    this.shadeGroup = null;
    this.shadedBy = null;
    this.isGrown = false;
    if (made === null) return;
    for (const one of made.buffers) one.destroy();
    for (const one of made.volumes) one.destroy();
    made.noSun.destroy();
  }
}
