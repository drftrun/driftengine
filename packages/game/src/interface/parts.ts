/**
 * A screen's file as things to lay out and draw: a part for each of its own, and for what a button or a switch is made of.
 *
 * Everything a part needs at each picture is worked out here, once, so that drawing one reads numbers. What changes while a
 * game is played, a value, whether it can be pressed, how far a pointer has lit it, is kept in the part itself.
 */
import { addUiChild, createUiNode } from '@driftengine/ui2d';
import { TextLines } from '@driftengine/ui2d/interface';
import type { UiNode, UiSize } from '@driftengine/ui2d';
import type { GlyphFace } from '@driftengine/ui2d/interface';
import { colorOfLook, nodeKind } from '../project/screenTable.ts';
import type { ComponentData, ScreenNode } from '../project/types.ts';
import type { Drawn, Files } from './files.ts';
import { Style, inkOf, lighter } from './style.ts';
import type { Ink } from './style.ts';
import { Checks, Words, named } from './values.ts';
import type { Named } from './values.ts';

export interface BoxLook {
  ink: Ink;
  /** The same under a pointer, and held down. */
  hovered: Ink;
  pressed: Ink;
  opacity: number;
  radius: number;
  line: Ink;
  lineWidth: number;
  lifted: boolean;
  picture: Drawn | null;
}

export interface TextLook {
  readonly words: Words;
  readonly lines: TextLines;
  size: number;
  face: GlyphFace;
  ink: Ink;
  /** 0 to the side it is read from, 0.5 in the middle, 1 to the right. */
  align: number;
  /** A dark edge, to be read over the game. */
  edge: boolean;
  /** From one line to the next. */
  tall: number;
  /** Where its lines are broken now, or 0. */
  wrap: number;
  /** Drawn so much larger round its middle, for a moment: a number that changed. */
  swell: number;
}

export interface BarLook {
  readonly value: Named;
  readonly most: Named | null;
  full: number;
  ink: Ink;
  back: Ink;
  line: Ink;
  lineWidth: number;
  flip: boolean;
  trail: boolean;
  /** How full it is drawn, which follows what it shows; and how full the trail is, which follows that. */
  part: number;
  lost: number;
  wait: number;
}

/** A switch, or a slider: what it sets, and how far it is drawn along. */
export interface SetLook {
  readonly value: Named;
  readonly slider: boolean;
  from: number;
  to: number;
  ink: Ink;
  back: Ink;
  part: number;
  /** Not drawn yet: the first picture has it where it is and not on its way there. */
  fresh: boolean;
}

export interface ImageLook {
  readonly file: Drawn;
  readonly width: UiSize;
  readonly height: UiSize;
  ink: Ink;
  opacity: number;
  radius: number;
}

export interface Part {
  readonly type: string;
  readonly node: ScreenNode;
  /** Where it is in the file. A part of a part is where that is. */
  readonly at: readonly number[];
  /** Whether the file has it, and it is not what one in the file is made of. */
  readonly own: boolean;
  readonly ui: UiNode;
  readonly parts: Part[];
  readonly checks: Checks | null;
  /** Pale and not pressed while its conditions do not hold, where others are not shown. */
  readonly greys: boolean;
  readonly sound: string;
  holds: boolean;
  /** How much of it is seen while it does not hold. */
  pale: number;
  /** How far it is lit, from 0 to 1, as a pointer comes and goes and as it is held down. */
  lit: number;
  down: number;
  box: BoxLook | null;
  text: TextLook | null;
  bar: BarLook | null;
  set: SetLook | null;
  image: ImageLook | null;
}

/** What parts are made with. */
export interface Making {
  readonly theme: Readonly<ComponentData>;
  readonly files: Files;
}

const sizeOf = (value: unknown): UiSize =>
  typeof value === 'number' || value === 'fit' || value === 'grow' ? value : 'fit';

