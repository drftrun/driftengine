import { afterEach, describe, expect, it, vi } from 'vitest';

import { createGpuSurface } from './device.ts';

afterEach(() => {
  vi.unstubAllGlobals();
});

/** A device whose loss can be triggered on demand, which the real one cannot. */
function fakeDevice() {
  let resolveLost: (value: { reason: string }) => void = () => {};
  const lost = new Promise<{ reason: string }>((resolve) => {
    resolveLost = resolve;
  });
  /* A real device reports validation failures through this; the surface listens for them. */
  const handlers: ((event: unknown) => void)[] = [];
  return {
    lost,
    destroy: vi.fn(),
    addEventListener: vi.fn((_type: string, handler: (event: unknown) => void) => {
      handlers.push(handler);
    }),
    loseNow: () => resolveLost({ reason: 'destroyed' }),
    rejectNow: (message: string) => {
      for (const handler of handlers) handler({ error: { message } });
    },
    rejectWith: (error: unknown) => {
      for (const handler of handlers) handler({ error });
    },
  };
}

function fakeCanvas() {
  const context = { configure: vi.fn(), unconfigure: vi.fn() };
  const canvas = {
    width: 0,
    height: 0,
    getContext: vi.fn(() => context),
  };
  return { canvas: canvas as unknown as HTMLCanvasElement, context, raw: canvas };
}

/** Two ticks, which is what a promise-then chain needs to settle. */
async function settle() {
  await Promise.resolve();
  await Promise.resolve();
}

describe('the gpu surface', () => {
  it('configures the canvas context with the preferred format', () => {
    vi.stubGlobal('navigator', { gpu: { getPreferredCanvasFormat: () => 'bgra8unorm' } });
    const { canvas, context } = fakeCanvas();
    const surface = createGpuSurface(canvas, fakeDevice() as unknown as GPUDevice);

    surface.configure(320, 240);

    expect(surface.format).toBe('bgra8unorm');
    expect(context.configure).toHaveBeenCalled();
  });

  /* The drawing buffer is the canvas's own size, so resize has to reach both. */
  it('sizes the canvas when it configures', () => {
    vi.stubGlobal('navigator', { gpu: { getPreferredCanvasFormat: () => 'bgra8unorm' } });
    const { canvas, raw } = fakeCanvas();
    const surface = createGpuSurface(canvas, fakeDevice() as unknown as GPUDevice);

    surface.configure(320, 240);

    expect(raw.width).toBe(320);
    expect(raw.height).toBe(240);
  });

  it('tells a listener registered before the loss', async () => {
    vi.stubGlobal('navigator', { gpu: { getPreferredCanvasFormat: () => 'bgra8unorm' } });
    const device = fakeDevice();
    const { canvas } = fakeCanvas();
    const surface = createGpuSurface(canvas, device as unknown as GPUDevice);

    const early = vi.fn();
    surface.onLost(early);
    device.loseNow();
    await settle();

    expect(early).toHaveBeenCalledTimes(1);
  });

  /*
   * **Loss is a resolved promise rather than an event, and that is the whole difficulty.**
   * A `webglcontextlost` event fires once and is missed by anybody not already listening;
   * `device.lost` has *already resolved* by the time a renderer built late asks about it,
   * so a listener registered afterwards must still be told or it will draw into a dead
   * device forever, silently.
   */
  it('tells a listener registered after the loss has already happened', async () => {
    vi.stubGlobal('navigator', { gpu: { getPreferredCanvasFormat: () => 'bgra8unorm' } });
    const device = fakeDevice();
    const { canvas } = fakeCanvas();
    const surface = createGpuSurface(canvas, device as unknown as GPUDevice);

    device.loseNow();
    await settle();

    const late = vi.fn();
    surface.onLost(late);
    expect(late).toHaveBeenCalledTimes(1);
  });

  it('reports that it is lost, so a frame can be skipped without a listener', async () => {
    vi.stubGlobal('navigator', { gpu: { getPreferredCanvasFormat: () => 'bgra8unorm' } });
    const device = fakeDevice();
    const { canvas } = fakeCanvas();
    const surface = createGpuSurface(canvas, device as unknown as GPUDevice);

    expect(surface.lost).toBe(false);
    device.loseNow();
    await settle();
    expect(surface.lost).toBe(true);
  });

  /* Disposing is not losing: a torn-down surface must not report a fault to anybody. */
  it('does not report a loss when it was disposed on purpose', async () => {
    vi.stubGlobal('navigator', { gpu: { getPreferredCanvasFormat: () => 'bgra8unorm' } });
    const device = fakeDevice();
    const { canvas, context } = fakeCanvas();
    const surface = createGpuSurface(canvas, device as unknown as GPUDevice);
    const listener = vi.fn();
    surface.onLost(listener);

    surface.dispose();
    device.loseNow();
    await settle();

    expect(context.unconfigure).toHaveBeenCalled();
    expect(device.destroy).toHaveBeenCalled();
    expect(listener).not.toHaveBeenCalled();
  });

  /**
   * **The failure mode this exists for draws a picture rather than raising anything.**
   *
   * A bind group whose sample type does not match its texture is returned invalid, not thrown;
   * the pass records nothing and the frame still presents. The shadow peel was implemented
   * three times against that silence. Reported rather than thrown because it surfaces at
   * submission, and nothing may throw in the frame loop.
   */
  it('reports what the device rejected, once per distinct message', () => {
    vi.stubGlobal('navigator', { gpu: { getPreferredCanvasFormat: () => 'bgra8unorm' } });
    const errors = vi.spyOn(console, 'error').mockImplementation(() => {});
    const device = fakeDevice();
    const { canvas } = fakeCanvas();
    createGpuSurface(canvas, device as unknown as GPUDevice);

    device.rejectNow('sample types (Float) do not match');
    device.rejectNow('sample types (Float) do not match');
    device.rejectNow('a different complaint');

    expect(errors).toHaveBeenCalledTimes(2);
    expect(errors.mock.calls[0]?.[0]).toContain('sample types (Float) do not match');
    errors.mockRestore();
  });

  /* A surface torn down on purpose has nothing to say, the same as it reports no loss. */
  it('A CARD THAT IS FULL IS TOLD APART FROM A MISTAKE, and to the game every time', () => {
    vi.stubGlobal('navigator', { gpu: { getPreferredCanvasFormat: () => 'bgra8unorm' } });
    class GPUOutOfMemoryError {
      constructor(readonly message: string) {}
    }
    vi.stubGlobal('GPUOutOfMemoryError', GPUOutOfMemoryError);
    const said = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const device = fakeDevice();
    const surface = createGpuSurface(fakeCanvas().canvas, device as unknown as GPUDevice);
    let heard = 0;
    surface.memory.onOutOfMemory(() => (heard += 1));
    device.rejectNow('a bind group does not match');
    expect(heard).toBe(0);
    const full = new GPUOutOfMemoryError('scene.colour');
    device.rejectWith(full);
    device.rejectWith(full);
    expect(heard).toBe(2);
    expect(said.mock.calls.map(([line]) => String(line).split(':')[0])).toEqual([
      '[driftengine] the GPU rejected something, and drew nothing for it',
      '[driftengine] the graphics card has no memory left for what was asked (0 MB are held here). See onOutOfMemory',
    ]);
    said.mockRestore();
  });

  it('stays quiet about rejections once it has been disposed', () => {
    vi.stubGlobal('navigator', { gpu: { getPreferredCanvasFormat: () => 'bgra8unorm' } });
    const errors = vi.spyOn(console, 'error').mockImplementation(() => {});
    const device = fakeDevice();
    const { canvas } = fakeCanvas();
    const surface = createGpuSurface(canvas, device as unknown as GPUDevice);

    surface.dispose();
    device.rejectNow('too late to matter');

    expect(errors).not.toHaveBeenCalled();
    errors.mockRestore();
  });

  it('fails at init when the canvas will not give a webgpu context', () => {
    vi.stubGlobal('navigator', { gpu: { getPreferredCanvasFormat: () => 'bgra8unorm' } });
    const canvas = { getContext: vi.fn(() => null) } as unknown as HTMLCanvasElement;

    expect(() => createGpuSurface(canvas, fakeDevice() as unknown as GPUDevice)).toThrow(/webgpu/i);
  });
});

