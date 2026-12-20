/**
 * The page's pointer, its keys and its pads, for screens the engine draws.
 *
 * A canvas has no buttons a page knows of, so a press on one would be the game's as well: somebody who buys a potion would
 * fire at the shop. Everything is heard here first, before the canvas and before the game's own input, and what belongs to a
 * screen goes no further. Where a screen stands in the world it is pressed along a line from the eye: through the pointer,
 * or through the middle of the picture where the pointer is held or a controller is in hand, with the mouse or with `use`.
 */
import type { GamepadButton } from '@driftengine/core';
import type { Interface } from './layer.ts';
import type { Play } from '../runtime/play.ts';
import type { GameView } from '../view/gameView.ts';
import type { Controls } from '../hud/controls.ts';

/** The keys a screen that holds the game has for its own. The rest are still heard by rules, such as the one that closes it. */
const MENU = new Set([
  'ArrowUp',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
  'Tab',
  'Enter',
  'NumpadEnter',
  'Space',
]);
/** A controller's way of saying them. */
const PADS: readonly (readonly [GamepadButton, string])[] = [
  ['dpadUp', 'ArrowUp'],
  ['dpadDown', 'ArrowDown'],
  ['dpadLeft', 'ArrowLeft'],
  ['dpadRight', 'ArrowRight'],
  ['faceDown', 'Enter'],
  ['faceRight', 'Escape'],
];
/** Held down, a direction goes on after a moment, and then so many times a second. */
const AGAIN = 0.4;
const EVERY = 0.11;
/** As far as a line from the eye is followed, in metres. */
const FAR = 400;

export interface HandsAbout {
  readonly face: Interface;
  readonly canvas: HTMLCanvasElement;
  readonly controls: Controls;
  readonly view: GameView;
  /** Whether the game is played now, and not under one of the page's own screens. */
  readonly running: () => boolean;
  /** Whether something of the page's own over the canvas is under a press: one of its buttons, its stick. */
  readonly overPage: (event: Event) => boolean;
}

export class ScreenHands {
  private readonly drops: (() => void)[] = [];
  private x = -1;
  private y = -1;
  private down = false;
  /** The press that is down began on a screen, and stays with it until it ends. */
  private taken = false;
  private touch = false;
  private play: Play | null = null;
  private readonly held = new Map<string, number>();
  private readonly origin = new Float32Array(3);
  private readonly direction = new Float32Array(3);
  private readonly to = new Float32Array(3);
  private readonly ray = { origin: this.origin, direction: this.direction, until: 0 };
  private cursor = false;

  constructor(private readonly about: HandsAbout) {
    const { canvas } = about;
    const room = canvas.parentElement ?? canvas;
    const on = (
      target: EventTarget,
      names: readonly string[],
      act: (event: never) => void,
      options: AddEventListenerOptions = { capture: true },
    ): void => {
      for (const name of names) {
        target.addEventListener(name, act as EventListener, options);
        this.drops.push(() => target.removeEventListener(name, act as EventListener, options));
      }
    };
    on(room, ['pointermove', 'pointerdown'], (event: PointerEvent) => this.pointer(event));
    // platform: browser default — a press that leaves the canvas still ends
    on(window, ['pointerup', 'pointercancel'], (event: PointerEvent) => this.pointer(event));
    /* What a browser says again in older words, for a press that was a screen's: the game's own input hears those. */
    on(room, ['mousedown', 'touchstart'], (event: Event) => {
      if (this.taken) event.stopPropagation();
    });
    on(
      room,
      ['wheel'],
      (event: WheelEvent) => {
        const face = this.face();
        if (face === null) return;
        this.place(event);
        const by = event.deltaMode === 1 ? 32 : 1;
        if (!face.wheel(this.x, this.y, event.deltaX * by, event.deltaY * by)) return;
        event.preventDefault();
        event.stopPropagation();
      },
      { capture: true, passive: false },
    );
    // platform: browser default — keys are heard on the page, before the game's own input hears them there
    on(window, ['keydown'], (event: KeyboardEvent) => {
      const face = this.face();
      if (face === null || face.menu === null || typing(event)) return;
      if (event.code === 'Escape') face.back();
      else if (!MENU.has(event.code) || !face.key(event.code, event.shiftKey)) return;
      event.preventDefault();
      event.stopPropagation();
    });
  }

  private face(): Interface | null {
    return this.about.running() ? this.about.face : null;
  }

  private place(event: MouseEvent): void {
    const { canvas, view } = this.about;
    const box = canvas.getBoundingClientRect();
    /* A canvas that is shown scaled, as on a device in an editor, is laid out at its own size. */
    this.x = ((event.clientX - box.left) / Math.max(1, box.width)) * view.renderer.cssWidth;
    this.y = ((event.clientY - box.top) / Math.max(1, box.height)) * view.renderer.cssHeight;
  }

