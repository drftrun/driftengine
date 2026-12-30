import { describe, expect, it, vi } from 'vitest';

import { COMPILES_AT_ONCE } from './compileQueue.ts';
import { leanDraw, PART, type FrameLamps, type LeanDraw } from '../../shaders/flat/switches.ts';
import { LEANS_AFTER_FRAMES, PipelineCache } from './pipelineCache.ts';

/*
 * Pipeline creation is the expensive operation in WebGPU, and `AGENTS.md` forbids allocating
 * in a per-frame path. A pipeline is built once per distinct state and looked up by a string
 * key thereafter, and the key is built at construction time rather than per frame.
 */
/** A plain surface under a lamp that casts: the lean draw that adds the least to its key. */
const PLAIN = leanDraw(0, 'all');

describe('the pipeline cache', () => {
  /*
   * Thirty-two lit pipelines started together held one page still for three seconds and more, measured with
   * `demo/dev/pipelineCompile.html?compile=skip&layers=1`: a device is given a few at a time, shared by every cache on it.
   */
  it('GIVES A DEVICE A FEW COMPILES AT A TIME, SHARED BY EVERY CACHE ON IT, and every one lands', async () => {
    const pending: ((built: unknown) => void)[] = [];
    const createRenderPipelineAsync = vi.fn(() => new Promise((resolve) => pending.push(resolve)));
    const device = {
      createRenderPipeline: vi.fn(),
      createRenderPipelineAsync,
    } as unknown as GPUDevice;
    const one = new PipelineCache(device, 'bgra8unorm');
    const two = new PipelineCache(device, 'bgra8unorm');
    const describe_ = () => ({}) as GPURenderPipelineDescriptor;
    const asked = [
      ...Array.from({ length: 10 }, (_, k) => one.getAsync(`one${k}`, describe_)),
      ...Array.from({ length: 10 }, (_, k) => two.getAsync(`two${k}`, describe_)),
    ];
    await Promise.resolve();
    expect(createRenderPipelineAsync).toHaveBeenCalledTimes(COMPILES_AT_ONCE);
    while (pending.length > 0) {
      pending.shift()?.({});
      for (let k = 0; k < 4; k++) await Promise.resolve();
      expect(pending.length).toBeLessThanOrEqual(COMPILES_AT_ONCE);
    }
    await Promise.all(asked);
    expect(createRenderPipelineAsync).toHaveBeenCalledTimes(20);
    expect([one.size, two.size]).toEqual([10, 10]);
  });

  /*
   * A mesh first drawn is left out of the picture until its pipeline lands (`pipelineCompile: 'skip'`), and a loading screen may have
   * dozens of others in front of it: lean ones, which only draw the same picture for less, and ones no draw has asked for yet.
   */
  it('COMPILES WHAT A PICTURE WAITS FOR BEFORE WHAT NOBODY MISSES, and what was prepared before what is lean', async () => {
    const pending: ((built: unknown) => void)[] = [];
    const started: string[] = [];
    const device = {
      createRenderPipeline: vi.fn(),
      createRenderPipelineAsync: ({ label }: GPURenderPipelineDescriptor) => {
        started.push(label as string);
        return new Promise((resolve) => pending.push(resolve));
      },
    } as unknown as GPUDevice;
    const cache = new PipelineCache(device, 'bgra8unorm');
    cache.skipsCompiling = true;
    const named = (label: string) => () => ({ label }) as GPURenderPipelineDescriptor;
    const leans = Array.from({ length: COMPILES_AT_ONCE + 2 }, (_, k) => `lean${k}`);
    for (const key of leans) cache.compileLean(key, PLAIN, () => named(key));
    void cache.ready({ leanShaders: true });
    await vi.waitFor(() => expect(started).toEqual(leans.slice(0, COMPILES_AT_ONCE)));

    void cache.getAsync('prepared', named('prepared'), true);
    void cache.getAsync('prepared, then drawn', named('prepared, then drawn'), true);
    expect(cache.lit('drawn', named('drawn'))).toBeNull();
    expect(cache.lit('prepared, then drawn', named('prepared, then drawn'))).toBeNull();
    while (pending.length > 0) {
      pending.shift()?.({});
      await new Promise((resolve) => setTimeout(resolve, 0));
    }
    expect(started.slice(COMPILES_AT_ONCE)).toEqual([
      'prepared, then drawn',
      'drawn',
      'prepared',
      ...leans.slice(COMPILES_AT_ONCE),
    ]);
  });

  it('builds a pipeline once and returns the same one after', () => {
    const createRenderPipeline = vi.fn(() => ({ id: 1 }));
    const cache = new PipelineCache({ createRenderPipeline } as unknown as GPUDevice, 'bgra8unorm');
    const describe_ = () => ({}) as GPURenderPipelineDescriptor;

    const a = cache.get('flat:opaque', describe_);
    const b = cache.get('flat:opaque', describe_);

    expect(a).toBe(b);
    expect(createRenderPipeline).toHaveBeenCalledTimes(1);
  });

  /*
   * The describe callback must not run on a hit either: building a descriptor allocates, and
   * a hot path that allocates only on a cache hit is still a hot path that allocates.
   */
  it('does not build a descriptor on a hit', () => {
    const cache = new PipelineCache(
      { createRenderPipeline: vi.fn(() => ({})) } as unknown as GPUDevice,
      'bgra8unorm',
    );
    const describe_ = vi.fn(() => ({}) as GPURenderPipelineDescriptor);

    cache.get('k', describe_);
    cache.get('k', describe_);

    expect(describe_).toHaveBeenCalledTimes(1);
  });

  /*
   * An effect's pipeline was built by its first draw, in the middle of the game for a line of light made while the game was loading.
   */
  it('IS COMPILED BEFORE A DRAW ASKS WHERE THE THING IT DRAWS IS MADE, and that is what the draw then gets', async () => {
    const made = { label: 'made beside' };
    const device = {
      createRenderPipeline: vi.fn(() => ({ label: 'made where it was drawn' })),
      createRenderPipelineAsync: vi.fn(async () => made),
    } as unknown as GPUDevice;
    const cache = new PipelineCache(device, 'bgra8unorm');
    const describe_ = () => ({}) as GPURenderPipelineDescriptor;
    const asked = cache.ahead(() => void cache.get('line', describe_));
    cache.ahead(() => void cache.get('line', describe_));
    expect(cache.left(false)).toBe(1);
    await cache.landed(asked);
    expect(cache.get('line', describe_)).toBe(made);
    expect(device.createRenderPipelineAsync).toHaveBeenCalledTimes(1);
    expect(device.createRenderPipeline).not.toHaveBeenCalled();
  });

  it('and is built where it is drawn if that comes first, or could not be made before', async () => {
    const device = {
      createRenderPipeline: vi.fn(() => ({ label: 'made where it was drawn' })),
      createRenderPipelineAsync: vi.fn(() => Promise.reject(new Error('refused'))),
    } as unknown as GPUDevice;
    const cache = new PipelineCache(device, 'bgra8unorm');
    const describe_ = () => ({}) as GPURenderPipelineDescriptor;
    cache.ahead(() => void cache.get('line', describe_));
    await cache.ready();
    expect(cache.get('line', describe_).label).toBe('made where it was drawn');
  });

  it('keeps distinct keys apart', () => {
    const createRenderPipeline = vi.fn((d: GPURenderPipelineDescriptor) => ({ label: d.label }));
    const cache = new PipelineCache({ createRenderPipeline } as unknown as GPUDevice, 'bgra8unorm');

    const opaque = cache.get('flat:opaque', () => ({ label: 'a' }) as GPURenderPipelineDescriptor);
    const blended = cache.get('flat:blend', () => ({ label: 'b' }) as GPURenderPipelineDescriptor);

    expect(opaque).not.toBe(blended);
    expect(createRenderPipeline).toHaveBeenCalledTimes(2);
  });

  it('reports the format it builds against, since every pipeline needs it', () => {
    const cache = new PipelineCache(
      { createRenderPipeline: vi.fn(() => ({})) } as unknown as GPUDevice,
      'rgba8unorm',
    );
    expect(cache.format).toBe('rgba8unorm');
  });

  /* Disposing drops the pipelines so a rebuilt renderer does not hand out dead ones. */
  it('is empty after disposal', () => {
    const createRenderPipeline = vi.fn(() => ({}));
    const cache = new PipelineCache({ createRenderPipeline } as unknown as GPUDevice, 'bgra8unorm');
    const describe_ = () => ({}) as GPURenderPipelineDescriptor;

    cache.get('k', describe_);
    cache.dispose();
    cache.get('k', describe_);

    expect(createRenderPipeline).toHaveBeenCalledTimes(2);
    expect(cache.size).toBe(1);
  });
});

