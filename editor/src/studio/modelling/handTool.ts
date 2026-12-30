/** What sculpting and editing have in common: one part of a model, taken out of the picture and put back in as a mesh a hand can work on, until it is kept or left as it was. */
import { Clay, ClayDrawn, leaving, onlyUsed, withMeshes } from '@driftengine/cli/model';
import type { Model, Told, Triple } from '@driftengine/cli/model';
import { createLineSegments } from '@driftengine/core';
import type { Camera, LineHandle, LineSegments, RendererApi } from '@driftengine/core';
import type { MeshData } from '@driftengine/drft';
import { h } from '../ui/dom.ts';
import { icon } from '../ui/icons.ts';
import type { ModelStage, Sight, StageTool } from './stage.ts';

export interface HandDone {
  /** Kept: the step it is, and the model it left. */
  readonly keep: (told: Told, model: Model) => void;
  readonly leave: () => void;
}
const IDENTITY = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);

/** Lines of one colour over the picture. */
export class Pen {
  private readonly data: LineSegments;
  private handle: LineHandle | null = null;
  constructor(
    private readonly capacity: number,
    private readonly colour: [number, number, number],
    private readonly wide: number,
    private readonly opacity = 1,
    /** Whether what is before it hides it: drawn within the picture, and else over it. */
    readonly isWithin = false,
  ) {
    this.data = createLineSegments(capacity);
  }
  /** Six numbers a line. */
  set(lines: ArrayLike<number>): void {
    const count = Math.min(this.capacity, Math.floor(lines.length / 6));
    for (let i = 0; i < count; i += 1)
      for (let c = 0; c < 3; c += 1) {
        this.data.from[i * 3 + c] = lines[i * 6 + c] as number;
        this.data.to[i * 3 + c] = lines[i * 6 + 3 + c] as number;
      }
    this.data.count = count;
  }
  draw(
    renderer: RendererApi,
    camera: Camera,
    env: Parameters<RendererApi['drawLines']>[4],
    at: Float32Array = IDENTITY,
  ): void {
    if (this.data.count === 0) return;
    this.handle ??= renderer.createLines(this.capacity, 'by hand');
    renderer.drawLines(
      this.handle,
      this.data,
      at,
      camera,
      env,
      this.colour,
      0,
      this.opacity,
      0,
      0.0009 * this.wide,
    );
  }
  dispose(renderer: RendererApi | null): void {
    if (this.handle !== null) renderer?.disposeLines(this.handle);
    this.handle = null;
  }
}

export abstract class HandTool implements StageTool {
  abstract readonly element: HTMLElement;
  readonly clay: Clay;
  /** How large the part is, from its middle to its farthest corner. */
  readonly size: number;
  protected readonly pens: Pen[] = [];
  protected isDown = false;
  protected renderer: RendererApi | null = null;
  private readonly drawn: ClayDrawn;
  private gone = false;

  constructor(
    protected readonly stage: ModelStage,
    protected readonly model: Model,
    protected readonly part: number,
    protected readonly name: string,
    protected readonly hands: HandDone,
    renderer: RendererApi,
  ) {
    this.renderer = renderer;
    this.clay = new Clay(model.meshes[part] as MeshData);
    const { low, high } = boundsOf(this.clay);
    this.size = Math.max(1e-6, Math.hypot(...low.map((x, c) => high[c]! - x)) / 2);
    this.drawn = new ClayDrawn(renderer, this.clay);
  }

  /** Put it in place of the part it came from. */
  async begin(): Promise<void> {
    const { stage } = this;
    stage.choose([], null);
    await stage.show(
      this.model.meshes.length === 1
        ? { ...this.model, meshes: [] }
        : leaving(this.model, [this.part]),
      'look',
      false,
    );
    if (this.gone || stage.view === null) return;
    stage.view.clay = this.drawn;
    const { view } = stage;
    view.within = (camera, nearer) => {
      if (this.renderer !== null) this.within(this.renderer, nearer);
      if (this.renderer !== null)
        for (const pen of this.pens)
          if (pen.isWithin) pen.draw(this.renderer, camera, view.env, nearer);
    };
    stage.tool = this;
  }

  protected abstract told(): Told | null;
  /** Take the last of it back. */
  protected abstract back(): void;

