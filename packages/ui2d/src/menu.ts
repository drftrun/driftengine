/**
 * A menu: pages of rows, gone through with a pointer, a finger, the keys or a pad, and drawn in any look.
 *
 * Whoever plays has one of them in their hands and changes it in the middle of a page, so all of them move the same choice. A row that has a value is changed to the left and right where the choice is on it. A row that binds a key
 * takes the next thing that is pressed, whatever that is, and says which action lost it.
 *
 * It holds nothing of a game: what a page does is in its rows, and `isOpen` is what a game pauses by. What it gives up is moving pictures behind a title, which are the game's own frame: this is drawn over it, after `endFrame`,
 * as sharp as the screen however small the picture under it is drawn.
 */
import type { ActionMap, Binding, InputSource } from '@driftengine/core';
import { layoutUiTree } from './uiLayout.ts';
import { MenuPainter } from './menuPaint.ts';
import type { MenuLook } from './menuPaint.ts';
import type { MenuPage, MenuRow } from './menuRows.ts';
import type { GlyphAtlas } from './glyphAtlas.ts';
import type { PromptSigns } from './promptSigns.ts';
import type { UiBatch } from './uiBatch.ts';
import { createUiInput, resetUiInput, routeUiPointer, setUiFocus } from './uiInput.ts';
import { addUiChild, createUiNode, removeUiChild } from './uiNode.ts';
import type { UiNode } from './uiNode.ts';
import { scrollBy } from './uiScroll.ts';
import { UiSteering, routeUiDirection } from './uiSteer.ts';
import type { UiDirection } from './uiSteer.ts';

/** Its pages, its look and what its rows are drawn with. */
export interface MenuOptions {
  readonly pages: Readonly<Record<string, MenuPage>>;
  readonly look?: Partial<MenuLook>;
  /** For rows that bind keys: whose they are, and the signs they are shown with. Their names where there are no signs. */
  readonly actions?: ActionMap;
  readonly signs?: PromptSigns;
  /** A key was bound, or a sound is due: `move`, `choose`, `change`, `back`. */
  readonly onSay?: (what: 'move' | 'choose' | 'change' | 'back') => void;
  /** A player bound a key, and these actions lost it. */
  readonly onBind?: (action: string, lost: readonly string[]) => void;
}

const CHOSEN: ReadonlySet<MenuRow['kind']> = new Set([
  'go',
  'do',
  'back',
  'switch',
  'choice',
  'slide',
  'bind',
]);

/** A menu: pages of rows, by keys, pad, pointer or finger. */
export class Menu {
  readonly painter: MenuPainter;
  private readonly root = createUiNode({
    width: 'grow',
    height: 'grow',
    align: 'center',
    justify: 'center',
  });
  private readonly list = createUiNode({ clip: true });
  private readonly nodes: { readonly node: UiNode; readonly row: MenuRow }[] = [];
  private readonly input = createUiInput();
  private readonly steering = new UiSteering();
  private readonly trail: string[] = [];
  /** Where the choice was on each page, for coming back to it. */
  private readonly left = new Map<string, number>();
  private binds: string | null = null;
  /** What was pressed to begin with is not what is bound. */
  private skips = false;
  private slides: UiNode | null = null;
  private size: readonly [width: number, height: number] = [0, 0];
  private rolled = 0;

  constructor(
    atlas: GlyphAtlas,
    private readonly options: MenuOptions,
  ) {
    this.painter = new MenuPainter(
      atlas,
      options.look ?? {},
      options.signs ?? null,
      options.actions ?? null,
    );
    addUiChild(this.root, this.list);
    for (const [name, { rows }] of Object.entries(options.pages))
      for (const row of rows) {
        if (row.kind === 'go' && options.pages[row.to] === undefined)
          throw new Error(
            `Menu: the page "${name}" goes to "${row.to}", and there is no such page`,
          );
        if (row.kind === 'bind' && options.actions === undefined)
          throw new Error(
            `Menu: the page "${name}" binds "${row.action}", and nobody said whose actions those are`,
          );
      }
  }

