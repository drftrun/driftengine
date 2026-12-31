/**
 * A device, a configured canvas, and loss adapted to the shape the renderer already handles.
 *
 * Everything WebGPU-specific about *owning* a drawing surface lives here, so that
 * `webgpu/renderer.ts` is about drawing and this is about the context it draws into. The
 * split matters because these two fail for unrelated reasons: a device is lost by a driver
 * reset the page did not cause, and a frame is wrong because of something the frame did.
 */

import type { DisplayRange, DisplayRangeChoice } from '../../displayRange.ts';
import { hearDevice } from '../../compiledSince.ts';
import { countDevice } from '../../heldMemory.ts';
import type { HeldMemory } from '../../heldMemory.ts';
import { waitAfterLong } from './waitAfterLong.ts';

/** A canvas nobody asked to extend. */
const STANDARD_RANGE: DisplayRangeChoice = {
  range: 'standard',
  reason: 'highDynamicRange was not asked for',
};

/** What the renderer needs from the canvas it draws into, with the API's shape absorbed. */
export interface GpuSurface {
  readonly device: GPUDevice;
  readonly context: GPUCanvasContext;
  /**
   * The canvas being drawn into.
   *
   * Carried because the renderer's public measurements are questions about it and nothing
   * else: `cssWidth` and `cssHeight` are its CSS box, `aspect` its drawing buffer. WebGL2
   * answers them off `this.canvas` and a second backend has to answer the same questions
   * from somewhere.
   */
  readonly canvas: HTMLCanvasElement;
  /** The swap chain's format, which every render pipeline has to be built against. */
  readonly format: GPUTextureFormat;
  /** The range the canvas was configured in, and why. See `displayRange.ts`. */
  readonly displayRange: DisplayRange;
  readonly displayRangeReason: string;
  /** The range a profile would be shown in on this display, asked the way the canvas was first configured. */
  rangeFor(profile: RangeProfile): DisplayRangeChoice;
  /** The swap chain's format for a range: what a pipeline drawing to the canvas would have to be built against. */
  formatFor(choice: DisplayRangeChoice): GPUTextureFormat;
  /**
   * The canvas configured again for another range or for showing the page beneath it, after a quality changed while the
   * game runs: from the next texture it hands out. The caller has the pipelines that draw into it ready by then.
   */
  reconfigureTo(choice: DisplayRangeChoice, overPage: boolean): void;
  /** Whether the device has gone. Read per frame; never throws. */
  readonly lost: boolean;
  /** Called when the device is lost. Fires immediately if it already has been. */
  onLost(listener: () => void): void;
  /** Called once a lost device can be replaced: when the card can be had again. */
  onReplaceable(listener: () => void): void;
  /** What is held on the device, and who hears when there was no more. */
  readonly memory: HeldMemory;
  /** Resize the drawing buffer and reconfigure the swap chain. */
  configure(width: number, height: number): void;
  /** Tear down on purpose. A disposed surface never reports a loss. */
  dispose(): void;
}

/**
 * Take a canvas and a device, and hand back the surface the renderer draws into.
 *
 * **Device loss is a promise, and that is a different shape from the event WebGL gives.**
 * `webglcontextlost` fires once and is missed by anybody not already listening;
 * `device.lost` is a promise that resolves once, never rejects, and stays resolved. A
 * renderer constructed after the loss therefore gets no event at all from the WebGL-shaped
 * mental model, and would draw into a dead device forever without ever being told.
 *
 * So the resolution is latched here and `onLost` fires immediately for a listener that
 * arrives late. Adapting it once, at the boundary, is why no call site has to know that the
 * two APIs disagree about what a failure looks like — the same argument `contextLoss.ts`
 * makes for owning the WebGL half rather than letting a game listen for it.
 *
 * **Disposal is not loss.** Tearing a surface down calls `destroy()`, which resolves
 * `device.lost` exactly as a driver reset would. Reporting that to listeners would tell a
 * consumer its GPU had failed every time it unmounted a canvas on purpose, so a disposed
 * surface stays silent.
 */
/** What decides the range a profile is shown in. See `chooseDisplayRange`. */
export interface RangeProfile {
  readonly highDynamicRange: boolean;
  readonly screenEffects: boolean;
  readonly hdrScene: boolean;
}