  private pointer(event: PointerEvent): void {
    const face = this.face();
    if (face === null || !event.isPrimary) return;
    const began = event.type === 'pointerdown';
    const ended = event.type === 'pointerup' || event.type === 'pointercancel';
    if (began && event.button !== 0) return;
    if (began && face.menu === null && this.about.overPage(event)) return;
    if (!this.about.controls.source.hasPointerLock) this.place(event);
    this.touch = event.pointerType === 'touch';
    if (ended && !this.down) return;
    this.down = began || (this.down && !ended);
    const on = this.tell(face, began);
    if (began) this.taken = on;
    if (ended) {
      this.taken = false;
      /* A finger that is gone points at nothing. */
      if (this.touch) face.leave();
    }
    if (began && on) {
      event.stopPropagation();
      event.preventDefault();
      this.about.canvas.focus({ preventScroll: true });
    }
    this.point(on && !this.touch);
  }

  private point(on: boolean): void {
    if (on === this.cursor) return;
    this.cursor = on;
    this.about.canvas.style.cursor = on ? 'pointer' : '';
  }

  private tell(face: Interface, began: boolean): boolean {
    this.look(face);
    return face.point(this.x, this.y, this.down, began);
  }

  /** Whether the world is looked at through the middle of the picture: the pointer is held, or a controller is in hand. */
  private get middle(): boolean {
    const { source } = this.about.controls;
    return source.hasPointerLock || source.lastDevice === 'gamepad';
  }

  /** The line from the eye that a screen in the world is pointed at by, as far as the first solid thing. */
  private look(face: Interface): void {
    const { play, about } = this;
    if (play === null || play.having('display').length === 0) {
      face.aim(null);
      return;
    }
    const { view } = about;
    const { cssWidth, cssHeight } = view.renderer;
    const { middle, origin, direction } = this;
    view.camera.rayThrough(
      origin,
      direction,
      middle ? cssWidth / 2 : this.x,
      middle ? cssHeight / 2 : this.y,
      cssWidth,
      cssHeight,
    );
    const { to } = this;
    for (let i = 0; i < 3; i += 1) to[i] = (origin[i] as number) + (direction[i] as number) * FAR;
    /* Whoever plays is seen from behind, and does not stand in the way of their own hand. */
    const hit = play.solids.along(origin, to, 7, play.hero?.body ?? -1);
    this.ray.until = (hit?.at ?? 1) * FAR;
    face.aim(this.ray);
  }

  /** Once a drawn frame, after the devices were read: a controller on a menu, and what the middle of the picture is on. */
  frame(play: Play, dt: number): void {
    this.play = play;
    const face = this.face();
    if (face === null) return;
    const { menu } = face;
    const { source } = this.about.controls;
    for (let i = 0; i < PADS.length && source.pads.length > 0; i += 1) {
      const [button, code] = PADS[i] as (typeof PADS)[number];
      if (!this.padDown(button) && !this.stick(code)) {
        this.held.delete(code);
        continue;
      }
      /* What was down as a menu came up was pressed for something else, and is let go before it is for the menu. */
      if (menu === null) {
        this.held.set(code, Infinity);
        continue;
      }
      const left = this.held.get(code);
      if (left !== undefined && left > dt) {
        this.held.set(code, left - dt);
        continue;
      }
      if (left !== undefined && !code.startsWith('Arrow')) continue;
      if (code === 'Escape') face.back();
      else face.key(code, false);
      this.held.set(code, left === undefined ? AGAIN : EVERY);
    }
    if (menu !== null || !this.middle) return;
    const down = source.mouseDown('left') || this.about.controls.holds('use');
    const began = down && !this.down;
    this.down = down;
    const on = this.tell(face, began);
    if (began) this.taken = on;
  }

  private padDown(button: GamepadButton): boolean {
    const { pads } = this.about.controls.source;
    for (let i = 0; i < pads.length; i += 1) if (pads[i]?.down(button) === true) return true;
    return false;
  }

  private stick(code: string): boolean {
    for (const pad of this.about.controls.source.pads) {
      const x = pad.axis('leftX');
      const y = pad.axis('leftY');
      if (code === 'ArrowLeft' && x < -0.6) return true;
      if (code === 'ArrowRight' && x > 0.6) return true;
      if (code === 'ArrowUp' && y < -0.6) return true;
      if (code === 'ArrowDown' && y > 0.6) return true;
    }
    return false;
  }

  dispose(): void {
    for (const drop of this.drops) drop();
    this.point(false);
  }
}

const typing = (event: Event): boolean =>
  event.composedPath().some((one) => one instanceof HTMLInputElement);
