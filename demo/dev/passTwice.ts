/**
 * One interface pass and one sprite pass, each drawn three times in a frame with something else in its batch each time:
 * twice in the frame and once over it.
 *
 * What it is for is a backend that keeps a draw for later. WebGL2 runs a pass where it is asked for; WebGPU notes it and
 * runs it when the frame's own pass is opened, by which time a batch holds what was put in it last. So every rectangle
 * here is one colour at a place of its own, placed by a transform of its own, and the page says which it found: a draw
 * that showed another's batch leaves its own place black, and one that kept its boxes and lost its transform puts them
 * somewhere else.
 *
 * `?backend=webgl2`, `?graph=0` for WebGPU with its draws run at once.
 */
import { createRenderer } from '@driftengine/core';
import { createAffine2D, createSpritePass, drawSprite, screenToNdc } from '@driftengine/ui2d';
import {
  GlyphAtlas,
  UiStore,
  createPixelPainter,
  createUiPass,
  drawUiBox,
} from '@driftengine/ui2d/interface';
import { DEV_RENDERER, askedQuality } from './askedQuality.ts';

const asked = new URLSearchParams(location.search);
const canvas = document.querySelector('canvas') as HTMLCanvasElement;
const quality = { ...askedQuality(), ...(asked.get('graph') === '0' ? { frameGraph: false } : {}) };
const { renderer, backend } = await createRenderer(canvas, quality, DEV_RENDERER);
await renderer.ready();
renderer.resize();

const atlas = new GlyphAtlas(createPixelPainter());
const boxes = createUiPass(new UiStore(atlas), { label: 'boxes' });
const boxesHandle = renderer.registerPass(boxes);
const sprites = createSpritePass({ capacity: 8, slots: 1, label: 'sprites' });
const spritesHandle = renderer.registerPass(sprites);

const SIDE = 80;
/** Where each draw puts its rectangle, how many times larger its transform makes it, and in what colour. */
const DRAWS = [
  { x: 80, scale: 1, color: [1, 0, 0, 1], name: 'red' },
  { x: 240, scale: 2, color: [0, 1, 0, 1], name: 'green' },
  { x: 400, scale: 4, color: [0, 0, 1, 1], name: 'blue' },
] as const;
const BOXES_Y = 80;
const SPRITES_Y = 240;
const affine = createAffine2D();
const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
const FACE = { family: 'pixels', weight: 400 };

const draw = (n: number): void => {
  const { x, scale, color } = DRAWS[n] as (typeof DRAWS)[number];
  const { cssWidth, cssHeight } = renderer;
  const [w, h, side] = [cssWidth / scale, cssHeight / scale, SIDE / scale];
  boxes.reset();
  boxes.setScreen(w, h);
  drawUiBox(boxes.batch, x / scale, BOXES_Y / scale, side, side, color);
  renderer.drawPass(boxesHandle);
  sprites.reset();
  sprites.setTransform(screenToNdc(w, h, affine));
  const at = { x: x / scale, y: SPRITES_Y / scale, w: side, h: side };
  drawSprite(sprites.batch, sprites.white, at, null, color);
  renderer.drawPass(spritesHandle);
};

const page = document.createElement('canvas');
const pen = page.getContext('2d', { willReadFrequently: true }) as CanvasRenderingContext2D;
/** The colour in the middle of each place, by the draw that owns it, and how much of the picture is not black. */
const measure = (): { boxes: string[]; sprites: string[]; lit: number } => {
  [page.width, page.height] = [canvas.width, canvas.height];
  pen.drawImage(canvas, 0, 0);
  const { data } = pen.getImageData(0, 0, page.width, page.height);
  const dense = canvas.width / canvas.clientWidth;
  const at = (x: number, y: number): string => {
    const i = (Math.floor(y * dense) * page.width + Math.floor(x * dense)) * 4;
    const on = [0, 1, 2].map((k) => (data[i + k] as number) > 127).join();
    return DRAWS.find((one) => one.color.slice(0, 3).map(Boolean).join() === on)?.name ?? 'none';
  };
  const row = (y: number): string[] => DRAWS.map(({ x }) => at(x + SIDE / 2, y + SIDE / 2));
  let lit = 0;
  for (let i = 0; i < data.length; i += 4)
    if ((data[i] as number) + (data[i + 1] as number) + (data[i + 2] as number) > 127) lit += 1;
  return { boxes: row(BOXES_Y), sprites: row(SPRITES_Y), lit: lit / (dense * dense) };
};

let frames = 0;
const frame = (): void => {
  renderer.beginFrame([0, 0, 0]);
  draw(0);
  /* New letters between two draws, more than their page has room for: the first draw reads the page it replaces. */
  if (frames === 3) for (const one of LETTERS) atlas.glyph(one, FACE, 100);
  draw(1);
  renderer.endFrame();
  draw(2);
  frames += 1;
  if (frames < 4) {
    requestAnimationFrame(frame);
    return;
  }
  /* After the microtask that hands over what was drawn past the end of the frame, and before the canvas is shown. */
  queueMicrotask(() => {
    const found = measure();
    const stats = document.getElementById('stats');
    if (stats !== null) stats.textContent = `${backend} ${JSON.stringify(found)}`;
    const side = atlas.distances.side;
    Object.assign(globalThis, { __found: found, __backend: backend, __side: side, __drawn: true });
  });
};
requestAnimationFrame(frame);
