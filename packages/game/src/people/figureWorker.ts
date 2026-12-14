/** `figureOf` off the page's thread: a body is half a second of arithmetic, and a slider that makes one must not freeze. */
import { figureOf } from './figure.ts';
import type { Figure } from './figure.ts';
import type { Look } from './look.ts';

const scope = self as unknown as {
  onmessage: ((event: MessageEvent<Look>) => void) | null;
  postMessage(figure: Figure, transfer: Transferable[]): void;
};

scope.onmessage = (event) => {
  const figure = figureOf(event.data);
  const arrays = [...Object.values(figure.mesh), figure.rig.inverseBind].filter(
    (one): one is Float32Array<ArrayBuffer> => ArrayBuffer.isView(one),
  );
  scope.postMessage(figure, [...new Set(arrays.map((one) => one.buffer))]);
};