/*
 * **A lit pipeline first needed inside a frame can be compiled without holding the frame.** Where
 * draws skip (`pipelineCompile: 'skip'`), a missing lit pipeline is started off the main thread and
 * answered as none, so the draw is left out; asked again while it compiles, the same compile is
 * shared; once it lands it is found. Where draws wait, the miss builds there, as every draw did.
 */
describe('a lit pipeline asked for inside a frame', () => {
  const device = () => {
    let land: (pipeline: GPURenderPipeline) => void = () => {};
    const createRenderPipelineAsync = vi.fn(
      () =>
        new Promise<GPURenderPipeline>((resolve) => {
          land = resolve;
        }),
    );
    const createRenderPipeline = vi.fn(() => ({ built: 'here' }) as unknown as GPURenderPipeline);
    return {
      gpu: { createRenderPipeline, createRenderPipelineAsync } as unknown as GPUDevice,
      createRenderPipeline,
      createRenderPipelineAsync,
      land: (pipeline: GPURenderPipeline) => land(pipeline),
    };
  };
  const describe_ = () => ({}) as GPURenderPipelineDescriptor;

  it('IS STARTED AND ANSWERED AS NONE WHERE DRAWS SKIP, SHARED WHILE IT COMPILES, AND FOUND ONCE IT LANDS', async () => {
    const d = device();
    const cache = new PipelineCache(d.gpu, 'rgba8unorm');
    cache.skipsCompiling = true;
    expect(cache.lit('flat:a|2s', describe_)).toBeNull();
    expect(cache.lit('flat:a|2s', describe_)).toBeNull();
    expect(d.createRenderPipelineAsync).toHaveBeenCalledTimes(1);
    expect(d.createRenderPipeline).not.toHaveBeenCalled();
    const landed = { landed: true } as unknown as GPURenderPipeline;
    d.land(landed);
    await cache.ready();
    expect(cache.lit('flat:a|2s', describe_)).toBe(landed);
  });

  /*
   * **A compile that fails is not waited on for ever, and is not skipped for ever.** `ready()` once
   * looped while a rejected compile stayed in the list; and a draw skipping a pipeline that will never
   * land would vanish without a word. So a failure leaves the list, and the next ask builds it where
   * it is asked for — where the device says what is wrong with it, loudly.
   */
  it('LETS A FAILED COMPILE GO, AND BUILDS IT WHERE IT IS NEXT ASKED FOR SO THE DEVICE SAYS WHY', async () => {
    const createRenderPipeline = vi.fn(() => ({ built: 'here' }) as unknown as GPURenderPipeline);
    const createRenderPipelineAsync = vi.fn(() => Promise.reject(new Error('no such entry point')));
    const cache = new PipelineCache(
      { createRenderPipeline, createRenderPipelineAsync } as unknown as GPUDevice,
      'rgba8unorm',
    );
    cache.skipsCompiling = true;
    expect(cache.lit('flat:broken', describe_)).toBeNull();
    await cache.ready();
    expect(cache.compilingCount).toBe(0);
    expect(cache.lit('flat:broken', describe_)).not.toBeNull();
    expect(createRenderPipeline).toHaveBeenCalledTimes(1);
  });

  it('IS BUILT WHERE IT IS ASKED FOR WHERE DRAWS WAIT', () => {
    const d = device();
    const cache = new PipelineCache(d.gpu, 'rgba8unorm');
    const pipeline = cache.lit('flat:a|2s', describe_);
    expect(pipeline).not.toBeNull();
    expect(d.createRenderPipeline).toHaveBeenCalledTimes(1);
    expect(d.createRenderPipelineAsync).not.toHaveBeenCalled();
  });
});

