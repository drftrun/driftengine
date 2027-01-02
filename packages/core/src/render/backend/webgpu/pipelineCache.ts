import {
  CANVAS_ALPHA_COVERS,
  SCENE_ALPHA_COVERS,
  SCENE_OPAQUE_OVER_PAGE,
} from '../../sceneCoverage.ts';
import {
  lampsFor,
  leanDraw,
  noLitSwitches,
  type FrameLamps,
  type LeanDraw,
  type LitSwitch,
} from '../../shaders/flat/switches.ts';
import {
  firstOfEach,
  LandedLeans,
  unasked,
  underEach,
  underShown,
} from '../../shaders/flat/standIns.ts';
import { isLong } from '../../shaders/flat/registers.ts';
import type { ModelKey } from '../../surfaceCode.ts';
import { COMPILES_AT_ONCE, compileInTurn, WANTED, type CompilePlace } from './compileQueue.ts';
import { askedOn, onBehalfOf } from '../../compiledSince.ts';
import type { FlatVariant } from './flatPass.ts';
import { needsWaits, tellLong } from './waitAfterLong.ts';

export type { LitSwitch };

/** How many frames a renderer draws before it starts compiling lean pipelines, and how many at a time. */
export const LEANS_AFTER_FRAMES = 8;
const LEANS_AT_ONCE = 2;
/**
 * And on an Intel card, where the driver has to wait after every draw of a whole program (`waitAfterLong.ts`): the sooner the lean
 * ones are there, the sooner it need not. What it gives up there is a first frame that pays for none of them.
 */
const LEANS_AT_ONCE_WHERE_WHOLE_ONES_WAIT = COMPILES_AT_ONCE;

/**
 * Render pipelines, built once and looked up by name.
 *
 * **Pipeline creation is the expensive operation in WebGPU** — it compiles shaders and
 * validates state — and `AGENTS.md` forbids allocating in a per-frame path. So a pipeline is
 * built once per distinct state and found by a string key thereafter.
 *
 * The key is the caller's to build, and it must be built at construction time rather than
 * per frame. A key assembled with template interpolation inside a draw call allocates a
 * string sixty times a second for every draw, which is the allocation this class exists to
 * avoid, moved rather than removed.
 */
/**
 * A pipeline's description, asked of the cache that builds it, which supplies the format, the sample count and the switches.
 * So one cache can build what another described, which is how a renderer changes its sample count or format while it draws:
 * see `warmFrom`.
 */
export type Describe = (cache: PipelineCache) => GPURenderPipelineDescriptor;

/** A lean pipeline a draw has met with: the key of the whole one beside it, and how any lean one of that surface is described. */
interface LeanMet {
  readonly key: string;
  readonly lean: LeanDraw;
  readonly describe: (lean: LeanDraw) => Describe;
  readonly model: ModelKey | null;
  /** Laid over the picture, which no plain surface is. */
  readonly isBlended: boolean;
}

const surfaceOf = ({ key }: LeanMet): string => key;

/**
 * A compile's place in line (`compileQueue.ts`), and the generation of switches it was cut with, which is decided as it begins and not
 * as it is asked for: whatever is turned on while it waits, it has.
 */
interface Cut extends CompilePlace {
  generation: number;
}
const NOT_BEGUN = -1;
const cutWhen = (wanted: number): Cut => ({ wanted, generation: NOT_BEGUN });

/** A pipeline under way. */
interface Compiling {
  readonly built: Promise<GPURenderPipeline>;
  readonly cut: Cut;
}

/** What `get` answers under `ahead`, where nobody draws with it. */
const NOT_YET = {} as GPURenderPipeline;

/** Once `signal` is aborted, and at once where it is. */
// platform: browser default — a pause between two compiles, in a module only a page loads
const inSoMany = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));

function whenAborted(signal: AbortSignal): Promise<void> {
  if (signal.aborted) return Promise.resolve();
  return new Promise((resolve) =>
    signal.addEventListener('abort', () => resolve(), { once: true }),
  );
}

export class PipelineCache {
  /**
   * The colour format every pipeline here targets, which is wherever the *world* lands.
   *
   * **Not the swap chain's, and the difference is the whole point.** Under a composite the world
   * is drawn into the scene target and only the resolve reaches the canvas, so a pipeline built
   * against the swap chain disagrees with its attachment — which WebGPU raises at `finish`,
   * dropping the frame's entire command buffer. Carried here for the same reason `sampleCount`
   * is: one number, read by every `describe` callback, so no pass can disagree with the target
   * it is about to be used on. `webgpu/renderer.ts` chooses it, once.
   */
  readonly format: GPUTextureFormat;
  /** The target of a pass that blends nothing: `format`, and over a page the alpha that says so. */
  readonly opaqueTarget: GPUColorTargetState;
  /** Whether a blended draw here covers a canvas over a page. See `CANVAS_ALPHA_COVERS`. */
  readonly coversCanvas: boolean;

