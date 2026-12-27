import { describe, expect, it } from 'vitest';
import type { PassContext, PassDefinition, PassDevice } from '@driftengine/core';
import { createAffine2D } from './camera2d.ts';
import { GlyphAtlas } from './glyphAtlas.ts';
import { createPixelPainter } from './glyphPainters.ts';
import { drawSprite } from './spriteBatch.ts';
import { createSpritePass } from './spritePass.ts';
import { drawUiBox, drawUiGlyph } from './uiBatch.ts';
import { createUiPass } from './uiPass.ts';
import { UiStore } from './uiStore.ts';

/*
 * **One pass drawn more than once in a frame, with something else in its batch each time.** WebGL2 draws where it is
 * asked. WebGPU does not, twice over: the renderer notes the draw and runs it later, and what is written to a buffer is
 * there before anything recorded runs. A game that drew its score with a second draw of one pass had no score, on WebGPU
 * alone and with nothing in the console.
 *
 * So the device here is one that waits: buffers hold bytes, draws are noted with what is bound, and what they show is read
 * when the frame is handed over.
 */
interface Bytes {
  readonly label: string;
  readonly bytes: Uint8Array;
  gone: boolean;
}
interface Noted {
  readonly group: { readonly entries: readonly { binding: number; resource: unknown }[] };
  readonly instances: Bytes;
  readonly offset: number;
  readonly count: number;
}

function waitingDevice() {
  const made: string[] = [];
  const noted: Noted[] = [];
  const something = (label: string, size = 0) => {
    const one = {
      label,
      bytes: new Uint8Array(size),
      gone: false,
      destroy: () => void (one.gone = true),
      createView: () => ({ of: one }),
    };
    return one;
  };
  const device = {
    createBuffer: ({ label, size }: GPUBufferDescriptor) => {
      made.push(String(label));
      return something(String(label), size);
    },
    createTexture: ({ label }: GPUTextureDescriptor) => something(String(label)),
    createBindGroup: ({ entries }: GPUBindGroupDescriptor) => ({ entries }),
    createSampler: () => ({}),
    createBindGroupLayout: () => ({}),
    createPipelineLayout: () => ({}),
    createShaderModule: () => ({}),
    createRenderPipeline: () => ({}),
    queue: {
      writeBuffer(to: Bytes, at: number, from: ArrayBuffer | Float32Array, skip = 0, size = -1) {
        const all =
          from instanceof ArrayBuffer
            ? new Uint8Array(from)
            : new Uint8Array(from.buffer, from.byteOffset, from.byteLength);
        to.bytes.set(size < 0 ? all.subarray(skip) : all.subarray(skip, skip + size), at);
      },
      writeTexture: () => {},
    },
  };
  let group: Noted['group'];
  let vertices: readonly [Bytes, number];
  const encoder = {
    setPipeline: () => {},
    setBindGroup: (_: number, one: Noted['group']) => void (group = one),
    setVertexBuffer: (_: number, one: Bytes, offset: number) => void (vertices = [one, offset]),
    draw: (_: number, count: number) =>
      void noted.push({ group, instances: vertices[0], offset: vertices[1], count }),
  };
  /** The first instance's colour, `color` floats into it, and the first number of its transform: `red at 0.5`. */
  const handOver = (color: number): string[] =>
    noted.splice(0).map((one) => {
      const bound = one.group.entries.map(({ resource }) => {
        const { buffer, of } = resource as { buffer?: Bytes; of?: Bytes };
        return buffer ?? of;
      });
      const lost = [one.instances, ...bound].find((what) => what?.gone === true);
      if (lost !== undefined) return `${lost.label} was destroyed`;
      const floats = (from: Bytes, at: number): Float32Array =>
        new Float32Array(from.bytes.buffer, at);
      const [r, g, b] = floats(one.instances, one.offset + color * 4);
      const name = r === 1 ? 'red' : g === 1 ? 'green' : b === 1 ? 'blue' : 'nothing';
      const vertex = one.group.entries.find(({ binding }) => binding === 0)?.resource;
      return `${name} at ${floats((vertex as { buffer: Bytes }).buffer, 0)[0]}, ${one.count}`;
    });
  const about = {
    backend: 'webgpu',
    device,
    format: 'rgba8unorm',
    depthFormat: 'depth32float',
    samples: 1,
    clipCorrection: new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]),
  } as unknown as PassDevice;
  const context = (kept: number | undefined): PassContext =>
    ({
      backend: 'webgpu',
      pass: encoder,
      outputTransform: 0,
      outputExposure: 1,
      format: 'rgba8unorm',
      depthFormat: 'depth32float',
      samples: 1,
      ...(kept === undefined ? {} : { kept }),
    }) as unknown as PassContext;
  return { about, context, made, handOver };
}

const COLOURS = { red: [1, 0, 0, 1], green: [0, 1, 0, 1], blue: [0, 0, 1, 1] };
type Name = keyof typeof COLOURS;
interface Subject {
  readonly pass: PassDefinition;
  /** Fill the batch anew with so many of a colour, under a transform that begins with `scale`. */
  fill(name: Name, scale: number, count?: number): void;
  empty(): void;
  /** Floats from the start of an instance to its colour. */
  readonly color: number;
}

