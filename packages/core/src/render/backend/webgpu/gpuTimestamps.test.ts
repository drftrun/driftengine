import { describe, expect, it, vi } from 'vitest';

import { GpuTimestamps } from './gpuTimestamps.ts';

/**
 * A device with no GPU behind it, whose readback lands when a test says so.
 *
 * `settle` is the whole point: a timer that resolved its own readback synchronously would be
 * the stall this class exists to avoid, so the tests have to drive the mapping by hand.
 */
function stubDevice(options: { feature?: boolean } = {}) {
  const querySet = { destroy: vi.fn() };
  /* Two timestamps per pass, in nanoseconds, as the driver would write them. */
  let stamps = new BigUint64Array(64);
  let releaseMap: (() => void) | null = null;
  const buffers: GPUBufferDescriptor[] = [];

  const readBuffer = {
    mapAsync: vi.fn(
      () =>
        new Promise<void>((resolve) => {
          releaseMap = resolve;
        }),
    ),
    getMappedRange: vi.fn(() => stamps.buffer),
    unmap: vi.fn(),
    destroy: vi.fn(),
  };

  const device = {
    features: new Set<string>(options.feature === false ? [] : ['timestamp-query']),
    createQuerySet: vi.fn(() => querySet),
    createBuffer: vi.fn((descriptor: GPUBufferDescriptor) => {
      buffers.push(descriptor);
      /* The read buffer is the second one, and the only one a test ever reaches into. */
      return buffers.length === 2 ? readBuffer : { destroy: vi.fn() };
    }),
  } as unknown as GPUDevice;

  const encoder = {
    resolveQuerySet: vi.fn(),
    copyBufferToBuffer: vi.fn(),
  } as unknown as GPUCommandEncoder;

  return {
    device,
    encoder,
    querySet,
    buffers,
    /** Write one pass's begin/end pair, in milliseconds. */
    writePass(index: number, startMs: number, endMs: number) {
      stamps[index * 2] = BigInt(Math.round(startMs * 1e6));
      stamps[index * 2 + 1] = BigInt(Math.round(endMs * 1e6));
    },
    reset() {
      stamps = new BigUint64Array(64);
    },
    /** Let the pending `mapAsync` land, and give the microtask queue a turn. */
    async settle() {
      releaseMap?.();
      releaseMap = null;
      await Promise.resolve();
      await Promise.resolve();
    },
  };
}

/** Drive one measured frame: `sampleEvery` of 1 so every frame counts. `clock` is the wall clock, held by the test. */
function timerOn(stub: ReturnType<typeof stubDevice>, clock?: { at: number }) {
  /* Where a test does not hold the clock, a readback takes a second, which any frame here fits in. */
  let moving = 0;
  return new GpuTimestamps(
    stub.device,
    true,
    1,
    clock === undefined ? () => (moving += 1000) : () => clock.at,
  );
}