  /**
   * How many samples every pipeline here rasterises at.
   *
   * **Carried by the cache so no pipeline can disagree with the attachment.** A pipeline's
   * sample count must equal the colour target's exactly, and WebGPU rejects the mismatch at
   * draw time with a message about the pipeline rather than about the target — so a pass that
   * forgot to ask would fail somewhere other than where the mistake was made. One number, read
   * by every `describe` callback.
   */
  readonly sampleCount: number;

  /**
   * The lit variant every lit pipeline here is built for, where the renderer says: what a description warmed in from a
   * cache of another variant is built as. Null until said, and then a description's own variant stands.
   */
  flatVariant: FlatVariant | null = null;
  /**
   * The lit bind group layouts this cache's pipelines are built against, keyed by any layout a description may hold:
   * the ones in use, and every set before them, so a description written two swaps ago still finds today's.
   */
  flatLayouts: Map<GPUBindGroupLayout, GPUBindGroupLayout> | null = null;

  /**
   * Which of the lit stage's switches the pipelines built now have on: the pipeline-overridable
   * constants the generated lit shader branches on (`GLASS_SHADOWS` and `litSwitchesGlsl`), which
   * the device compiles away where they are off. Read by `flatPass` when it describes a pipeline.
   *
   * **Each is code a scene pays for in every lit pixel's registers whether it uses it or not**, so
   * each is off until it is used: glass until the renderer is offered a pane, a fixture until one is
   * loaded, the effects until a material carries a table, DriftLight until a volume is set — and
   * then on for good, through `enable`. Clustering is the profile's, fixed at construction. Every
   * scene paid for all of it from 4.5.0 to 4.8.1, and on a phone that was the lit pass: about 30%
   * of the lit shader's instructions for glass alone, measured on RADV. **What it costs** is the
   * frames between a feature's first use and its recompiled pipelines, which draw without it.
   */
  readonly litSwitches: Record<LitSwitch, boolean> = noLitSwitches();

  /** Whether glass may ever be switched on here: `glassShadows` other than `'off'`. */
  glassShadows: boolean;

  /**
   * Whether a switch compiles again only what has been drawn with, and lets go of the rest until it is: `prepareMeshes` off. A mesh that
   * was prepared every way it can be drawn keeps all of them, since a later scene may draw what this one has not.
   */
  rebuildsDrawn = false;
  /** The lit pipelines a draw has asked for. Kept where `rebuildsDrawn` reads it. */
  private readonly litDrawn = new Set<string>();

  /** How to describe each lit pipeline again, so `enable` can rebuild every one. */
  private readonly litDescribers = new Map<string, Describe>();
  /**
   * Bumped when a switch's rebuilt set lands, which replaces pipelines already handed out: a holder
   * of one — a recorded render bundle — compares this and records again rather than drawing on
   * with the pipelines from before the switch.
   */
  version = 0;
  /** Bumped by every switch, so a lit build started before one is not kept after it. */
  private litGeneration = 0;
  /** The last rebuild, which the next one waits for so they land in the order they were asked. */
  private litRebuild: Promise<void> = Promise.resolve();

