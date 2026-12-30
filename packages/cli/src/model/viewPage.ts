/** The page `driftengine view` photographs: one model, and a call that draws it from a side in one way. Nobody opens it by hand. */
import { Camera, createRenderer } from '@driftengine/core';
import { readDrft, sourceOf } from '@driftengine/drft';
import { meant } from './parts.ts';
import type { Shown } from './shown.ts';
import { ModelView, stands } from './view.ts';

export interface Asked {
  readonly model: string;
  readonly how: Shown;
  /** Degrees round it and up from its middle, and how near: 1 has all of it in the picture. */
  readonly round: number;
  readonly up: number;
  readonly near: number;
  readonly clip?: string;
  readonly time?: number;
  /** How much of each shape is on it, by name. */
  readonly shapes?: Readonly<Record<string, number>>;
  readonly edges?: boolean;
  readonly bodies?: boolean;
  readonly choose?: string;
  readonly floor?: boolean;
  /** From this very place toward that one, and not from round it. */
  readonly eye?: readonly [number, number, number];
  readonly toward?: readonly [number, number, number];
}

const canvas = document.createElement('canvas');
canvas.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh';
document.body.style.margin = '0';
document.body.append(canvas);

async function begin(): Promise<void> {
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
  const wrong: string[] = [];
  const view = new ModelView(renderer, (text) => wrong.push(text));
  const camera = new Camera();
  camera.fovYDeg = 32;
  let shown = '';
  /** Draws what is asked for, and answers what went wrong. */
  const draw = async ({
    model,
    how,
    round,
    up,
    near,
    clip,
    time = 0,
    shapes = {},
    edges = false,
    bodies = false,
    choose,
    floor = true,
    eye,
    toward,
  }: Asked): Promise<string[]> => {
    wrong.length = 0;
    if (shown !== `${model}|${how}`) {
      const bytes = await (await fetch(model)).arrayBuffer();
      const source = sourceOf(readDrft(bytes));
      await view.show(source, how);
      shown = `${model}|${how}`;
    }
    Object.assign(view.settings, { edges, bodies, floor });
    view.clip = clip ?? null;
    view.time = time;
    view.shapes = shapes;
    view.choose(choose === undefined || view.model === null ? [] : meant(view.model, choose));
    renderer.resize();
    const aspect = canvas.clientWidth / Math.max(1, canvas.clientHeight);
    stands(camera, view.bounds, round, up, near, aspect);
    if (eye !== undefined && toward !== undefined) {
      eye.forEach((x, c) => (camera.position[c] = x));
      camera.lookAt(...toward);
      camera.near = 0.03;
      camera.fovYDeg = 60;
    }
    for (let i = 0; i < 3; i++) {
      view.draw(camera, aspect);
      await new Promise((resolve) => requestAnimationFrame(resolve));
    }
    await renderer.ready?.();
    view.draw(camera, aspect);
    await new Promise((resolve) => requestAnimationFrame(resolve));
    return [...wrong];
  };
  Object.assign(globalThis, { driftengineView: draw });
}
void begin();
