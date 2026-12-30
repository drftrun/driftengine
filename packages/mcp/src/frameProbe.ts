/**
 * What runs in the page before any of the game's own scripts, to say when it draws and what that costs.
 *
 * Two functions, sent to the browser as their own source, so neither may name anything outside itself:
 * a module's import or constant does not exist where they run. They are written as functions, and not as
 * a string, so that the compiler reads them.
 */
interface Seen {
  __driftengineRenderer?: (renderer: SeenRenderer) => void;
  __driftengineSeen?: SeenRenderer;
  __driftengineDrawn?: boolean;
  __driftengineFrames?: Frames;
}

export interface SeenRenderer {
  beginFrame(...args: unknown[]): unknown;
  endFrame(...args: unknown[]): unknown;
  readonly gpuTimer?: { beginFrame(): boolean };
}

/** Milliseconds, one a frame: from one to the next, spent on the processor, and spent on the GPU. */
export interface Frames {
  readonly between: number[];
  readonly making: number[];
  readonly gpu: number[];
}

/**
 * Says when a frame has been drawn by the renderer `createRenderer` made, and keeps that renderer. A page
 * that makes its own is known by a canvas on it that has been given a context for three seconds.
 */
export function watchDrawing(): void {
  const page = globalThis as Seen;
  const told = page.__driftengineRenderer;
  page.__driftengineRenderer = (renderer) => {
    told?.(renderer);
    page.__driftengineSeen = renderer;
    const end = renderer.endFrame.bind(renderer);
    renderer.endFrame = (...args) => {
      page.__driftengineDrawn = true;
      return end(...args);
    };
  };
  const prototype = HTMLCanvasElement.prototype as { getContext: (...args: unknown[]) => unknown };
  const getContext = prototype.getContext;
  prototype.getContext = function (this: HTMLCanvasElement, ...args: unknown[]) {
    const context = getContext.apply(this, args);
    if (context !== null && (args[0] === 'webgpu' || args[0] === 'webgl2')) {
      setTimeout(() => {
        if (this.isConnected && page.__driftengineSeen === undefined)
          page.__driftengineDrawn = true;
      }, 3000);
    }
    return context;
  };
}

/**
 * Times every frame, whatever the game does about timing itself.
 *
 * The processor's share is from the frame's callback to the end of `endFrame`. **The GPU's is asked of
 * the GPU**, with queries put around what the page sends it: on WebGPU from the start of a command
 * buffer's first pass to the end of its last, and on WebGL2 around the frame's callback. One frame in
 * four is asked about, so that asking is not what is measured. **A game that times its own frames is
 * kept from it meanwhile**: its timer answers nothing, which every device without one also does.
 */