  private readonly device: GPUDevice;
  private readonly pipelines = new Map<string, GPURenderPipeline>();
  /**
   * Builds still compiling, by key, so two asks for one pipeline share a compile.
   *
   * **`createRenderPipeline` does not compile, it defers.** It returns in microseconds and
   * leaves the driver to finish the shader the first time something draws with it, which puts
   * the cost inside a frame instead of before one. Measured on an S23 Ultra: twelve pipelines
   * "built" in 3ms, then seven submits in a row each taking 5.2 seconds and all draining
   * together, with no allocation, no long task and an idle main thread the whole time. The
   * queue was blocked on compilation nobody had asked for yet.
   *
   * `createRenderPipelineAsync` is the API that exists for this. It compiles across the
   * driver's own threads and resolves when the pipeline is genuinely ready, so a renderer can
   * wait for readiness rather than discovering it mid-frame.
   */
  private readonly compiling = new Map<string, Compiling>();
  /** The lean pipelines that have landed, and the ones under way. See `compileLean`. */
  private readonly leans = new LandedLeans<GPURenderPipeline>();
  private readonly leansCompiling = new Map<string, Promise<void>>();
  /** Every one a draw has met with, started or not: what `ready({ leanShaders: 'all' })` makes. */
  private readonly leansMet = new Map<string, LeanMet>();
  /** What was prepared, and may be drawn for the first time in the middle of the game, by its surface and parts. See `prepareLean`. */
  private readonly leansPrepared = new Map<string, LeanMet>();
  /** The lamps the renderer's frames have had, or will have: it keeps this set, and every surface met is made for all of them at once. */
  lamps: ReadonlySet<FrameLamps> = new Set();
  /** Lamps a game has said will come: what is made by itself is made for those as well. */
  lampsNamed: ReadonlySet<FrameLamps> = new Set();
  /** Whether the whole one is slow enough here to be worth a held picture: see `shaders/flat/standIns.ts`. */
  private readonly beginsBroad: boolean;
  /** Whether the sun's shadow is read four texels at a time in every program: everywhere but on a card with few registers, where one with room for it does (`hasRoomForFours`). See `SUN_FOURS`. */
  readonly readsFours: boolean;
  /** What is made by itself for each that was met, by name, and nothing where that is none. */
  private readonly ownOf = new Map<string, string>();
  /** What `ready({ leanShaders: true })` makes of those met, and what that was last worked out from, so that asking again costs nothing. */
  private firstsFound = new Map<string, LeanMet>();
  private firstsOf = 0;
  private framesBeforeLeans: number = LEANS_AFTER_FRAMES;
  private leansAtOnce = LEANS_AT_ONCE;
  /** The switch's set that is compiled now, those of it that have not landed, and whether another is owed after it. See `enable`. */
  private rebuildCuts: Cut[] = [];
  private rebuilding = 0;
  private rebuildOwed = false;
  /** Who is told of everything that lands, while `ready` waits. */
  private readonly waiters = new Set<() => void>();
  /** Keys whose compile off the main thread failed, which `lit` then builds where asked for. */
  private readonly failed = new Set<string>();

  /**
   * Whether a lit pipeline first asked for inside a frame is compiled off the main thread while
   * its draw is left out — `RenderQuality.pipelineCompile` `'skip'` — rather than built where it is
   * asked for, which holds the GPU process for the compile. The renderer turns it off while it
   * records static draws, which must hold every draw they were given.
   */
  skipsCompiling = false;

  /** `RenderQuality.leanShaders`: with it off no lean pipeline is ever started, and the whole one draws. */
  compilesLeans = true;

  constructor(
    device: GPUDevice,
    format: GPUTextureFormat,
    sampleCount = 1,
    glassShadows = true,
    /** The profile's `clusteredLights`, which compiles the clustered arm in or leaves it out. */
    clusteredLights = false,
    /**
     * Where this draws when the canvas lies over a page (`transparentCanvas`): into the scene, whose
     * alpha is how much of the page shows, or onto the canvas after it, whose alpha is the cover.
     */
    overPage: 'no' | 'scene' | 'canvas' = 'no',
  ) {
    this.beginsBroad = needsWaits(device);
    this.readsFours = !needsWaits(device);
    if (this.beginsBroad) {
      this.framesBeforeLeans = 0;
      this.leansAtOnce = LEANS_AT_ONCE_WHERE_WHOLE_ONES_WAIT;
    }
    this.device = device;
    this.format = format;
    this.opaqueTarget =
      overPage === 'scene' ? { format, blend: SCENE_OPAQUE_OVER_PAGE } : { format };
    this.coversCanvas = overPage === 'canvas';
    this.sampleCount = sampleCount;
    this.glassShadows = glassShadows;
    this.litSwitches.CLUSTERED_LIGHTS = clusteredLights;
  }

  /**
   * What a pass described, its blended targets covering the canvas where this cache draws onto one.
   * Here rather than in each pass, because a pass states what its draw does to what is behind it and
   * only the cache knows that what is behind it is a canvas over a page.
   */
  private described(describe: Describe): GPURenderPipelineDescriptor {
    const descriptor = describe(this);
    if (!this.coversCanvas || descriptor.fragment === undefined) return descriptor;
    const targets = [...descriptor.fragment.targets].map((target) =>
      target?.blend?.alpha === SCENE_ALPHA_COVERS
        ? { ...target, blend: { color: target.blend.color, alpha: CANVAS_ALPHA_COVERS } }
        : target,
    );
    return { ...descriptor, fragment: { ...descriptor.fragment, targets } };
  }

