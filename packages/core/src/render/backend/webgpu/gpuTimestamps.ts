/**
 * What a WebGPU frame cost, from the GPU rather than from a clock.
 *
 * **This backend shipped without one, and that is why a phone was slow for a release without
 * anybody being able to say by how much.** `WebGpuRenderer.gpuTimer` was a stub reporting
 * `available: false` and `null` forever, so every GPU figure this project has ever quoted came
 * from WebGL2 — the backend phones do not use. The consumer's own rule is that a
 * GPU verdict needs `gpuSamples > 0`, which on the shipping backend could never be satisfied,
 * so the frame meter, the FPS report and the diagnostics bundle all had a hole exactly where
 * the answer was.
 *
 * **Nothing here is new API.** It implements `FrameTimer`, the same interface `GpuTimer`
 * implements over `EXT_disjoint_timer_query_webgl2`, so the game that already calls
 * `beginFrame`, `begin('rest')`, `end`, `endFrame` and `poll` starts getting numbers without
 * one line changing over there. A game that only polls has them too: `FrameBrackets`.
 *
 * **The one shape difference, and it is forced by the API.** WebGL2 brackets an arbitrary run
 * of commands with `TIME_ELAPSED_EXT`. WebGPU cannot: a timestamp is written at the start and
 * the end of a *render pass*, declared on the pass descriptor. So the bracket becomes an
 * attribution rather than a measurement — `begin(slot)` records which slot is open,
 * `writesFor` hands the next query pair to each pass the renderer opens and remembers where it
 * belonged, and the readback sums the pass deltas per slot. A pass drawn without calling
 * `writesFor` was GPU time the total silently omitted, the one way to get a wrong number out of
 * this rather than no number: hair and cloth, which are compute, went missing from every frame
 * until 4.30.0. So while it times, the device's own encoders ask for whoever did not: `watch`.
 *
 * **Never blocks.** A frame resolves its queries into a staging buffer and asks for the
 * mapping; the answer lands a frame or two later and is reported then. A timer that waited for
 * its own frame would be a stall, which is the one thing a profiler must not add.
 */
import { FrameBrackets, warnNoTimings, type FrameTimer } from '../timer.ts';
import { GPU_SLOTS, type GpuSample, type GpuSlot } from '../../gpuTimer.ts';

/**
 * Passes one frame may time.
 *
 * A fight measured by a consumer runs thirty to forty-five: two sun layers, six lamp faces and their resolves, the frame,
 * six half-size beam passes, the depth and the cull, eleven of bloom and the composite, and mirrors, occlusion and mip
 * chains on top at its finest. Thirty-two dropped the last of them, which are bloom and the composite, the passes a reader
 * of a frame wants most. A hundred and twenty-eight is 2 KB of queries and room for a frame much heavier than that.
 */
const MAX_TIMED_PASSES = 128;
const QUERIES_PER_PASS = 2;
const BYTES_PER_QUERY = 8;
const NS_PER_MS = 1e6;

/** Resolved frames waiting for `poll`. Past this a frame is skipped rather than queued. */
const POOL_DEPTH = 4;

/*
 * Numeric rather than `GPUBufferUsage.*`, matching the rest of this directory. Those globals
 * do not exist under vitest, and a timer that cannot be constructed in a test is a timer whose
 * arithmetic nobody checks.
 */
const USAGE_QUERY_RESOLVE = 0x0200;
const USAGE_COPY_SRC = 0x0004;
const USAGE_COPY_DST = 0x0008;
const USAGE_MAP_READ = 0x0001;
const MAP_MODE_READ = 0x0001;

/**
 * How much longer than the wall clock a frame's GPU time may read before it is not believed, and how many such frames in a
 * row before the timer stops. A frame's passes all ran between the frame being begun and its timestamps coming back, so
 * more than that is a browser inventing numbers: one on one laptop read 3,300 ms of GPU time for frames of 170. What it
 * gives up is a frame whose readback was quick and whose passes overlapped a great deal, which the slack allows for.
 */
const PLAUSIBLE_FACTOR = 1.25;
const PLAUSIBLE_SLACK_MS = 5;
const IMPLAUSIBLE_IN_A_ROW = 3;
/**
 * How many frame intervals a frame's GPU time may read. A GPU that really took longer than frames come could not keep them
 * coming, so a steady rate bounds it, where a readback's lateness does not: it lands frames on, and the wait holds anything.
 * One phone's browser read 64 ms a frame at sixty a second. Twice the interval, and the slack above, leaves a frame that
 * began a stall its own time.
 */
const STEADY_FACTOR = 2;
/** How fast the interval follows the frames: about the last ten. */
const INTERVAL_FOLLOWS = 0.1;