  /** The head of its side: what it is, and which part it is on. */
  protected top(title: string): HTMLElement {
    return h(
      'div',
      { class: 'hand-top' },
      h('h3', null, title),
      h('p', { title: this.name }, this.name),
    );
  }
  /** One of a few, side by side. */
  protected choice<T extends string>(
    label: string,
    all: readonly { readonly id: T; readonly label: string; readonly title: string }[],
    now: T,
    set: (id: T) => void,
  ): HTMLElement {
    return h(
      'div',
      { class: 'segments', role: 'tablist', attrs: { 'aria-label': label } },
      all.map((one) =>
        h(
          'button',
          {
            role: 'tab',
            title: one.title,
            attrs: { type: 'button', 'aria-selected': String(one.id === now) },
            on: { click: () => set(one.id) },
          },
          one.label,
        ),
      ),
    );
  }
  /** Its foot: how things stand with the way back beside it, and the two ways out. */
  protected foot(many: number, one: string, more: string): HTMLElement {
    const { clay } = this;
    return h(
      'div',
      { class: 'hand-end' },
      h(
        'div',
        { class: 'hand-state', role: 'status' },
        h(
          'span',
          null,
          `${(clay.triangles - clay.gone.size).toLocaleString('en')} triangles, ${many === 0 ? `no ${more}` : `${many} ${many === 1 ? one : more}`}`,
        ),
        h(
          'button',
          {
            class: 'tool',
            title: 'Undo (Ctrl+Z)',
            disabled: many === 0,
            attrs: { type: 'button', 'aria-label': `Undo the last ${one}` },
            on: { click: () => this.back() },
          },
          icon('undo', 15),
        ),
      ),
      h(
        'div',
        { class: 'hand-foot' },
        h(
          'button',
          {
            class: 'button',
            title: 'Leave it as it was (Esc)',
            attrs: { type: 'button' },
            on: { click: () => this.leave() },
          },
          'Cancel',
        ),
        h(
          'button',
          {
            class: 'button is-main',
            disabled: many === 0,
            attrs: { type: 'button' },
            on: { click: () => this.keep() },
          },
          icon('done', 14),
          'Done',
        ),
      ),
    );
  }
  /** What was done as one step, and the part as it is now. */
  keep(): void {
    const told = this.told();
    if (told === null) return this.leave();
    const mesh = this.clay.mesh();
    this.dispose();
    this.hands.keep(
      told,
      withMeshes(this.model, new Map([[this.part, onlyUsed(mesh, mesh.indices)]]), false),
    );
  }
  leave(): void {
    this.dispose();
    this.hands.leave();
  }
  dispose(): void {
    if (this.gone) return;
    this.gone = true;
    if (this.stage.view?.clay === this.drawn) {
      this.stage.view.clay = null;
      this.stage.view.within = null;
    }
    if (this.stage.tool === this) this.stage.tool = null;
    this.drawn.dispose();
    for (const pen of this.pens) pen.dispose(this.renderer);
  }

  protected pen(...how: ConstructorParameters<typeof Pen>): Pen {
    const pen = new Pen(...how);
    this.pens.push(pen);
    return pen;
  }

  /** What of its own is drawn within the picture, a hair nearer than what it lies on. */
  protected within(_renderer: RendererApi, _nearer: Float32Array): void {}

  tick(now: number): void {
    this.frame();
    this.drawn.follow(now, !this.isDown);
  }
  /** What is to be done once a frame, with the last place the pointer was at. */
  protected abstract frame(): void;
  draw(renderer: RendererApi, camera: Camera): void {
    const env = this.stage.view?.env;
    if (env !== undefined)
      for (const pen of this.pens) if (!pen.isWithin) pen.draw(renderer, camera, env);
  }

  abstract readonly middle: Triple | null;
  abstract down(sight: Sight, event: PointerEvent): boolean;
  abstract move(sight: Sight, event: PointerEvent, isDown: boolean): void;
  abstract up(): void;
  abstract dragged(told: Omit<Told, 'what'> | null, isDone: boolean): void;
  /** Whether a key was its own. */
  abstract key(event: KeyboardEvent): boolean;
}

export function boundsOf(clay: Clay): { readonly low: Triple; readonly high: Triple } {
  const [low, high] = [
    [Infinity, Infinity, Infinity],
    [-Infinity, -Infinity, -Infinity],
  ];
  for (let p = 0; p < clay.count; p += 1)
    for (let c = 0; c < 3; c += 1) {
      low[c] = Math.min(low[c]!, clay.at[p * 3 + c]!);
      high[c] = Math.max(high[c]!, clay.at[p * 3 + c]!);
    }
  return { low: low as unknown as Triple, high: high as unknown as Triple };
}