  /** How many distinct pipelines have been built. Read by tests and diagnostics. */
  get size(): number {
    return this.pipelines.size;
  }

  /**
   * The pipeline for this key, compiled off the main thread.
   *
   * Preferred wherever the caller is not inside a frame, which `get`'s own contract says is
   * everywhere: pipelines are built once per distinct state at construction time. The
   * difference is only *when* the driver does the work, and that difference is the whole bug
   * this exists for.
   */
  async getAsync(
    key: string,
    describe: Describe,
    /** Whether this is a lit pipeline, which `enable` rebuilds. See `litSwitches`. */
    lit = false,
    wanted: number = WANTED.prepared,
  ): Promise<GPURenderPipeline> {
    if (lit) this.litDescribers.set(key, describe);
    const existing = this.pipelines.get(key);
    if (existing !== undefined) return existing;
    const inFlight = this.compiling.get(key);
    if (inFlight !== undefined) return inFlight.built;

    /* When the device has room for it, or here where there is no async form. See `compile`. */
    const cut = cutWhen(wanted);
    const promise = this.compile(describe, cut).then(
      (built) => {
        /* A lit pipeline begun before a switch is not kept: the switch rebuilds it. */
        if (lit) tellLong(this.device, built);
        if (!lit || cut.generation === this.litGeneration) this.pipelines.set(key, built);
        this.compiling.delete(key);
        this.tellWaiters();
        return built;
      },
      /* Out of the list, or `ready` waits on it for ever; `lit` builds it where asked next. */
      (error: unknown) => {
        this.compiling.delete(key);
        this.failed.add(key);
        this.tellWaiters();
        throw error;
      },
    );
    this.compiling.set(key, { built: promise, cut });
    return promise;
  }

  /**
   * Resolve once every pipeline asked for so far has finished compiling, a switch's rebuild
   * among them.
   *
   * A renderer awaits this before its first frame, which is what moves the compile out of the
   * queue and in front of it. A failure is not rethrown: a pipeline that cannot be built will
   * fail again, loudly, at the draw that needs it, and taking the whole boot down here would
   * turn one broken material into a blank page.
   */
  async ready({
    leanShaders = false,
    everyMs = 0,
    onLanded,
    signal,
  }: {
    readonly leanShaders?: boolean | 'all';
    /** Begins one so often at the most and never two at a time, or 0 for as fast as it goes. */
    readonly everyMs?: number;
    /** Once it is aborted no other lean one is begun for this. */
    readonly signal?: AbortSignal | undefined;
    /** Told each time something has landed, wanted or not, before this resolves. `left` says what of it is left. */
    readonly onLanded?: () => void;
  } = {}): Promise<void> {
    if (onLanded !== undefined) this.waiters.add(onLanded);
    /* Whoever stops it goes on at once, and what is under way lands by itself. */
    const stopped = signal === undefined ? null : whenAborted(signal);
    const until = (all: Promise<unknown>): Promise<unknown> =>
      stopped === null ? all : Promise.race([all, stopped]);
    const isStopped = (): boolean => signal?.aborted === true;
    let isPaced = false;
    /* Again until nothing is left: a switch turned on meanwhile compiles the whole ones again and throws away the lean ones. */
    do {
      while (this.compiling.size > 0 && !isStopped()) {
        await until(Promise.allSettled([...this.compiling.values()].map(({ built }) => built)));
      }
      /* And a switch's rebuild, whose set replaces the pipelines in one swap: see `enable`. */
      await until(this.litRebuild);
      if (leanShaders === false) break;
      const asked = this.askedFor(leanShaders);
      for (const [key, met] of asked) {
        if (!this.isMissing(key) || this.leansCompiling.has(key)) continue;
        /* All of them a few at a time, so that there is something to stop: what waits in line for the device is begun. */
        while (
          (leanShaders === 'all' || everyMs > 0) &&
          !isStopped() &&
          this.leansCompiling.size >= (everyMs > 0 ? 1 : COMPILES_AT_ONCE)
        )
          await until(Promise.race(this.leansCompiling.values()));
        if (everyMs > 0 && isPaced && !isStopped()) await until(inSoMany(everyMs));
        isPaced = true;
        if (isStopped()) break;
        /* A draw may have had it made meanwhile. */
        if (everyMs > 0 && (!this.isMissing(key) || this.leansCompiling.has(key))) continue;
        this.startLean(key, met, WANTED.first);
      }
      await until(Promise.all([...asked.keys()].map((key) => this.leansCompiling.get(key))));
    } while (!isStopped() && this.left(leanShaders) > 0);
    if (onLanded !== undefined) this.waiters.delete(onLanded);
    /* From here on every surface has one, so for the shorter ones there is no hurry, and one at a time is what nobody playing feels. */
    if (leanShaders) this.leansAtOnce = 1;
  }