/** The platform's clock, for how long a frame's readback took: a measurement of the device, never of a simulation. */
// platform: browser default — a profiler compares the GPU's clock with the wall's, which only the platform keeps
const wallNow = (): number => performance.now();

/** Slot to index, so a frame's attribution is a `Uint8Array` and costs no allocation. */
const SLOT_INDEX: Readonly<Record<GpuSlot, number>> = { shadows: 0, reflection: 1, rest: 2 };

export class GpuTimestamps implements FrameTimer {
  /** Whether the adapter offered `timestamp-query` and a consumer asked for it. */
  private readonly capable: boolean;
  /** Whether what it reads is believable: see `PLAUSIBLE_FACTOR`. */
  private trusted = true;
  private implausibleInARow = 0;
  /** Frames whose GPU time could not have happened in the time they took. Reported, never silently dropped. */
  implausibleDrops = 0;

  /**
   * False where the adapter withheld `timestamp-query`, which is a normal state, and from the moment its timestamps proved
   * not believable here: no number is a better answer than an invented one.
   */
  get available(): boolean {
    return this.capable && this.trusted;
  }

  private readonly querySet: GPUQuerySet | null = null;
  private readonly resolveBuffer: GPUBuffer | null = null;
  private readonly readBuffer: GPUBuffer | null = null;
  private readonly sampleEvery: number;

  /** Which slot each timed pass of the frame being recorded belongs to, and the name it was drawn under. */
  private readonly passSlots = new Uint8Array(MAX_TIMED_PASSES);
  private readonly passNames: string[] = new Array<string>(MAX_TIMED_PASSES).fill('unnamed');
  private readonly inFlightNames: string[] = new Array<string>(MAX_TIMED_PASSES).fill('unnamed');
  /** When the frame being recorded began, and when the one in flight did, on the wall clock. */
  private began = 0;
  private inFlightBegan = 0;
  /** When the last frame began on the wall clock, and how far apart frames come, over about the last ten. */
  private lastBegun = 0;
  private interval = 0;
  /** The same, for the frame whose readback is in flight; the recorder reuses the other. */
  private readonly inFlightSlots = new Uint8Array(MAX_TIMED_PASSES);
  private passCount = 0;
  private inFlightCount = 0;

  private openSlot: GpuSlot | null = null;
  private readonly brackets: FrameBrackets;
  private frame = 0;
  private measuring = false;
  /** Whether this frame's queries have already been copied out; a second copy is a no-op. */
  private resolved = false;
  private readbackBusy = false;

  private readonly pending: GpuSample[] = [];
  private lastSample: GpuSample | null = null;

  get sampling(): boolean {
    return this.measuring;
  }

  constructor(
    device: GPUDevice,
    enabled = false,
    sampleEvery = 8,
    private readonly now: () => number = wallNow,
  ) {
    this.sampleEvery = Math.max(1, Math.floor(sampleEvery));
    /*
     * Both halves, and `enabled` is the one that matters. A timer costs two queries a pass and
     * attaches a block to every pass descriptor in the frame, so an implementation that
     * disagrees about any of it invalidates the command buffer and the frame draws nothing.
     * That risk belongs to whoever asked to measure, never to every consumer by default.
     */
    this.capable = enabled && (device.features?.has('timestamp-query') ?? false);
    this.brackets = new FrameBrackets(this.capable);
    if (enabled && !this.capable) warnNoTimings('`timestamp-query`');
    if (!this.capable) return;

    const count = MAX_TIMED_PASSES * QUERIES_PER_PASS;
    const bytes = count * BYTES_PER_QUERY;
    this.querySet = device.createQuerySet({ label: 'gpu.timestamps', type: 'timestamp', count });
    /*
     * Two buffers, because one cannot be both. `QUERY_RESOLVE` is where the driver writes and
     * `MAP_READ` is what this side may look at, and the flags are mutually exclusive.
     */
    this.resolveBuffer = device.createBuffer({
      label: 'gpu.timestamps.resolve',
      size: bytes,
      usage: USAGE_QUERY_RESOLVE | USAGE_COPY_SRC,
    });
    this.readBuffer = device.createBuffer({
      label: 'gpu.timestamps.read',
      size: bytes,
      usage: USAGE_COPY_DST | USAGE_MAP_READ,
    });
    this.unwatch = this.watch(device);
  }

  /** Takes `watch` off the device again. */
  private readonly unwatch: () => void = () => {};

