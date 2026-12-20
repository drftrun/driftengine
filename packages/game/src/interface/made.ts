/**
 * One screen, made: its parts brought up to date with the game, and laid out in the room there is.
 *
 * Sizes in a file are for a screen of 1280 by 720, and how they grow with a larger or a smaller one is the screen's to say.
 * **What would not fit is drawn smaller until it does**, whatever that was, so a menu made on a desk can be pressed on a
 * phone before anybody has looked at it on one. What it gives up is a size that is always the one in the file.
 */
import { createUiInput, createUiNode, addUiChild, layoutUiTree } from '@driftengine/ui2d';
import type { UiInput, UiNode } from '@driftengine/ui2d';
import type { GlyphAtlas } from '@driftengine/ui2d/interface';
import type { ScreenData } from '../project/types.ts';
import type { Play } from '../runtime/play.ts';
import type { Thing } from '../runtime/thing.ts';
import { partsOf } from './parts.ts';
import type { Part, TextLook } from './parts.ts';
import { numberNow, valueNow } from './values.ts';

/** The screen the sizes in a file are for. */
const WIDE = 1280;
const TALL = 720;
/** No smaller than this, however much there is: past it nobody can read it, and a list is what it needs. */
const LEAST = 0.42;
/** The longest line of words that nothing else makes shorter, in letters of its size. */
const LONGEST = 40;

/** The room a screen is laid out in, in CSS pixels, and what a device keeps of it at its edges. */
export interface Room {
  width: number;
  height: number;
  /** Device pixels to a CSS one. */
  density: number;
  readonly safe: { left: number; top: number; right: number; bottom: number };
}

export class Made {
  readonly stage: UiNode;
  all: readonly Part[];
  /** The longest line there may be where nothing else makes it shorter, or 0 for the usual. */
  longest = 0;
  readonly input: UiInput = createUiInput();
  /** CSS pixels to one of the file's, on a screen. On a thing, 1. */
  scale = 1;
  /** Opacity as it comes and goes, from 0 to 1. */
  shown = 0;
  /** What was last drawn is no longer what would be: words, or what is shown. */
  private stale = true;
  private generation = -1;
  private arrived = -1;
  private was = { width: 0, height: 0, density: 0, left: 0, top: 0, right: 0, bottom: 0 };
  private readonly of = new Map<UiNode, Part>();
  private readonly padding: readonly [number, number, number, number];

  constructor(
    readonly id: string,
    readonly screen: ScreenData,
    readonly root: Part,
    readonly thing: Thing | null,
  ) {
    this.all = [];
    this.again();
    const { ui } = root;
    this.padding = [ui.paddingLeft, ui.paddingTop, ui.paddingRight, ui.paddingBottom];
    /* One that does not fill the screen stands in the middle of it. */
    this.stage = createUiNode({
      width: 'grow',
      height: 'grow',
      align: 'center',
      justify: 'center',
    });
    addUiChild(this.stage, ui);
  }

  /** Its parts are others than they were: they are gone through again, and laid out. */
  again(): void {
    this.all = partsOf(this.root);
    this.of.clear();
    for (const one of this.all) this.of.set(one.ui, one);
    this.stale = true;
  }

  /** A list was moved under what is seen of it, so where things are has to be worked out again. */
  moved(): void {
    this.stale = true;
  }

  partOf(node: UiNode | null): Part | null {
    return node === null ? null : (this.of.get(node) ?? null);
  }

  /** The part of the file that something drawn belongs to. */
  ownOf(node: UiNode | null): Part | null {
    for (let one = node; one !== null; one = one.parent) {
      const part = this.of.get(one);
      if (part?.own === true) return part;
    }
    return null;
  }

