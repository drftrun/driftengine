import { expect, test } from 'vitest';
import { WebGL2Renderer } from './backend/webgl2/renderer.ts';
import { attachContextLoss, forgetContext } from './contextLoss.ts';
import { setViewport, viewportOf } from './glViewport.ts';
import { countContext } from './heldMemory.ts';
import { recordingGl } from './rendererHarness.ts';

/** A canvas that only records what was subscribed to, so a test can fire it by hand. */
function fakeCanvas(): {
  canvas: HTMLCanvasElement;
  listeners: Map<string, (event: { preventDefault(): void }) => void>;
} {
  const listeners = new Map<string, (event: { preventDefault(): void }) => void>();
  const canvas = {
    addEventListener: (type: string, cb: (event: { preventDefault(): void }) => void) =>
      listeners.set(type, cb),
  } as unknown as HTMLCanvasElement;
  return { canvas, listeners };
}

test('a lost context tells the listener and asks for it back', () => {
  /*
   * A lost context is a black screen the game does not notice on its own. It is also
   * recoverable — but only if something calls `preventDefault`, which is the browser's
   * signal that the page intends to restore rather than to die.
   */
  const { canvas, listeners } = fakeCanvas();

  let told = 0;
  let prevented = 0;
  attachContextLoss(
    canvas,
    () => told++,
    () => {},
  );
  listeners.get('webglcontextlost')?.({ preventDefault: () => prevented++ });

  expect(told).toBe(1);
  expect(prevented).toBe(1);
});

test('a context that comes back tells its own listener, not the lost one', () => {
  /*
   * `webglcontextrestored` fires on the same canvas and is the good news. Routing it to
   * `onLost` would report a fault at the moment the fault ended, which reads in a bug
   * report as a device that lost its context twice — so the two have separate sinks.
   */
  const { canvas, listeners } = fakeCanvas();

  let lost = 0;
  let restored = 0;
  attachContextLoss(
    canvas,
    () => lost++,
    () => restored++,
  );

  listeners.get('webglcontextlost')?.({ preventDefault: () => {} });
  expect(lost).toBe(1);
  expect(restored).toBe(0);

  listeners.get('webglcontextrestored')?.({ preventDefault: () => {} });
  expect(lost).toBe(1);
  expect(restored).toBe(1);
});

test('the restore listener does not preventDefault', () => {
  /*
   * `preventDefault` on the *loss* is what asks for the context back. On the restore
   * there is nothing to prevent, and calling it there is meaningless rather than
   * harmful — this pins the asymmetry so a later edit cannot make the two symmetric out
   * of tidiness.
   */
  const { canvas, listeners } = fakeCanvas();

  let prevented = 0;
  attachContextLoss(
    canvas,
    () => {},
    () => {},
  );

  listeners.get('webglcontextrestored')?.({ preventDefault: () => prevented++ });
  expect(prevented).toBe(0);
});

test('A RENDERER WHOSE CONTEXT WAS LOST STAYS LOST when an empty one comes back, and says that another has to be made', () => {
  const { canvas: bare } = recordingGl();
  const { canvas: hears, listeners } = fakeCanvas();
  const canvas = Object.assign(bare, { addEventListener: hears.addEventListener });
  const renderer = new WebGL2Renderer(canvas as unknown as HTMLCanvasElement);
  const said: unknown[] = [];
  const { error } = console;
  console.error = (line: unknown): void => void said.push(line);
  try {
    expect(renderer.contextLost).toBe(false);
    listeners.get('webglcontextlost')?.({ preventDefault: () => {} });
    listeners.get('webglcontextrestored')?.({ preventDefault: () => {} });
    expect(renderer.contextLost).toBe(true);
    expect(said).toHaveLength(1);
    expect(said[0]).toMatch(/draws nothing any more.*createRenderer/);
    /* Whoever listens is told, and has no need to be told in the console as well. */
    let told = 0;
    renderer.onContextRestored(() => (told += 1));
    listeners.get('webglcontextrestored')?.({ preventDefault: () => {} });
    expect([told, said.length]).toEqual([1, 1]);
  } finally {
    console.error = error;
  }
});

test('NOTHING OF A LOST CONTEXT IS REMEMBERED, and what was on it is deleted without a word', () => {
  const [old, fresh] = [{}, {}] as WebGLTexture[];
  const deleted: unknown[] = [];
  const gl = {
    viewport: () => {},
    deleteTexture: (texture: unknown) => void deleted.push(texture),
    isTexture: (texture: unknown) => texture === fresh,
  } as unknown as WebGL2RenderingContext;
  const memory = countContext(gl);
  memory.took(old as object, 'textures', 1000);
  setViewport(gl, 0, 0, 640, 480);
  forgetContext(gl);
  expect([...viewportOf(gl)]).toEqual([0, 0, 1, 1]);
  expect(memory.read().total).toBe(0);
  memory.took(fresh as object, 'textures', 200);
  gl.deleteTexture(old!);
  expect([deleted, memory.read().total]).toEqual([[], 200]);
  gl.deleteTexture(fresh!);
  expect([deleted, memory.read().total]).toEqual([[fresh], 0]);
});