export function blankPart(
  type: string,
  node: ScreenNode,
  at: readonly number[],
  own: boolean,
): Part {
  const kind = nodeKind(node.type);
  const ui = createUiNode();
  const checks = own && (node.if ?? []).length > 0 ? new Checks(node.if ?? []) : null;
  const otherwise =
    node['otherwise'] ?? kind?.fields.find((one) => one.name === 'otherwise')?.default ?? 'hide';
  if (own && kind?.pressed === true) ui.interactive = ui.focusable = true;
  return {
    type,
    node,
    at,
    own,
    ui,
    parts: [],
    checks,
    greys: otherwise === 'grey',
    sound: '',
    holds: true,
    pale: 1,
    lit: 0,
    down: 0,
    box: null,
    text: null,
    bar: null,
    set: null,
    image: null,
  };
}

export function hang(part: Part, child: Part): void {
  part.parts.push(child);
  addUiChild(part.ui, child.ui);
}

const pad = (ui: UiNode, down: number, across = down): void => {
  ui.paddingTop = ui.paddingBottom = down;
  ui.paddingLeft = ui.paddingRight = across;
};

export function textLook(
  words: string,
  size: number,
  face: GlyphFace,
  ink: Ink,
  align: number,
  edge: boolean,
  line = 1.28,
): TextLook {
  return {
    words: new Words(words),
    lines: new TextLines(),
    size,
    face,
    ink,
    align,
    edge,
    tall: Math.round(size * line * 2) / 2,
    wrap: 0,
    swell: 1,
  };
}

const ALIGN: Readonly<Record<string, number>> = { left: 0, middle: 0.5, right: 1 };
const NONE: Ink = new Float32Array(4);

