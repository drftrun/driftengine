/** Pictures of a model that nobody has open, for an agent that has to see what it made: the workshop's own stage, off to the side. */
import { ModelView, meant, stands } from '@driftengine/cli/model';
import type { Model, Shown } from '@driftengine/cli/model';
import { Camera, createRenderer } from '@driftengine/core';
import type { RendererApi } from '@driftengine/core';
import { h } from '../ui/dom.ts';

export interface PictureAsked {
  readonly how: Shown;
  /** Degrees round it and up, for each picture. */
  readonly sides: readonly (readonly [number, number])[];
  readonly near?: number;
  readonly part?: string;
  readonly clip?: string;
  readonly time?: number;
}

const [WIDE, HIGH] = [760, 560];
/* A second picture's worth of the graphics card is kept for as long as somebody goes on asking, and no longer. */
const KEPT_FOR = 60_000;
let kept: {
  readonly renderer: RendererApi;
  readonly view: ModelView;
  readonly canvas: HTMLCanvasElement;
  readonly wrong: string[];
} | null = null;
let leaving = 0;
let last: Promise<unknown> = Promise.resolve();

async function stage(): Promise<NonNullable<typeof kept>> {
  if (kept !== null) return kept;
  const canvas = h('canvas', {
    attrs: { 'aria-hidden': 'true' },
    style: `position:fixed;left:-9999px;top:0;width:${WIDE}px;height:${HIGH}px`,
  });
  document.body.append(canvas);
  const { renderer } = await createRenderer(
    canvas,
    {
      directionalShadows: true,
      outputTransform: 'srgb',
      sceneSamples: 4,
      ambientOcclusion: 0.5,
      hdrScene: true,
    },
    { splash: false },
  );
  renderer.resize();
  const wrong: string[] = [];
  return (kept = {
    renderer,
    view: new ModelView(renderer, (text) => wrong.push(text)),
    canvas,
    wrong,
  });
}

/** One after another: two at once would draw over each other's model. */
export function photographed(model: Model, asked: PictureAsked): Promise<Blob[]> {
  const next = last.then(
    () => take(model, asked),
    () => take(model, asked),
  );
  last = next.catch(() => {});
  return next;
}

async function take(
  model: Model,
  { how, sides, near = 1, part, clip, time = 0 }: PictureAsked,
): Promise<Blob[]> {
  clearTimeout(leaving);
  const { view, canvas, wrong, renderer } = await stage();
  wrong.length = 0;
  await view.show(model, how);
  if (wrong.length > 0) throw new Error(wrong[0]);
  view.clip = clip ?? null;
  view.time = time;
  view.choose(part === undefined ? [] : meant(model, part));
  const camera = new Camera();
  camera.fovYDeg = 32;
  const out: Blob[] = [];
  for (const [round, up] of sides) {
    stands(camera, view.bounds, round, up, near, WIDE / HIGH);
    /* What a first picture finds not compiled yet is there for the second. */
    view.draw(camera, WIDE / HIGH);
    await renderer.ready?.();
    await new Promise((resolve) => setTimeout(resolve, 30));
    view.draw(camera, WIDE / HIGH);
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, 'image/jpeg', 0.86),
    );
    if (blob === null) throw new Error('This browser gave no picture');
    out.push(blob);
  }
  leaving = window.setTimeout(() => {
    kept?.view.dispose();
    kept?.renderer.dispose();
    kept?.canvas.remove();
    kept = null;
  }, KEPT_FOR);
  return out;
}
