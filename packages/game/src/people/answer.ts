/** How a worker that makes people hands one over: its arrays given away and not copied. */
import type { Figure } from './figure.ts';
import type { Wanted } from './wanted.ts';

interface Scope {
  onmessage: ((event: MessageEvent<Wanted>) => void) | null;
  postMessage(figure: Figure, transfer: Transferable[]): void;
}

export function answerWith(make: (wanted: Wanted) => Figure): void {
  const scope = self as unknown as Scope;
  scope.onmessage = (event) => {
    const figure = make(event.data);
    const { real, solid } = figure;
    const arrays = [
      ...Object.values(figure.mesh),
      figure.rig.inverseBind,
      ...(real === undefined
        ? []
        : [
            real.inverseBind,
            ...Object.values(real.hair ?? {}),
            ...Object.values(real.shade),
            ...Object.values(real.comb?.locks ?? {}),
            ...Object.values(real.comb?.brows ?? {}),
          ]),
      ...Object.values(solid ?? {}),
    ].filter((one): one is Float32Array<ArrayBuffer> => ArrayBuffer.isView(one));
    scope.postMessage(figure, [...new Set(arrays.map((one) => one.buffer))]);
  };
}