  /** How many `ready` would wait for now. */
  left(leanShaders: boolean | 'all'): number {
    let left = this.compiling.size;
    if (this.rebuildOwed) {
      for (const key of this.litDescribers.keys()) if (!this.isWaiting(key)) left += 1;
    } else left += this.rebuilding;
    if (leanShaders !== false)
      for (const key of this.askedFor(leanShaders).keys()) if (this.isMissing(key)) left += 1;
    return left;
  }

  /** The lean pipelines `ready` is asked for: of everything met the exact one, or what is made by itself. */
  private askedFor(which: true | 'all'): ReadonlyMap<string, LeanMet> {
    if (which === true) return this.firsts();
    if (this.leansPrepared.size === 0) return this.leansMet;
    const all = new Map(this.leansMet);
    for (const met of this.leansPrepared.values())
      for (const lean of underShown(met.lean, this.lamps, this.lampsNamed))
        all.set(met.key + lean.key, { ...met, lean });
    return all;
  }

  /** What is made by itself of everything met: all a game needs before it begins. See `shaders/flat/standIns.ts`. */
  private firsts(): ReadonlyMap<string, LeanMet> {
    const seen = this.leansMet.size * 4096 + this.leansPrepared.size;
    const of = seen * 16 + this.lamps.size * 4 + this.lampsNamed.size;
    if (of === this.firstsOf) return this.firstsFound;
    this.firstsOf = of;
    this.firstsFound = new Map();
    if (!this.beginsBroad) {
      for (const met of this.leansMet.values())
        for (const under of underEach(met.lean, this.lampsNamed)) {
          const lean = unasked(under, met.isBlended);
          if (lean !== null) this.firstsFound.set(met.key + lean.key, { ...met, lean });
        }
      for (const [key, met] of this.ofPrepared(this.leansPrepared.values()))
        this.firstsFound.set(key, met);
      return this.firstsFound;
    }
    const prepared = this.ofPrepared(this.leansPrepared.values());
    const met = [...this.leansMet.values(), ...prepared.values()];
    for (const { one, lean } of firstOfEach(met, surfaceOf, this.lamps))
      this.firstsFound.set(one.key + lean.key, { ...one, lean });
    return this.firstsFound;
  }

  private tellWaiters(): void {
    for (const told of this.waiters) told();
  }

  /** The pipeline for this key if it is already built, without building one. */
  peek(key: string): GPURenderPipeline | undefined {
    return this.pipelines.get(key);
  }

  /** How many are still compiling. Read by tests and diagnostics. */
  get compilingCount(): number {
    return this.compiling.size;
  }

  /**
   * The pipeline for this key, building it on the first ask only.
   *
   * `describe` is a callback rather than a value because **building the descriptor allocates
   * too**: a nested object with vertex buffer layouts and blend state, constructed to be
   * thrown away on every hit. Passing a function means a hit costs one `Map` lookup.
   */
  get(
    key: string,
    describe: Describe,
    /** Whether this is a lit pipeline, which `enable` rebuilds. See `litSwitches`. */
    lit = false,
  ): GPURenderPipeline {
    if (lit) this.litDescribers.set(key, describe);
    const existing = this.pipelines.get(key);
    if (existing !== undefined) return existing;
    if (this.isAhead) {
      this.noted?.push(key);
      /* One that fails is built where it is drawn, where the device says why. */
      void this.getAsync(key, describe, lit).catch(() => {});
      return NOT_YET;
    }
    const built = this.device.createRenderPipeline(this.described(describe));
    if (lit) tellLong(this.device, built);
    this.pipelines.set(key, built);
    return built;
  }

