import { INSTANCE_FLOATS, INSTANCE_STRIDE } from '../../instances.ts';

/** `VERTEX | COPY_DST`, the values the specification fixes. See `buffers.ts`. */
const USAGE = 0x0020 | 0x0008;
/** Instances in one block: 320 KB, and what one draw can hold. */
export const RUN_BLOCK = 4096;

interface Block {
  readonly buffer: GPUBuffer;
  readonly staging: Float32Array;
  used: number;
  /** How many of `used` the device already holds. */
  clean: number;
}

/**
 * Where a frame's gathered runs keep their instances. See `drawRun.ts`.
 *
 * **Blocks rather than one buffer that grows**, because a run is still being written when the next
 * draw arrives: a command already recorded names the buffer it reads, and a buffer replaced under it
 * would be one nothing was uploaded to. A block that is full ends the run in it and the next run opens
 * another, so a frame of any size allocates only on the first frame that needs one.
 *
 * Written once where the frame's rings are, and for their reason: everything recorded reads the buffer
 * as the queue last left it. See `UniformRing`.
 */
export class RunInstances {
  private readonly blocks: Block[] = [];
  private at = 0;

  constructor(
    private readonly device: GPUDevice,
    private readonly label = 'runs',
  ) {}

  /** The block a run starting now is written to, with room for `count` instances and more. */
  open(count: number): Block {
    for (;;) {
      const block = (this.blocks[this.at] ??= this.make());
      if (block.used + count <= RUN_BLOCK) return block;
      this.at += 1;
    }
  }

  private make(): Block {
    return {
      buffer: this.device.createBuffer({
        label: `${this.label}.${this.blocks.length}`,
        size: RUN_BLOCK * INSTANCE_STRIDE,
        usage: USAGE,
      }),
      staging: new Float32Array(RUN_BLOCK * INSTANCE_FLOATS),
      used: 0,
      clean: 0,
    };
  }

  /** Start a frame. Nothing is freed: the next one is like this one. */
  reset(): void {
    for (const block of this.blocks) {
      block.used = 0;
      block.clean = 0;
    }
    this.at = 0;
  }

  flush(): void {
    for (const block of this.blocks) {
      if (block.used <= block.clean) continue;
      this.device.queue.writeBuffer(
        block.buffer,
        block.clean * INSTANCE_STRIDE,
        block.staging,
        block.clean * INSTANCE_FLOATS,
        (block.used - block.clean) * INSTANCE_FLOATS,
      );
      block.clean = block.used;
    }
  }

  dispose(): void {
    for (const block of this.blocks) block.buffer.destroy();
    this.blocks.length = 0;
    this.at = 0;
  }
}

export type RunBlock = Block;