  /**
   * Have every encoder of this device time the passes that did not ask to be, under their labels: a package's, a caller's own
   * compute, and any of the renderer's that forgets. A pass that brings queries of its own keeps them.
   *
   * On the device rather than handed to each that opens a pass, because those are in other packages and in games, and one
   * that is not told is time nobody misses. Only on a device that is timed, and off it again with the timer.
   */
  private watch(device: GPUDevice): () => void {
    const create = device.createCommandEncoder as typeof device.createCommandEncoder | undefined;
    if (create === undefined) return () => {};
    const watched = (descriptor?: GPUCommandEncoderDescriptor): GPUCommandEncoder => {
      const encoder = create.call(device, descriptor);
      const { beginComputePass, beginRenderPass } = encoder;
      encoder.beginComputePass = (d) =>
        beginComputePass.call(encoder, this.timed(d) as GPUComputePassDescriptor | undefined);
      encoder.beginRenderPass = (d) =>
        beginRenderPass.call(encoder, this.timed(d) as GPURenderPassDescriptor);
      return encoder;
    };
    const had = Object.hasOwn(device, 'createCommandEncoder');
    device.createCommandEncoder = watched;
    return () => {
      if (device.createCommandEncoder !== watched) return;
      if (had) device.createCommandEncoder = create;
      else delete (device as Partial<GPUDevice>).createCommandEncoder;
    };
  }

  private timed(
    descriptor: GPUComputePassDescriptor | GPURenderPassDescriptor | undefined,
  ): GPUComputePassDescriptor | GPURenderPassDescriptor | undefined {
    if (descriptor?.timestampWrites !== undefined) return descriptor;
    const timestampWrites = this.writesFor(descriptor?.label);
    return timestampWrites === undefined ? descriptor : { ...descriptor, timestampWrites };
  }

  /**
   * Whether this frame is measured. Called once per frame, before any `begin`.
   *
   * Declines while a readback is still in flight, and that is not politeness: the read buffer
   * belongs to the driver until the mapping lands, and copying into a mapped buffer is a
   * validation error rather than a slow frame.
   */
  beginFrame(): boolean {
    if (this.querySet === null || !this.trusted) return false;
    const at = this.now();
    if (this.lastBegun > 0) {
      const gap = at - this.lastBegun;
      this.interval =
        this.interval === 0 ? gap : this.interval + (gap - this.interval) * INTERVAL_FOLLOWS;
    }
    this.lastBegun = at;
    if (!this.brackets.takes()) {
      this.measuring = false;
      return false;
    }
    const measured = this.frame % this.sampleEvery === 0;
    this.frame++;
    this.measuring = measured && !this.readbackBusy && this.pending.length < POOL_DEPTH;
    if (this.measuring) {
      this.passCount = 0;
      this.resolved = false;
      this.openSlot = null;
      this.began = this.now();
    }
    return this.measuring;
  }

  /** Open a bracket. Every pass opened until `end` is attributed to this slot. */
  begin(slot: GpuSlot): void {
    this.brackets.drawing(this);
    if (!this.measuring || this.openSlot !== null) return;
    this.openSlot = slot;
  }

  end(): void {
    this.openSlot = null;
  }

  /**
   * The query pair for the pass about to be opened, or undefined where there is nothing to
   * measure with.
   *
   * Undefined is a legal value for `timestampWrites`, so a caller passes this straight into
   * the descriptor without branching, and an unmeasured frame costs one property write.
   */
  writesFor(name?: string): GPURenderPassTimestampWrites | undefined {
    this.brackets.drawing(this);
    if (!this.measuring || this.resolved || this.querySet === null) return undefined;
    if (this.passCount >= MAX_TIMED_PASSES) return undefined;
    const index = this.passCount;
    this.passSlots[index] = SLOT_INDEX[this.openSlot ?? 'rest'];
    this.passNames[index] = name ?? 'unnamed';
    this.passCount++;
    return {
      querySet: this.querySet,
      beginningOfPassWriteIndex: index * QUERIES_PER_PASS,
      endOfPassWriteIndex: index * QUERIES_PER_PASS + 1,
    };
  }

  /**
   * Copy the frame's queries out, on the frame's own encoder, before it is submitted.
   *
   * The renderer calls this rather than `endFrame`, because by the time the consumer ends the
   * frame the encoder it would have to ride on has already been finished and submitted.
   */
  resolve(encoder: GPUCommandEncoder): void {
    if (!this.measuring || this.resolved || this.readbackBusy) return;
    if (this.querySet === null || this.resolveBuffer === null || this.readBuffer === null) return;
    if (this.passCount === 0) return;
    const count = this.passCount * QUERIES_PER_PASS;
    encoder.resolveQuerySet(this.querySet, 0, count, this.resolveBuffer, 0);
    encoder.copyBufferToBuffer(this.resolveBuffer, 0, this.readBuffer, 0, count * BYTES_PER_QUERY);
    this.resolved = true;
  }

  /**
   * The frame's last encoder has been submitted, which is what `endFrame` waits for: a buffer is not mapped while a copy into
   * it is still to be sent. The renderer calls it, and it ends the frames nobody else begins. A pass drawn after it, an
   * interface over the picture, counts with the next.
   */
  submitted(): void {
    if (this.brackets.drawn()) this.endFrame();
  }

