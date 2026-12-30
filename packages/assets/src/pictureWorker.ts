/**
 * The worker `SurfacePictures` starts a few of: decodes pictures and packs them for the card, one request at a time, and hands each answer back rather than copying it.
 *
 * No top-level await, for the reason `bcWorker.ts` gives.
 */
import { answerPicture } from './pictureAnswer.ts';
import type { PictureRequest } from './pictureAnswer.ts';

const scope = globalThis as unknown as {
  onmessage: ((event: { data: PictureRequest }) => void) | null;
  postMessage(reply: unknown, transfer: ArrayBuffer[]): void;
};

scope.onmessage = (event): void => {
  void answerPicture(event.data).then((reply) => scope.postMessage(reply, reply.levels ?? []));
};
