/**
 * Clouds, as far as a processor can tell: the noise they are carved from, the numbers their shaders read, and when
 * they draw. What they look like is a device's to say, and `scripts/clouds-check.mjs` asks it.
 */
import { mat4, vec3, vec4 } from 'gl-matrix';
import { describe, expect, it, vi } from 'vitest';

import { Camera } from '../camera.ts';
import { GL_DEPTH_REMAP } from '../depthConvention.ts';
import type { PassDevice } from '../pass.ts';
import { GROUND_SIZE, SHAPE_SIZE, buildCloudNoise, type CloudNoise } from './cloudNoise.ts';
import { MASS_SIZE, massMap } from './cloudMasses.ts';
import { createCloudValues, writeCover, writeDepth, writeFrame, writeView } from './cloudState.ts';
import { Clouds, type CloudRenderer } from './clouds.ts';

let built: CloudNoise | null = null;
const noise = (): CloudNoise => (built ??= buildCloudNoise());

describe('the noise', () => {
  it('COVERS WHAT IT IS ASKED TO: a share of the plan lies above one less that share', () => {
    const plan = noise().ground[0] as Uint8Array;
    for (const channel of [0, 3]) {
      for (const cover of [0.1, 0.4, 0.8]) {
        let above = 0;
        for (let i = channel; i < plan.length; i += 4) {
          if ((plan[i] as number) / 255 > 1 - cover) above++;
        }
        expect(Math.abs(above / (GROUND_SIZE * GROUND_SIZE) - cover)).toBeLessThan(0.01);
      }
    }
  });

  it('REPEATS WITHOUT A SEAM: its edges differ from the far ones no more than its middles do', () => {
    const body = noise().shape[0] as Uint8Array;
    const n = SHAPE_SIZE;
    const step = (from: number, to: number): number => {
      let sum = 0;
      for (let k = 0; k < n; k++) {
        for (let j = 0; j < n; j++) {
          const row = (k * n + j) * n;
          sum += Math.abs((body[(row + from) * 4] as number) - (body[(row + to) * 4] as number));
        }
      }
      return sum / (n * n);
    };
    const inside = (step(20, 21) + step(40, 41) + step(50, 51)) / 3;
    expect(step(n - 1, 0)).toBeLessThan(inside * 1.4);
    /* And the test can tell: half the volume away is another place altogether. */
    expect(step(0, n / 2)).toBeGreaterThan(inside * 2);
  });

  it('comes with every smaller level, each the mean of the one above, down to one texel', () => {
    const { shape, detail, ground } = noise();
    expect([shape.length, detail.length, ground.length]).toEqual([7, 6, 10]);
    for (const levels of [shape, detail, ground]) {
      expect(levels.at(-1)?.length).toBe(4);
      const mean = (level: Uint8Array): number => {
        let sum = 0;
        for (let i = 0; i < level.length; i += 4) sum += level[i] as number;
        return sum / (level.length / 4);
      };
      const whole = mean(levels[0] as Uint8Array);
      for (const level of levels) expect(Math.abs(mean(level) - whole)).toBeLessThan(3);
    }
  });
});

describe('a cloud put by hand', () => {
  it('STANDS WHERE IT WAS PUT, as tall as it was asked, and its head goes downwind', () => {
    const storm = { x: 500, z: -900, radius: 3000, base: 800, top: 9800, spread: 5000 };
    const map = massMap([storm], [1, 0]);
    if (map === null) throw new Error('no map');
    expect([map.base, map.top]).toEqual([800, 9800]);
    const texels = map.levels[0] as Uint8Array;
    let [most, x, weight, head] = [0, 0, 0, 0];
    for (let j = 0; j < MASS_SIZE; j++) {
      for (let i = 0; i < MASS_SIZE; i++) {
        const at = (j * MASS_SIZE + i) * 4;
        const east = map.x + ((i + 0.5) / MASS_SIZE) * map.spanX;
        most = Math.max(most, texels[at + 1] as number);
        x += (texels[at] as number) * east;
        weight += texels[at] as number;
        head += (texels[at + 2] as number) * Math.sign(east - storm.x);
      }
    }
    expect(most).toBe(255);
    expect(Math.abs(x / weight - storm.x)).toBeLessThan(storm.radius / 3);
    expect(head).toBeGreaterThan(0);
    const again = massMap([storm], [1, 0])?.levels[0] as Uint8Array;
    expect(Buffer.compare(again, texels), 'the same each time').toBe(0);
    expect(massMap([], [1, 0])).toBeNull();
  });
});

