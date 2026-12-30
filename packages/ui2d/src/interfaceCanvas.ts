/**
 * A canvas of its own for an interface, over the one the game is drawn on: letters as sharp as the screen, however small the picture under them is drawn.
 *
 * A renderer that has too much to do draws fewer pixels (`applyResolutionScale`, a `ResolutionGovernor`), and what it makes smaller is the canvas. What is drawn on that afterwards, every letter and every edge of a menu, goes
 * soft with it, and a softer world is seldom noticed where a softer word always is. Here the words have the whole of the screen's pixels and the world has what it can afford.
 *
 * It is drawn on again only when something on it is different, so a menu that stands still costs nothing but the browser laying one over the other. What it gives up is a recording of the game's own canvas, which has no words in it
 * then: whoever films has the interface drawn by the renderer as before. What would make it wrong is a game with effects over its own interface, which is part of that picture for a reason.
 */
import type { GlyphAtlas } from './glyphAtlas.ts';
import type { UiBatch } from './uiBatch.ts';
import { UI_FLOATS } from './uiBatch.ts';
import { createUiPass } from './uiPass.ts';
import type { UiPass } from './uiPass.ts';
import { UiStore } from './uiStore.ts';

/** Which canvas it lies over, and how sharp it is. */
export interface InterfaceCanvasOptions {
  /** The canvas to draw on, where the host makes its own. One is laid over the game's where absent. */
  readonly canvas?: HTMLCanvasElement;
  /** No more pixels to a unit than this: 3 where absent. */
  readonly most?: number;
}
const IDENTITY = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);

/** A canvas for the interface alone, over the game's, as sharp as the screen. */
export class InterfaceCanvas {
  readonly canvas: HTMLCanvasElement;
  /** Pictures for it are kept here: a store belongs to one canvas. */
  readonly store: UiStore;
  private readonly pass: UiPass;
  private readonly gl: WebGL2RenderingContext;
  private readonly most: number;
  private readonly isOwn: boolean;
  private last = new Float32Array(0);
  private lastRuns = new Int32Array(0);
  private isDue = true;
  /** How often it was drawn on, for who wants to know what it costs. */
  draws = 0;

  /** `atlas` is this one's alone, for the same reason. */
  constructor(
    private readonly under: HTMLCanvasElement,
    atlas: GlyphAtlas,
    { canvas, most = 3 }: InterfaceCanvasOptions = {},
  ) {
    this.isOwn = canvas === undefined;
    this.canvas = canvas ?? laidOver(under);
    this.most = most;
    const gl = this.canvas.getContext('webgl2', {
      alpha: true,
      premultipliedAlpha: true,
      antialias: false,
      depth: false,
      stencil: false,
      preserveDrawingBuffer: true,
    });
    if (gl === null) throw new Error('InterfaceCanvas: the browser gives no WebGL2 context for it');
    this.gl = gl;
    this.store = new UiStore(atlas);
    this.pass = createUiPass(this.store, { label: 'ui2d.canvas' });
    void this.pass.init?.({
      backend: 'webgl2',
      gl,
      clipCorrection: IDENTITY,
      depthCorrection: IDENTITY,
    });
  }

  /** What to fill: everything that is drawn this time, from nothing. */
  get batch(): UiBatch {
    return this.pass.batch;
  }
  /** The screen in its own units, and how many pixels one is. */
  get width(): number {
    return this.under.clientWidth;
  }
  get height(): number {
    return this.under.clientHeight;
  }
  get density(): number {
    // platform: browser default — a canvas of a page has the page's density
    return Math.min(this.most, globalThis.devicePixelRatio || 1);
  }

  /** Begin a frame of it. Answers the batch to fill. */
  begin(): UiBatch {
    const { canvas, width, height, density } = this;
    const [w, h] = [
      Math.max(1, Math.round(width * density)),
      Math.max(1, Math.round(height * density)),
    ];
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
      this.isDue = true;
    }
    this.pass.reset();
    this.pass.setScreen(width, height);
    return this.pass.batch;
  }

  /** Show what is in the batch now, if anything of it is another than what is there. */
  end(): void {
    const { batch } = this.pass;
    if (!this.differs(batch)) return;
    const { gl, canvas } = this;
    this.draws += 1;
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    this.pass.draw({ backend: 'webgl2', gl, outputTransform: 1 } as never);
  }

  private differs({ instances, count, runs, runCount }: UiBatch): boolean {
    const isSame =
      !this.isDue &&
      same(instances, count * UI_FLOATS, this.last) &&
      same(runs, runCount * 2, this.lastRuns);
    if (isSame) return false;
    this.isDue = false;
    if (this.last.length !== count * UI_FLOATS) this.last = new Float32Array(count * UI_FLOATS);
    this.last.set(instances.subarray(0, this.last.length));
    if (this.lastRuns.length !== runCount * 2) this.lastRuns = new Int32Array(runCount * 2);
    this.lastRuns.set(runs.subarray(0, this.lastRuns.length));
    return true;
  }

  dispose(): void {
    const { gl } = this;
    this.pass.dispose?.({
      backend: 'webgl2',
      gl,
      clipCorrection: IDENTITY,
      depthCorrection: IDENTITY,
    });
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    if (this.isOwn) this.canvas.remove();
  }
}

/** Whether the first `count` of a list are all of another. */
function same(list: ArrayLike<number>, count: number, as: ArrayLike<number>): boolean {
  if (as.length !== count) return false;
  for (let i = 0; i < count; i += 1) if (list[i] !== as[i]) return false;
  return true;
}

/** One that lies where the other does, takes no pointer from it, and is as large as it is. */
function laidOver(under: HTMLCanvasElement): HTMLCanvasElement {
  // platform: browser default — the page the game's canvas is on; a host with none hands its own in
  const canvas = document.createElement('canvas');
  const { style } = canvas;
  style.position = 'absolute';
  style.pointerEvents = 'none';
  style.left = `${under.offsetLeft}px`;
  style.top = `${under.offsetTop}px`;
  style.width = under.style.width || '100%';
  style.height = under.style.height || '100%';
  canvas.setAttribute('aria-hidden', 'true');
  under.after(canvas);
  return canvas;
}
