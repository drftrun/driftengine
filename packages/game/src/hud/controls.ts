/**
 * The keys, the mouse, the pads and the touch buttons of a page, as the frames the simulation reads.
 *
 * Devices are read when a frame is drawn and a press is kept until a step has had it, so a tap shorter than a step is
 * not lost and one that falls between two steps of one frame is heard once.
 */
import { InputSource } from '@driftengine/core';
import type { GamepadButton, MouseButton } from '@driftengine/core';
import type { InputAction } from '../project/types.ts';
import { NO_INPUT } from '../runtime/input.ts';
import type { InputFrame } from '../runtime/input.ts';

const MOUSE: Readonly<Record<string, MouseButton>> = {
  Mouse0: 'left',
  Mouse1: 'middle',
  Mouse2: 'right',
};
const LOOK = 0.0024;

/** What the touch buttons and sticks say, filled by `touchPad.ts`. */
export interface TouchState {
  readonly sticks: Record<string, [number, number]>;
  readonly held: Set<string>;
  look: [number, number];
}

export class Controls {
  readonly source: InputSource;
  readonly touch: TouchState = { sticks: {}, held: new Set(), look: [0, 0] };
  private readonly was = new Set<string>();
  private readonly pressed = new Set<string>();
  private readonly said: string[] = [];
  private readonly clicked: string[] = [];
  private readonly claimed = new Set<number>();
  private look: [number, number] = [0, 0];
  /** Whether turning the view needs the pointer held: true while the page has not been given it. */
  locks = false;
  /** Not listening: another game on the page has the keys. */
  deaf = false;

  constructor(
    target: HTMLElement,
    private readonly actions: Readonly<Record<string, InputAction>>,
  ) {
    const keys = new Set<string>([
      'Space',
      'ArrowUp',
      'ArrowDown',
      'ArrowLeft',
      'ArrowRight',
      'Tab',
    ]);
    for (const one of Object.values(actions)) if (one.pad !== undefined) this.claimed.add(one.pad);
    for (const one of Object.values(actions))
      for (const list of [one.keys, one.up, one.down, one.left, one.right])
        for (const key of list ?? []) keys.add(key);
    this.source = new InputSource(target, keys);
  }

  say(message: string): void {
    this.said.push(message);
  }

  click(thing: string): void {
    this.clicked.push(thing);
  }

  /** Stand in for a press that no device made, such as a button on the screen that means `jump`. */
  press(action: string): void {
    this.pressed.add(action);
  }

  /** Whether an input is down, as it was when the devices were last read. */
  holds(action: string): boolean {
    return this.was.has(action);
  }

  private anyKey(keys: readonly string[] | undefined): boolean {
    for (const key of keys ?? []) {
      const button = MOUSE[key];
      if (button === undefined ? this.source.isDown(key) : this.source.mouseDown(button))
        return true;
    }
    return false;
  }

  /** An input with a pad of its own hears that one, and every other input hears the rest. */
  private anyButton(buttons: readonly string[] | undefined, own: number | undefined): boolean {
    for (const [i, pad] of this.source.pads.entries()) {
      if (own === undefined ? this.claimed.has(i) : own !== i) continue;
      for (const button of buttons ?? []) if (pad.down(button as GamepadButton)) return true;
    }
    return false;
  }

  /** Read the devices. Once a drawn frame. */
  poll(looks: boolean): void {
    this.source.poll();
    if (this.deaf) {
      this.source.consumeMouseDelta({ dx: 0, dy: 0 });
      this.was.clear();
      this.pressed.clear();
      return;
    }
    const delta = { dx: 0, dy: 0 };
    this.source.consumeMouseDelta(delta);
    if (looks && (this.source.hasPointerLock || (!this.locks && this.source.mouseDown('right')))) {
      this.look[0] += delta.dx * LOOK;
      this.look[1] -= delta.dy * LOOK;
    }
    this.look[0] += this.touch.look[0];
    this.look[1] += this.touch.look[1];
    this.touch.look = [0, 0];
    for (const [name, action] of Object.entries(this.actions)) {
      if (action.kind !== 'button') continue;
      const down =
        this.anyKey(action.keys) ||
        this.anyButton(action.buttons, action.pad) ||
        this.touch.held.has(name);
      if (down && !this.was.has(name)) this.pressed.add(name);
      if (down) this.was.add(name);
      else this.was.delete(name);
    }
  }

  /** The frame for the next step. What was pressed, said and clicked is given once. */
  /**
   * Rumble the pads that are there, for as long as it says: the deep motor and the fine one. A phone with no pad
   * vibrates instead, where it can, which is all a phone's motor does.
   */
  rumble(seconds: number, strong: number, weak: number): void {
    let any = false;
    for (let i = 0; i < 4; i += 1)
      any = (this.source.pad(i)?.rumble(seconds * 1000, strong, weak) ?? false) || any;
    // platform: browser default — a phone's own motor, where the page may use it and no pad answered
    if (!any && typeof navigator.vibrate === 'function')
      navigator.vibrate(Math.round(seconds * 1000));
  }

  take(): InputFrame {
    if (this.deaf) return NO_INPUT;
    const sticks: Record<string, readonly [number, number]> = {};
    for (const [name, action] of Object.entries(this.actions)) {
      if (action.kind !== 'stick') continue;
      let x = (this.anyKey(action.right) ? 1 : 0) - (this.anyKey(action.left) ? 1 : 0);
      let y = (this.anyKey(action.up) ? 1 : 0) - (this.anyKey(action.down) ? 1 : 0);
      const touch = this.touch.sticks[name];
      if (touch !== undefined && (touch[0] !== 0 || touch[1] !== 0)) [x, y] = touch;
      const pad = this.source.pad(action.pad ?? 0);
      if (pad !== null && x === 0 && y === 0) {
        const right = action.stick === 'right';
        x = pad.axis(right ? 'rightX' : 'leftX');
        y = -pad.axis(right ? 'rightY' : 'leftY');
        if (x * x + y * y < 0.03) [x, y] = [0, 0];
      }
      const length = Math.sqrt(x * x + y * y);
      sticks[name] = length > 1 ? [x / length, y / length] : [x, y];
    }
    const frame: InputFrame = {
      sticks,
      held: new Set(this.was),
      pressed: new Set(this.pressed),
      look: this.look,
      clicked: this.clicked.splice(0),
      said: this.said.splice(0),
    };
    this.pressed.clear();
    this.look = [0, 0];
    return frame;
  }

  dispose(): void {
    this.source.dispose();
  }
}
