/**
 * Buttons on a touch screen, and a stick that floats where a thumb lands: for a game played with several fingers at once,
 * as a pad's face buttons are.
 *
 * **Every finger counts.** Each holds the buttons under it, and a button is held while any finger holds it, so two thumbs
 * on one button release it only when both have left. A thumb between two buttons presses both, because each reaches past
 * its drawn radius (`reach`, a quarter more by default): that is how a pad's two buttons are pressed with one thumb, and
 * a screen has no ridge between them to feel for. A finger that slides presses what it reaches and lets go of what it
 * leaves. A combination is a button that presses others with it, for what a pad does with two fingers.
 *
 * **A tap is never lost.** `pressed` latches every button that went down, however briefly, until the simulation takes it
 * with `take()`; a tap shorter than a fixed step falls between two steps' reads of `held` and would otherwise be nothing.
 *
 * **The stick floats**: a thumb landing in its zone places it there, and how far it goes from there, against
 * `stickRadiusPx`, is the stick. One thumb steers; another landing in the zone while it does is not a second stick.
 *
 * Positions and radii are fractions of the input surface, read from its box as a touch starts, so a layout is the same on
 * every screen. Nothing here draws: `touched` says the screen has been touched, which is when a caller draws its buttons,
 * since a player with a pad or keys should not see them. What it gives up is a button of any shape but a circle; what would
 * make that wrong is a layout of long bars, which a rectangle would serve.
 */

import type { InputSource, TouchPoint } from './input.ts';

/** One round button: where it sits, how large it is, and what it presses with it. */
export interface TouchButtonSpec {
  /** Its centre, as fractions of the surface's width and height from the top left. */
  readonly x: number;
  readonly y: number;
  /** Its radius, as a fraction of the surface's shorter side. */
  readonly radius: number;
  /** Other buttons it presses with it, by index: a combination. */
  readonly presses?: readonly number[];
}

/** A layout of touch buttons, and the stick that floats where a thumb lands in its zone. */
export interface TouchButtonsOptions {
  readonly buttons: readonly TouchButtonSpec[];
  /** Where a thumb places the stick, as fractions of the surface. Absent, there is no stick. */
  readonly stickZone?: {
    readonly left: number;
    readonly top: number;
    readonly right: number;
    readonly bottom: number;
  };
  /** How far a thumb goes from where it landed to push the stick all the way, in pixels. */
  readonly stickRadiusPx?: number;
  /** The share of the stick's travel that counts as no push at all. */
  readonly stickDeadzone?: number;
  /** How far past its radius a button takes a touch, as a multiple of it: 1.25 lets a thumb between two press both. */
  readonly reach?: number;
}

/** Fingers followed at once: ten, and a touch past them presses nothing. */
const FINGERS = 10;
const NONE = -1;

/** Touch buttons over an input surface: see the header for how fingers, reach, presses and the stick behave. */
export class TouchButtons {
  /** The stick, each from -1 to 1, right and down positive as the screen's are. */
  moveX = 0;
  moveY = 0;
  /** Whether each button is held now, by any finger. */
  readonly held: Uint8Array;
  /** Whether each button went down since the last `take`, however briefly. */
  readonly pressed: Uint8Array;
  /** Whether the screen has been touched at all: when a caller begins to draw the buttons. */
  touched = false;
  onFirstTouch: (() => void) | null = null;

  private readonly specs: readonly TouchButtonSpec[];
  private readonly reach: number;
  private readonly stickRadiusPx: number;
  private readonly stickDeadzone: number;
  private readonly zone: TouchButtonsOptions['stickZone'] | null;
  private readonly surface: HTMLElement;
  /** How many fingers hold each button. */
  private readonly counts: Uint8Array;
  /** Each finger's id, and the buttons it holds as a mask. */
  private readonly ids = new Int32Array(FINGERS).fill(NONE);
  private readonly masks = new Uint32Array(FINGERS);
  private stickId = NONE;
  private stickX = 0;
  private stickY = 0;
  private readonly unsubscribe: () => void;

  constructor(input: InputSource, options: TouchButtonsOptions) {
    if (options.buttons.length > 32) {
      throw new Error(
        `TouchButtons: ${options.buttons.length} buttons, and a finger holds at most 32`,
      );
    }
    for (const [index, button] of options.buttons.entries()) {
      for (const other of button.presses ?? []) {
        if (!Number.isInteger(other) || other < 0 || other >= options.buttons.length) {
          throw new Error(`TouchButtons: button ${index} presses ${other}, which is not a button`);
        }
      }
    }
    this.specs = options.buttons;
    this.reach = options.reach ?? 1.25;
    this.stickRadiusPx = options.stickRadiusPx ?? 48;
    this.stickDeadzone = options.stickDeadzone ?? 0.12;
    this.zone = options.stickZone ?? null;
    this.surface = input.target;
    this.held = new Uint8Array(options.buttons.length);
    this.pressed = new Uint8Array(options.buttons.length);
    this.counts = new Uint8Array(options.buttons.length);
    this.unsubscribe = input.subscribe({
      onTouchStart: (touch) => this.onStart(touch),
      onTouchMove: (touch) => this.onMove(touch),
      onTouchEnd: (touch) => this.onEnd(touch),
    });
  }

