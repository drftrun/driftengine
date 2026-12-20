/**
 * A screen of the game while it is worked on: drawn by the engine over the scene, as a player gets it, with a line round the
 * part that is picked and the one under the pointer.
 *
 * The picture is the engine's and the lines are the page's, laid over it at the same places: what is seen here is what is
 * played, whatever size of device the view is shown as.
 */
import type { Interface } from '@driftengine/game/player';
import type { PartPlace } from '@driftengine/game';
import { h } from '../ui/dom.ts';

export interface ScreenStageCalls {
  /** A part was pressed on, or nothing was: the screen itself. */
  readonly pick: (at: PartPlace) => void;
}

interface Box {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
}

const samePlace = (a: PartPlace, b: PartPlace): boolean =>
  a.length === b.length && a.every((one, i) => one === b[i]);

export class ScreenStage {
  private readonly on = h('div', { class: 'screen-mark is-on', hidden: true });
  private readonly under = h('div', { class: 'screen-mark', hidden: true });
  readonly element = h('div', { class: 'screen-marks', hidden: true }, this.under, this.on);
  private id: string | null = null;
  private picked: PartPlace | null = null;
  private hovered: PartPlace | null = null;
  calls: ScreenStageCalls = { pick: () => undefined };

  constructor(private readonly face: () => Interface | null) {
    const { element } = this;
    element.addEventListener('pointermove', (event) => (this.hovered = this.at(event)));
    element.addEventListener('pointerleave', () => (this.hovered = null));
    element.addEventListener('pointerdown', (event) => {
      if (event.button !== 0) return;
      event.preventDefault();
      this.calls.pick(this.at(event) ?? []);
    });
  }

  /** The screen that is worked on, or null while none is. */
  get showing(): string | null {
    return this.id;
  }

  show(id: string | null, picked: PartPlace | null): void {
    this.id = id;
    this.picked = picked;
    this.element.hidden = id === null;
    if (id === null) this.hovered = null;
  }

  /** Once a frame, after the picture was drawn. */
  draw(): void {
    if (this.id === null) return;
    this.place(this.on, this.picked);
    const { hovered, picked } = this;
    const other = hovered !== null && (picked === null || !samePlace(hovered, picked));
    this.place(this.under, other ? hovered : null);
  }

  private place(line: HTMLElement, at: PartPlace | null): void {
    const box = at === null ? null : this.box(at);
    line.hidden = box === null;
    if (box === null) return;
    line.style.transform = `translate(${box.x.toFixed(1)}px, ${box.y.toFixed(1)}px)`;
    line.style.width = `${box.w.toFixed(1)}px`;
    line.style.height = `${box.h.toFixed(1)}px`;
  }

  private box(at: PartPlace): Box | null {
    const made = this.face()?.laid.find((one) => one.made.id === this.id)?.made;
    const part = made?.all.find((one) => one.own && samePlace(one.at, at));
    if (made === undefined || part === undefined || part.ui.hidden) return null;
    const { x, y, w, h: tall } = part.ui.rect;
    const { scale } = made;
    return { x: x * scale, y: y * scale, w: w * scale, h: tall * scale };
  }

  /** The smallest part under the pointer, where a part in another is over it. */
  private at(event: PointerEvent): PartPlace | null {
    const room = this.element.getBoundingClientRect();
    /* On a device that is shown smaller than it is, a pixel of the page is more than one of the screen's. */
    const x = ((event.clientX - room.left) / Math.max(1, room.width)) * this.element.clientWidth;
    const y = ((event.clientY - room.top) / Math.max(1, room.height)) * this.element.clientHeight;
    const made = this.face()?.laid.find((one) => one.made.id === this.id)?.made;
    let found: PartPlace | null = null;
    for (const part of made?.all ?? []) {
      if (!part.own || part.ui.hidden) continue;
      const { x: left, y: top, w, h: tall } = part.ui.rect;
      const { scale } = made as NonNullable<typeof made>;
      if (
        x >= left * scale &&
        y >= top * scale &&
        x < (left + w) * scale &&
        y < (top + tall) * scale
      )
        found = part.at;
    }
    return found;
  }
}