describe('the numbers the shaders read', () => {
  it('SAY WHERE THE CLOUD IS, and that there is none where there is none', () => {
    const values = createCloudValues();
    writeCover({ layers: [{ base: 900, top: 2400, cover: 0.3 }] }, values);
    expect([...values.uHeights]).toEqual([900, 2400]);
    expect([...values.uLayer].slice(0, 2)).toEqual([900, 2400]);
    expect(values.uLayer[2]).toBeLessThan(1);
    expect(values.uLayer[6], 'the second layer is none at all').toBe(2);
    writeCover({ layers: [{ base: 900, top: 2400, cover: 0 }] }, values);
    expect([...values.uHeights]).toEqual([0, 0]);
    expect(() =>
      writeCover({ layers: [1, 2, 3].map((i) => ({ base: i, top: i + 1, cover: 1 })) }, values),
    ).toThrow(/two is the most/);
  });

  it('SEND A LINE OF SIGHT THROUGH EVERY PIXEL WHERE THE CAMERA SENDS ONE', () => {
    const camera = new Camera();
    camera.fovYDeg = 63;
    camera.near = 0.5;
    camera.far = 9000;
    vec3.copy(camera.position, [1200, 340, -77]);
    camera.lookAt(1500, 420, -600);
    camera.updateMatrices(1.6);
    const values = createCloudValues();
    writeView(camera, 400, values);
    const [from, along] = [new Float32Array(3), new Float32Array(3)];
    for (const [x, y] of [
      [0, 0],
      [640, 400],
      [320, 200],
      [100, 350],
    ] as const) {
      camera.rayThrough(from, along, x, y, 640, 400);
      vec3.normalize(along, along);
      const [nx, ny] = [(x / 640) * 2 - 1, 1 - (y / 400) * 2];
      const mine = vec3.fromValues(
        ...([0, 1, 2].map(
          (c) =>
            (values.uAcross[c] as number) * nx +
            (values.uUpward[c] as number) * ny +
            (values.uAhead[c] as number),
        ) as [number, number, number]),
      );
      vec3.normalize(mine, mine);
      expect(vec3.distance(mine, along)).toBeLessThan(1e-4);
    }
    /* A pixel's width, from one row to the next at the middle of the picture. */
    expect(values.uReach[2]).toBeCloseTo((2 * Math.tan((63 / 2) * (Math.PI / 180))) / 400, 6);
  });

  it.each([
    ['reversed, as both backends draw where they can', GL_DEPTH_REMAP, false],
    ['conventional, where a context cannot reverse it', mat4.create(), true],
  ])('TURN A DEPTH INTO HOW FAR AHEAD IT IS: %s', (_, correction, halved) => {
    const camera = new Camera();
    camera.near = 0.5;
    camera.far = 9000;
    camera.updateMatrices(1.5);
    const values = createCloudValues();
    writeDepth(camera, correction, halved, values);
    const corrected = mat4.multiply(mat4.create(), correction as mat4, camera.projection as mat4);
    for (const ahead of [0.7, 12, 800, 8900]) {
      const clip = vec4.transformMat4(vec4.create(), [0.3, -0.2, -ahead, 1], corrected);
      const depth = halved ? (clip[2] / clip[3]) * 0.5 + 0.5 : clip[2] / clip[3];
      const [x, y] = [values.uDepth[0] as number, values.uDepth[1] as number];
      expect(x + y / ahead).toBeCloseTo(depth, 5);
      expect(Math.abs(y / (depth - x) / ahead - 1)).toBeLessThan(0.02);
    }
  });

  it('carry the clouds the way the wind goes, and for ever', () => {
    const values = createCloudValues();
    const light = { sunDir: [0, 1, 0], sun: [1, 1, 1], sky: [0, 0, 0], ground: [0, 0, 0] };
    writeFrame({ ...light, driftX: 250, driftZ: 0, time: 0 }, values);
    /* What is read at a place is what was there before the wind brought it: 250 m against it. */
    expect(values.uDrift[0]).toBe(192_000 - 250);
    writeFrame({ ...light, driftX: 250 + 192_000 * 40, driftZ: 0, time: 0 }, values);
    expect(values.uDrift[0]).toBe(192_000 - 250);
  });
});

/** A device that makes whatever it is asked for, and says which programs it was asked to compile ahead, and which on the spot. */
function fakeDevice() {
  const [ahead, atOnce, landing]: [string[], string[], (() => void)[]] = [[], [], []];
  const texture = () => ({ createView: () => ({}), destroy: () => undefined });
  const pass = { setPipeline: vi.fn(), setBindGroup: vi.fn(), draw: vi.fn(), end: vi.fn() };
  const device = {
    createShaderModule: () => ({}),
    createSampler: () => ({}),
    createTexture: texture,
    createBuffer: texture,
    createBindGroupLayout: () => ({}),
    createPipelineLayout: () => ({}),
    createBindGroup: () => ({}),
    createRenderPipeline: ({ label }: { label: string }) => (atOnce.push(label), {}),
    createRenderPipelineAsync: ({ label }: { label: string }) => {
      ahead.push(label);
      return new Promise((done) => landing.push(() => done({})));
    },
    queue: { writeTexture: () => undefined, writeBuffer: () => undefined },
  };
  return { device, ahead, atOnce, landing, pass, encoder: { beginRenderPass: () => pass } };
}