  /** The presses a step has read are let go; call once a step, after reading `pressed`. */
  take(): void {
    this.pressed.fill(0);
  }

  /** Whether a button went down since this was last asked of it, and let that go: one press, answered once. */
  consumePress(index: number): boolean {
    const was = this.pressed[index] === 1;
    if (was) this.pressed[index] = 0;
    return was;
  }

  dispose(): void {
    this.unsubscribe();
  }

  private onStart(touch: TouchPoint): void {
    if (!this.touched) {
      this.touched = true;
      this.onFirstTouch?.();
    }
    const bounds = this.surface.getBoundingClientRect();
    const mask = this.under(touch.x, touch.y, bounds);
    if (mask === 0 && this.stickId === NONE && this.inZone(touch.x, touch.y, bounds)) {
      this.stickId = touch.id;
      this.stickX = touch.x;
      this.stickY = touch.y;
      return;
    }
    const slot = this.ids.indexOf(NONE);
    if (slot === NONE) return;
    this.ids[slot] = touch.id;
    this.hold(slot, mask);
  }

  private onMove(touch: TouchPoint): void {
    if (touch.id === this.stickId) {
      this.steer(touch.x - this.stickX, touch.y - this.stickY);
      return;
    }
    const slot = this.ids.indexOf(touch.id);
    if (slot === NONE) return;
    this.hold(slot, this.under(touch.x, touch.y, this.surface.getBoundingClientRect()));
  }

  private onEnd(touch: TouchPoint): void {
    if (touch.id === this.stickId) {
      this.stickId = NONE;
      this.moveX = 0;
      this.moveY = 0;
      return;
    }
    const slot = this.ids.indexOf(touch.id);
    if (slot === NONE) return;
    this.hold(slot, 0);
    this.ids[slot] = NONE;
  }

  /** The buttons a point reaches, as a mask, with what each combination presses. */
  private under(
    x: number,
    y: number,
    bounds: { left: number; top: number; width: number; height: number },
  ): number {
    const side = Math.min(bounds.width, bounds.height);
    let mask = 0;
    for (let i = 0; i < this.specs.length; i++) {
      const button = this.specs[i] as TouchButtonSpec;
      const dx = x - (bounds.left + button.x * bounds.width);
      const dy = y - (bounds.top + button.y * bounds.height);
      const reach = button.radius * side * this.reach;
      if (dx * dx + dy * dy > reach * reach) continue;
      mask |= 1 << i;
      for (const other of button.presses ?? []) mask |= 1 << other;
    }
    return mask >>> 0;
  }

  private inZone(
    x: number,
    y: number,
    bounds: { left: number; top: number; width: number; height: number },
  ): boolean {
    const zone = this.zone;
    if (zone === null || zone === undefined) return false;
    const u = (x - bounds.left) / Math.max(1, bounds.width);
    const v = (y - bounds.top) / Math.max(1, bounds.height);
    return u >= zone.left && u <= zone.right && v >= zone.top && v <= zone.bottom;
  }

  /** A finger's buttons become `mask`: what it newly reaches goes down and latches, what it left comes up. */
  private hold(slot: number, mask: number): void {
    const was = this.masks[slot] ?? 0;
    if (was === mask) return;
    for (let i = 0; i < this.specs.length; i++) {
      const bit = 1 << i;
      const before = (was & bit) !== 0;
      const after = (mask & bit) !== 0;
      if (before === after) continue;
      const count = (this.counts[i] ?? 0) + (after ? 1 : -1);
      this.counts[i] = count;
      if (after && count === 1) this.pressed[i] = 1;
      this.held[i] = count > 0 ? 1 : 0;
    }
    this.masks[slot] = mask;
  }

  private steer(dx: number, dy: number): void {
    const length = Math.hypot(dx, dy) / this.stickRadiusPx;
    if (length <= this.stickDeadzone) {
      this.moveX = 0;
      this.moveY = 0;
      return;
    }
    const scale = Math.min(1, length) / (length * this.stickRadiusPx);
    this.moveX = dx * scale;
    this.moveY = dy * scale;
  }
}