  /**
   * A lit pipeline for a draw inside a frame: the one built, or one built here — or, where draws
   * skip (`skipsCompiling`), none, with its compile started off the main thread for a later frame to
   * find. A draw handed none is left out.
   *
   * **What skipping gives up** is the draw for the frames its compile takes, a few to a few dozen on
   * a phone, against a frame held for the compile where it is asked for: 130 to 400 ms, reported on
   * a phone for a material first drawn mid-scene. A compile that fails is built here the next time,
   * so the device reports it rather than the draw vanishing for good.
   */
  lit(key: string, describe: Describe): GPURenderPipeline | null {
    this.noted?.push(key);
    if (this.rebuildsDrawn && !this.litDrawn.has(key)) this.litDrawn.add(key);
    const existing = this.pipelines.get(key);
    if (existing !== undefined) return existing;
    if (!this.skipsCompiling || this.failed.has(key)) return this.get(key, describe, true);
    const inFlight = this.compiling.get(key);
    /* The picture is without it from here on, however early it was asked for. */
    if (inFlight !== undefined) inFlight.cut.wanted = WANTED.drawn;
    else void this.getAsync(key, describe, true, WANTED.drawn).catch(() => {});
    return null;
  }

  /**
   * Compile off the main thread what `ask` gets, which is not to be drawn with: for something that is made now and drawn later. `ready` waits for it.
   *
   * An effect's pipeline was built by its first draw, so a line of light made behind the loading screen held a picture in the middle of the game. What this
   * gives up is a small compile for what is made and never drawn, or could be drawn two ways and is drawn one. Answers with their names, for `landed`.
   */
  ahead(ask: () => void): readonly string[] {
    this.isAhead = true;
    try {
      return this.noting(ask);
    } finally {
      this.isAhead = false;
    }
  }
  private isAhead = false;

  /** The lit pipelines asked for while `ask` runs, and under `ahead` every other, by name: what `landed` is given. */
  noting(ask: () => void): readonly string[] {
    const noted: string[] = (this.noted = []);
    try {
      ask();
    } finally {
      this.noted = null;
    }
    return noted;
  }
  private noted: string[] | null = null;

  /** Resolve once none of these is compiling, a switch's rebuild of them among that. Never rejects. */
  async landed(keys: readonly string[]): Promise<void> {
    for (;;) {
      await this.litRebuild;
      const under = keys.flatMap(
        (key) => this.compiling.get(key)?.built ?? this.leansCompiling.get(key) ?? [],
      );
      if (under.length === 0) return;
      await Promise.allSettled(under);
    }
  }

  /** The lean pipeline this key names, where it has landed. See `compileLean`. */
  lean(key: string): GPURenderPipeline | undefined {
    /* Kept while they are not asked for, so asking again finds them landed. */
    return this.compilesLeans ? this.leans.get(key) : undefined;
  }

  /** The lean pipeline for a draw of `whole`: the one `key` names, or until that has landed one of the same surface that does as much and more. None where neither is there, and the whole one draws. */
  leanOf(whole: string, key: string, lean: LeanDraw): GPURenderPipeline | undefined {
    return this.lean(key) ?? (this.compilesLeans ? this.leans.standIn(whole, lean) : undefined);
  }

  /** Whether `compileLean` has anything to do for this one now, asked first so a draw builds no description. */
  wantsLean(key: string): boolean {
    if (!this.isMissing(key) || this.leansCompiling.has(key)) return false;
    if (!this.leansMet.has(key)) return true;
    if (!this.mayStartLean()) return false;
    const own = this.beginsBroad ? key : this.ownOf.get(key);
    return own !== undefined && this.isMissing(own) && !this.leansCompiling.has(own);
  }

  /** A lean pipeline that could be there and is not. */
  private isMissing(key: string): boolean {
    return (
      this.compilesLeans &&
      !this.leans.has(key) &&
      !this.failed.has(key) &&
      typeof this.device.createRenderPipelineAsync === 'function'
    );
  }

  private mayStartLean(): boolean {
    return this.framesBeforeLeans === 0 && this.leansCompiling.size < this.leansAtOnce;
  }