/*
 * **`ready()` waits for a switch's rebuild too.** Turning a lit switch on recompiles every lit
 * pipeline off the main thread; until the set lands, draws use the pipelines from before. `ready()`
 * says every compile asked for has finished, and a rebuild is compiles asked for, so a caller that
 * awaits it draws with the switch on — where it once resolved at once and a capture photographed
 * the frames before.
 */
it('WAITS IN ready() FOR A SWITCH’S REBUILD TO LAND', async () => {
  let land: (pipeline: GPURenderPipeline) => void = () => {};
  const createRenderPipelineAsync = vi.fn(
    () =>
      new Promise<GPURenderPipeline>((resolve) => {
        land = resolve;
      }),
  );
  const cache = new PipelineCache(
    {
      createRenderPipeline: vi.fn(() => ({}) as GPURenderPipeline),
      createRenderPipelineAsync,
    } as unknown as GPUDevice,
    'rgba8unorm',
  );
  cache.get('flat:a', () => ({}) as GPURenderPipelineDescriptor, true);
  void cache.enable('WORLD_UVS');
  let settled = false;
  const ready = cache.ready().then(() => {
    settled = true;
  });
  await new Promise((resolve) => setTimeout(resolve, 0));
  expect(settled, 'still compiling').toBe(false);
  land({ rebuilt: true } as unknown as GPURenderPipeline);
  await ready;
  expect(settled).toBe(true);
});

/*
 * A lean program is the whole one cut, so a frame may hold either and look the same. What it may not do is
 * wait for one, or go on drawing with one cut without a feature the scene has since turned on.
 */
