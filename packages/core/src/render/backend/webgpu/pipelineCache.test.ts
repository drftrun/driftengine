import { describe, expect, it, vi } from 'vitest';

import { COMPILES_AT_ONCE } from './compileQueue.ts';
import { LEANS_AFTER_FRAMES, PipelineCache } from './pipelineCache.ts';

/*
 * Pipeline creation is the expensive operation in WebGPU, and `AGENTS.md` forbids allocating
 * in a per-frame path. A pipeline is built once per distinct state and looked up by a string
 * key thereafter, and the key is built at construction time rather than per frame.
 */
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

  it('start once a game is under way, and are nothing until they land', async () => {
    const { cache, landings } = leanCache();
    cache.compileLean('a|plain', described);
    expect(landings, 'a first frame pays for none').toHaveLength(0);
    for (let frame = 0; frame < LEANS_AFTER_FRAMES; frame++) cache.countFrame();
    cache.compileLean('a|plain', described);
    cache.compileLean('a|plain', described);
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
      for (const key of ['a', 'b', 'c', 'd', 'e']) cache.compileLean(`${key}|plain`, described);
      return landings.length;
    };
    expect(started('intel')).toBe(4);
    expect(started('amd'), 'and nowhere else').toBe(0);
  });

  it('ARE ALL MADE AT ONCE, FOR WHAT HAS BEEN DRAWN SO FAR, WHERE A GAME WAITS FOR THEM BEHIND ITS LOADING SCREEN', async () => {
    const { cache, landings } = leanCache();
    for (const key of ['a', 'b', 'c']) {
      expect(cache.wantsLean(key), 'to be told of it').toBe(true);
      cache.compileLean(key, described);
      expect(cache.wantsLean(key), 'and once').toBe(false);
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
    expect(['a', 'b', 'c'].map((key) => cache.lean(key))).toEqual([
      { lean: 'a' },
      { lean: 'b' },
      { lean: 'c' },
    ]);
  });

  it('are made again where a feature turned on while they were', async () => {
    const { cache, landings } = leanCache();
    cache.compileLean('a', described);
    const waited = cache.ready({ leanShaders: true });
    await vi.waitFor(() => expect(landings).toHaveLength(1));
    void cache.enable('DRIFT_LIGHT');
    landings[0]?.({ lean: 'cut without it' });
    await vi.waitFor(() => expect(landings).toHaveLength(2));
    landings[1]?.({ lean: 'cut with it' });
    await waited;
    expect(cache.lean('a')).toEqual({ lean: 'cut with it' });
  });

  it('ARE NEVER STARTED WHERE THE PROFILE WANTS NONE', () => {
    const { cache, landings } = leanCache();
    cache.compilesLeans = false;
    for (let frame = 0; frame < LEANS_AFTER_FRAMES; frame++) cache.countFrame();
    expect(cache.wantsLean('a|plain')).toBe(false);
    cache.compileLean('a|plain', described);
    expect(landings).toHaveLength(0);
  });

  it('ARE DROPPED WHEN A FEATURE IS TURNED ON, one still compiling with them', async () => {
    const { cache, landings } = leanCache();
    for (let frame = 0; frame < LEANS_AFTER_FRAMES; frame++) cache.countFrame();
    cache.compileLean('a|plain', described);
    cache.compileLean('b|plain', described);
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
