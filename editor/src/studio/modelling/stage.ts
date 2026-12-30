/**
 * Where a model is looked at and taken hold of: one picture for the whole window, which whichever model is open has for itself.
 *
 * The hands are those of the scene's view: the left button goes round, presses choose a part, the right one looks about, the wheel comes
 * nearer, and what is chosen has the same arrows and rings on it. What a drag did is told once, when it is let go; until then only its
 * outline moves, since the model itself is made anew for every step.
 */
import { ModelView, touched } from '@driftengine/cli/model';
import type { Model, Shown, Told, Triple } from '@driftengine/cli/model';
import {
  Camera,
  GIZMO_GROUP_COLORS,
  GIZMO_GROUP_COUNT,
  Gizmo,
  createRenderer,
  gizmoScaleFor,
} from '@driftengine/core';
import type { LineHandle, RendererApi } from '@driftengine/core';
import { h } from '../ui/dom.ts';
import { Eye } from '../viewport/eye.ts';

export type Hold = 'select' | 'move' | 'turn' | 'size';

export interface StageHands {
  /** A press met a part, or none; `more` where it is to be added to what is chosen. */
  readonly pressed: (part: number | null, more: boolean) => void;
  /** What a drag of the handles amounts to. */
  readonly dragged: (told: Omit<Told, 'what'>) => void;
}

/** What has the pointer while it is on: a brush, or a hand that chooses points. What it does not take goes on turning the picture. */
export interface StageTool {
  /** A press of the first button. Whether it is the tool's. */
  down(sight: Sight, event: PointerEvent): boolean;
  move(sight: Sight, event: PointerEvent, isDown: boolean): void;
  up(): void;
  /** Once a frame, before it. */
  tick(now: number): void;
  /** Over the picture. */
  draw(renderer: RendererApi, camera: Camera): void;
  /** What the handles are in the middle of, or null for none. */
  readonly middle: Triple | null;
  /** What a drag of them amounts to so far, and at last with `isDone`. */
  dragged(told: Omit<Told, 'what'> | null, isDone: boolean): void;
}
export interface Sight {
  readonly from: Float32Array;
  readonly toward: Float32Array;
}

const IDENTITY = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
const tidy = (value: number): number => Math.round(value * 10_000) / 10_000 + 0;

export class ModelStage {
  readonly element = h('div', { class: 'model-stage' });
  readonly eye = new Eye();
  hold: Hold = 'move';
  view: ModelView | null = null;
  tool: StageTool | null = null;
  private readonly canvas = h('canvas', { attrs: { 'aria-label': 'The model', tabindex: 0 } });
  private readonly waits = h(
    'p',
    { class: 'model-waits', role: 'status' },
    'Getting the picture ready',
  );
  private readonly camera = new Camera();
  private readonly gizmo = new Gizmo();
  private readonly arms: LineHandle[] = [];
  private renderer: RendererApi | null = null;
  private starting: Promise<void> | null = null;
  private hands: StageHands | null = null;
  private chosen: readonly number[] = [];
  private middle: Triple | null = null;
  private frame = 0;
  private last = 0;
  private gone = false;
  playing = false;
  /** Told as a movement goes on. */
  onTime: (time: number) => void = () => {};

  constructor(private readonly report: (text: string) => void) {
    this.element.append(this.canvas, this.waits);
    this.listen();
    new ResizeObserver(() => this.element.clientWidth > 0 && this.renderer?.resize()).observe(
      this.element,
    );
  }

  private start(): Promise<void> {
    return (this.starting ??= (async () => {
      const { renderer } = await createRenderer(
        this.canvas,
        {
          directionalShadows: true,
          outputTransform: 'srgb',
          sceneSamples: 4,
          ambientOcclusion: 0.5,
          hdrScene: true,
        },
        { splash: false },
      );
      if (this.gone) return renderer.dispose();
      renderer.resize();
      this.renderer = renderer;
      this.view = new ModelView(renderer, this.report);
      for (let group = 0; group < GIZMO_GROUP_COUNT; group += 1)
        this.arms.push(
          renderer.createLines(this.gizmo.segments(group).capacity, `model handle ${group}`),
        );
      this.last = performance.now();
      this.frame = requestAnimationFrame(this.tick);
    })());
  }