const interfaces = (): Subject => {
  const pass = createUiPass(new UiStore(new GlyphAtlas(createPixelPainter())));
  return {
    pass,
    color: 16,
    empty: () => pass.reset(),
    fill(name, scale, count = 1) {
      pass.reset();
      pass.setScreen(2 / scale, 2);
      for (let i = 0; i < count; i += 1) drawUiBox(pass.batch, 0, 0, 1, 1, COLOURS[name]);
    },
  };
};
const sprites = (): Subject => {
  const pass = createSpritePass({ capacity: 2048, slots: 1 });
  const affine = createAffine2D();
  return {
    pass,
    color: 8,
    empty: () => pass.reset(),
    fill(name, scale, count = 1) {
      pass.reset();
      affine[0] = scale;
      pass.setTransform(affine);
      for (let i = 0; i < count; i += 1)
        drawSprite(pass.batch, pass.white, { x: 0, y: 0, w: 1, h: 1 }, null, COLOURS[name]);
    },
  };
};

for (const [name, make] of [
  ['an interface pass', interfaces],
  ['a sprite pass', sprites],
] as const) {
  describe(`${name} drawn several times in a frame`, () => {
    /** As the renderer has it: asked where `drawPass` is, and drawn then or when the frame is opened. */
    const begun = (waits: boolean) => {
      const at = waitingDevice();
      const subject = make();
      subject.pass.init?.(at.about);
      const waiting: (() => void)[] = [];
      const ask = (round: number): void => {
        const kept = subject.pass.keepDraw?.(round);
        const draw = (): void => subject.pass.draw(at.context(kept));
        if (waits) waiting.push(draw);
        else draw();
      };
      const shown = (): string[] => {
        for (const draw of waiting.splice(0)) draw();
        return at.handOver(subject.color);
      };
      return { ...at, ...subject, ask, shown };
    };

    for (const waits of [true, false]) {
      const when = waits ? 'drawn later' : 'drawn at once';
      it(`SHOWS WHAT WAS IN IT EACH TIME, WHERE IT WAS EACH TIME, ${when}`, () => {
        const one = begun(waits);
        one.fill('red', 0.25);
        one.ask(1);
        one.fill('green', 0.5, 3);
        one.ask(1);
        one.fill('blue', 1, 2);
        one.ask(1);
        expect(one.shown()).toEqual(['red at 0.25, 1', 'green at 0.5, 3', 'blue at 1, 2']);
      });

      it(`draws what it was asked to when the batch is emptied after, ${when}`, () => {
        const one = begun(waits);
        one.fill('red', 0.25);
        one.ask(1);
        one.empty();
        one.ask(1);
        expect(one.shown()).toEqual(['red at 0.25, 1']);
      });

      it(`MAKES NOTHING IN A LATER FRAME THAT DRAWS AS OFTEN, ${when}`, () => {
        const one = begun(waits);
        const frame = (round: number): string[] => {
          one.fill('red', 0.25, 600);
          one.ask(round);
          one.fill('green', 0.5);
          one.ask(round);
          return one.shown();
        };
        frame(1);
        const before = one.made.length;
        for (let round = 2; round < 6; round += 1)
          expect(frame(round)).toEqual(['red at 0.25, 600', 'green at 0.5, 1']);
        expect(one.made.slice(before)).toEqual([]);
      });
    }

    it('DRAWS WHAT IT HOLDS FOR WHOEVER DOES NOT ASK IT TO KEEP, and makes no more each time', () => {
      const one = begun(false);
      one.fill('red', 0.25);
      one.pass.draw(one.context(undefined));
      const before = one.made.length;
      for (let i = 0; i < 5; i += 1) one.pass.draw(one.context(undefined));
      expect(one.shown()).toEqual(Array.from({ length: 6 }, () => 'red at 0.25, 1'));
      expect(one.made.slice(before)).toEqual([]);
    });
  });
}

describe('the page of letters, grown between two draws of a frame', () => {
  it('LEAVES THE ONE THE FIRST DRAW READS UNTIL THE FRAME HAS BEEN HANDED OVER', () => {
    const at = waitingDevice();
    const atlas = new GlyphAtlas(createPixelPainter(), { side: 64 });
    const pass = createUiPass(new UiStore(atlas));
    pass.init?.(at.about);
    const ink = { size: 10, color: COLOURS.red, opacity: 1, soft: 0 };
    const face = { family: 'any', weight: 400 };
    const write = (text: string): void => {
      pass.reset();
      pass.setScreen(2, 2);
      for (const one of text) drawUiGlyph(pass.batch, atlas.glyph(one, face, 10), 0, 10, ink);
      pass.draw(at.context(pass.keepDraw?.(1)));
    };
    write('A');
    const was = atlas.distances.side;
    write('BCDEFGHIJKLMNOP');
    expect(atlas.distances.side, 'it did grow').toBeGreaterThan(was);
    expect(at.handOver(16)).toEqual(['red at 1, 1', 'red at 1, 15']);
  });
});
