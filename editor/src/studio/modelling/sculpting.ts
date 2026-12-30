/**
 * A brush in a hand: what is under it changes as it goes, and every stroke can be taken back until all of it is kept as one step.
 *
 * The strokes are kept as they were drawn, so a sculpt is a recipe as everything else here is. What it gives up is the pictures on the part while it is worked on: it is shown in its colours alone, and has them again after.
 */
import { BRUSHES, StrokeHand } from '@driftengine/cli/model';
import type { Brush, Model, Stroke, Told, Triple } from '@driftengine/cli/model';
import type { RendererApi } from '@driftengine/core';
import { row, sliderField, toggleField } from '../ui/controls.ts';
import { fill, h } from '../ui/dom.ts';
import { HandTool, boundsOf } from './handTool.ts';
import type { HandDone } from './handTool.ts';
import type { ModelStage, Sight } from './stage.ts';

const LABELS: Readonly<Record<Brush, string>> = {
  build: 'Build',
  carve: 'Carve',
  smooth: 'Smooth',
  grab: 'Grab',
  inflate: 'Inflate',
  flatten: 'Flatten',
  crease: 'Crease',
  pinch: 'Pinch',
};
const ROUND = 48;
/** As fine as a hand is: a stroke is kept to so much of the size of what it is on, and drawn from what is kept. */
const FINE = 1e-5;

export class Sculpting extends HandTool {
  readonly element = h('div', { class: 'model-form model-hand' });
  readonly middle = null;
  private brush: Brush = 'build';
  private wide = 0.16;
  private strength = 0.5;
  private isMirrored = true;
  private isFiner = true;
  /** The longest edge under the brush, as a share of its radius. */
  private detail = 0.12;
  private readonly strokes: Stroke[] = [];
  private hand: StrokeHand | null = null;
  private now: {
    readonly how: Omit<Stroke, 'at' | 'pressed'>;
    readonly at: number[];
    readonly pressed: number[];
    readonly isPen: boolean;
  } | null = null;
  /** Where a grab was taken hold of, and the plane it is drawn in. */
  private held: { readonly at: Triple; readonly way: Triple } | null = null;
  private last: {
    readonly sight: Sight;
    readonly event: PointerEvent;
    readonly isDown: boolean;
  } | null = null;
  private readonly ring = this.pen(ROUND * 2, [1, 0.55, 0.12], 1.6);
  private readonly mid: number;
  private isShift = false;

  constructor(
    stage: ModelStage,
    model: Model,
    part: number,
    name: string,
    hands: HandDone,
    renderer: RendererApi,
  ) {
    super(stage, model, part, name, hands, renderer);
    const { low, high } = boundsOf(this.clay);
    /* The plane down its middle: the model's own where it is about that, and else the part's. */
    const middle = (low[0] + high[0]) / 2;
    this.mid = Math.abs(middle) < this.size * 0.05 ? 0 : middle;
    this.show();
  }

  private get radius(): number {
    return this.wide * this.size;
  }

  protected told(): Told | null {
    return this.strokes.length === 0
      ? null
      : ({ do: 'sculpt', what: this.name, strokes: this.strokes } as unknown as Told);
  }

  // ------------------------------------------------------------------ the panel

