/**
 * A model brought in from the computer, made small on its way: a tool writes a person at twenty-six
 * megabytes that says the same in five, and a game's player waits for every one of them.
 *
 * `.glb` only, and only over a megabyte: a small one has little to give, and any other format is read once
 * and kept as it came. What it gives up is the file to the bit, by less than can be seen; the one on the
 * person's own disk is untouched. Anything that goes wrong leaves the file as it was, since a model in the
 * project matters more than its size.
 */
import type { PackReply, PackRequest } from './packWorker.ts';

const WORTH_IT = 1024 * 1024;

type Pack = (request: PackRequest) => Promise<PackReply>;

/** The file made smaller, or the same one. */
export async function smallerModel(file: File, pack: Pack = inWorker): Promise<File> {
  if (!/\.glb$/i.test(file.name) || file.size < WORTH_IT) return file;
  try {
    const reply = await pack({ name: file.name, bytes: await file.arrayBuffer() });
    /* Worth a file that is not the one they have only where it saves them something. */
    if (!reply.ok || reply.glb.byteLength > file.size * 0.8) return file;
    return new File([reply.glb], file.name, { type: 'model/gltf-binary' });
  } catch {
    return file;
  }
}

/** Off the page's thread: a large model is a second or two of work. */
const inWorker: Pack = (request) =>
  new Promise((resolve, reject) => {
    const worker = new Worker(new URL('./packWorker.ts', import.meta.url), { type: 'module' });
    worker.onmessage = (event: MessageEvent<PackReply>) => {
      worker.terminate();
      resolve(event.data);
    };
    worker.onerror = (event) => {
      worker.terminate();
      reject(new Error(event.message));
    };
    worker.postMessage(request, [request.bytes]);
  });
