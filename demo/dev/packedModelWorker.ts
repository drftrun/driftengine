/** `packedModel.ts`'s reading, done where a game with a large model does it: off the page's own thread. */
import { readModel } from '../../packages/assets/src/index';

onmessage = async (event: MessageEvent<ArrayBuffer>): Promise<void> => {
  const started = performance.now();
  const { meshes, materials } = await readModel({
    name: 'model.glb',
    bytes: new Uint8Array(event.data),
  });
  const held = new Set<ArrayBufferLike>();
  for (const mesh of meshes) {
    for (const value of Object.values(mesh)) if (ArrayBuffer.isView(value)) held.add(value.buffer);
  }
  const names = materials?.map(({ name }) => name) ?? [];
  const reply = { meshes, names, ms: performance.now() - started };
  postMessage(reply, { transfer: [...held] as ArrayBuffer[] });
};