export function createGpuSurface(
  canvas: HTMLCanvasElement,
  device: GPUDevice,
  /** The range the profile and the display allow (`chooseDisplayRange`); standard unless given. */
  wanted: DisplayRangeChoice = STANDARD_RANGE,
  /** Whether the page shows through, so the browser blends the canvas over it. */
  overPage = false,
  /** How a profile's range is chosen on this display; the first one's answer stands where none is given. */
  chooseRange: (profile: RangeProfile) => DisplayRangeChoice = () => wanted,
): GpuSurface {
  waitAfterLong(device);
  hearDevice(device);
  const memory = countDevice(device);
  const context = canvas.getContext('webgpu') as GPUCanvasContext | null;
  if (context === null) {
    throw new Error('createGpuSurface: the canvas would not give a webgpu context');
  }

  /*
   * **A high range is half floats with extended tone mapping**: a value of 1 is the display's
   * paper white, and what lies above it is shown up to the display's peak instead of clipped. The
   * colour space stays sRGB, so the composite's encoding is the one it always wrote, carried past 1.
   */
  const formatFor = (choice: DisplayRangeChoice): GPUTextureFormat =>
    choice.range === 'high' ? 'rgba16float' : navigator.gpu.getPreferredCanvasFormat();
  let extended = wanted.range === 'high';
  let format: GPUTextureFormat = formatFor(wanted);
  let range: DisplayRangeChoice = wanted;
  let showsPage = overPage;
  const listeners: (() => void)[] = [];
  let lost = false;
  let disposed = false;
  const replaceable: (() => void)[] = [];
  let isAsking = false;
  /** Ask for the card until there is one, a little longer each time, and for no more than some two minutes: a browser that has given up on a card gives none again. */
  const whenReplaceable = async (): Promise<void> => {
    if (isAsking) return;
    isAsking = true;
    for (let wait = 0; wait <= 32_000; wait = wait === 0 ? 500 : wait * 2) {
      await new Promise((done) => setTimeout(done, wait));
      const adapter = await navigator.gpu.requestAdapter().catch(() => null);
      if (disposed) return;
      if (adapter === null) continue;
      isAsking = false;
      for (const listener of replaceable.splice(0)) listener();
      return;
    }
  };

  void device.lost.then(() => {
    if (disposed) return;
    lost = true;
    for (const listener of listeners) listener();
    if (replaceable.length > 0) void whenReplaceable();
  });

  /*
   * **Say what the device rejected, because otherwise nothing does.**
   *
   * WebGPU does not throw on a bad resource. `createBindGroup` with a mismatched sample type
   * returns an object that is invalid, every pass built on it records nothing, and the frame
   * still presents — so the failure arrives as a picture that is merely wrong, and gets
   * attributed to shaders, matrices and orientation in that order. That is not hypothetical:
   * the shadow peel cost three implementations across two sessions, all of them measuring the
   * frame produced by a pass that could not run, and one line of this would have named it.
   * The water shader's invalid pipeline was the same silence.
   *
   * **Measured, because when it arrives decides whether it is any use.** Making the peel's
   * exact mistake and listening gives *nothing* at `createBindGroup` — Dawn defers it — and
   * then three messages at `queue.submit`, root cause first:
   *
   *     None of the supported sample types (UnfilterableFloat|Depth) of
   *       [Texture "shadow.static"] match the expected sample types (Float).
   *     [Invalid BindGroup (unlabeled)] is invalid due to a previous error.
   *     [Invalid CommandBuffer] is invalid due to a previous error.
   *
   * So the useful line is there, and it is there a frame later than the call that caused it.
   * **Label every resource**, because that first message is only readable thanks to
   * `shadow.static` being one.
   *
   * `console.error` rather than a throw, and for that reason: submission is inside the frame
   * loop, and the house rule is that nothing throws there. Once per distinct message, because
   * an invalid bind group set per draw arrives every frame — the same argument `warnedFull`
   * makes in the renderer.
   */
  const said = new Set<string>();
  device.addEventListener('uncapturederror', (event) => {
    const { error } = event as GPUUncapturedErrorEvent;
    const message = error.message;
    if (disposed) return;
    /* A card that is full is no mistake of whoever asked, and there is something to be done about it: a level lower, a picture let go of. */
    const isFull =
      typeof GPUOutOfMemoryError !== 'undefined' && error instanceof GPUOutOfMemoryError;
    if (isFull) memory.ranOut();
    if (said.has(message)) return;
    said.add(message);
    if (isFull) {
      const mb = Math.round(memory.read().total / 1_048_576).toLocaleString('en');
      console.error(
        `[driftengine] the graphics card has no memory left for what was asked (${mb} MB are held here). See onOutOfMemory:\n${message}`,
      );
      return;
    }
    console.error(`[driftengine] the GPU rejected something, and drew nothing for it:\n${message}`);
  });

  const configure = (width: number, height: number): void => {
    if (disposed) return;
    canvas.width = width;
    canvas.height = height;
    /*
     * `opaque` unless the page is to show through (`transparentCanvas`): it is the path a
     * compositor can take without a blend.
     */
    const alphaMode = showsPage ? 'premultiplied' : 'opaque';
    context.configure(
      extended
        ? { device, format, alphaMode, toneMapping: { mode: 'extended' } }
        : { device, format, alphaMode },
    );
  };

  /**
   * Configure, and fall back to the standard range where the browser would not take the extended one. **Read back,
   * because a browser that does not know the option ignores it** and draws the standard range from an extended-range
   * frame, clipped at paper white, which is the frame a game would grade for the standard range if it knew. So it is told.
   */
  const settle = (choice: DisplayRangeChoice): void => {
    extended = choice.range === 'high';
    format = formatFor(choice);
    range = choice;
    configure(canvas.width, canvas.height);
    if (extended && context.getConfiguration?.()?.toneMapping?.mode !== 'extended') {
      range = { range: 'standard', reason: 'this browser has no extended-range canvas' };
    }
  };
  settle(wanted);

  return {
    device,
    context,
    canvas,
    get format() {
      return format;
    },
    get displayRange() {
      return range.range;
    },
    get displayRangeReason() {
      return range.reason;
    },
    rangeFor: chooseRange,
    formatFor,
    reconfigureTo(choice: DisplayRangeChoice, page: boolean): void {
      showsPage = page;
      settle(choice);
    },
    get lost() {
      return lost;
    },
    memory,
    onLost(listener: () => void): void {
      /* Late is the normal case for a renderer built after a driver reset, not an edge one. */
      if (lost) {
        listener();
        return;
      }
      listeners.push(listener);
    },
    onReplaceable(listener: () => void): void {
      replaceable.push(listener);
      if (lost) void whenReplaceable();
    },
    configure,
    dispose(): void {
      if (disposed) return;
      disposed = true;
      listeners.length = 0;
      replaceable.length = 0;
      context.unconfigure();
      device.destroy();
    },
  };
}