describe('lean pipelines', () => {
  const described = () => ({}) as GPURenderPipelineDescriptor;
  function leanCache(adapterInfo = {}) {
    const landings: ((pipeline: unknown) => void)[] = [];
    const createRenderPipelineAsync = vi.fn(() => new Promise((resolve) => landings.push(resolve)));
    const device = {
      createRenderPipelineAsync,
      createRenderPipeline: vi.fn(() => ({})),
      adapterInfo,
    };
    return { cache: new PipelineCache(device as unknown as GPUDevice, 'bgra8unorm'), landings };
  }

  /** As on an Intel card, but that the first frames pass as elsewhere, so that a test can say what was drawn before any is begun. */
  function broadCache() {
    const made = leanCache();
    Object.assign(made.cache, { beginsBroad: true });
    return made;
  }

  it('start once a game is under way, and are nothing until they land', async () => {
    const { cache, landings } = leanCache();
    cache.compileLean('a', PLAIN, () => described);
    expect(landings, 'a first frame pays for none').toHaveLength(0);
    for (let frame = 0; frame < LEANS_AFTER_FRAMES; frame++) cache.countFrame();
    cache.compileLean('a', PLAIN, () => described);
    cache.compileLean('a', PLAIN, () => described);
    expect(landings, 'and one is started once').toHaveLength(1);
    expect(cache.lean('a|plain')).toBeUndefined();
    await cache.ready();
    landings[0]?.({ lean: true });
    await Promise.resolve();
    await Promise.resolve();
    expect(cache.lean('a|plain')).toEqual({ lean: true });
  });

  it('ARE STARTED AT ONCE AND FOUR TOGETHER ON AN INTEL CARD, where the whole program shows in what is drawn after it', () => {
    const started = (vendor: string): number => {
      const { cache, landings } = leanCache({ vendor });
      for (const key of ['a', 'b', 'c', 'd', 'e']) cache.compileLean(key, PLAIN, () => described);
      return landings.length;
    };
    expect(started('intel')).toBe(4);
    expect(started('amd'), 'and nowhere else').toBe(0);
  });

  it('ARE ALL MADE AT ONCE, FOR WHAT HAS BEEN DRAWN SO FAR, WHERE A GAME WAITS FOR THEM BEHIND ITS LOADING SCREEN', async () => {
    const { cache, landings } = leanCache();
    for (const key of ['a', 'b', 'c']) {
      expect(cache.wantsLean(`${key}|plain`), 'to be told of it').toBe(true);
      cache.compileLean(key, PLAIN, () => described);
      expect(cache.wantsLean(`${key}|plain`), 'and once').toBe(false);
    }
    await cache.ready();
    expect(landings, 'nobody asked for them yet').toHaveLength(0);
    let done = false;
    const waited = cache.ready({ leanShaders: true }).then(() => (done = true));
    await vi.waitFor(() => expect(landings).toHaveLength(3));
    landings[0]?.({ lean: 'a' });
    landings[1]?.({ lean: 'b' });
    await new Promise((resolve) => setTimeout(resolve, 5));
    expect(done, 'with one still to come').toBe(false);
    landings[2]?.({ lean: 'c' });
    await waited;
    expect(['a', 'b', 'c'].map((key) => cache.lean(`${key}|plain`))).toEqual([
      { lean: 'a' },
      { lean: 'b' },
      { lean: 'c' },
    ]);
  });

  it('ARE COUNTED FOR A LOADING BAR, with everything else that is waited for and without what is not', async () => {
    const { cache, landings } = leanCache();
    const land = async (k: number): Promise<void> => {
      landings[k]?.({});
      await new Promise((resolve) => setTimeout(resolve, 0));
    };
    for (const key of ['a', 'b']) cache.compileLean(key, PLAIN, () => described);
    void cache.getAsync('whole', described, true);
    expect([cache.left(false), cache.left(true)], 'nobody waits for a lean one unasked').toEqual([
      1, 3,
    ]);
    const told = vi.fn();
    const waited = cache.ready({ leanShaders: true, onLanded: told });
    await land(0);
    expect([cache.left(true), told.mock.calls.length]).toEqual([2, 1]);
    /* A feature turned on compiles the whole one again, and throws away a lean one that was cut without it. */
    void cache.enable('DRIFT_LIGHT');
    await land(1);
    expect(cache.left(true), 'two lean ones and the whole one, all again').toBe(3);
    for (let k = 2; k < landings.length; k++) await land(k);
    await waited;
    expect([cache.left(true), landings.length]).toEqual([0, 6]);
    expect(told).toHaveBeenCalledTimes(6);
  });

  /** What a draw asks for, noted by name as it is described. */
  function noting() {
    const made: string[] = [];
    const as = (key: string) => (lean: LeanDraw) => {
      made.push(key + lean.key);
      return described;
    };
    return { made, as };
  }
  const settled = () => new Promise((resolve) => setTimeout(resolve, 0));
  /** Land what is under way until `waited` is over, and say how many were under way at the most. */
  async function landed(landings: ((pipeline: unknown) => void)[], waited: Promise<void>) {
    let [isDone, most] = [false, 0];
    void waited.then(() => (isDone = true));
    await settled();
    while (!isDone) {
      most = Math.max(most, landings.length);
      landings.shift()?.({});
      await settled();
    }
    return most;
  }
  const { SURFACE_CUTS, SURFACE_GLASS } = PART;

  /*
   * Each compile holds a picture: the browser prepares a shader in the process that draws. 4.32.0 made the exact one of every surface behind the game, one at a time, and twelve seconds of play on a desktop card had fourteen pictures of
   * 38 to 69 ms in twelve seconds where 4.30.2 had two. Waited for as well, all of them made its start three seconds longer.
   */
  it('BY ITSELF ONLY WHAT IS DRAWN PLAIN HAS ONE, and nothing else is made while a game is played', () => {
    const { cache, landings } = leanCache();
    const { made, as } = noting();
    for (let frame = 0; frame < LEANS_AFTER_FRAMES; frame++) cache.countFrame();
    cache.lamps = new Set<FrameLamps>(['none', 'all']);
    for (let k = 0; k < 3; k++) {
      cache.compileLean('leaf', leanDraw(SURFACE_CUTS, 'all'), as('leaf'));
      cache.compileLean('pane', leanDraw(SURFACE_GLASS, 'all'), as('pane'));
    }
    expect(made).toEqual([]);
    expect(landings).toHaveLength(0);
    expect(cache.wantsLean('leaf|cuts'), 'and no draw asks for it again').toBe(false);
    cache.compileLean('wall', leanDraw(0, 'none'), as('wall'));
    expect(made, 'the one it names, and none for lamps it was not drawn under').toEqual([
      'wall|plain|dark',
    ]);
    /* What is laid over the picture is not plain, whatever its surface is: a burst of light in the middle of the game. */
    cache.lampsNamed = new Set<FrameLamps>(['all']);
    cache.compileLean('burst|add', leanDraw(0, 'all'), as('burst|add'), null, true);
    expect(cache.wantsLean('burst|add|plain')).toBe(false);
    expect(
      cache.left(true),
      'the wall as it was drawn, which is under way, and under the lamp',
    ).toBe(2);
  });

  it('AND WHAT IS NOT PLAIN HAS ONE WITHOUT THE LAMPS, for all it may be, where its frame has none', () => {
    const { cache } = leanCache();
    const { made, as } = noting();
    for (let frame = 0; frame < LEANS_AFTER_FRAMES; frame++) cache.countFrame();
    cache.compileLean('leaf', leanDraw(SURFACE_CUTS, 'none'), as('leaf'));
    cache.compileLean('leaf', leanDraw(SURFACE_CUTS | SURFACE_GLASS, 'none'), as('leaf'));
    expect(made).toHaveLength(1);
    expect(made[0]).toMatch(/cuts.*glass.*\|dark$/);
  });

  it('A LOADING SCREEN WAITS FOR THOSE AND NO MORE', async () => {
    const { cache, landings } = leanCache();
    const { made, as } = noting();
    cache.compileLean('wall', leanDraw(0, 'all'), as('wall'));
    cache.compileLean('wall', leanDraw(SURFACE_CUTS, 'all'), as('wall'));
    cache.compileLean('crowd|inst', leanDraw(0, 'none', true), as('crowd|inst'));
    cache.lamps = new Set<FrameLamps>(['none', 'bare', 'all']);
    expect(cache.left(true)).toBe(2);
    await landed(landings, cache.ready({ leanShaders: true }));
    expect(made.sort()).toEqual(['crowd|inst|plain|untinted|dark', 'wall|plain']);
    expect(cache.left(true)).toBe(0);
    expect(cache.leanOf('wall', 'wall|cuts', leanDraw(SURFACE_CUTS, 'all'))).toBeUndefined();
  });

  it('and for those under a lamp it was told will come', async () => {
    const { cache, landings } = leanCache();
    const { made, as } = noting();
    cache.compileLean('wall', leanDraw(0, 'none'), as('wall'));
    cache.lampsNamed = new Set<FrameLamps>(['all']);
    expect(cache.left(true)).toBe(2);
    await landed(landings, cache.ready({ leanShaders: true }));
    expect(made.sort()).toEqual(['wall|plain', 'wall|plain|dark']);
  });

  /*
   * Somebody prepared behind the loading screen and first seen in the middle of the game had the whole shader and the shadow's, and the short one was
   * made as they walked in.
   */
  it('A LOADING SCREEN WAITS FOR THOSE OF WHAT WAS PREPARED AND NEVER DRAWN, under every lamp the game has shown', async () => {
    const { cache, landings } = leanCache();
    const { made, as } = noting();
    cache.noting(() => {
      cache.compileLean('coat', leanDraw(0, 'all'), as('coat'));
      cache.compileLean('leaf', leanDraw(SURFACE_CUTS, 'all'), as('leaf'));
    });
    expect(made, 'nothing before a frame was drawn').toEqual([]);
    expect(cache.left(true), 'as it was described, where nobody has seen a lamp').toBe(1);
    cache.lamps = new Set<FrameLamps>(['none', 'bare']);
    await landed(landings, cache.ready({ leanShaders: true }));
    expect(made.filter((one) => one.startsWith('coat')).sort()).toEqual([
      'coat|plain|bare',
      'coat|plain|dark',
    ]);
    expect(cache.left(true)).toBe(0);
    expect(cache.leanOf('coat', 'coat|plain|dark', leanDraw(0, 'none'))).toBeDefined();
  });

  it('and one that was prepared and then drawn has what it was drawn under, and no more', async () => {
    const { cache } = leanCache();
    const { as } = noting();
    cache.lamps = new Set<FrameLamps>(['none', 'bare', 'all']);
    cache.noting(() => cache.compileLean('coat', leanDraw(0, 'all'), as('coat')));
    expect(cache.left(true)).toBe(3);
    cache.compileLean('coat', leanDraw(0, 'none'), as('coat'));
    expect(cache.left(true)).toBe(1);
  });

  it('AND WHAT IS PREPARED WHILE A GAME IS PLAYED HAS THEM BEFORE ITS PROMISE RESOLVES', async () => {
    const { cache, landings } = leanCache();
    const { made, as } = noting();
    for (let frame = 0; frame < LEANS_AFTER_FRAMES; frame++) cache.countFrame();
    cache.lamps = new Set<FrameLamps>(['none', 'all']);
    const asked = cache.noting(() => cache.compileLean('coat', leanDraw(0, 'all'), as('coat')));
    expect(made.sort()).toEqual(['coat|plain', 'coat|plain|dark']);
    let isThere = false;
    const there = cache.landed(asked).then(() => void (isThere = true));
    landings.shift()?.({});
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(isThere, 'one of the two is still compiling').toBe(false);
    landings.shift()?.({});
    await there;
    expect(cache.left(true)).toBe(0);
  });

  it('ALL OF THEM ARE MADE WHERE A GAME ASKS FOR ALL, a few at a time, each as it was drawn', async () => {
    const { cache, landings } = leanCache();
    const { made, as } = noting();
    const surfaces = ['a', 'b', 'c', 'd', 'e', 'f'];
    for (const key of surfaces) cache.compileLean(key, leanDraw(SURFACE_CUTS, 'all'), as(key));
    expect([cache.left(true), cache.left('all')]).toEqual([0, 6]);
    expect(await landed(landings, cache.ready({ leanShaders: 'all' }))).toBeLessThanOrEqual(4);
    expect(made).toEqual(surfaces.map((key) => `${key}|cuts`));
    expect(cache.lean('f|cuts')).toBeDefined();
  });

  it('AND STOPS WHERE IT IS TOLD TO: none is begun after that, and what is under way is kept', async () => {
    const { cache, landings } = leanCache();
    const { made, as } = noting();
    const surfaces = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
    for (const key of surfaces) cache.compileLean(key, leanDraw(SURFACE_CUTS, 'all'), as(key));
    const menu = new AbortController();
    const waited = cache.ready({ leanShaders: 'all', signal: menu.signal });
    await settled();
    expect(landings).toHaveLength(4);
    menu.abort();
    await waited;
    landings.splice(0).forEach((land) => land({}));
    await settled();
    await settled();
    expect(made).toHaveLength(4);
    expect(landings).toHaveLength(0);
    expect(cache.lean('a|cuts')).toBeDefined();
    /* And one that is told so before it begins makes none. */
    await cache.ready({ leanShaders: 'all', signal: menu.signal });
    expect(made).toHaveLength(4);
  });

  it('OR ONE EVERY SO OFTEN WHILE SOMEBODY PLAYS: never two at a time, and a pause between', async () => {
    const { cache, landings } = leanCache();
    const { made, as } = noting();
    const surfaces = ['a', 'b', 'c'];
    for (const key of surfaces) cache.compileLean(key, leanDraw(SURFACE_CUTS, 'all'), as(key));
    const waited = cache.ready({ leanShaders: 'all', everyMs: 40 });
    await settled();
    expect(made, 'the first at once').toHaveLength(1);
    landings.shift()?.({});
    await settled();
    expect(made, 'and the next one not').toHaveLength(1);
    await new Promise((resolve) => setTimeout(resolve, 60));
    expect(made).toHaveLength(2);
    landings.shift()?.({});
    await new Promise((resolve) => setTimeout(resolve, 60));
    landings.shift()?.({});
    await waited;
    expect(made).toEqual(surfaces.map((key) => `${key}|cuts`));
  });

  it('ONE THAT IS THERE STANDS IN FOR A SHORTER ONE of its surface, and never for a longer', async () => {
    const { cache, landings } = leanCache();
    const { as } = noting();
    cache.compileLean('leaf', leanDraw(SURFACE_CUTS, 'bare'), as('leaf'));
    await landed(landings, cache.ready({ leanShaders: 'all' }));
    const under = (parts: number, lamps: FrameLamps) => {
      const lean = leanDraw(parts, lamps);
      return cache.leanOf('leaf', `leaf${lean.key}`, lean) !== undefined;
    };
    expect([under(SURFACE_CUTS, 'none'), under(0, 'bare')]).toEqual([true, true]);
    expect([under(SURFACE_CUTS, 'all'), under(SURFACE_GLASS, 'none')]).toEqual([false, false]);
  });

  /*
   * A room is drawn once behind a loading screen, and played with a lamp in it and without, and with one of its crowd struck and lit up. Each of those has a program of its own, and 4.31.0 waited for all of them: a game of
   * four rooms waited for 90 where 40 draw everything it shows, and began three seconds later. **So it is on an Intel card alone**, where the whole one is slow enough to be worth a held picture.
   */
  it('ON AN INTEL CARD ONE A SURFACE IS WAITED FOR, which draws it under every lamp the game has shown and in a colour, whichever it was drawn under', async () => {
    const madeFor = async (lamps: readonly FrameLamps[]): Promise<string[]> => {
      const { cache, landings } = broadCache();
      const described_: string[] = [];
      const as = (key: string) => (lean: LeanDraw) => {
        described_.push(key + lean.key);
        return described;
      };
      cache.compileLean('wall', leanDraw(0, 'none'), as('wall'));
      cache.compileLean('leaf', leanDraw(PART.SURFACE_CUTS, 'none'), as('leaf'));
      cache.compileLean('leaf', leanDraw(PART.SURFACE_CUTS, 'bare'), as('leaf'));
      cache.compileLean('leaf', leanDraw(0, 'none'), as('leaf'));
      cache.compileLean('crowd|inst', leanDraw(0, 'none', true), as('crowd|inst'));
      cache.lamps = new Set(lamps);
      expect(cache.left(true), 'and no more are counted').toBe(3);
      let done = false;
      const waited = cache.ready({ leanShaders: true }).then(() => (done = true));
      while (!done) {
        landings.shift()?.({});
        await new Promise((resolve) => setTimeout(resolve, 0));
      }
      await waited;
      return described_.sort();
    };
    expect(await madeFor(['none', 'bare', 'all'])).toEqual([
      'crowd|inst|plain',
      'leaf|cuts',
      'wall|plain',
    ]);
    /* Where no lamp casts, it is one for bare points, which is shorter; and in the open one for none. */
    expect(await madeFor(['none', 'bare'])).toEqual([
      'crowd|inst|plain|bare',
      'leaf|cuts|bare',
      'wall|plain|bare',
    ]);
  });

  it('AND IT IS THE FIRST ONE MADE WHERE NOBODY WAITS EITHER, so that a room drawn in passing starts none that has to be made beside it', () => {
    const { cache, landings } = broadCache();
    const made: string[] = [];
    const as = (key: string) => (lean: LeanDraw) => {
      made.push(key + lean.key);
      return described;
    };
    cache.lamps = new Set<FrameLamps>(['none', 'all']);
    for (let frame = 0; frame < LEANS_AFTER_FRAMES; frame++) cache.countFrame();
    for (let k = 0; k < 3; k++) cache.compileLean('wall', leanDraw(0, 'none'), as('wall'));
    expect(made).toEqual(['wall|plain']);
    expect(landings).toHaveLength(1);
  });

  it('IT STANDS IN FOR THE SHORTER ONES UNTIL THOSE ARE THERE, which are made one at a time and only for what is drawn', async () => {
    const { cache, landings } = broadCache();
    const made: string[] = [];
    const as = (key: string) => (lean: LeanDraw) => {
      made.push(key + lean.key);
      return described;
    };
    const drawn = [
      ['wall', leanDraw(0, 'none')],
      ['crowd|inst', leanDraw(0, 'none', true)],
      ['leaf', leanDraw(PART.SURFACE_CUTS, 'none')],
    ] as const;
    const draw = (): unknown[] =>
      drawn.map(([key, lean]) => {
        cache.compileLean(key, lean, as(key));
        return cache.leanOf(key, key + lean.key, lean);
      });
    draw();
    cache.lamps = new Set<FrameLamps>(['none', 'all']);
    const waited = cache.ready({ leanShaders: true });
    await vi.waitFor(() => expect(landings).toHaveLength(3));
    landings.splice(0).forEach((land, k) => land({ wide: made[k] }));
    await waited;
    expect(draw()).toEqual([
      { wide: 'wall|plain' },
      { wide: 'crowd|inst|plain' },
      { wide: 'leaf|cuts' },
    ]);
    for (let frame = 0; frame < LEANS_AFTER_FRAMES; frame++) cache.countFrame();
    draw();
    draw();
    expect(landings, 'one at a time behind the game').toHaveLength(1);
    landings.shift()?.({ narrow: made[3] });
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(draw()[0]).toEqual({ narrow: 'wall|plain|dark' });
    expect(landings).toHaveLength(1);
    expect(made.slice(3)).toEqual(['wall|plain|dark', 'crowd|inst|plain|untinted|dark']);
    /* One for fewer lamps never stands in for one for more. */
    expect(cache.leanOf('wall', 'wall|plain|bare', leanDraw(0, 'bare'))).toEqual({
      wide: 'wall|plain',
    });
    expect(
      cache.leanOf('leaf', 'leaf|plain', PLAIN),
      'one that cuts draws what has no holes',
    ).toEqual({
      wide: 'leaf|cuts',
    });
    const cuts = leanDraw(PART.SURFACE_CUTS, 'none');
    expect(cache.leanOf('wall', 'wall|cuts|dark', cuts), 'and not the other way').toBeUndefined();
  });

  it('are made again where a feature turned on while they were', async () => {
    const { cache, landings } = leanCache();
    cache.compileLean('a', PLAIN, () => described);
    const waited = cache.ready({ leanShaders: true });
    await vi.waitFor(() => expect(landings).toHaveLength(1));
    void cache.enable('DRIFT_LIGHT');
    landings[0]?.({ lean: 'cut without it' });
    await vi.waitFor(() => expect(landings).toHaveLength(2));
    landings[1]?.({ lean: 'cut with it' });
    await waited;
    expect(cache.lean('a|plain')).toEqual({ lean: 'cut with it' });
  });

  it('ARE NEVER STARTED WHERE THE PROFILE WANTS NONE', () => {
    const { cache, landings } = leanCache();
    cache.compilesLeans = false;
    for (let frame = 0; frame < LEANS_AFTER_FRAMES; frame++) cache.countFrame();
    expect(cache.wantsLean('a|plain')).toBe(false);
    cache.compileLean('a', PLAIN, () => described);
    expect(landings).toHaveLength(0);
  });

  it('ARE DROPPED WHEN A FEATURE IS TURNED ON, one still compiling with them', async () => {
    const { cache, landings } = leanCache();
    for (let frame = 0; frame < LEANS_AFTER_FRAMES; frame++) cache.countFrame();
    cache.compileLean('a', PLAIN, () => described);
    cache.compileLean('b', PLAIN, () => described);
    landings[0]?.({ lean: 'a' });
    await Promise.resolve();
    await Promise.resolve();
    expect(cache.lean('a|plain')).toBeDefined();
    void cache.enable('DRIFT_LIGHT');
    expect(cache.lean('a|plain')).toBeUndefined();
    landings[1]?.({ lean: 'b' });
    await Promise.resolve();
    await Promise.resolve();
    expect(cache.lean('b|plain'), 'cut before the switch').toBeUndefined();
  });
});

