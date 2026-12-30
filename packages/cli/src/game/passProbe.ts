/**
 * What every pass on the graphics card costs, told by the card: runs in the page before the game's own scripts.
 *
 * Every pass a game begins, drawing or computing, is given two marks of the card's clock, under the name the engine gave it. The marks
 * are read back a few frames later and never waited for. A pass that has marks of its own keeps them. One function, sent to the browser
 * as its own source, so it may name nothing outside itself. WebGL2 has no such clock.
 */
export function timePasses(): void {
  const page = globalThis as unknown as {
    __driftenginePasses?: Record<string, { ms: number; times: number }>;
    GPUDevice?: { prototype: GPUDevice };
  };
  const sums: Record<string, { ms: number; times: number }> = {};
  page.__driftenginePasses = sums;
  if (page.GPUDevice === undefined) return;
  const MOST = 128;
  const { prototype } = page.GPUDevice;
  const make = prototype.createCommandEncoder;
  const free = new WeakMap<GPUDevice, { set: GPUQuerySet; into: GPUBuffer; read: GPUBuffer }[]>();
  prototype.createCommandEncoder = function (this: GPUDevice, descriptor) {
    const encoder = make.call(this, descriptor);
    if (!this.features.has('timestamp-query')) return encoder;
    let pool = free.get(this);
    if (pool === undefined) free.set(this, (pool = []));
    const names: string[] = [];
    let held: { set: GPUQuerySet; into: GPUBuffer; read: GPUBuffer } | null = null;
    const marks = (
      label: string,
    ): {
      querySet: GPUQuerySet;
      beginningOfPassWriteIndex: number;
      endOfPassWriteIndex: number;
    } | null => {
      if (names.length >= MOST) return null;
      held ??= pool.pop() ?? {
        set: this.createQuerySet({ type: 'timestamp', count: MOST * 2 }),
        into: this.createBuffer({ size: MOST * 16, usage: 0x200 | 0x4 }),
        read: this.createBuffer({ size: MOST * 16, usage: 0x1 | 0x8 }),
      };
      const at = names.push(label) - 1;
      return {
        querySet: held.set,
        beginningOfPassWriteIndex: at * 2,
        endOfPassWriteIndex: at * 2 + 1,
      };
    };
    const render = encoder.beginRenderPass.bind(encoder);
    encoder.beginRenderPass = (told) => {
      const timestampWrites =
        told.timestampWrites === undefined ? marks(told.label || 'a pass with no name') : null;
      return render(timestampWrites === null ? told : { ...told, timestampWrites });
    };
    const compute = encoder.beginComputePass.bind(encoder);
    encoder.beginComputePass = (told = {}) => {
      const timestampWrites =
        told.timestampWrites === undefined
          ? marks(told.label || 'a computation with no name')
          : null;
      return compute(timestampWrites === null ? told : { ...told, timestampWrites });
    };
    const finish = encoder.finish.bind(encoder);
    encoder.finish = (told) => {
      const one = held;
      if (one === null) return finish(told);
      encoder.resolveQuerySet(one.set, 0, names.length * 2, one.into, 0);
      encoder.copyBufferToBuffer(one.into, 0, one.read, 0, names.length * 16);
      const commands = finish(told);
      /* Once it has been handed in, which is in this same turn. */
      setTimeout(() => {
        one.read
          .mapAsync(1)
          .then(() => {
            const times = new BigUint64Array(one.read.getMappedRange().slice(0, names.length * 16));
            one.read.unmap();
            names.forEach((name, i) => {
              const ms = Number(times[i * 2 + 1]! - times[i * 2]!) / 1e6;
              if (!(ms >= 0 && ms < 1000)) return;
              const sum = (sums[name] ??= { ms: 0, times: 0 });
              sum.ms += ms;
              sum.times += 1;
            });
            pool.push(one);
          })
          .catch(() => {});
      }, 0);
      return commands;
    };
    return encoder;
  };
}