  get page(): string | null {
    return this.trail.at(-1) ?? null;
  }
  get isOpen(): boolean {
    return this.trail.length > 0;
  }
  /** The action that waits for its key, or null. */
  get isBinding(): string | null {
    return this.binds;
  }

  /** Open a page, the first of a menu or one over it. */
  open(page: string): void {
    if (this.options.pages[page] === undefined)
      throw new Error(
        `Menu: there is no page "${page}"; there are ${Object.keys(this.options.pages).join(', ')}`,
      );
    this.remember();
    this.trail.push(page);
    this.build();
  }
  close(): void {
    this.remember();
    this.trail.length = 0;
    this.build();
  }
  /** One page back, and out of it from the first where that may be left. Answers whether there was anywhere to go. */
  back(mayClose = true): boolean {
    if (this.binds !== null) {
      this.binds = null;
      return true;
    }
    if (this.trail.length === 0 || (this.trail.length === 1 && !mayClose)) return false;
    this.remember();
    this.trail.pop();
    this.options.onSay?.('back');
    this.build();
    return true;
  }
  /** Whether the first page may be left by going back: a pause may and a title may not. */
  mayClose = true;

  private remember(): void {
    const { page } = this;
    if (page === null) return;
    const at = this.nodes.findIndex(({ node }) => node === this.input.focused);
    if (at >= 0) this.left.set(page, at);
  }

  private build(): void {
    for (const { node } of this.nodes) removeUiChild(this.list, node);
    this.nodes.length = 0;
    resetUiInput(this.input);
    this.slides = null;
    this.binds = null;
    this.rolled = 0;
    this.list.scrollY = 0;
    const page = this.page === null ? undefined : this.options.pages[this.page];
    for (const row of page?.rows ?? []) {
      const chosen = CHOSEN.has(row.kind);
      const node = createUiNode({ width: 'grow', interactive: chosen, focusable: chosen });
      addUiChild(this.list, node);
      this.nodes.push({ node, row });
    }
    this.see();
    const before = this.page === null ? undefined : this.left.get(this.page);
    const first =
      this.nodes[before ?? -1]?.node ??
      this.nodes.find(({ node }) => node.focusable && !node.hidden)?.node ??
      null;
    setUiFocus(this.input, first);
  }

  /** Which rows are there now. */
  private see(): void {
    for (const { node, row } of this.nodes) node.hidden = row.hidden?.() ?? false;
    const { focused } = this.input;
    if (focused?.hidden === true) routeUiDirection(this.input, this.root, 'down');
  }

  private rowOf(node: UiNode | null): MenuRow | null {
    return this.nodes.find((one) => one.node === node)?.row ?? null;
  }

  /** The choice one step that way: to another row, or the value of this one where it goes that way. */
  steer(way: UiDirection): void {
    if (!this.isOpen || this.binds !== null) return;
    const row = this.rowOf(this.input.focused);
    if (
      (way === 'left' || way === 'right') &&
      row !== null &&
      this.change(row, way === 'right' ? 1 : -1)
    )
      return;
    if (way === 'left' || way === 'right') return;
    const before = this.input.focused;
    routeUiDirection(this.input, this.root, way);
    if (this.input.focused !== before) this.options.onSay?.('move');
    this.reveal();
  }

  /** What the choice is on is chosen. */
  choose(): void {
    if (!this.isOpen || this.binds !== null) return;
    const row = this.rowOf(this.input.focused);
    if (row !== null) this.does(row);
  }

  private does(row: MenuRow): void {
    const { onSay } = this.options;
    switch (row.kind) {
      case 'go':
        onSay?.('choose');
        this.open(row.to);
        break;
      case 'do':
        onSay?.('choose');
        row.does();
        break;
      case 'back':
        this.back(this.mayClose);
        break;
      case 'bind':
        onSay?.('choose');
        this.binds = row.action;
        this.skips = true;
        break;
      case 'switch':
      case 'choice':
        this.change(row, 1, true);
    }
  }