/*
 * What a compile is cut with is decided as it starts, and most of what a loading screen asks for stands in line for seconds. One game
 * turned on two features there, one after the other, and compiled seventy-eight pipelines two hundred and twenty-six times.
 */
describe('a switch turned on while pipelines wait their turn', () => {
  const lined = () => {
    const pending: ((built: unknown) => void)[] = [];
    let compiled = 0;
    const createRenderPipelineAsync = () => {
      compiled += 1;
      const made = { made: compiled };
      return new Promise((resolve) => pending.push(() => resolve(made)));
    };
    const device = { createRenderPipeline: vi.fn(), createRenderPipelineAsync };
    const cache = new PipelineCache(device as unknown as GPUDevice, 'rgba8unorm');
    const described = () => ({}) as GPURenderPipelineDescriptor;
    const keys = Array.from({ length: 10 }, (_, k) => `mesh${k}`);
    const settle = () => new Promise((resolve) => setTimeout(resolve, 0));
    const landAll = async (): Promise<void> => {
      while (pending.length > 0) {
        pending.shift()?.({});
        await settle();
      }
    };
    const firstUse = (): number => {
      const made = keys.map((key) => (cache.peek(key) as unknown as { made: number }).made);
      return Math.min(...made);
    };
    return { cache, keys, described, settle, landAll, firstUse, compiled: () => compiled };
  };

  it('COMPILES EACH THAT HAD NOT BEGUN ONCE, WITH THE SWITCH ON', async () => {
    const { cache, keys, described, settle, landAll, firstUse, compiled } = lined();
    for (const key of keys) void cache.getAsync(key, described, true);
    await settle();
    expect(compiled()).toBe(COMPILES_AT_ONCE);
    const on = cache.enable('MOVING_SUN');
    await landAll();
    await on;
    expect(compiled(), 'those under way again, and nothing twice beside').toBe(
      COMPILES_AT_ONCE + keys.length,
    );
    expect(firstUse(), 'and none cut without it is kept').toBeGreaterThan(COMPILES_AT_ONCE);
  });

  it('AND LETS GO OF THE SET THE SWITCH BEFORE IT ASKED FOR', async () => {
    const { cache, keys, described, settle, landAll, firstUse, compiled } = lined();
    for (const key of keys) void cache.getAsync(key, described, true);
    await landAll();
    void cache.enable('MOVING_SUN');
    await settle();
    const on = cache.enable('SURFACE_DETAIL');
    await landAll();
    await on;
    expect(compiled()).toBe(keys.length + COMPILES_AT_ONCE + keys.length);
    expect(firstUse()).toBeGreaterThan(keys.length + COMPILES_AT_ONCE);
    expect(cache.left(true)).toBe(0);
  });

  it('and a lean one that had not begun is not begun twice', async () => {
    const { cache, keys, landAll, settle, compiled } = lined();
    for (const key of keys)
      cache.compileLean(key, PLAIN, () => () => ({}) as GPURenderPipelineDescriptor);
    const waited = cache.ready({ leanShaders: true });
    await settle();
    void cache.enable('MOVING_SUN');
    await landAll();
    await waited;
    expect(compiled()).toBe(COMPILES_AT_ONCE + keys.length);
    expect(keys.every((key) => cache.lean(`${key}|plain`) !== undefined)).toBe(true);
  });
});