  /**
   * Start a lean pipeline, for a later frame to find with `lean`. Until then its draws take the whole one
   * they already hold, which draws the same pixels for more. See `shaders/flat/lean.ts`.
   *
   * **Compiled only for a draw that goes on being drawn**, off the main thread, a couple at a time and
   * once the game is under way, so it takes nothing from a first frame or from a loading screen. `ready`
   * waits for one where it is asked to, and a device with no way to compile off the main thread never has one.
   *
   * `whole` is the key of the pipeline it stands in for, and `describe` says how a lean one of that surface is described, this or another.
   */
  compileLean(
    whole: string,
    lean: LeanDraw,
    describe: LeanMet['describe'],
    model: ModelKey | null = null,
    isBlended = false,
  ): void {
    const key = whole + lean.key;
    const met = { key: whole, lean, describe, model, isBlended };
    if (this.noted !== null) {
      this.prepareLean(met);
      return;
    }
    if (!this.wantsLean(key)) return;
    this.leansMet.set(key, met);
    if (!this.beginsBroad) {
      const own = unasked(lean, isBlended);
      if (own === null) return;
      const ownKey = whole + own.key;
      this.ownOf.set(key, ownKey);
      if (this.mayStartLean() && this.isMissing(ownKey) && !this.leansCompiling.has(ownKey))
        this.startLean(ownKey, { ...met, lean: own });
      return;
    }
    if (!this.mayStartLean()) return;
    /* The first one of a surface is the one that stands in for all of its others, and only then the one this draw names. */
    if (this.leanOf(whole, key, lean) === undefined) {
      const first = leanDraw(lean.parts, lampsFor(this.lamps, lean.lamps));
      const wide = whole + first.key;
      if (this.leansCompiling.has(wide)) return;
      if (this.isMissing(wide)) {
        this.startLean(wide, { ...met, lean: first }, WANTED.first);
        return;
      }
    }
    this.startLean(key, met);
  }

  /**
   * `compileLean` for something that is prepared and not drawn: what is made of it by itself is made for every lamp the game has shown or named, now where its
   * frames have begun, and otherwise once `ready` asks, when it is known which lamps those are.
   */
  private prepareLean(met: LeanMet): void {
    this.leansPrepared.set(met.key + met.lean.key, met);
    if (this.framesBeforeLeans > 0) return;
    for (const [key, one] of this.ofPrepared([met])) {
      this.noted?.push(key);
      if (this.isMissing(key) && !this.leansCompiling.has(key)) this.startLean(key, one);
    }
  }

  /**
   * What is made by itself of each of these, under the lamps they will be drawn under. **None of one that has been drawn since**, which has what it was drawn under
   * like everything else: a game that prepares all it has and then draws most of it would wait for each of those under lamps it never stands in.
   */
  private ofPrepared(prepared: Iterable<LeanMet>): Map<string, LeanMet> {
    const own = new Map<string, LeanMet>();
    const nameOf = ({ key, lean }: LeanMet): string => `${key}|${lean.parts}`;
    const drawn = new Set([...this.leansMet.values()].map(nameOf));
    for (const met of prepared) {
      if (drawn.has(nameOf(met))) continue;
      for (const under of underShown(met.lean, this.lamps, this.lampsNamed)) {
        const lean = this.beginsBroad ? under : unasked(under, met.isBlended);
        if (lean !== null) own.set(met.key + lean.key, { ...met, lean });
      }
    }
    return own;
  }

  private startLean(key: string, met: LeanMet, wanted: number = WANTED.lean): void {
    const cut = cutWhen(wanted);
    const landed = this.compile(met.describe(met.lean), cut).then(
      (built) => {
        this.leansCompiling.delete(key);
        if (isLong(met.lean, met.model, (name) => this.litSwitches[name]))
          tellLong(this.device, built);
        /* One begun before a switch was cut without what the switch turned on. */
        if (cut.generation === this.litGeneration) this.leans.set(key, met.key, met.lean, built);
        this.tellWaiters();
      },
      () => {
        this.leansCompiling.delete(key);
        this.failed.add(key);
        this.tellWaiters();
      },
    );
    this.leansCompiling.set(key, landed);
  }

  /** A frame has begun. See `compileLean`. */
  countFrame(): void {
    if (this.framesBeforeLeans > 0) this.framesBeforeLeans -= 1;
  }

  /**
   * Turn one of the lit stage's switches on, for every lit pipeline built from now on and every one
   * already built. See `litSwitches`.
   *
   * **The rebuilt set lands at once**, when every one of them has compiled, so no frame draws some
   * surfaces with a feature and others without. Until then the pipelines already built go on drawing
   * as they were. Once only: a switch is not turned off again when the last user of it leaves,
   * because a second switch would cost a second compile for a saving the first use showed was not
   * needed. Glass is never turned on where the profile asked for no glass shadows.
   */
  enable(feature: LitSwitch): Promise<void> {
    if (this.litSwitches[feature]) return this.litRebuild;
    if (feature === 'GLASS_SHADOWS' && !this.glassShadows) return this.litRebuild;
    this.litSwitches[feature] = true;
    this.litGeneration += 1;
    /* Cut without it, so draws go back to the whole ones until theirs are compiled again. */
    this.leans.clear();
    if (this.rebuildsDrawn)
      for (const key of [...this.litDescribers.keys()])
        if (!this.litDrawn.has(key)) {
          this.litDescribers.delete(key);
          this.pipelines.delete(key);
        }
    /* What of an earlier switch's set has not begun is not wanted, for this one's has it with both. */
    for (const cut of this.rebuildCuts) cut.dropped = cut.generation === NOT_BEGUN;
    this.rebuildOwed = true;
    const generation = this.litGeneration;
    this.litRebuild = this.litRebuild.then(async () => {
      /* A later switch has its own rebuild, which describes every pipeline with this one on too. */
      if (generation !== this.litGeneration) return;
      this.rebuildOwed = false;
      const results = await Promise.allSettled(
        [...this.litDescribers].map(([key, describe]) => this.rebuilt(key, describe)),
      );
      if (generation !== this.litGeneration) return;
      this.rebuildCuts = [];
      for (const result of results) {
        if (result.status !== 'fulfilled') continue;
        tellLong(this.device, result.value[1]);
        this.pipelines.set(result.value[0], result.value[1]);
      }
      this.version += 1;
    });
    return this.litRebuild;
  }