  /** What it is drawn with, once it is. */
  get drawing(): RendererApi | null {
    return this.renderer;
  }

  /** Whoever is told what hands do here from now on. */
  take(hands: StageHands): void {
    this.hands = hands;
  }

  async show(model: Model, how: Shown, isNew: boolean): Promise<void> {
    await this.start();
    if (this.view === null) return;
    await this.view.show(model, how);
    this.waits.hidden = true;
    this.element.classList.toggle('is-empty', model.meshes.length === 0);
    if (isNew) this.all();
    this.view.dragged = null;
  }

  /** Stand back until all of it is in the picture. */
  all(): void {
    const { view, eye } = this;
    if (view === null) return;
    const { low, high } = view.bounds;
    const middle = low.map((x, c) => (x + high[c]!) / 2) as [number, number, number];
    eye.focus.splice(0, 3, ...middle);
    eye.fov = 40;
    eye.distance = Math.max(0.01, Math.hypot(...low.map((x, c) => high[c]! - x)) * 1.45);
  }

  /** Put lines round some parts and the handles in the middle of them. */
  choose(parts: readonly number[], middle: Triple | null): void {
    this.chosen = parts;
    this.middle = middle;
    this.view?.choose(parts);
  }

  private get isHeld(): boolean {
    if (this.hold === 'select') return false;
    if (this.tool !== null) return this.tool.middle !== null;
    return this.middle !== null && this.chosen.length > 0 && this.view?.model != null;
  }

  private get about(): Triple | null {
    return this.tool === null ? this.middle : this.tool.middle;
  }

  private sight(event: { readonly clientX: number; readonly clientY: number }): Sight {
    const box = this.canvas.getBoundingClientRect();
    const [from, toward] = [new Float32Array(3), new Float32Array(3)];
    this.camera.rayThrough(
      from,
      toward,
      event.clientX - box.left,
      event.clientY - box.top,
      box.width,
      box.height,
    );
    return { from, toward };
  }

