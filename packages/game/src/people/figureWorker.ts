/** `makeFigure` off the page's thread: a body is half a second of arithmetic, and a slider that makes one must not freeze. */
import { makeFigure } from './make.ts';
import type { Wanted } from './make.ts';
import type { Figure } from './figure.ts';

const scope = self as unknown as {
  onmessage: ((event: MessageEvent<Wanted>) => void) | null;
  postMessage(figure: Figure, transfer: Transferable[]): void;
};

scope.onmessage = async (event) => {
  const figure = await makeFigure(event.data);
  const { real } = figure;
  const arrays = [
    ...Object.values(figure.mesh),
    figure.rig.inverseBind,
    ...(real === undefined
      ? []
      : [real.inverseBind, ...Object.values(real.hair ?? {}), ...Object.values(real.shade)]),
  ].filter((one): one is Float32Array<ArrayBuffer> => ArrayBuffer.isView(one));
  scope.postMessage(figure, [...new Set(arrays.map((one) => one.buffer))]);
};