  /** Read the game again, and go on with whatever is on its way: a bar, a switch, the light of a pointer. */
  update(play: Play, dt: number): void {
    const { thing } = this;
    const near = 1 - Math.exp(-dt * 18);
    for (let i = 0; i < this.all.length; i += 1) {
      const part = this.all[i] as Part;
      if (part.checks !== null) {
        const holds = part.checks.hold(play, thing);
        if (holds !== part.holds) this.stale = true;
        part.holds = holds;
        const { ui } = part;
        ui.hidden = !holds && !part.greys;
        if (part.own && (part.box !== null || part.set !== null || part.sound !== ''))
          ui.focusable = holds && part.ui.interactive;
      }
      if (part.text?.words.update(play, thing) === true) this.stale = true;
      part.lit += ((part.ui.hovered && part.holds ? 1 : 0) - part.lit) * near;
      part.down += ((part.ui.pressed && part.holds ? 1 : 0) - part.down) * Math.min(1, near * 2);
      if (part.bar !== null) this.fill(play, part.bar, dt);
      if (part.set !== null) {
        const { set } = part;
        const value = numberNow(play, set.value, thing);
        const span = set.to - set.from;
        const to = set.slider
          ? span === 0
            ? 0
            : Math.max(0, Math.min(1, (value - set.from) / span))
          : value !== 0 || valueNow(play, set.value, thing) === 'true'
            ? 1
            : 0;
        set.part = set.fresh ? to : set.part + (to - set.part) * (set.slider ? 1 : near);
        set.fresh = false;
      }
    }
  }

  private fill(play: Play, bar: NonNullable<Part['bar']>, dt: number): void {
    const full = bar.most === null ? bar.full : numberNow(play, bar.most, this.thing);
    const value = numberNow(play, bar.value, this.thing);
    const to = Math.max(0, Math.min(1, value / Math.max(1e-6, full)));
    if (bar.part < 0) bar.part = bar.lost = to;
    if (to < bar.lost && Math.abs(to - bar.part) > 1e-4 && bar.wait <= 0 && bar.part >= bar.lost)
      bar.wait = 0.35;
    bar.part += (to - bar.part) * (1 - Math.exp(-dt * 16));
    if (bar.part > bar.lost) bar.lost = bar.part;
    else if (bar.wait > 0) bar.wait -= dt;
    else bar.lost = Math.max(bar.part, bar.lost - dt * 1.4 * Math.max(0.15, bar.lost - bar.part));
  }

  /** Whether its words, its pictures or its room are others than it was laid out for. */
  private differs(atlas: GlyphAtlas, arrived: number, room: Room): boolean {
    const { was } = this;
    const { safe } = room;
    return (
      this.stale ||
      atlas.generation !== this.generation ||
      arrived !== this.arrived ||
      room.width !== was.width ||
      room.height !== was.height ||
      room.density !== was.density ||
      safe.left !== was.left ||
      safe.top !== was.top ||
      safe.right !== was.right ||
      safe.bottom !== was.bottom
    );
  }

  /** Lay it out on a screen, or on a thing, where it takes the room it needs. Answers whether it had to be. */
  lay(atlas: GlyphAtlas, arrived: number, room: Room): boolean {
    return this.layAs(atlas, arrived, room, this.thing === null);
  }

  /** The same for one that takes the room it needs and is put somewhere by whoever draws it. */
  layFree(atlas: GlyphAtlas, arrived: number, room: Room): boolean {
    return this.layAs(atlas, arrived, room, false);
  }

  private layAs(atlas: GlyphAtlas, arrived: number, room: Room, onScreen: boolean): boolean {
    if (!this.differs(atlas, arrived, room)) return false;
    Object.assign(this.was, room.safe, {
      width: room.width,
      height: room.height,
      density: room.density,
    });
    if (onScreen) this.onScreen(atlas, room);
    else {
      this.scale = 1;
      this.place(atlas, 0, 0, room.density);
    }
    this.arrived = arrived;
    this.stale = false;
    this.generation = atlas.generation;
    return true;
  }

  private onScreen(atlas: GlyphAtlas, room: Room): void {
    const { width, height, safe, density } = room;
    const wants = this.screen.scales ?? 'some';
    const large = Math.sqrt((width * height) / (WIDE * TALL));
    let scale =
      wants === 'none'
        ? 1
        : wants === 'all'
          ? Math.min(width / WIDE, height / TALL)
          : Math.max(0.78, Math.min(2.4, Math.sqrt(large)));
    scale = Math.max(scale, 0.05);
    const { ui } = this.root;
    const [left, top, right, bottom] = this.padding;
    for (let round = 0; round < 3; round += 1) {
      this.scale = scale;
      /* One that fills the screen goes under what a device keeps at its edges, and what is on it does not. */
      const [x, y] = [ui.width === 'grow', ui.height === 'grow'];
      ui.paddingLeft = left + (x ? safe.left / scale : 0);
      ui.paddingRight = right + (x ? safe.right / scale : 0);
      ui.paddingTop = top + (y ? safe.top / scale : 0);
      ui.paddingBottom = bottom + (y ? safe.bottom / scale : 0);
      this.place(atlas, width / scale, height / scale, density * scale);
      const [wide, tall] = this.needs();
      const fits = Math.min(width / scale / Math.max(1, wide), height / scale / Math.max(1, tall));
      if (fits >= 0.999 || scale <= LEAST) break;
      scale = Math.max(LEAST, scale * fits);
    }
  }