/** `backed` is whether something is drawn behind it already, which is what words ask before they take a dark edge. */
export function makePart(
  node: ScreenNode,
  at: readonly number[],
  making: Making,
  backed: boolean,
  own = true,
): Part {
  const { theme, files } = making;
  const style = new Style(theme, node, (file) => files.family(file));
  const part = blankPart(node.type, node, at, own) as Part & { sound: string };
  const { ui } = part;
  part.pale = style.themed('disabled');
  let behind = backed;
  let stretched = false;
  const inside = (): void => {
    (node.children ?? []).forEach((child, i) => {
      const made = makePart(child, [...at, i], making, behind);
      /* As wide as what it is in, where it said nothing of its own: a number that was asked for is that number. */
      const way = ui.direction === 'row' ? 'height' : 'width';
      if (stretched && made.image === null && made.ui[way] === 'fit') made.ui[way] = 'grow';
      hang(part, made);
    });
  };
  const large = (): void => {
    ui.width = sizeOf(style.get('width'));
    ui.height = sizeOf(style.get('height'));
  };
  const holder = (way: string): void => {
    large();
    ui.direction = way === 'across' ? 'row' : 'column';
    ui.gap = style.number('gap');
    pad(ui, style.number('padding'));
    const align = style.word('align');
    stretched = align === 'stretch';
    ui.align = stretched ? 'start' : (align as UiNode['align']);
    const along = style.word('justify');
    if (along !== '') ui.justify = along as UiNode['justify'];
  };

  switch (node.type) {
    case 'column':
      holder('down');
      inside();
      break;
    case 'row':
      holder('across');
      inside();
      break;
    case 'list':
      holder(style.word('way'));
      ui.clip = true;
      inside();
      break;
    case 'panel': {
      holder(style.word('way'));
      const picture = style.word('picture');
      const ink = style.ink('color');
      part.box = {
        ink,
        hovered: ink,
        pressed: ink,
        opacity: style.number('opacity'),
        radius: style.number('radius'),
        line: style.ink('line'),
        lineWidth: style.number('lineWidth'),
        lifted: style.on('lifted'),
        picture: picture === '' ? null : files.picture(picture),
      };
      behind = part.box.opacity >= 0.45 || picture !== '';
      inside();
      break;
    }
    case 'text': {
      const title = style.word('style') === 'title';
      const size = style.number('size') || style.themed(style.word('style'));
      const edge = style.word('edge');
      ui.width = sizeOf(style.get('width'));
      part.text = textLook(
        style.word('text'),
        size,
        style.face(title ? 750 : style.on('bold') ? 700 : 500),
        style.ink('color'),
        ALIGN[style.word('align')] ?? 0,
        edge === 'soft' || (edge === 'auto' && !backed),
        title ? 1.12 : 1.28,
      );
      break;
    }
    case 'picture': {
      const file = style.word('file');
      if (file === '') break;
      part.image = {
        file: files.picture(file),
        width: sizeOf(style.get('width')),
        height: sizeOf(style.get('height')),
        ink: style.ink('color'),
        opacity: style.number('opacity'),
        radius: style.number('radius'),
      };
      break;
    }
    case 'button': {
      const look = style.word('look');
      const ink =
        node['color'] === undefined || node['color'] === null
          ? inkOf(theme[colorOfLook(node) ?? 'button'])
          : style.ink('color');
      const quiet = look === 'quiet';
      large();
      ui.direction = style.word('way') === 'across' ? 'row' : 'column';
      ui.align = ui.justify = 'center';
      ui.gap = style.themed('gap') * 0.8;
      pad(ui, style.number('padding'), style.number('padding') * 1.9);
      part.sound = style.word('sound');
      part.box = {
        ink,
        hovered: lighter(ink, style.themed('hovered')),
        pressed: lighter(ink, style.themed('pressed')),
        opacity: quiet ? 0 : 1,
        radius: Math.max(0, style.themed('radius') * 0.8),
        line: inkOf(theme['line']),
        lineWidth: quiet || look === 'main' ? 0 : style.themed('lineWidth'),
        lifted: false,
        picture: null,
      };
      behind = backed || !quiet;
      const size = style.themed('text');
      const picture = style.word('picture');
      const label = style.word('text');
      const inner = (made: ScreenNode): void =>
        hang(part, makePart(made, at, making, behind, false));
      if (picture !== '')
        inner({ type: 'picture', file: picture, width: 'fit', height: size * 1.4 });
      if (label !== '' && !(node['text'] === undefined && (node.children ?? []).length > 0))
        inner({
          type: 'text',
          text: label,
          bold: true,
          align: 'middle',
          color: String(theme[look === 'main' ? 'onAccent' : 'ink']),
        });
      inside();
      break;
    }
    case 'bar': {
      const most = style.get('most');
      large();
      part.bar = {
        value: named(style.word('value')),
        most: typeof most === 'string' ? named(most) : null,
        full: typeof most === 'number' ? most : 1,
        ink: style.ink('color'),
        back: style.ink('back'),
        line: NONE,
        lineWidth: 0,
        flip: style.on('flip'),
        trail: style.on('trail'),
        part: -1,
        lost: 0,
        wait: 0,
      };
      break;
    }
    case 'toggle': {
      const label = style.word('text');
      large();
      ui.direction = 'row';
      ui.align = 'center';
      ui.justify = 'between';
      ui.gap = style.themed('gap') * 1.4;
      pad(ui, 4, 0);
      part.sound = style.word('sound');
      if (label !== '')
        hang(part, makePart({ type: 'text', text: label }, at, making, backed, false));
      const mark = blankPart('mark', node, at, false);
      [mark.ui.width, mark.ui.height] = [46, 26];
      mark.set = setLook(style, false);
      hang(part, mark);
      break;
    }
    case 'slider':
      large();
      part.sound = style.word('sound');
      part.set = setLook(style, true);
      break;
    case 'spacer':
      ui.width = ui.height = sizeOf(style.get('size'));
      break;
    default:
  }
  return part;
}

const setLook = (style: Style, slider: boolean): SetLook => ({
  value: named(style.word('variable')),
  slider,
  from: slider ? style.number('from') : 0,
  to: slider ? style.number('to') : 1,
  ink: style.ink('color'),
  back: inkOf(style.theme['button']),
  part: 0,
  fresh: true,
});

/** Every part under one, itself the first. */
export function partsOf(root: Part, out: Part[] = []): Part[] {
  out.push(root);
  for (const one of root.parts) partsOf(one, out);
  return out;
}