/*
 * **A switch compiles again what is drawn, and not what might have been.** A game whose meshes were each prepared every way they
 * could be drawn had twenty-six lit pipelines on a phone and drew with eight; the first moving shadow compiled them all again.
 */
describe('a switch turned on where meshes are not prepared', () => {
  const cacheWith = (): { readonly cache: PipelineCache; readonly asked: string[] } => {
    const asked: string[] = [];
    const build = (descriptor: GPURenderPipelineDescriptor): GPURenderPipeline => {
      asked.push(String(descriptor.label));
      return { of: descriptor.label } as unknown as GPURenderPipeline;
    };
    const cache = new PipelineCache(
      {
        createRenderPipeline: vi.fn(build),
        createRenderPipelineAsync: vi.fn((d: GPURenderPipelineDescriptor) =>
          Promise.resolve(build(d)),
        ),
      } as unknown as GPUDevice,
      'rgba8unorm',
    );
    return { cache, asked };
  };
  const named = (label: string) => (): GPURenderPipelineDescriptor =>
    ({ label }) as GPURenderPipelineDescriptor;

  it('COMPILES AGAIN ONLY WHAT HAS BEEN DRAWN WITH, and the rest when it first is', async () => {
    const { cache, asked } = cacheWith();
    cache.rebuildsDrawn = true;
    for (const key of ['flat:a', 'flat:b', 'flat:c']) await cache.getAsync(key, named(key), true);
    cache.lit('flat:b', named('flat:b'));
    asked.length = 0;
    await cache.enable('MOVING_SUN');
    expect(asked).toEqual(['flat:b']);
    expect(cache.lit('flat:a', named('flat:a'))).not.toBeNull();
    expect(asked).toEqual(['flat:b', 'flat:a']);
  });

  it('and all of them where every mesh is prepared, as it was', async () => {
    const { cache, asked } = cacheWith();
    for (const key of ['flat:a', 'flat:b']) await cache.getAsync(key, named(key), true);
    asked.length = 0;
    await cache.enable('MOVING_SUN');
    expect(asked).toEqual(['flat:a', 'flat:b']);
  });
});