  /** How much room what is on it takes, wherever it was put. */
  private needs(): readonly [number, number] {
    const { ui } = this.root;
    return [ui.measuredWidth, ui.measuredHeight];
  }

  /** Put everything in a room of its own pixels. Words are broken where the first try put them, and it is tried again. */
  private place(atlas: GlyphAtlas, width: number, height: number, density: number): void {
    for (const part of this.all) {
      const { image, text, ui } = part;
      if (image !== null) {
        const ratio = image.file.width > 0 ? image.file.height / image.file.width : 1;
        const [w, h] = [image.width, image.height];
        ui.width = w === 'fit' ? (typeof h === 'number' ? h / ratio : image.file.width) : w;
        ui.height = h === 'fit' ? (typeof w === 'number' ? w * ratio : image.file.height) : h;
      }
      if (text !== null) {
        const fixed = typeof part.node['width'] === 'number' ? part.node['width'] : 0;
        this.breakAt(atlas, part, text, fixed, density);
        const longest = this.longest > 0 ? this.longest : text.size * LONGEST;
        if (fixed === 0 && text.lines.width > longest)
          this.breakAt(atlas, part, text, longest, density);
      }
    }
    const settle = (): void => {
      if (width > 0) layoutUiTree(this.stage, 0, 0, width, height);
      else {
        layoutUiTree(this.root.ui, 0, 0, 0, 0);
        const { measuredWidth, measuredHeight } = this.root.ui;
        layoutUiTree(this.root.ui, 0, 0, measuredWidth, measuredHeight);
      }
    };
    settle();
    for (let round = 0; round < 3; round += 1) {
      let other = this.makeWay();
      for (const part of this.all) {
        const { text, ui } = part;
        if (text === null || typeof part.node['width'] === 'number' || ui.hidden) continue;
        const to = this.roomFor(part, text);
        if (Math.abs(to - text.wrap) < 0.5) continue;
        this.breakAt(atlas, part, text, to, density);
        other = true;
      }
      if (!other) return;
      settle();
    }
  }

  /** A list with more in it than is seen has a mark at its edge for where it is, and room for that. */
  private makeWay(): boolean {
    let other = false;
    for (const { type, ui, node } of this.all) {
      if (type !== 'list' || ui.direction === 'row' || ui.hidden) continue;
      const inside = ui.rect.h - ui.paddingTop - ui.paddingBottom;
      const right = Number(node['padding'] ?? 0) + (ui.contentSpanY > inside + 1 ? 12 : 0);
      if (right !== ui.paddingRight) other = true;
      ui.paddingRight = right;
    }
    return other;
  }

  /** Where a line of words has to end: where the room it was given does, or what it is in. 0 where it fits. */
  private roomFor(part: Part, text: TextLook): number {
    const { ui } = part;
    const { parent } = ui;
    if (parent === null) return text.wrap;
    const inside = parent.rect.w - parent.paddingLeft - parent.paddingRight;
    const given =
      ui.width === 'grow' ? ui.rect.w : parent.direction === 'column' ? inside : Infinity;
    const natural = text.wrap === 0 ? text.lines.width : Infinity;
    if (natural <= given + 0.5) return 0;
    return Number.isFinite(given) && given > text.size ? given : text.wrap;
  }

  private breakAt(
    atlas: GlyphAtlas,
    part: Part,
    text: TextLook,
    wrap: number,
    density: number,
  ): void {
    text.wrap = wrap;
    const { lines } = text;
    lines.set(atlas, text.words.text, { face: text.face, size: text.size, wrap, density });
    part.ui.contentWidth = Math.ceil(lines.width * 2) / 2;
    part.ui.contentHeight = lines.lines * text.tall;
  }
}