  /** A value one step on or back. Answers whether this row has one. */
  private change(row: MenuRow, by: 1 | -1, goesRound = false): boolean {
    const { onSay } = this.options;
    if (row.kind === 'switch') row.set(!row.get());
    else if (row.kind === 'choice') {
      const at = row.of.findIndex(({ value }) => value === row.get());
      const next = goesRound
        ? (at + by + row.of.length) % row.of.length
        : Math.max(0, Math.min(row.of.length - 1, at + by));
      const value = row.of[next]?.value;
      if (value !== undefined && next !== at) row.set(value);
    } else if (row.kind === 'slide') this.slide(row, row.get() + row.step * by);
    else return false;
    onSay?.('change');
    this.see();
    return true;
  }
  private slide(row: Extract<MenuRow, { kind: 'slide' }>, to: number): void {
    const low = Math.min(row.from, row.to);
    const high = Math.max(row.from, row.to);
    /* On its own steps from where it begins, and not on what a hundred of them added up to. */
    const value = Math.max(
      low,
      Math.min(high, row.from + Math.round((to - row.from) / row.step) * row.step),
    );
    const plain = Number(value.toFixed(6));
    if (plain !== row.get()) row.set(plain);
  }

  /** Where the pointer or a finger is, once a frame, in the units it is drawn in. */
  point(x: number, y: number, isDown: boolean): void {
    if (!this.isOpen || this.binds !== null) return;
    const before = this.input.hovered;
    const { wasDown } = this.input;
    const done = routeUiPointer(this.input, this.root, x, y, isDown);
    const { hovered } = this.input;
    /* The pointer moves the choice only when it moves onto something: one that lies still leaves it to the keys. */
    if (hovered !== before && hovered?.focusable === true) setUiFocus(this.input, hovered);
    if (isDown && !wasDown && this.rowOf(hovered)?.kind === 'slide') this.slides = hovered;
    if (!isDown) this.slides = null;
    if (this.slides !== null) {
      const row = this.rowOf(this.slides);
      if (row?.kind === 'slide')
        this.slide(row, row.from + this.painter.along(this.slides, x) * (row.to - row.from));
      return;
    }
    const row = this.rowOf(done);
    if (row === null) return;
    if (row.kind === 'choice')
      this.change(row, this.painter.along(done as UiNode, x) < 0.35 ? -1 : 1, true);
    else this.does(row);
  }
  wheel(dy: number): void {
    if (this.isOpen) scrollBy(this.list, 0, dy);
  }

  /** The next thing that was pressed, where a row waits for one. Answers whether it was taken. */
  heard(binding: Binding): boolean {
    const { binds } = this;
    const { actions, onBind } = this.options;
    if (binds === null || actions === undefined) return false;
    this.binds = null;
    /* Instead of what the same hand had for it, and beside what the other one has. */
    const hand = (one: Binding): boolean =>
      (one.device === 'gamepad') === (binding.device === 'gamepad');
    const lost = actions.rebindInstead(binds, binding, hand);
    onBind?.(binds, lost);
    return true;
  }

  /** The usual keys and buttons, once a frame: arrows and a stick go, Enter and the lower button choose, Escape and the right one go back. */
  read(input: InputSource, dtSec: number): void {
    if (!this.isOpen) return;
    if (this.binds !== null) {
      this.listen(input);
      return;
    }
    let [x, y, chooses, leaves] = [
      0,
      0,
      input.consumeKeyPress('Enter') || input.consumeKeyPress('Space'),
      input.consumeKeyPress('Escape') || input.consumeKeyPress('Backspace'),
    ];
    if (input.isDown('ArrowLeft') || input.isDown('KeyA')) x -= 1;
    if (input.isDown('ArrowRight') || input.isDown('KeyD')) x += 1;
    if (input.isDown('ArrowUp') || input.isDown('KeyW')) y -= 1;
    if (input.isDown('ArrowDown') || input.isDown('KeyS')) y += 1;
    for (const pad of input.pads) {
      const [px, py] = [
        pad.axis('leftX') + (pad.down('dpadRight') ? 1 : 0) - (pad.down('dpadLeft') ? 1 : 0),
        pad.axis('leftY') + (pad.down('dpadDown') ? 1 : 0) - (pad.down('dpadUp') ? 1 : 0),
      ];
      if (Math.hypot(px, py) > Math.hypot(x, y)) [x, y] = [px, py];
      /* On one maker's pads the button that says yes is the right one. */
      const isSwapped = pad.identity.family === 'nintendo';
      chooses = pad.consumePress(isSwapped ? 'faceRight' : 'faceDown') || chooses;
      leaves = pad.consumePress(isSwapped ? 'faceDown' : 'faceRight') || leaves;
    }
    const way = this.steering.step(dtSec, x, y);
    if (way !== null) this.steer(way);
    if (leaves) this.back(this.mayClose);
    else if (chooses) this.choose();
  }