describe('GpuTimestamps', () => {
  it('measures nothing unless a consumer asked, whatever the adapter offers', () => {
    /*
     * The default, and the reason it is the default: enabling this attaches a `timestampWrites`
     * block to every render pass in the frame, so an implementation that disagrees about any
     * part of it invalidates the command buffer and the frame draws nothing at all. A profiler
     * must not be able to blank the screen of somebody who never asked to measure.
     */
    const stub = stubDevice();
    const timer = new GpuTimestamps(stub.device);
    expect(timer.available).toBe(false);
    expect(timer.beginFrame()).toBe(false);
    expect(timer.writesFor(), 'nothing may be attached to a pass').toBeUndefined();
    expect(stub.device.createQuerySet).not.toHaveBeenCalled();
  });

  it('reports unavailable, and measures nothing, on a device without the feature', () => {
    const stub = stubDevice({ feature: false });
    const timer = timerOn(stub);

    expect(timer.available).toBe(false);
    expect(timer.beginFrame()).toBe(false);
    expect(timer.sampling).toBe(false);
    expect(timer.writesFor()).toBeUndefined();
    expect(timer.lastFrameMs()).toBeNull();
    expect(timer.poll()).toBeNull();
    expect(stub.device.createQuerySet).not.toHaveBeenCalled();
  });

  it('hands every pass its own consecutive query pair', () => {
    const stub = stubDevice();
    const timer = timerOn(stub);
    timer.beginFrame();

    const first = timer.writesFor();
    const second = timer.writesFor();

    expect(first?.beginningOfPassWriteIndex).toBe(0);
    expect(first?.endOfPassWriteIndex).toBe(1);
    expect(second?.beginningOfPassWriteIndex).toBe(2);
    expect(second?.endOfPassWriteIndex).toBe(3);
    expect(first?.querySet).toBe(second?.querySet);
  });

  it('TIMES A FRAME OF FORTY-FIVE PASSES WHOLE, which a fight with lamps, mirrors and its bloom chain is', () => {
    /* Bloom and the composite are the last passes of a frame, so a cap below the frame's count drops exactly those. */
    const stub = stubDevice();
    const timer = timerOn(stub);
    timer.beginFrame();
    const handed = Array.from({ length: 45 }, () => timer.writesFor());
    expect(handed.every((one) => one !== undefined)).toBe(true);
    expect(handed[44]?.endOfPassWriteIndex).toBe(89);
  });

  describe('EVERY PASS ON THE DEVICE IS TIMED, whoever opened it: cloth, hair and a game`s own compute as well', () => {
    /** A device whose encoders keep the descriptors they were handed. */
    const opened = () => {
      const stub = stubDevice();
      const handed: (GPUComputePassDescriptor | undefined)[] = [];
      const own = vi.fn(() => ({
        beginComputePass: (d?: GPUComputePassDescriptor) => void handed.push(d),
        beginRenderPass: (d?: GPURenderPassDescriptor) => void handed.push(d as never),
      }));
      Object.assign(stub.device, { createCommandEncoder: own });
      return { stub, handed, own };
    };

    it('gives a pass that asked for no timing a pair of its own, under its label', async () => {
      const { stub, handed } = opened();
      const timer = timerOn(stub);
      timer.beginFrame();
      stub.device.createCommandEncoder().beginComputePass({ label: 'cloth' });
      expect(handed[0]?.label).toBe('cloth');
      expect(handed[0]?.timestampWrites?.beginningOfPassWriteIndex).toBe(0);
      stub.writePass(0, 1, 4);
      timer.resolve(stub.encoder);
      timer.endFrame();
      await stub.settle();
      expect(timer.poll()?.passes).toEqual({ cloth: 3 });
    });

    it('leaves one that brought its own as it is, and takes no pair for it', () => {
      const { stub, handed } = opened();
      const timer = timerOn(stub);
      timer.beginFrame();
      const theirs = { querySet: {} } as unknown as GPUComputePassTimestampWrites;
      const encoder = stub.device.createCommandEncoder();
      encoder.beginComputePass({ label: 'gi', timestampWrites: theirs });
      encoder.beginRenderPass({ colorAttachments: [], timestampWrites: timer.writesFor('frame') });
      expect(handed[0]?.timestampWrites).toBe(theirs);
      expect(handed[1]?.timestampWrites?.beginningOfPassWriteIndex).toBe(0);
    });

    it('touches no device it was not asked to time, and gives one back as it was', () => {
      const { stub, own } = opened();
      new GpuTimestamps(stub.device);
      expect(stub.device.createCommandEncoder).toBe(own);
      const timer = timerOn(stub);
      expect(stub.device.createCommandEncoder).not.toBe(own);
      timer.dispose();
      expect(stub.device.createCommandEncoder).toBe(own);
    });
  });

  it('hands out nothing at all on an unmeasured frame, so a skipped frame is free', () => {
    const stub = stubDevice();
    /* Every other frame, so the second one is skipped. */
    const timer = new GpuTimestamps(stub.device, true, 2);

    expect(timer.beginFrame()).toBe(true);
    expect(timer.writesFor()).toBeDefined();
    timer.endFrame();

    expect(timer.beginFrame()).toBe(false);
    expect(timer.writesFor()).toBeUndefined();
  });

  it('sums each pass into the slot that was open when it was recorded', async () => {
    const stub = stubDevice();
    const timer = timerOn(stub);
    timer.beginFrame();

    /* Three shadow layers, one mirror, then the frame — the real shape of a frame. */
    timer.begin('shadows');
    timer.writesFor();
    timer.writesFor();
    timer.writesFor();
    timer.end();
    timer.begin('reflection');
    timer.writesFor();
    timer.end();
    /* No bracket open: the composite belongs to `rest`, like everything after the scene. */
    timer.writesFor();

    stub.writePass(0, 0, 1.0);
    stub.writePass(1, 1.0, 2.5);
    stub.writePass(2, 2.5, 3.0);
    stub.writePass(3, 3.0, 5.0);
    stub.writePass(4, 5.0, 9.0);

    timer.resolve(stub.encoder);
    timer.endFrame();
    await stub.settle();

    const sample = timer.poll();
    expect(sample).not.toBeNull();
    expect(sample?.shadows).toBeCloseTo(3.0, 5);
    expect(sample?.reflection).toBeCloseTo(2.0, 5);
    expect(sample?.rest).toBeCloseTo(4.0, 5);
    expect(timer.lastFrameMs()).toBeCloseTo(9.0, 5);
  });

  it('never copies into the read buffer while a readback is still in flight', () => {
    const stub = stubDevice();
    const timer = timerOn(stub);

    timer.beginFrame();
    timer.writesFor();
    timer.resolve(stub.encoder);
    timer.endFrame();
    const afterFirst = (stub.encoder.copyBufferToBuffer as ReturnType<typeof vi.fn>).mock.calls
      .length;

    /* The map has not landed, so the next frame must decline to measure rather than
       queue a copy into a buffer the driver still owns. */
    expect(timer.beginFrame()).toBe(false);
    timer.resolve(stub.encoder);
    expect((stub.encoder.copyBufferToBuffer as ReturnType<typeof vi.fn>).mock.calls.length).toBe(
      afterFirst,
    );
  });

  it('treats a pair the driver never wrote as no measurement rather than as zero', async () => {
    const stub = stubDevice();
    const timer = timerOn(stub);
    timer.beginFrame();
    timer.begin('shadows');
    timer.writesFor();
    timer.end();
    timer.writesFor();

    /* The first pass wrote; the second is still the zeros the buffer started with. */
    stub.writePass(0, 2.0, 6.0);

    timer.resolve(stub.encoder);
    timer.endFrame();
    await stub.settle();

    const sample = timer.poll();
    expect(sample?.shadows).toBeCloseTo(4.0, 5);
    expect(sample?.rest).toBe(0);
  });

  it('stops handing out pairs once the query set is full', () => {
    const stub = stubDevice();
    const timer = timerOn(stub);
    timer.beginFrame();

    let handed = 0;
    for (let i = 0; i < 200; i++) if (timer.writesFor() !== undefined) handed++;

    expect(handed).toBeGreaterThan(0);
    const count = (stub.device.createQuerySet as ReturnType<typeof vi.fn>).mock.calls[0]?.[0]
      ?.count;
    expect(handed * 2).toBe(count);
  });

  /*
   * **What was reported from outside: the option on, and `poll` null on every frame.** Nothing had said where a frame began,
   * because that was the caller's to say and nothing said so. The renderer draws the frame and knows.
   */
  it('TIMES THE FRAME ITSELF WHERE NOBODY SAYS WHERE ONE BEGINS, each pass where it belongs', async () => {
    const stub = stubDevice();
    const timer = timerOn(stub);
    for (let frame = 0; frame < 2; frame += 1) {
      /* A renderer's frame, and nobody else's: a shadow pass, the scene's, and it is submitted. */
      timer.begin('shadows');
      expect(timer.writesFor()?.beginningOfPassWriteIndex).toBe(0);
      timer.end();
      expect(timer.writesFor()?.beginningOfPassWriteIndex).toBe(2);
      stub.writePass(0, 1, 3);
      stub.writePass(1, 3, 8);
      timer.resolve(stub.encoder);
      timer.submitted();
      await stub.settle();
      expect(timer.poll()).toMatchObject({ shadows: 2, reflection: 0, rest: 5 });
    }
  });

  it('LEAVES IT TO WHOEVER DOES SAY, from the first time they do, and times no frame twice', () => {
    const stub = stubDevice();
    const timer = timerOn(stub);
    /* Their first call comes with a pass of this frame drawn already: the frame is dropped, and the next is theirs. */
    expect(timer.writesFor()).toBeDefined();
    expect(timer.beginFrame()).toBe(false);
    expect(timer.writesFor()).toBeUndefined();
    timer.resolve(stub.encoder);
    timer.submitted();
    timer.endFrame();
    expect(stub.encoder.resolveQuerySet).not.toHaveBeenCalled();

    expect(timer.writesFor(), 'nor one they have not begun').toBeUndefined();
    expect(timer.beginFrame()).toBe(true);
    expect(timer.writesFor()?.beginningOfPassWriteIndex).toBe(0);
    timer.resolve(stub.encoder);
    timer.submitted();
    expect(timer.sampling, 'and it is theirs to end').toBe(true);
    timer.endFrame();
    expect(timer.sampling).toBe(false);
  });

  it('is silenced by whoever puts another beginFrame in its place, as a probe with a timer of its own does', () => {
    const stub = stubDevice();
    const timer = timerOn(stub);
    timer.beginFrame = () => false;
    timer.begin('shadows');
    expect(timer.writesFor()).toBeUndefined();
  });

  it('SAYS ONCE WHY THERE ARE NO TIMINGS, where they were asked for and the device has none', () => {
    const warned = vi.spyOn(console, 'warn').mockImplementation(() => {});
    new GpuTimestamps(stubDevice({ feature: false }).device);
    expect(warned, 'nobody asked').not.toHaveBeenCalled();
    const timer = timerOn(stubDevice({ feature: false }));
    for (let i = 0; i < 3; i += 1) {
      timer.writesFor();
      timer.submitted();
      timer.poll();
    }
    expect(warned).toHaveBeenCalledTimes(1);
    expect(warned.mock.calls[0]?.[0]).toContain('timestamp-query');
    warned.mockRestore();
  });

  it('has no sample where the driver wrote none of a frame, and a short one where it was too short to tell', async () => {
    const stub = stubDevice();
    const timer = timerOn(stub);
    timer.writesFor();
    timer.resolve(stub.encoder);
    timer.submitted();
    await stub.settle();
    expect(timer.poll()).toBeNull();
    expect(timer.lastFrameMs()).toBeNull();

    /* A browser rounds a stamp, so a pass may begin and end on the same one. */
    timer.writesFor();
    stub.writePass(0, 4, 4);
    timer.resolve(stub.encoder);
    timer.submitted();
    await stub.settle();
    expect(timer.poll()).toMatchObject({ shadows: 0, reflection: 0, rest: 0 });
  });

  it('NAMES EVERY PASS IT TIMED, so a frame says where its time went and not only that it went somewhere', async () => {
    const stub = stubDevice();
    const timer = timerOn(stub);
    timer.beginFrame();
    timer.begin('shadows');
    timer.writesFor('pointShadow.face');
    timer.writesFor('pointShadow.face');
    timer.end();
    timer.writesFor('scene');
    timer.writesFor('bloom');
    timer.writesFor();
    stub.writePass(0, 0, 1.0);
    stub.writePass(1, 1.0, 1.5);
    stub.writePass(2, 1.5, 4.0);
    stub.writePass(3, 4.0, 4.25);
    stub.writePass(4, 4.25, 4.5);
    timer.resolve(stub.encoder);
    timer.endFrame();
    await stub.settle();
    const sample = timer.poll();
    expect(sample?.shadows).toBeCloseTo(1.5, 5);
    expect(sample?.passes).toEqual({
      'pointShadow.face': expect.closeTo(1.5, 5),
      scene: expect.closeTo(2.5, 5),
      bloom: expect.closeTo(0.25, 5),
      unnamed: expect.closeTo(0.25, 5),
    });
  });

  it('BELIEVES NO FRAME LONGER THAN FRAMES COME, though its readback was late enough to hold it', async () => {
    /*
     * One phone's browser said 64 ms of GPU time for frames shown sixty a second. A readback lands frames later, so the
     * time it took holds that easily; but a GPU that really took 64 ms a frame could not keep frames coming every 16.
     */
    const stub = stubDevice();
    const clock = { at: 0 };
    const timer = timerOn(stub, clock);
    const warned = vi.spyOn(console, 'info').mockImplementation(() => undefined);
    const frame = async (gpuMs: number): Promise<void> => {
      stub.reset();
      timer.beginFrame();
      timer.writesFor('scene');
      stub.writePass(0, 0, gpuMs);
      timer.resolve(stub.encoder);
      timer.endFrame();
      /* Six more frames go by, every 16 ms, before the readback lands. */
      for (let i = 0; i < 6; i++) {
        clock.at += 16;
        timer.beginFrame();
        timer.endFrame();
      }
      clock.at += 16;
      await stub.settle();
    };
    for (let i = 0; i < 2; i++) await frame(12);
    expect(timer.poll()?.rest).toBeCloseTo(12, 5);
    timer.poll();
    for (let i = 0; i < 3; i++) await frame(64);
    expect(timer.poll()).toBeNull();
    expect(timer.available).toBe(false);
    expect(warned).toHaveBeenCalledTimes(1);
    warned.mockRestore();
  });

  it('BELIEVES NO TIME LONGER THAN THE WALL CLOCK ALLOWED, and stops reporting where a browser keeps giving it', async () => {
    const stub = stubDevice();
    const clock = { at: 0 };
    const timer = timerOn(stub, clock);
    const warned = vi.spyOn(console, 'info').mockImplementation(() => undefined);
    /* A frame of 3,300 ms of GPU time that was begun and read back within 170 ms: what one browser on one GPU reported. */
    const frame = async (gpuMs: number): Promise<void> => {
      stub.reset();
      timer.beginFrame();
      timer.writesFor('scene');
      stub.writePass(0, 0, gpuMs);
      timer.resolve(stub.encoder);
      timer.endFrame();
      clock.at += 170;
      await stub.settle();
    };
    await frame(12);
    expect(timer.poll()?.rest).toBeCloseTo(12, 5);
    for (let i = 0; i < 3; i++) await frame(3300);
    expect(timer.poll()).toBeNull();
    expect(timer.available).toBe(false);
    expect(timer.lastFrameMs()).toBeNull();
    expect(warned).toHaveBeenCalledTimes(1);
    expect(String(warned.mock.calls[0]?.[0])).toMatch(/not believable/);
    /* And once it has said so it measures nothing more: a pass is no longer given a query to write. */
    expect(timer.beginFrame()).toBe(false);
    warned.mockRestore();
  });
});