  /** One of a switch's set: compiled for it, or on its way already where it had not begun when the switch was turned on. */
  private async rebuilt(
    key: string,
    describe: Describe,
  ): Promise<readonly [string, GPURenderPipeline]> {
    if (this.isWaiting(key)) return [key, await (this.compiling.get(key) as Compiling).built];
    const cut = cutWhen(WANTED.prepared);
    this.rebuildCuts.push(cut);
    this.rebuilding += 1;
    try {
      return [key, await this.compile(describe, cut)];
    } finally {
      this.rebuilding -= 1;
      this.tellWaiters();
    }
  }

  private isWaiting(key: string): boolean {
    return this.compiling.get(key)?.cut.generation === NOT_BEGUN;
  }

  /**
   * One pipeline compiled off the main thread when the device has room for it (`compileQueue.ts`), described when it starts.
   * **Built here where the async form is missing**: it is part of the standard, but a device can be a test double, a polyfill or
   * an older implementation, and a renderer that throws on a device which can still draw is worse than one that compiles the slow
   * way. Either way a promise that resolves when the pipeline exists, so nothing above has to know which it got.
   */
  private compile(describe: Describe, cut: Cut): Promise<GPURenderPipeline> {
    const device = this.device;
    const begin = (): GPURenderPipelineDescriptor => {
      cut.generation = this.litGeneration;
      return this.described(describe);
    };
    if (typeof device.createRenderPipelineAsync !== 'function')
      return Promise.resolve(device.createRenderPipeline(begin()));
    /* Whoever draws now is who it is for, though its turn may come many frames later. */
    const mesh = askedOn(device);
    return compileInTurn(
      device,
      () => onBehalfOf(device, mesh, () => device.createRenderPipelineAsync(begin())),
      cut,
    );
  }

  /** Drop every pipeline whose key has this in it, one that is still compiling when it lands. */
  /**
   * Build here, off the main thread, every lit pipeline another cache has described, with that cache's switches on: what a
   * renderer does before this cache takes that one's place, so the first frame drawn with this one waits for nothing and the
   * old one draws until then. Resolves when every one has landed or failed.
   */
  warmFrom(other: PipelineCache): Promise<void> {
    Object.assign(this.litSwitches, other.litSwitches);
    const built = [...other.litDescribers].map(([key, describe]) =>
      this.getAsync(key, describe, true),
    );
    return Promise.allSettled(built).then(() => undefined);
  }

  forget(part: string): void {
    this.firstsOf = 0;
    for (const held of [
      this.pipelines,
      this.leans,
      this.leansMet,
      this.leansPrepared,
      this.ownOf,
      this.litDescribers,
      this.failed,
    ])
      for (const key of [...held.keys()]) if (key.includes(part)) held.delete(key);
    for (const key of [...this.litDrawn]) if (key.includes(part)) this.litDrawn.delete(key);
    for (const [key, { built }] of this.compiling)
      if (key.includes(part))
        built.then(
          () => this.pipelines.delete(key),
          () => undefined,
        );
  }

  /**
   * Drop every pipeline.
   *
   * WebGPU has no explicit pipeline release — they are freed when nothing references them —
   * so this is about not handing out pipelines belonging to a destroyed device rather than
   * about reclaiming memory here and now.
   */
  dispose(): void {
    this.pipelines.clear();
    this.litDrawn.clear();
    this.leans.clear();
    this.leansMet.clear();
    this.leansPrepared.clear();
    this.ownOf.clear();
  }
}
