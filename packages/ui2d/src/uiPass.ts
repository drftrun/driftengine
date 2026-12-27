/**
 * An interface as a pass a consumer registers: boxes with round corners, letters and pictures in the order they were drawn,
 * over the finished frame, under a shader that covers it, or standing in the world.
 *
 * Drawn after `endFrame`, its colours are the ones that were picked and its letters are as sharp as the canvas. Drawn in
 * the frame it is part of the picture: what the scene's exposure and curve do to a lit wall they do to it, less what
 * `gain` undoes of them.
 */
import { interfaceGrade } from '@driftengine/core';
import type { FrameResource, PassContext, PassDefinition, PassDevice } from '@driftengine/core';
import { createUiBatch, resetUiBatch } from './uiBatch.ts';
import type { UiBatch } from './uiBatch.ts';
import { createUiGl } from './uiPassGl.ts';
import type { UiDrawn } from './uiPassGl.ts';
import { createUiGpu } from './uiPassGpu.ts';
import type { UiGpu } from './uiPassGpu.ts';
import type { UiStore } from './uiStore.ts';

/** What a pass of an interface is for: over a finished frame, or standing in the world. */
export interface UiPassOptions {
  readonly label?: string;
  /** Stands among the things of a scene, which can be in front of it. It writes no depth of its own. */
  readonly inWorld?: boolean;
  /**
   * What of the frame the pass is said to read, for the order that gives it: one that says `colorSnapshot` is drawn after
   * the upscale of a reconstructed frame, at the canvas's own size, where it would otherwise be drawn small and enlarged.
   */
  readonly reads?: readonly FrameResource[];
}

/**
 * An interface as a pass of the frame: fill its batch, say where it stands, and hand it to `renderer.drawPass`. As often in
 * a frame as there is something else to show: each draw keeps what the batch held where it was asked for.
 */
export interface UiPass extends PassDefinition {
  readonly batch: UiBatch;
  /** How much brighter it is drawn than it was picked. 1 over a finished frame. */
  gain: number;
  reset(): void;
  /** The whole of a screen of so many pixels, its origin at the top left. */
  setScreen(width: number, height: number): void;
  /** A world seen through a camera: its view and projection in one, as the camera has it. */
  setCamera(viewProjection: ArrayLike<number>): void;
}

/** Make a pass over a store of letters and pictures, for `renderer.registerPass`. Several can share one store. */
export function createUiPass(store: UiStore, options: UiPassOptions = {}): UiPass {
  const { label = 'ui2d.interface', inWorld = false } = options;
  const batch = createUiBatch();
  const from = new Float32Array(16);
  const toClip = new Float32Array(16);
  let correction: Float32Array | null = null;
  let gl: UiDrawn | null = null;
  let gpu: UiGpu | null = null;
  /** What is in the batch now, kept for a draw to come. Answers -1 where it is empty. */
  const hold = (round: number | null): number => {
    if (gpu === null || correction === null || batch.count === 0) return -1;
    multiply(correction, from, toClip);
    return gpu.keep(round, batch, toClip, pass.gain);
  };

  const pass: UiPass = {
    label,
    ...(options.reads === undefined ? {} : { reads: options.reads }),
    batch,
    gain: 1,
    reset: () => resetUiBatch(batch),
    setScreen(width, height) {
      from.fill(0);
      from[0] = 2 / Math.max(1, width);
      from[5] = -2 / Math.max(1, height);
      from[12] = -1;
      from[13] = 1;
      from[15] = 1;
    },
    setCamera: (viewProjection) => from.set(viewProjection),
    init(device: PassDevice) {
      correction = device.clipCorrection;
      store.use(device);
      if (device.backend === 'webgl2') gl = createUiGl(device.gl, store, inWorld, label);
      else {
        gpu = createUiGpu(device.device, store, inWorld, label);
        gpu.ready(device.format, device.depthFormat, device.samples);
      }
    },
    /* The frame's target changed while the game runs: its pipelines are chosen per target, so keep the rest and warm them. */
    reconfigure(device: PassDevice) {
      correction = device.clipCorrection;
      if (device.backend === 'webgpu')
        gpu?.ready(device.format, device.depthFormat, device.samples);
    },
    /* Nothing to keep on WebGL2, which draws where it is asked. */
    keepDraw: hold,
    draw(ctx: PassContext) {
      const transform = interfaceGrade(ctx.outputTransform);
      if (ctx.backend === 'webgl2') {
        if (batch.count === 0 || correction === null) return;
        store.sync();
        multiply(correction, from, toClip);
        gl?.draw(batch, toClip, pass.gain, transform);
        return;
      }
      /* Not asked to keep by whoever draws it by hand or from inside a pass of their own: what it holds now. */
      const kept = ctx.kept ?? hold(null);
      if (kept < 0) return;
      store.sync();
      gpu?.draw(ctx, kept, transform);
    },
    dispose() {
      gl?.dispose();
      gpu?.dispose();
      gl = gpu = null;
    },
  };
  return pass;
}

/** Column-major `a * b`. */
function multiply(a: Float32Array, b: Float32Array, out: Float32Array): void {
  for (let c = 0; c < 4; c += 1)
    for (let r = 0; r < 4; r += 1) {
      let sum = 0;
      for (let k = 0; k < 4; k += 1) sum += (a[k * 4 + r] as number) * (b[c * 4 + k] as number);
      out[c * 4 + r] = sum;
    }
}