  private listen(): void {
    const { canvas, eye, gizmo } = this;
    const fingers = new Map<number, PointerEvent>();
    let doing: 'round' | 'slide' | 'look' | 'handle' | 'tool' | null = null;
    let [x, y, moved] = [0, 0, 0];
    let apart = 0;
    let isSpace = false;
    canvas.addEventListener('contextmenu', (event) => event.preventDefault());
    canvas.addEventListener('pointerdown', (event) => {
      canvas.setPointerCapture(event.pointerId);
      canvas.focus({ preventScroll: true });
      fingers.set(event.pointerId, event);
      [x, y, moved] = [event.clientX, event.clientY, 0];
      if (fingers.size === 2) {
        const [a, b] = [...fingers.values()] as [PointerEvent, PointerEvent];
        apart = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
        doing = 'slide';
        return;
      }
      if (event.button === 2) {
        doing = 'look';
        eye.flying = true;
      } else if (event.button === 1) doing = event.shiftKey ? 'slide' : 'round';
      else if (isSpace) doing = 'slide';
      else {
        const sight = this.sight(event);
        if (this.isHeld && gizmo.beginDrag(sight.from, sight.toward)) doing = 'handle';
        else doing = this.tool?.down(sight, event) === true ? 'tool' : 'round';
      }
    });
    canvas.addEventListener('pointermove', (event) => {
      const [dx, dy] = [event.clientX - x, event.clientY - y];
      if (doing === null) {
        if (this.isHeld) {
          const { from, toward } = this.sight(event);
          canvas.classList.toggle('is-held', gizmo.hover(from, toward) !== 0);
        }
        this.tool?.move(this.sight(event), event, false);
        return;
      }
      fingers.set(event.pointerId, event);
      [x, y] = [event.clientX, event.clientY];
      moved += Math.abs(dx) + Math.abs(dy);
      if (fingers.size === 2) {
        const [a, b] = [...fingers.values()] as [PointerEvent, PointerEvent];
        const now = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
        if (apart > 0) eye.zoom((apart - now) * 4);
        apart = now;
        eye.slide(dx / 2, dy / 2, canvas.clientHeight);
      } else if (doing === 'handle') {
        const { from, toward } = this.sight(event);
        if (gizmo.updateDrag(from, toward) && this.view !== null) {
          if (this.tool === null) this.view.dragged = this.wayOf();
          else this.tool.dragged(this.toldOf(), false);
        }
      } else if (doing === 'tool') {
        this.tool?.move(this.sight(event), event, true);
      } else if (doing === 'look') eye.look(dx, dy);
      else if (doing === 'slide') eye.slide(dx, dy, canvas.clientHeight);
      else eye.orbit(dx, dy);
    });
    const up = (event: PointerEvent): void => {
      fingers.delete(event.pointerId);
      const was = doing;
      doing = fingers.size > 0 ? 'round' : null;
      eye.flying = false;
      if (was === 'handle') {
        const told = this.toldOf();
        gizmo.endDrag();
        if (this.tool !== null) this.tool.dragged(told, true);
        else if (told === null) {
          if (this.view !== null) this.view.dragged = null;
        } else this.hands?.dragged(told);
      } else if (was === 'tool') this.tool?.up();
      else if (was === 'round' && moved < 5 && event.button === 0 && this.tool === null) {
        const { model } = this.view ?? {};
        if (model == null) return;
        const { from, toward } = this.sight(event);
        this.hands?.pressed(
          touched(model, from, toward)?.part ?? null,
          event.shiftKey || event.ctrlKey || event.metaKey,
        );
      }
    };
    canvas.addEventListener('pointerup', up);
    canvas.addEventListener('pointercancel', up);
    canvas.addEventListener(
      'wheel',
      (event) => {
        event.preventDefault();
        eye.distance = Math.max(0.005, eye.distance * Math.exp(event.deltaY * 0.0012));
      },
      { passive: false },
    );
    canvas.addEventListener('keydown', (event) => {
      if (event.code === 'Space') isSpace = true;
      eye.key(event.code, true);
    });
    canvas.addEventListener('keyup', (event) => {
      if (event.code === 'Space') isSpace = false;
      eye.key(event.code, false);
    });
    canvas.addEventListener('blur', () => {
      isSpace = false;
      eye.letGo();
    });
  }

  /** How far a drag has come, as a matrix for the outline. */
  private wayOf(): Float32Array | null {
    const { middle, gizmo } = this;
    if (middle === null) return null;
    const [mx, my, mz] = middle;
    if (this.hold === 'move') {
      const out = IDENTITY.slice();
      out.set([gizmo.position[0]! - mx, gizmo.position[1]! - my, gizmo.position[2]! - mz], 12);
      return out;
    }
    const [x, y, z, w] = gizmo.rotation as unknown as [number, number, number, number];
    const s = this.hold === 'size' ? gizmo.scale : [1, 1, 1];
    const m = [
      1 - 2 * (y * y + z * z),
      2 * (x * y + z * w),
      2 * (x * z - y * w),
      0,
      2 * (x * y - z * w),
      1 - 2 * (x * x + z * z),
      2 * (y * z + x * w),
      0,
      2 * (x * z + y * w),
      2 * (y * z - x * w),
      1 - 2 * (x * x + y * y),
      0,
    ].map((one, i) => one * (s[Math.floor(i / 4)] as number));
    return Float32Array.from([
      ...m,
      mx - (m[0]! * mx + m[4]! * my + m[8]! * mz),
      my - (m[1]! * mx + m[5]! * my + m[9]! * mz),
      mz - (m[2]! * mx + m[6]! * my + m[10]! * mz),
      1,
    ]);
  }