  private show(): void {
    fill(
      this.element,
      this.top('Sculpt'),
      h(
        'div',
        { class: 'hand-brushes', role: 'radiogroup', attrs: { 'aria-label': 'Brush' } },
        (Object.keys(BRUSHES) as Brush[]).map((name, i) =>
          h(
            'button',
            {
              title: `${BRUSHES[name]} (${i + 1})`,
              role: 'radio',
              attrs: { type: 'button', 'aria-checked': String(name === this.brush) },
              on: { click: () => this.take(name) },
            },
            LABELS[name],
          ),
        ),
      ),
      h(
        'p',
        { class: 'model-about' },
        `${BRUSHES[this.brush]}. Hold Shift to smooth, Ctrl to carve.`,
      ),
      row(
        { label: 'Size', help: '[ and ] make it smaller and larger' },
        sliderField(
          this.wide,
          { min: 0.01, max: 0.8, step: 0.005, label: 'Size' },
          (value) => (this.wide = value),
        ),
        true,
      ),
      row(
        { label: 'Strength', help: 'How much one touch does. A pen adds how hard it is pressed' },
        sliderField(
          this.strength,
          { min: 0.02, max: 1, step: 0.01, label: 'Strength' },
          (value) => (this.strength = value),
        ),
        true,
      ),
      row(
        { label: 'Mirror', help: 'What is done on one side is done on the other (M)' },
        toggleField(this.isMirrored, 'Mirror', (value) => (this.isMirrored = value)),
      ),
      row(
        {
          label: 'Add detail',
          help: 'The mesh is split under the brush until it can hold what the brush draws',
        },
        toggleField(this.isFiner, 'Add detail', (value) => {
          this.isFiner = value;
          this.show();
        }),
      ),
      this.isFiner
        ? row(
            { label: 'Fineness', help: 'How small what it makes may be, beside the brush' },
            sliderField(
              1 - this.detail / 0.4,
              { min: 0.1, max: 0.92, step: 0.01, label: 'Fineness' },
              (value) => (this.detail = (1 - value) * 0.4),
            ),
            true,
          )
        : null,
      this.foot(this.strokes.length, 'stroke', 'strokes'),
    );
  }
  private take(brush: Brush): void {
    this.brush = brush;
    this.show();
  }
  protected back(): void {
    if (this.hand !== null || !this.clay.undo()) return;
    this.strokes.pop();
    this.show();
  }

