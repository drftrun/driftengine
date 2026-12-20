/**
 * An interface pass on either backend: boxes with round corners, a line and a shadow, letters of several scripts and
 * sizes, a picture, all of it layered, and the same again standing in the world behind a box.
 *
 * `?backend=webgl2`, `?painter=pixel` for the letters of a host with no page, `?under=1` to draw it into the frame.
 */
import { Camera, MeshBuilder, createEnvironment, createRenderer } from '@driftengine/core';
import {
  GlyphAtlas,
  TextLines,
  UiStore,
  createPagePainter,
  createPixelPainter,
  createUiPass,
  drawUiBox,
  drawUiPicture,
  drawUiText,
  setUiClip,
  setUiPlane,
} from '@driftengine/ui2d/interface';
import type { GlyphFace, UiBatch } from '@driftengine/ui2d/interface';
import { DEV_RENDERER, askedQuality } from './askedQuality.ts';

const asked = new URLSearchParams(location.search);
const canvas = document.querySelector('canvas') as HTMLCanvasElement;
const { renderer, backend } = await createRenderer(canvas, askedQuality(), DEV_RENDERER);
renderer.resize();

const painter = asked.get('painter') === 'pixel' ? null : createPagePainter();
const atlas = new GlyphAtlas(painter ?? createPixelPainter());
const store = new UiStore(atlas);
const over = createUiPass(store, { label: 'over' });
const world = createUiPass(store, { label: 'world', inWorld: true });
const overHandle = renderer.registerPass(over);
const worldHandle = renderer.registerPass(world);

const picture = new OffscreenCanvas(64, 64);
const pen = picture.getContext('2d') as OffscreenCanvasRenderingContext2D;
for (let y = 0; y < 8; y += 1)
  for (let x = 0; x < 8; x += 1) {
    pen.fillStyle = (x + y) % 2 === 0 ? '#f5a524' : '#3558c8';
    pen.fillRect(x * 8, y * 8, 8, 8);
  }
const slot = store.addPicture(picture);

const FACE: GlyphFace = { family: 'system-ui, sans-serif', weight: 500 };
const BOLD: GlyphFace = { family: 'system-ui, sans-serif', weight: 700 };
const INK = [1, 1, 1, 1];
const DARK = [0.01, 0.012, 0.02, 1];
const ACCENT = [0.913, 0.376, 0.018, 1];
const LINE = [0.2, 0.22, 0.3, 1];

const density = window.devicePixelRatio;
const write = (
  batch: UiBatch,
  text: string,
  x: number,
  y: number,
  size: number,
  color: readonly number[],
  face = FACE,
  wrap = 0,
  shadow = false,
): void => {
  const lines = new TextLines();
  lines.set(atlas, text, { face, size, wrap, density });
  const box = {
    x,
    y,
    w: lines.width,
    h: lines.lines * size * 1.25,
    tall: size * 1.25,
    align: 0,
    density: 0,
    swell: 1,
    down: 1,
  };
  if (shadow)
    drawUiText(batch, lines, box, { size, color: [0, 0, 0, 1], opacity: 0.7, soft: 1 }, true);
  drawUiText(batch, lines, { ...box, down: 0 }, { size, color, opacity: 1, soft: 0 });
};

const card = (batch: UiBatch): void => {
  drawUiBox(batch, 40, 46, 420, 300, [0, 0, 0, 1], 0.5, 18, INK, 0, 20);
  drawUiBox(batch, 40, 40, 420, 300, DARK, 0.92, 18, LINE, 1.5);
  write(batch, 'Supply hatch', 64, 58, 34, INK, BOLD);
  write(batch, 'AVATAR To fly, 1234567890 %', 64, 108, 16, INK);
  write(
    batch,
    'A long line of words that has to be broken where it ends.',
    64,
    134,
    14,
    LINE.map((one) => Math.min(1, one * 2.6)),
    FACE,
    240,
  );
  write(batch, '水を汲む、火を熾す 한국어 ไทย', 64, 178, 18, INK);
  write(batch, 'مرحبا بالعالم 42', 64, 206, 20, INK);
  write(batch, 'שלום עולם (12)', 260, 206, 20, INK);
  write(batch, '❤️ 🪙 👩‍🚀 ★', 64, 238, 22, ACCENT);
  drawUiBox(batch, 64, 280, 150, 40, ACCENT, 1, 10);
  write(batch, 'Buy for 5', 98, 289, 18, [0.006, 0.004, 0.001, 1], BOLD);
  drawUiBox(batch, 226, 280, 110, 40, [0.1, 0.11, 0.14, 1], 1, 10, INK, 2);
  write(batch, 'Close', 258, 289, 18, INK, BOLD);
  drawUiPicture(batch, slot, 360, 60, 76, 76, INK, 1, 12);
  /* Cut as a list is: nothing past the line, whole or half. */
  setUiClip(batch, 300, 120, 440, 170);
  write(batch, 'Cut here\nand here\nand gone', 340, 146, 18, INK);
  drawUiBox(batch, 420, 150, 40, 40, ACCENT, 1, 20);
  setUiClip(batch, -1e9, -1e9, 1e9, 1e9);
};

const shape = new MeshBuilder();
shape.addBox([0, 0, 0], [0.5, 0.5, 0.5], [0.4, 0.45, 0.6]);
const mesh = renderer.createMesh(shape.build());
const camera = new Camera();
[camera.position[0], camera.position[1], camera.position[2]] = [0, 1.2, 5];
camera.lookAt(0.9, 0.6, 0);
const env = createEnvironment({ fogDensity: 0 });
const at = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 1.2, 0.4, 0.8, 1]);

let frames = 0;
const frame = (): void => {
  requestAnimationFrame(frame);
  const { cssWidth, cssHeight } = renderer;
  camera.updateMatrices(cssWidth / cssHeight);
  over.reset();
  over.setScreen(cssWidth, cssHeight);
  card(over.batch);
  write(over.batch, 'Title 96', 520, 30, 96, INK, BOLD, 0, true);
  write(over.batch, 'Words right over the picture', 524, 150, 24, INK, FACE, 0, true);
  for (const [i, size] of [10, 12, 14, 16, 20].entries())
    write(
      over.batch,
      `${size} px: The quick brown fox jumps over the lazy dog`,
      524,
      190 + i * 26,
      size,
      INK,
    );

  world.reset();
  world.setCamera(camera.viewProjection);
  const pixel = 1 / 260;
  setUiPlane(world.batch, 0.1, 1.5, 0, pixel, 0, pixel * 0.3, 0, -pixel, 0);
  card(world.batch);

  renderer.beginFrame([0.16, 0.2, 0.28]);
  renderer.bindMeshPass(camera, env);
  renderer.drawMesh(mesh, at);
  renderer.drawPass(worldHandle);
  if (asked.get('under') === '1') renderer.drawPass(overHandle);
  renderer.endFrame();
  if (asked.get('under') !== '1') renderer.drawPass(overHandle);
  frames += 1;
  if (frames === 4) Object.assign(globalThis, { __drawn: true, __backend: backend });
};
frame();