describe('when they are compiled', () => {
  it('AS SOON AS THERE ARE ANY AND NOT WHEN THEIR NOISE COMES, which may be seconds into a game; ready waits for them, and nothing is compiled in a frame', async () => {
    const { device, ahead, atOnce, landing, pass, encoder } = fakeDevice();
    const passes: Parameters<CloudRenderer['registerPass']>[0][] = [];
    const renderer: CloudRenderer = {
      sceneWidth: 800,
      sceneHeight: 600,
      registerPass: (made) => {
        passes.push(made);
        made.init({
          backend: 'webgpu',
          device,
          format: 'rgba16float',
          depthFormat: 'depth32float',
          samples: 4,
          depthCorrection: GL_DEPTH_REMAP,
        } as unknown as PassDevice);
        return 1 as never;
      },
      unregisterPass: () => undefined,
      drawPass: () => undefined,
    };
    let arrives: (noise: CloudNoise) => void = () => undefined;
    const clouds = new Clouds(renderer, { noise: new Promise((done) => (arrives = done)) });
    const [own] = passes;
    expect(ahead).toHaveLength(4);
    let isReady = false;
    const waited = own?.ready?.().then(() => (isReady = true));
    await Promise.resolve();
    expect(isReady).toBe(false);
    const picture = () => {
      clouds.update(new Camera(), {
        sunDir: [0, 1, 0],
        sun: [1, 1, 1],
        sky: [0.2, 0.2, 0.2],
        ground: [0.1, 0.1, 0.1],
        driftX: 0,
        driftZ: 0,
        time: 0,
      });
      own?.prepare({
        backend: 'webgpu',
        encoder,
        sceneDepth: null,
        jitter: new Float32Array(2),
      } as never);
    };
    clouds.set({ layers: [{ base: 900, top: 2000, cover: 0.5 }] });
    arrives(noise());
    await Promise.resolve();
    /* Their noise is there and their programs are not: a frame goes on without them. */
    picture();
    expect([atOnce.length, pass.draw.mock.calls.length]).toEqual([0, 0]);
    for (const land of landing) land();
    await waited;
    picture();
    /* Their shadow and their picture: a shadow whose turn came while they waited is drawn now, or clouds that stand still never throw one. */
    expect(pass.draw).toHaveBeenCalledTimes(2);
    picture();
    expect(pass.draw).toHaveBeenCalledTimes(3);
    expect(atOnce).toEqual([]);
    /* Told to spend less while they are there, their own picture is a quarter as wide as the frame from the next one on, and nothing else is made anew. */
    const made = vi.spyOn(device, 'createTexture');
    clouds.tune({ resolution: 0.25 });
    picture();
    const sizes = (made.mock.calls as unknown as [{ size: Iterable<number> }][]).map(([one]) =>
      Array.from(one.size).slice(0, 2),
    );
    expect(sizes).toEqual([
      [200, 150],
      [200, 150],
    ]);
    clouds.tune({ fineness: 0.5 });
    picture();
    expect(made).toHaveBeenCalledTimes(2);
    expect(atOnce).toEqual([]);
  });
});

describe('when they draw', () => {
  function setUp(noise: CloudNoise | Promise<CloudNoise>) {
    const passes: Parameters<CloudRenderer['registerPass']>[0][] = [];
    const renderer = {
      sceneWidth: 800,
      sceneHeight: 600,
      registerPass: vi.fn((pass: (typeof passes)[number]) => {
        passes.push(pass);
        const device = { backend: 'webgl2', gl: { getExtension: () => null } };
        pass.init({ ...device, depthCorrection: GL_DEPTH_REMAP } as unknown as PassDevice);
        return 1;
      }),
      unregisterPass: vi.fn(),
      drawPass: vi.fn(),
    };
    const clouds = new Clouds(renderer, { noise });
    const frame = {
      sunDir: [0, 1, 0],
      sun: [1, 1, 1],
      sky: [0.2, 0.2, 0.2],
      ground: [0.1, 0.1, 0.1],
      driftX: 0,
      driftZ: 0,
      time: 0,
    };
    return { clouds, renderer, frame, passes };
  }

  it('NOT BEFORE THEY ARE TOLD WHAT THEY ARE, WHERE THE CAMERA IS, OR WHAT THEY ARE MADE OF', () => {
    const { clouds, renderer, frame, passes } = setUp(new Promise(() => {}));
    const context = { backend: 'webgl2', gl: {} } as never;
    clouds.draw();
    clouds.update(new Camera(), frame);
    clouds.draw();
    clouds.set({ layers: [{ base: 900, top: 2000, cover: 0.5 }] });
    clouds.update(new Camera(), frame);
    passes[0]?.prepare(context);
    clouds.draw();
    expect(renderer.drawPass).not.toHaveBeenCalled();
    clouds.dispose();
    expect(renderer.unregisterPass).toHaveBeenCalledWith(1);
  });

  it('and say once that a context cannot, where it cannot draw into half floats', () => {
    const warned = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const { clouds, renderer, frame, passes } = setUp(noise());
    clouds.set({ layers: [{ base: 900, top: 2000, cover: 0.5 }] });
    for (let i = 0; i < 3; i++) {
      clouds.update(new Camera(), frame);
      passes[0]?.prepare({ backend: 'webgl2', gl: {} } as never);
      clouds.draw();
    }
    expect(warned).toHaveBeenCalledTimes(1);
    expect(renderer.drawPass).not.toHaveBeenCalled();
    warned.mockRestore();
  });
});
