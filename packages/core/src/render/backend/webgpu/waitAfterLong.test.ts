import { describe, expect, it, vi } from 'vitest';
import { PipelineCache } from './pipelineCache.ts';
import { waitAfterLong } from './waitAfterLong.ts';

/** A card of this make whose passes remember what they were told, in order. */
function card(vendor: string) {
  const told: string[] = [];
  class Pass {
    setPipeline(pipeline: { label: string }): void {
      told.push(pipeline.label);
    }
    drawIndexed(count: number): void {
      told.push(`draw ${count}`);
    }
    draw(count: number): void {
      told.push(`draw ${count}`);
    }
    drawIndirect(): void {}
    drawIndexedIndirect(): void {}
    executeBundles(): void {
      told.push('bundles');
    }
    beginOcclusionQuery(query: number): void {
      told.push(`ask ${query}`);
    }
    endOcclusionQuery(): void {
      told.push('asked');
    }
  }
  const begun: GPURenderPassDescriptor[] = [];
  const device = {
    adapterInfo: { vendor },
    createQuerySet: vi.fn(() => ({ queries: true })),
    createCommandEncoder: () => ({
      beginRenderPass: (pass: GPURenderPassDescriptor) => {
        begun.push(pass);
        return new Pass();
      },
    }),
    createRenderPipeline: ({ label }: { label: string }) => ({ label }),
    createRenderPipelineAsync: ({ label }: { label: string }) => Promise.resolve({ label }),
  } as unknown as GPUDevice;
  waitAfterLong(device);
  return { device, told, begun };
}
const named = (label: string) => () => ({ label }) as unknown as GPURenderPipelineDescriptor;

describe('on a card where one program shows in the next', () => {
  it('THE DRIVER WAITS AFTER EACH DRAW OF A WHOLE LIT PROGRAM, and after none of a lean one or of anything else', async () => {
    const { device, told } = card('intel');
    const cache = new PipelineCache(device, 'bgra8unorm');
    const whole = cache.lit('whole', named('whole')) as GPURenderPipeline;
    const sky = cache.get('sky', named('sky'));
    cache.compileLean('lean', named('lean'));
    await Promise.resolve();
    await Promise.resolve();
    await Promise.resolve();
    const lean = cache.lean('lean') as GPURenderPipeline;
    const encoder = device.createCommandEncoder();
    const pass = encoder.beginRenderPass({ colorAttachments: [] });
    for (const [pipeline, count] of [
      [sky, 3],
      [whole, 30],
      [lean, 40],
      [whole, 50],
    ] as const) {
      pass.setPipeline(pipeline);
      pass.drawIndexed(count);
    }
    pass.executeBundles([]);
    expect(told).toEqual([
      ...['sky', 'draw 3'],
      ...['whole', 'ask 0', 'draw 30', 'asked'],
      ...['lean', 'draw 40'],
      ...['whole', 'ask 1', 'draw 50', 'asked'],
      ...['ask 2', 'bundles', 'asked'],
    ]);
    /* A pass asks each query once, and the next begins again. */
    told.length = 0;
    const next = encoder.beginRenderPass({ colorAttachments: [] });
    next.setPipeline(whole);
    next.draw(6);
    expect(told).toEqual(['whole', 'ask 0', 'draw 6', 'asked']);
  });

  it('A PROGRAM MADE AGAIN FOR A FEATURE IS WAITED FOR AS THE FIRST WAS', async () => {
    const { device, told } = card('intel');
    const cache = new PipelineCache(device, 'bgra8unorm');
    cache.lit('whole', named('whole'));
    await cache.enable('DRIFT_LIGHT');
    const pass = device.createCommandEncoder().beginRenderPass({ colorAttachments: [] });
    pass.setPipeline(cache.peek('whole') as GPURenderPipeline);
    pass.drawIndexed(9);
    expect(told).toEqual(['whole', 'ask 0', 'draw 9', 'asked']);
  });

  it('and no other card is asked anything', () => {
    const { device, told, begun } = card('amd');
    const cache = new PipelineCache(device, 'bgra8unorm');
    const pass = device.createCommandEncoder().beginRenderPass({ colorAttachments: [] });
    pass.setPipeline(cache.lit('whole', named('whole')) as GPURenderPipeline);
    pass.drawIndexed(9);
    expect(told).toEqual(['whole', 'draw 9']);
    expect(begun[0]?.occlusionQuerySet).toBeUndefined();
    expect(device.createQuerySet).not.toHaveBeenCalled();
  });
});