  /** And as the step it is, or null where nothing came of it. */
  private toldOf(): Omit<Told, 'what'> | null {
    const { about: middle, gizmo } = this;
    if (middle === null) return null;
    if (this.hold === 'move') {
      const by = middle.map((at, i) => tidy(gizmo.position[i]! - at));
      return by.every((one) => one === 0) ? null : { do: 'move', by };
    }
    if (this.hold === 'size') {
      const by = [...gizmo.scale].slice(0, 3).map((one) => Math.max(0.001, tidy(one)));
      if (by.every((one) => one === 1)) return null;
      return by.every((one) => Math.abs(one - by[0]!) < 1e-3)
        ? { do: 'scale', times: by[0]!, about: middle.map(tidy) }
        : { do: 'scale', by, about: middle.map(tidy) };
    }
    const [x, y, z, w] = gizmo.rotation as unknown as [number, number, number, number];
    /* As the step has it: about x, then y, then z. */
    const ry = Math.asin(Math.max(-1, Math.min(1, 2 * (w * y - z * x))));
    const by = [
      Math.atan2(2 * (w * x + y * z), 1 - 2 * (x * x + y * y)),
      ry,
      Math.atan2(2 * (w * z + x * y), 1 - 2 * (y * y + z * z)),
    ].map((one) => Math.round((one * 18_000) / Math.PI) / 100 + 0);
    return by.every((one) => one === 0) ? null : { do: 'turn', by, about: middle.map(tidy) };
  }

  private readonly tick = (now: number): void => {
    if (this.gone) return;
    this.frame = requestAnimationFrame(this.tick);
    const dt = Math.min(0.05, (now - this.last) / 1000);
    this.last = now;
    const { view, renderer, camera, gizmo } = this;
    /* Behind another tab nobody sees it, and it draws nothing. */
    if (
      view === null ||
      renderer === null ||
      !this.element.isConnected ||
      this.element.offsetParent === null
    )
      return;
    this.eye.update(dt);
    this.eye.apply(camera);
    /* A ring for a finger is looked at from closer than anything in a scene. */
    camera.near = Math.max(0.0005, Math.min(0.3, this.eye.distance * 0.01));
    camera.far = Math.max(50, this.eye.distance * 40);
    if (this.playing && view.clip !== null) {
      const long = view.movements.find(({ name }) => name === view.clip)?.seconds ?? 0;
      view.time = long <= 0 ? 0 : (view.time + dt) % long;
      this.onTime(view.time);
    }
    this.tool?.tick(now);
    const isHeld = this.isHeld && this.about !== null;
    if (isHeld) {
      gizmo.mode = this.hold === 'move' ? 'translate' : this.hold === 'turn' ? 'rotate' : 'scale';
      gizmo.space = 'world';
      if (!gizmo.dragging) {
        gizmo.position.set(this.about as Triple);
        gizmo.rotation.set([0, 0, 0, 1]);
        gizmo.scale.set([1, 1, 1]);
      }
    }
    view.draw(camera, this.canvas.clientWidth / Math.max(1, this.canvas.clientHeight), () => {
      this.tool?.draw(renderer, camera);
      if (!isHeld) return;
      gizmo.size = gizmoScaleFor(camera, gizmo.position, renderer.cssHeight, 92);
      gizmo.build();
      for (let group = 0; group < GIZMO_GROUP_COUNT; group += 1) {
        const segments = gizmo.segments(group);
        if (segments.count > 0)
          renderer.drawLines(
            this.arms[group]!,
            segments,
            IDENTITY,
            camera,
            view.env,
            GIZMO_GROUP_COLORS[group]!,
            0,
            1,
            0.35,
            0.0026,
          );
      }
    });
  };

  dispose(): void {
    this.gone = true;
    cancelAnimationFrame(this.frame);
    this.view?.dispose();
    this.renderer?.dispose();
  }
}