/*
 * **A high range is configured, then read back**: half floats with extended tone mapping where the
 * profile and the display allow it, and standard again where the browser ignored the option — a
 * browser that does not know `toneMapping` configures the canvas anyway and clips at white, which
 * a game choosing its HDR look would otherwise never learn.
 */
describe('A HIGH DYNAMIC RANGE CANVAS', () => {
  const high = { range: 'high', reason: 'asked, held and shown' } as const;

  it('IS HALF FLOATS WITH EXTENDED TONE MAPPING, AND SAYS SO', () => {
    vi.stubGlobal('navigator', { gpu: { getPreferredCanvasFormat: () => 'bgra8unorm' } });
    const { canvas, context } = fakeCanvas();
    const configured = context as unknown as { getConfiguration: () => unknown };
    configured.getConfiguration = () => ({ toneMapping: { mode: 'extended' } });
    const surface = createGpuSurface(canvas, fakeDevice() as unknown as GPUDevice, high);
    expect(surface.format).toBe('rgba16float');
    expect(context.configure).toHaveBeenCalledWith(
      expect.objectContaining({ format: 'rgba16float', toneMapping: { mode: 'extended' } }),
    );
    expect(surface.displayRange).toBe('high');
  });

  it('IS STANDARD WHERE THE BROWSER IGNORED THE OPTION, IN WORDS', () => {
    vi.stubGlobal('navigator', { gpu: { getPreferredCanvasFormat: () => 'bgra8unorm' } });
    const { canvas } = fakeCanvas();
    const surface = createGpuSurface(canvas, fakeDevice() as unknown as GPUDevice, high);
    expect(surface.displayRange).toBe('standard');
    expect(surface.displayRangeReason).toMatch(/no extended-range canvas/);
  });

  it('IS THE PREFERRED FORMAT AND THE STANDARD RANGE WHERE NOBODY ASKED', () => {
    vi.stubGlobal('navigator', { gpu: { getPreferredCanvasFormat: () => 'bgra8unorm' } });
    const { canvas, context } = fakeCanvas();
    const surface = createGpuSurface(canvas, fakeDevice() as unknown as GPUDevice);
    expect(surface.format).toBe('bgra8unorm');
    expect(context.configure).toHaveBeenCalledWith(
      expect.not.objectContaining({ toneMapping: expect.anything() }),
    );
    expect(surface.displayRange).toBe('standard');
  });
});