  key(event: KeyboardEvent): boolean {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'z') {
      this.back();
      return true;
    }
    if (event.ctrlKey || event.metaKey) return false;
    const which = Number(event.key);
    const name = (Object.keys(BRUSHES) as Brush[])[which - 1];
    if (which >= 1 && name !== undefined) this.take(name);
    else if (event.key === '[' || event.key === ']') {
      this.wide = Math.max(0.01, Math.min(0.8, this.wide * (event.key === '[' ? 0.85 : 1.18)));
      this.show();
    } else if (event.key.toLowerCase() === 'm') {
      this.isMirrored = !this.isMirrored;
      this.show();
    } else return false;
    return true;
  }

  // ------------------------------------------------------------------ the hand

  private tidy([x, y, z]: Triple): Triple {
    const by = this.size * FINE;
    return [Math.round(x / by) * by, Math.round(y / by) * by, Math.round(z / by) * by];
  }

  down(sight: Sight, event: PointerEvent): boolean {
    const met = this.clay.met(sight.from, sight.toward);
    /* Beside it the picture is turned, as without a brush. */
    if (met === null) return false;
    const at = this.tidy(met.at);
    const isOther = event.ctrlKey || event.metaKey || event.altKey;
    const brush: Brush = event.shiftKey
      ? 'smooth'
      : isOther && this.brush === 'build'
        ? 'carve'
        : isOther && this.brush === 'carve'
          ? 'build'
          : this.brush;
    const { radius } = this;
    const how = {
      brush,
      radius,
      strength: brush === 'grab' ? 1 : this.strength,
      ...(this.isMirrored ? { mirror: this.mid } : {}),
      ...(this.isFiner && brush !== 'smooth' && brush !== 'flatten'
        ? { finer: Math.max(radius * 0.025, radius * this.detail) }
        : {}),
    };
    const isPen = event.pointerType === 'pen';
    const hard = isPen ? pressedBy(event) : 1;
    this.clay.begin();
    this.hand = new StrokeHand(this.clay, how, at, hard);
    this.now = { how, at: [...at], pressed: [hard], isPen };
    this.held = { at, way: unit(sight.toward) };
    this.isDown = true;
    return true;
  }

  move(sight: Sight, event: PointerEvent, isDown: boolean): void {
    this.isShift = event.shiftKey;
    this.last = {
      sight: { from: sight.from.slice(), toward: sight.toward.slice() },
      event,
      isDown,
    };
  }

  /** Once a frame and not for every report of a pointer, of which there can be a thousand a second: what lies between two is drawn by the stroke itself. */
  protected frame(): void {
    const { last, now, hand, held } = this;
    if (last === null) return;
    this.last = null;
    const { sight, event } = last;
    if (now !== null && hand !== null && held !== null && last.isDown) {
      let to: Triple | null = null;
      if (now.how.brush === 'grab') {
        /* In the plane that faces the eye where it was taken hold of. */
        const { at, way } = held;
        const along = sight.toward.reduce((sum, x, c) => sum + x * way[c]!, 0);
        const far =
          at.reduce((sum, x, c) => sum + (x - sight.from[c]!) * way[c]!, 0) / (along || 1);
        to = [0, 1, 2].map((c) => sight.from[c]! + sight.toward[c]! * far) as unknown as Triple;
      } else to = this.clay.met(sight.from, sight.toward)?.at ?? null;
      if (to === null) return;
      const at = this.tidy(to);
      const hard = now.isPen ? pressedBy(event) : 1;
      hand.to(at, hard);
      now.at.push(...at);
      now.pressed.push(hard);
      this.circle(at, now.how.brush === 'grab' ? null : this.clay.nearest(...at));
      return;
    }
    const met = this.clay.met(sight.from, sight.toward);
    if (met === null) this.ring.set([]);
    else this.circle(met.at, this.clay.nearest(...met.at));
  }

  /** Where the brush is and how large, lying on what is under it. */
  private circle(at: Triple, on: number | null): void {
    const { clay, radius } = this;
    const n: Triple =
      on === null || on < 0
        ? (this.held?.way ?? [0, 0, 1])
        : [clay.facing[on * 3]!, clay.facing[on * 3 + 1]!, clay.facing[on * 3 + 2]!];
    const [a, b] = across(n);
    const lines: number[] = [];
    const place = (t: number): Triple =>
      [0, 1, 2].map(
        (c) =>
          at[c]! + (a[c]! * Math.cos(t) + b[c]! * Math.sin(t)) * radius + n[c]! * radius * 0.03,
      ) as unknown as Triple;
    for (let i = 0; i < ROUND; i += 1)
      lines.push(...place((i / ROUND) * Math.PI * 2), ...place(((i + 1) / ROUND) * Math.PI * 2));
    this.ring.set(lines);
  }

  up(): void {
    const { now } = this;
    this.frame();
    this.isDown = false;
    this.hand = this.now = this.held = null;
    if (now === null || !this.clay.end()) return;
    const isEven = now.pressed.every((one) => one === 1);
    this.strokes.push({
      ...now.how,
      at: now.at,
      ...(isEven ? {} : { pressed: now.pressed }),
    });
    this.show();
  }
  dragged(): void {}
}

/** To a hundredth, as it is kept. */
const pressedBy = (event: PointerEvent): number =>
  Math.round(Math.max(0.05, event.pressure) * 100) / 100;
const unit = (v: ArrayLike<number>): Triple => {
  const l = Math.hypot(v[0]!, v[1]!, v[2]!) || 1;
  return [v[0]! / l, v[1]! / l, v[2]! / l];
};
/** Two ways square to one and to each other. */
function across(n: Triple): readonly [Triple, Triple] {
  const by: Triple = Math.abs(n[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
  const a = unit([
    n[1] * by[2] - n[2] * by[1],
    n[2] * by[0] - n[0] * by[2],
    n[0] * by[1] - n[1] * by[0],
  ]);
  return [a, [n[1] * a[2] - n[2] * a[1], n[2] * a[0] - n[0] * a[2], n[0] * a[1] - n[1] * a[0]]];
}
