/**
 * A pointer, the keys and a controller on one screen: what is under the first, what the others are on, and what a press says.
 *
 * Tab goes through what can be pressed in the order it is in the file, and an arrow goes to what stands that way on the screen, as `@driftengine/ui2d`
 * has both. To the left and right on a slider it moves the slider.
 */
import {
  resetUiInput,
  routeScrollWheel,
  routeUiDirection,
  routeUiKey,
  routeUiPointer,
  scrollBy,
  setUiFocus,
  uiFocusNext,
  uiFocusPrevious,
  uiHitTest,
} from '@driftengine/ui2d';
import type { UiDirection, UiNode } from '@driftengine/ui2d';
import { slid } from '../runtime/screens.ts';
import type { Made } from './made.ts';
import { knobOf } from './paint.ts';
import type { Part } from './parts.ts';

/** A part was pressed, or set to a value. */
export type Pressed = (made: Made, part: Part, value: number | null) => void;

/** Which way each arrow goes. */
const WAYS: Readonly<Record<string, UiDirection>> = {
  ArrowUp: 'up',
  ArrowDown: 'down',
  ArrowLeft: 'left',
  ArrowRight: 'right',
};
/** Past so many pixels of its own a finger is moving a list and not pressing what is in it. */
const DRAGS = 8;

export class Pointing {
  private listed: UiNode | null = null;
  private dragging = false;
  private from: readonly [number, number] = [0, 0];
  private last: readonly [number, number] = [0, 0];
  private sliding: Part | null = null;

  constructor(
    private readonly made: Made,
    private readonly pressed: Pressed,
  ) {}

  /** Whether something there answers to a pointer. */
  over(x: number, y: number): boolean {
    return (
      this.sliding !== null ||
      this.listed !== null ||
      uiHitTest(this.made.stage, x, y) !== null ||
      this.listAt(x, y) !== null
    );
  }

  private listAt(x: number, y: number): UiNode | null {
    for (let i = this.made.all.length - 1; i >= 0; i -= 1) {
      const { ui } = this.made.all[i] as Part;
      const r = ui.rect;
      if (ui.clip && !ui.hidden && x >= r.x && y >= r.y && x < r.x + r.w && y < r.y + r.h)
        return ui;
    }
    return null;
  }

  /** In pixels of the screen's own. */
  point(x: number, y: number, down: boolean): void {
    const { made } = this;
    const { input, stage } = made;
    const began = down && !input.wasDown;
    if (began) {
      this.from = this.last = [x, y];
      this.dragging = false;
      this.listed = this.listAt(x, y);
    }
    const done = routeUiPointer(input, stage, x, y, down);
    if (began) {
      const part = made.partOf(input.pressed);
      if (part?.set?.slider === true && part.holds) {
        this.sliding = part;
        this.listed = null;
      }
    }
    if (this.sliding !== null) {
      this.slide(this.sliding, x);
      if (!down) this.sliding = null;
      return;
    }
    if (down && this.listed !== null) {
      const row = this.listed.direction === 'row';
      if (!this.dragging && Math.abs(row ? x - this.from[0] : y - this.from[1]) > DRAGS) {
        this.dragging = true;
        if (input.pressed !== null) input.pressed.pressed = false;
        input.pressed = null;
      }
      if (this.dragging) scrollBy(this.listed, this.last[0] - x, this.last[1] - y);
      if (this.dragging) made.moved();
      this.last = [x, y];
    }
    if (!down) this.listed = null;
    if (done === null) return;
    const part = made.partOf(done);
    if (part !== null && part.holds && part.set?.slider !== true) this.pressed(made, part, null);
  }

  private slide(part: Part, x: number): void {
    const { rect } = part.ui;
    const knob = knobOf(rect.h);
    const along = Math.max(0, Math.min(1, (x - rect.x - knob / 2) / Math.max(1, rect.w - knob)));
    const { set } = part;
    if (set === null) return;
    const value = slid(part.node, set.from + (set.to - set.from) * along);
    if (value !== this.said) this.pressed(this.made, part, value);
    this.said = value;
  }

  /** The value last asked for, so that a pointer held still asks once. */
  private said: number | null = null;

  wheel(x: number, y: number, dx: number, dy: number): boolean {
    const moved = routeScrollWheel(this.made.stage, x, y, dx, dy) !== null;
    if (moved) this.made.moved();
    return moved;
  }

  /** A key by its code. Answers whether it was for this screen. */
  key(code: string, shift: boolean, value: (part: Part) => number): boolean {
    const { made } = this;
    const { input, stage } = made;
    const part = made.partOf(input.focused);
    if (code === 'ArrowLeft' || code === 'ArrowRight') {
      if (part?.set?.slider === true && part.holds) {
        const step = Number(part.node['step'] ?? 0.05) || (part.set.to - part.set.from) / 20;
        const way = code === 'ArrowRight' ? 1 : -1;
        this.pressed(
          made,
          part,
          slid(
            part.node,
            value(part) + Math.abs(step) * way * Math.sign(part.set.to - part.set.from || 1),
          ),
        );
        return true;
      }
    }
    const way = WAYS[code];
    if (way !== undefined) {
      routeUiDirection(input, stage, way);
      this.reveal();
      return true;
    }
    if (code === 'Tab') {
      setUiFocus(
        input,
        shift ? uiFocusPrevious(stage, input.focused) : uiFocusNext(stage, input.focused),
      );
      this.reveal();
      return true;
    }
    if (code !== 'Enter' && code !== 'Space' && code !== 'NumpadEnter') return false;
    if (input.focused === null) {
      setUiFocus(input, uiFocusNext(stage, null));
      return input.focused !== null;
    }
    const done = made.partOf(routeUiKey(input, stage, 'Enter'));
    if (done !== null && done.holds && done.set?.slider !== true) this.pressed(made, done, null);
    return true;
  }

  /** Bring what the keys are on into what is seen of the list it is in. */
  private reveal(): void {
    const { focused } = this.made.input;
    if (focused === null) return;
    for (let up = focused.parent; up !== null; up = up.parent) {
      if (!up.clip) continue;
      const [a, b] = [focused.rect, up.rect];
      const dy = a.y < b.y ? a.y - b.y - 6 : Math.max(0, a.y + a.h - b.y - b.h + 6);
      const dx = a.x < b.x ? a.x - b.x - 6 : Math.max(0, a.x + a.w - b.x - b.w + 6);
      if (scrollBy(up, dx, dy)) this.made.moved();
    }
  }

  leave(): void {
    resetUiInput(this.made.input);
    this.listed = this.sliding = null;
    this.said = null;
  }
}
