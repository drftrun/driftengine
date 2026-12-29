/**
 * On an Intel card, has the driver wait after each draw of a whole lit program, before the next one begins.
 *
 * A lit program that says everything a surface can do needs more registers than such a card has, and keeps the rest in memory; what
 * is drawn next reads there what is still being written. It shows as pixels of one bright colour scattered over people and hair,
 * and as a grain over all of it, until the lean programs stand in the whole one's place (`shaders/flat/lean.ts`), and for good
 * on a surface whose lean one is long as well (`shaders/flat/registers.ts`), such as glass, or skin under several lamps. Measured on an Iris Xe with only whole programs, by the
 * pixels far too blue in a picture: 108 to 507 in five of them, and none in ten with this. `spillsShow` is the same on WebGL2.
 *
 * **WebGPU has no word for waiting, and an occlusion query is one**: to count what a draw covers, the driver finishes the draws
 * before it and then the draw itself. Nobody reads the count.
 *
 * What it gives up is that card's working on two draws at once, for these draws alone; every other card, and every draw that keeps nothing in memory, is
 * left as it was. What would make it wrong is a driver that counts without waiting, or a pass that asks queries of its own.
 */

/** As many as a frame has draws, for a pass may ask each only once. */
const QUERIES = 4096;

interface Waiting extends GPURenderPassEncoder {
  /** The query the next long draw of this pass asks, and whether what is drawn with now is long. */
  nextQuery?: number;
  isLong?: boolean;
}

/** The device's long lit programs, which `PipelineCache` tells of as it builds them; absent on a card that has no need. */
const longOf = new WeakMap<GPUDevice, WeakSet<GPURenderPipeline>>();

/** Whether this is a card whose driver lets one program's spilled registers show in the next. Which driver it is, WebGPU does not say. */
export const needsWaits = (device: GPUDevice): boolean => device.adapterInfo?.vendor === 'intel';

/** A long lit program was built: the whole one, or a lean one that `shaders/flat/registers.ts` says is. */
export function tellLong(device: GPUDevice, pipeline: GPURenderPipeline): void {
  longOf.get(device)?.add(pipeline);
}

type Draw<A extends unknown[]> = (this: GPURenderPassEncoder, ...args: A) => void;

/** `draw` in a query of its own: always, or where what the pass draws with is long. */
function waiting<A extends unknown[]>(draw: Draw<A>, always = false): Draw<A> {
  return function (this: Waiting, ...args: A): void {
    const query = this.nextQuery ?? 0;
    if ((!always && this.isLong !== true) || query >= QUERIES) {
      draw.apply(this, args);
      return;
    }
    this.nextQuery = query + 1;
    this.beginOcclusionQuery(query);
    draw.apply(this, args);
    this.endOcclusionQuery();
  };
}

/** What a pass does in place of its own, made once for a device so that a pass costs the setting of a few names. */
function waitingPass(of: GPURenderPassEncoder, long: WeakSet<GPURenderPipeline>): object {
  const { setPipeline } = of;
  return {
    setPipeline(this: Waiting, pipeline: GPURenderPipeline): void {
      this.isLong = long.has(pipeline);
      setPipeline.call(this, pipeline);
    },
    draw: waiting(of.draw),
    drawIndexed: waiting(of.drawIndexed),
    drawIndirect: waiting(of.drawIndirect),
    drawIndexedIndirect: waiting(of.drawIndexedIndirect),
    /* A recorded world is drawn by whole programs always, and by which of them is not to be seen from here. */
    executeBundles: waiting(of.executeBundles, true),
  };
}

/** Has every render pass of this device wait after its long draws, where the card needs it. Once, before anything is drawn. */
export function waitAfterLong(device: GPUDevice): void {
  if (!needsWaits(device) || longOf.has(device)) return;
  const long = new WeakSet<GPURenderPipeline>();
  longOf.set(device, long);
  const queries = device.createQuerySet({
    label: 'waits after long programs',
    type: 'occlusion',
    count: QUERIES,
  });
  let own: object | null = null;
  const createCommandEncoder = device.createCommandEncoder.bind(device);
  device.createCommandEncoder = (descriptor) => {
    const encoder = createCommandEncoder(descriptor);
    const beginRenderPass = encoder.beginRenderPass.bind(encoder);
    encoder.beginRenderPass = (pass) => {
      pass.occlusionQuerySet ??= queries;
      const begun = beginRenderPass(pass);
      return pass.occlusionQuerySet === queries
        ? Object.assign(begun, (own ??= waitingPass(begun, long)))
        : begun;
    };
    return encoder;
  };
}
