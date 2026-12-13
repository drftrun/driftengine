/**
 * What the tools that run a game decide without one: the keys they press, the functions they put in the
 * page, and what is said of each tool to a model that has to choose.
 *
 * That they look at, play and measure a real game is `npm run cleanroom -- --look`, on a real GPU.
 */
import { describe, expect, it } from 'vitest';

import { inPage, timeFrames, watchDrawing } from './frameProbe.ts';
import { MEASURE, quantile } from './measure.ts';
import { keyOf } from './play.ts';
import { Project } from './project.ts';
import type { Schema } from './protocol.ts';
import { toolsFor } from './tools.ts';

describe('a key', () => {
  it('is pressed by its code, with what the page would be told of it', () => {
    expect(keyOf('KeyW')).toEqual({ code: 'KeyW', key: 'w', windowsVirtualKeyCode: 87 });
    expect(keyOf('Digit3')).toEqual({ code: 'Digit3', key: '3', windowsVirtualKeyCode: 51 });
    expect(keyOf('F5')).toEqual({ code: 'F5', key: 'F5', windowsVirtualKeyCode: 116 });
    expect(keyOf('Space')).toEqual({ code: 'Space', key: ' ', windowsVirtualKeyCode: 32 });
  });

  it('given by its letter is refused with the name it should have had', () => {
    expect(() => keyOf('w')).toThrow(/KeyW/);
  });
});

describe('what is put in the page', () => {
  it('NAMES NOTHING OUTSIDE ITSELF, WHICH WOULD NOT EXIST THERE', () => {
    /* A page with nothing of this module in it, and as much of a browser as they touch on arrival. */
    for (const probe of [watchDrawing, timeFrames]) {
      const page: Record<string, unknown> = {
        requestAnimationFrame: () => 0,
        HTMLCanvasElement: class {
          getContext(): null {
            return null;
          }
        },
        performance,
      };
      const run = new Function('globalThis', 'HTMLCanvasElement', 'GPUAdapter', inPage(probe));
      run(page, page.HTMLCanvasElement, undefined);
      expect(typeof page.__driftengineRenderer).toBe('function');
    }
    expect(MEASURE).toBe(inPage(timeFrames));
  });

  it('counts a frame from its first callback to the end of endFrame, however many callbacks it has', () => {
    let now = 0;
    const callbacks: ((time: number) => void)[] = [];
    const page: Record<string, unknown> = {
      requestAnimationFrame: (callback: (time: number) => void) => callbacks.push(callback),
    };
    const canvas = class {
      getContext(): null {
        return null;
      }
    };
    const clock = { now: () => now };
    const args = ['globalThis', 'HTMLCanvasElement', 'performance', 'GPUAdapter'];
    new Function(...args, inPage(timeFrames))(page, canvas, clock, undefined);
    const renderer = { beginFrame: () => {}, endFrame: () => {} };
    (page.__driftengineRenderer as (it: object) => void)(renderer);
    const request = page.requestAnimationFrame as (callback: (time: number) => void) => void;
    for (const start of [100, 116]) {
      request(() => (now += 2));
      request(() => {
        now += 3;
        renderer.endFrame();
      });
      now = start;
      for (const callback of callbacks.splice(0)) callback(start);
    }
    const { between, making } = page.__driftengineFrames as { between: number[]; making: number[] };
    expect(making).toEqual([5, 5]);
    expect(between).toEqual([16]);
  });
});

it('a quantile is of the values in order, and of nothing is not a number', () => {
  expect(quantile([9, 1, 5], 0.5)).toBe(5);
  expect(quantile([9, 1, 5], 0.95)).toBe(9);
  expect(quantile([], 0.5)).toBeNaN();
});

describe('the tools', () => {
  const tools = toolsFor(new Project('/nowhere'));

  it('SAY ENOUGH FOR A MODEL TO CHOOSE BY, AND LITTLE ENOUGH TO CARRY IN EVERY CONVERSATION', () => {
    for (const { name, title, description, inputSchema, annotations } of tools) {
      expect(name).toMatch(/^[a-z_]{4,32}$/);
      expect(title.length).toBeGreaterThan(4);
      expect(description.length, name).toBeGreaterThan(80);
      expect(annotations.destructiveHint, `${name} writes nothing`).toBe(false);
      const described = (schema: Schema): boolean =>
        Object.values(schema.properties ?? {}).every(
          (field) =>
            field.description !== undefined &&
            described(field) &&
            (field.items === undefined || described(field.items)),
        );
      expect(described(inputSchema), `every field of ${name} says what it is`).toBe(true);
    }
    const all = JSON.stringify(tools.map(({ run: _run, ...said }) => said));
    expect(all.length).toBeLessThan(10_000);
  });

  it('say what is missing in a folder with no engine in it, rather than failing to start', async () => {
    const context = { signal: new AbortController().signal, progress: () => {} };
    const lookup = tools.find(({ name }) => name === 'lookup_api');
    const said = await lookup?.run({ name: 'x' }, context);
    expect(said?.isError).toBe(true);
    expect(JSON.stringify(said)).toContain('no @driftengine package is installed');
  });
});