  /** A key tells of itself, and a button has to be asked for. */
  private listen(input: InputSource): void {
    if (this.hears?.input !== input) {
      this.hears?.off();
      const off = input.subscribe({
        onKeyDown: (code) => {
          if (this.binds === null || this.skips) return;
          if (code === 'Escape') this.back();
          else this.heard({ device: 'keyboard', code });
        },
      });
      this.hears = { input, off };
    }
    if (this.skips) {
      /* The click that chose the row is not what it is bound to. */
      for (const button of MOUSE_BUTTONS) input.consumeMousePress(button);
      this.skips = false;
      return;
    }
    for (const button of MOUSE_BUTTONS)
      if (input.consumeMousePress(button)) {
        this.heard({ device: 'mouse', button });
        return;
      }
    for (const pad of input.pads)
      for (const button of PAD_BUTTONS)
        if (pad.consumePress(button)) {
          this.heard({ device: 'gamepad', button });
          return;
        }
  }

  private hears: { readonly input: InputSource; readonly off: () => void } | null = null;
  /** Let go of the keys. */
  dispose(): void {
    this.hears?.off();
    this.hears = null;
  }

  /** On by so much: credits go up, and stand once somebody moved them. */
  step(dtSec: number): void {
    const rolls = this.page === null ? undefined : this.options.pages[this.page]?.rolls;
    if (rolls === undefined || this.rolled > 1e5) return;
    this.rolled += rolls * dtSec * this.painter.rowHeight;
    if (this.rolled > this.painter.rowHeight * 2)
      scrollBy(this.list, 0, rolls * dtSec * this.painter.rowHeight);
  }

  /** Lay it out for a screen of so many units and draw it into a batch, over the frame. */
  draw(batch: UiBatch, width: number, height: number, density = 1): void {
    const page = this.page === null ? undefined : this.options.pages[this.page];
    if (page === undefined) return;
    this.see();
    const isNew = this.size[0] !== width || this.size[1] !== height;
    if (isNew) this.size = [width, height];
    this.painter.fit(this.root, this.list, this.nodes, page, width, height);
    layoutUiTree(this.root, 0, 0, width, height);
    if (isNew) this.reveal();
    this.painter.draw(
      batch,
      this.list,
      this.nodes,
      page,
      this.input,
      this.binds,
      width,
      height,
      density,
    );
  }

  /** Bring the choice into what is seen of the list. */
  private reveal(): void {
    const { focused } = this.input;
    if (focused === null) return;
    const [a, b] = [focused.rect, this.list.rect];
    const spare = a.h * 0.6;
    if (a.y < b.y + spare) scrollBy(this.list, 0, a.y - b.y - spare);
    else if (a.y + a.h > b.y + b.h - spare) scrollBy(this.list, 0, a.y + a.h - b.y - b.h + spare);
  }
}
const MOUSE_BUTTONS = ['left', 'right', 'middle', 'back', 'forward'] as const;
const PAD_BUTTONS = [
  'faceDown',
  'faceRight',
  'faceLeft',
  'faceUp',
  'l1',
  'r1',
  'l2',
  'r2',
  'l3',
  'r3',
  'select',
  'start',
  'dpadUp',
  'dpadDown',
  'dpadLeft',
  'dpadRight',
] as const;