export function timeFrames(): void {
  const page = globalThis as Seen;
  const taken: Frames = { between: [], making: [], gpu: [] };
  page.__driftengineFrames = taken;
  const EVERY = 4;
  let frame = 0;
  let woke = 0;
  let last = 0;
  let gl: WebGL2RenderingContext | null = null;
  let timer: { readonly TIME_ELAPSED_EXT: number; readonly GPU_DISJOINT_EXT: number } | null = null;
  let query: WebGLQuery | null = null;
  const asked: { readonly query: WebGLQuery; readonly frame: number }[] = [];
  let summing = { frame: 0, total: 0 };

  /** What WebGL2 has answered since: a frame's callbacks added up, once another frame's begins. */
  const listen = (on: WebGL2RenderingContext, disjoint: GLenum): void => {
    while (asked[0] !== undefined) {
      const [{ query: oldest, frame: of }] = asked as [(typeof asked)[0]];
      if (on.getQueryParameter(oldest, on.QUERY_RESULT_AVAILABLE) !== true) return;
      asked.shift();
      if (of !== summing.frame) {
        if (summing.total > 0) taken.gpu.push(summing.total / 1e6);
        summing = { frame: of, total: 0 };
      }
      if (on.getParameter(disjoint) !== true) {
        summing.total += on.getQueryParameter(oldest, on.QUERY_RESULT) as number;
      }
      on.deleteQuery(oldest);
    }
  };

  const next = globalThis.requestAnimationFrame.bind(globalThis);
  let shown = -1;
  globalThis.requestAnimationFrame = (callback) =>
    next((time) => {
      /* A page may have several callbacks in a frame, and the browser gives each the same time. */
      if (time !== shown) {
        shown = time;
        woke = performance.now();
        frame++;
        if (gl !== null && timer !== null) listen(gl, timer.GPU_DISJOINT_EXT);
      }
      if (gl !== null && timer !== null && frame % EVERY === 0 && query === null) {
        query = gl.createQuery();
        if (query !== null) gl.beginQuery(timer.TIME_ELAPSED_EXT, query);
      }
      try {
        callback(time);
      } finally {
        if (gl !== null && timer !== null && query !== null) {
          gl.endQuery(timer.TIME_ELAPSED_EXT);
          asked.push({ query, frame });
          query = null;
        }
      }
    });

  const told = page.__driftengineRenderer;
  page.__driftengineRenderer = (renderer) => {
    told?.(renderer);
    /* One timer at a time: WebGL2 has room for one query, and a game's own would be an error in it. */
    if (renderer.gpuTimer !== undefined) renderer.gpuTimer.beginFrame = () => false;
    const begin = renderer.beginFrame.bind(renderer);
    const end = renderer.endFrame.bind(renderer);
    renderer.beginFrame = (...args) => {
      if (woke === 0) woke = performance.now();
      return begin(...args);
    };
    renderer.endFrame = (...args) => {
      const result = end(...args);
      const now = performance.now();
      if (last !== 0) taken.between.push(now - last);
      taken.making.push(now - woke);
      last = now;
      return result;
    };
  };

  const canvas = HTMLCanvasElement.prototype as { getContext: (...args: unknown[]) => unknown };
  const getContext = canvas.getContext;
  canvas.getContext = function (this: HTMLCanvasElement, ...args: unknown[]) {
    const context = getContext.apply(this, args);
    if (args[0] === 'webgl2' && context !== null && gl === null && this.isConnected) {
      gl = context as WebGL2RenderingContext;
      timer = gl.getExtension('EXT_disjoint_timer_query_webgl2');
    }
    return context;
  };

  if (typeof GPUAdapter === 'undefined') return;
  const MOST_PASSES = 64;
  const MOST_BUFFERS = 16;
  /**
   * Two frames asked about, one after the other, for what the second one cost.
   *
   * A frame's first pass can begin while the GPU is still at the one before, and all it then does is
   * wait. So the second's time is counted from where the first ended.
   */
  interface Asked {
    readonly first: number;
    readonly spans: { readonly frame: number; readonly began: number; readonly ended: number }[];
    waiting: number;
    /** Some of it could not be asked about, so the total would be a part given as the whole. */
    part: boolean;
  }
  interface Timing {
    readonly queries: GPUQuerySet;
    readonly resolved: GPUBuffer;
    readonly free: GPUBuffer[];
  }
  interface Encoding {
    readonly timing: Timing;
    readonly of: Asked;
    readonly frame: number;
    passes: number;
  }
  const timings = new WeakMap<GPUDevice, Timing>();
  const encoding = new WeakMap<GPUCommandEncoder, Encoding>();
  const sent = new WeakMap<GPUCommandBuffer, Encoding & { readonly buffer: GPUBuffer }>();
  let current: Asked | null = null;

  const requestDevice = GPUAdapter.prototype.requestDevice;
  GPUAdapter.prototype.requestDevice = async function (descriptor = {}) {
    const features = new Set(descriptor.requiredFeatures ?? []);
    const can = this.features.has('timestamp-query');
    if (can) features.add('timestamp-query');
    const wanted = { ...descriptor, requiredFeatures: [...features] };
    const device = await requestDevice.call(this, wanted);
    if (!can) return device;
    const size = (MOST_PASSES + 1) * 8;
    /* `GPUBufferUsage`, by value: the DOM library declares the type and not the constants. */
    const [MAP_READ, COPY_SRC, COPY_DST, QUERY_RESOLVE] = [0x1, 0x4, 0x8, 0x200];
    const readable = { size, usage: COPY_DST | MAP_READ };
    timings.set(device, {
      queries: device.createQuerySet({ type: 'timestamp', count: MOST_PASSES + 1 }),
      resolved: device.createBuffer({ size, usage: QUERY_RESOLVE | COPY_SRC }),
      free: Array.from({ length: MOST_BUFFERS }, () => device.createBuffer(readable)),
    });
    return device;
  };

  const createCommandEncoder = GPUDevice.prototype.createCommandEncoder;
  GPUDevice.prototype.createCommandEncoder = function (descriptor) {
    const encoder = createCommandEncoder.call(this, descriptor);
    const timing = timings.get(this);
    if (timing === undefined || frame === 0) return encoder;
    if (current !== null && frame > current.first + 1) current = null;
    /* Only once the last two asked about have answered in full: every buffer is then free. */
    if (current === null && frame % EVERY === 0 && timing.free.length === MOST_BUFFERS) {
      current = { first: frame, spans: [], waiting: 0, part: false };
    }
    if (current !== null) encoding.set(encoder, { timing, of: current, frame, passes: 0 });
    return encoder;
  };
  /* The first query is when the first pass began, and each after it is when one ended. */
  const timed = <D extends object>(encoder: GPUCommandEncoder, as: D): D => {
    const state = encoding.get(encoder);
    if (state === undefined) return as;
    if (state.passes === MOST_PASSES) {
      state.of.part = true;
      return as;
    }
    const first = state.passes++ === 0 ? { beginningOfPassWriteIndex: 0 } : {};
    const { queries: querySet } = state.timing;
    return { ...as, timestampWrites: { querySet, ...first, endOfPassWriteIndex: state.passes } };
  };
  const beginRenderPass = GPUCommandEncoder.prototype.beginRenderPass;
  GPUCommandEncoder.prototype.beginRenderPass = function (descriptor) {
    return beginRenderPass.call(this, timed(this, descriptor));
  };
  const beginComputePass = GPUCommandEncoder.prototype.beginComputePass;
  GPUCommandEncoder.prototype.beginComputePass = function (descriptor) {
    return beginComputePass.call(this, timed(this, descriptor ?? {}));
  };
  const finish = GPUCommandEncoder.prototype.finish;
  GPUCommandEncoder.prototype.finish = function (descriptor) {
    const state = encoding.get(this);
    if (state === undefined || state.passes === 0) return finish.call(this, descriptor);
    const { timing, passes } = state;
    const buffer = timing.free.pop();
    if (buffer === undefined) {
      state.of.part = true;
      return finish.call(this, descriptor);
    }
    this.resolveQuerySet(timing.queries, 0, passes + 1, timing.resolved, 0);
    this.copyBufferToBuffer(timing.resolved, 0, buffer, 0, (passes + 1) * 8);
    const commands = finish.call(this, descriptor);
    state.of.waiting++;
    sent.set(commands, { ...state, buffer });
    return commands;
  };
  const submit = GPUQueue.prototype.submit;
  GPUQueue.prototype.submit = function (commands) {
    const list = [...commands];
    submit.call(this, list);
    for (const each of list) {
      const read = sent.get(each);
      if (read === undefined) continue;
      const { buffer, passes, timing, of, frame: drawn } = read;
      const bytes = (passes + 1) * 8;
      const MAP_MODE_READ = 0x1;
      void buffer
        .mapAsync(MAP_MODE_READ)
        .then(() => {
          const at = [...new BigUint64Array(buffer.getMappedRange(0, bytes))].map(Number);
          buffer.unmap();
          of.spans.push({ frame: drawn, began: at[0] as number, ended: Math.max(...at.slice(1)) });
        })
        .catch(() => {
          of.part = true;
        })
        .then(() => {
          timing.free.push(buffer);
          of.waiting--;
          if (of.waiting > 0 || of.part || of.spans.some(({ began }) => began === 0)) return;
          let busy = 0;
          let until = 0;
          for (const { frame: which, began, ended } of of.spans.sort((a, b) => a.began - b.began)) {
            if (which !== of.first) busy += Math.max(0, ended - Math.max(began, until));
            until = Math.max(until, ended);
          }
          if (busy > 0) taken.gpu.push(busy / 1e6);
        });
    }
  };
}

/** A function as the browser is given it: its own source, called with what can be written as JSON, and what it answers. */
export const inPage = <G extends readonly unknown[]>(
  probe: (...given: G) => unknown,
  ...given: G
): string =>
  /* A compiler that keeps functions' names calls this for each, and there is none in the page. */
  `(() => { const __name = (made) => made; return (${probe.toString()})(${given.map((one) => JSON.stringify(one)).join(', ')}); })();`;