  /** Close the frame and ask for the mapping. Nothing waits for it. */
  endFrame(): void {
    if (!this.measuring) return;
    this.measuring = false;
    this.openSlot = null;
    if (!this.resolved || this.readbackBusy) return;

    this.inFlightSlots.set(this.passSlots);
    for (let i = 0; i < this.passCount; i++) this.inFlightNames[i] = this.passNames[i] ?? 'unnamed';
    this.inFlightCount = this.passCount;
    this.inFlightBegan = this.began;
    this.readbackBusy = true;
    this.readBack();
  }

  private readBack(): void {
    const buffer = this.readBuffer;
    if (buffer === null) return;
    void buffer.mapAsync(MAP_MODE_READ).then(
      () => {
        const stamps = new BigUint64Array(buffer.getMappedRange());
        const parts = { shadows: 0, reflection: 0, rest: 0 };
        const passes: Record<string, number> = {};
        let written = false;
        let first = 0n;
        let last = 0n;
        for (let i = 0; i < this.inFlightCount; i++) {
          const started = stamps[i * QUERIES_PER_PASS] ?? 0n;
          const finished = stamps[i * QUERIES_PER_PASS + 1] ?? 0n;
          written ||= finished > 0n;
          /*
           * A pair the driver never wrote reads as two zeros, and a disjoint one can read
           * backwards. Both mean "no measurement", and neither is worth reporting as a
           * confident 0.0 — see `FrameTimer` on why an invented zero is the worst answer here.
           * One that began and ended on the same stamp is another thing: a browser rounds them,
           * Chrome to 65,536 ns, so it was shorter than that can tell.
           */
          if (finished <= started) continue;
          const slot = GPU_SLOTS[this.inFlightSlots[i] ?? 2] ?? 'rest';
          const ms = Number(finished - started) / NS_PER_MS;
          parts[slot] += ms;
          const name = this.inFlightNames[i] ?? 'unnamed';
          passes[name] = (passes[name] ?? 0) + ms;
          if (first === 0n || started < first) first = started;
          if (finished > last) last = finished;
        }
        buffer.unmap();
        if (written) this.weigh({ ...parts, passes }, Number(last - first) / NS_PER_MS);
        this.readbackBusy = false;
      },
      () => {
        /* A lost device or a cancelled mapping is not a reason to stop drawing. */
        this.readbackBusy = false;
      },
    );
  }

  /** Keep a sample if it could have happened in the time it took, and stop believing a browser that keeps saying otherwise. */
  private weigh(sample: GpuSample, spanMs: number): void {
    const waited = (this.now() - this.inFlightBegan) * PLAUSIBLE_FACTOR + PLAUSIBLE_SLACK_MS;
    const steady = this.interval > 0 ? this.interval * STEADY_FACTOR + PLAUSIBLE_SLACK_MS : waited;
    const allowed = Math.min(waited, steady);
    const total = sample.shadows + sample.reflection + sample.rest;
    if (spanMs <= allowed && total <= allowed * 4) {
      this.implausibleInARow = 0;
      this.lastSample = sample;
      if (this.pending.length < POOL_DEPTH) this.pending.push(sample);
      return;
    }
    this.implausibleDrops++;
    this.implausibleInARow++;
    if (this.implausibleInARow < IMPLAUSIBLE_IN_A_ROW || !this.trusted) return;
    this.trusted = false;
    this.lastSample = null;
    this.pending.length = 0;
    /* Told and not warned of: nothing is wrong with what is drawn, and a check that a page is silent has nothing to find in it. */
    console.info(
      `[driftengine] This browser's GPU timestamps are not believable here: a frame read ${Math.round(total)} ms of GPU time within ${Math.round(allowed)} ms. No GPU times are reported from now on, rather than invented ones.`,
    );
  }

  /** The oldest finished sample, or null. Never blocks. */
  poll(): GpuSample | null {
    return this.pending.shift() ?? null;
  }

  /**
   * The whole of the last resolved frame in milliseconds, or null where nothing measured.
   *
   * Summed because the three brackets partition the frame rather than overlapping, which is
   * the same arithmetic `GpuTimer.lastFrameMs` does over the same three names.
   */
  lastFrameMs(): number | null {
    if (this.lastSample === null || !this.trusted) return null;
    return this.lastSample.shadows + this.lastSample.reflection + this.lastSample.rest;
  }

  dispose(): void {
    this.unwatch();
    this.querySet?.destroy();
    this.resolveBuffer?.destroy();
    this.readBuffer?.destroy();
    this.pending.length = 0;
    this.lastSample = null;
  }
}
