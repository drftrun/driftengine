/**
 * How a menu looks: its title, its rows and what stands to the right of each, in the colours, the letters and the corners a game says.
 *
 * It is as large as the screen lets it be, from a phone held upright to a wall, and what does not fit is scrolled. A text that is too long for its row is drawn smaller and never cut, since a language that needs twice the room
 * is found out by whoever plays in it.
 */
import { srgbColor } from '@driftengine/core';
import type { ActionMap } from '@driftengine/core';
import type { GlyphAtlas, GlyphFace } from './glyphAtlas.ts';
import { textOf } from './menuRows.ts';
import type { MenuPage, MenuRow } from './menuRows.ts';
import type { PromptSigns } from './promptSigns.ts';
import { TextLines } from './textLines.ts';
import { drawUiBox, drawUiText, setUiClip } from './uiBatch.ts';
import type { UiBatch, UiTextBox, UiTextInk } from './uiBatch.ts';
import type { UiInput } from './uiInput.ts';
import type { UiNode } from './uiNode.ts';

type Color = readonly number[];
/** The colours and sizes of a menu. */
export interface MenuLook {
  /** Everything behind it is darkened by so much: 0 for a title over its picture. */
  shade: number;
  /** The box the rows stand in, with how much it covers as a fourth number. */
  panel: Color;
  text: Color;
  /** What is less: a heading, a value that is not chosen. */
  quiet: Color;
  /** What the choice is on, and what is on. */
  accent: Color;
  /** Letters on the accent. */
  onAccent: Color;
  /** How round corners are, as a share of a row's height, up to a half. */
  round: number;
  /** Where the page stands: in the middle or at the left of the screen. */
  place: 'left' | 'middle';
  title: GlyphFace;
  face: GlyphFace;
  /** 1 is as large as it is made for the screen by itself. */
  size: number;
}
const LOOK: MenuLook = {
  shade: 0.45,
  panel: [...srgbColor(0.07, 0.08, 0.1), 0.86],
  text: srgbColor(0.95, 0.96, 0.97),
  quiet: srgbColor(0.62, 0.66, 0.71),
  accent: srgbColor(0.96, 0.75, 0.32),
  onAccent: srgbColor(0.08, 0.07, 0.05),
  round: 0.18,
  place: 'middle',
  title: { family: 'system-ui, sans-serif', weight: 800 },
  face: { family: 'system-ui, sans-serif', weight: 600 },
  size: 1,
};

type Row = { readonly node: UiNode; readonly row: MenuRow };

export class MenuPainter {
  readonly look: MenuLook;
  rowHeight = 44;
  private titleHeight = 0;
  private readonly texts = new Map<string, TextLines>();
  private readonly style = { face: LOOK.face, size: 0, wrap: 0, density: 1 };
  private readonly box: UiTextBox = {
    x: 0,
    y: 0,
    w: 0,
    h: 0,
    tall: 0,
    align: 0,
    density: 1,
    swell: 1,
    down: 0,
  };
  private readonly ink: UiTextInk = { size: 0, color: LOOK.text, opacity: 1, soft: 0 };

  constructor(
    private readonly atlas: GlyphAtlas,
    look: Partial<MenuLook>,
    private readonly signs: PromptSigns | null,
    private readonly actions: ActionMap | null,
  ) {
    this.look = { ...LOOK, ...look };
  }

  /** How large everything is on this screen, into the tree that is laid out next. */
  fit(
    root: UiNode,
    list: UiNode,
    rows: readonly Row[],
    page: MenuPage,
    width: number,
    height: number,
  ): void {
    const { look } = this;
    const isUpright = height > width;
    const row = Math.max(30, Math.min(height / (isUpright ? 17 : 13.5), width / 9)) * look.size;
    this.rowHeight = row;
    this.titleHeight = page.title === undefined ? 0 : row * 2.1;
    const wide = Math.min(width * (isUpright ? 0.92 : 0.86), row * 15);
    const edge = row * 0.6;
    list.width = wide;
    list.paddingLeft = list.paddingRight = edge * 0.6;
    list.paddingTop = list.paddingBottom = edge * 0.6;
    list.gap = row * 0.12;
    let high = list.paddingTop * 2 - list.gap;
    for (const { node, row: one } of rows) {
      if (node.hidden) continue;
      node.height = one.kind === 'head' ? row * 0.95 : one.kind === 'words' ? row * 0.72 : row;
      high += node.height + list.gap;
    }
    list.height = Math.min(high, height - this.titleHeight - row * 1.4);
    root.align = look.place === 'left' && !isUpright ? 'start' : 'center';
    root.paddingLeft = look.place === 'left' && !isUpright ? width * 0.08 : 0;
    root.paddingTop = this.titleHeight;
  }

  /** How far along the part of a row that is changed a place is, from 0 to 1. */
  along(node: UiNode, x: number): number {
    const [from, wide] = this.valueOf(node);
    return Math.max(0, Math.min(1, (x - from) / wide));
  }
  private valueOf({ rect }: UiNode): readonly [x: number, w: number] {
    const wide = rect.w * 0.4;
    return [rect.x + rect.w - wide - rect.h * 0.35, wide];
  }

  draw(
    batch: UiBatch,
    list: UiNode,
    rows: readonly Row[],
    page: MenuPage,
    input: UiInput,
    binds: string | null,
    width: number,
    height: number,
    density: number,
  ): void {
    const { look, rowHeight: row } = this;
    this.style.density = this.box.density = density;
    const { rect } = list;
    if (look.shade > 0) drawUiBox(batch, 0, 0, width, height, BLACK, look.shade);
    if (page.title !== undefined)
      this.text(
        batch,
        textOf(page.title),
        look.title,
        look.text,
        row * 1.15,
        look.place === 'left' ? rect.x : rect.x,
        rect.y - this.titleHeight,
        rect.w,
        this.titleHeight,
        look.place === 'left' ? 0 : 0.5,
      );
    drawUiBox(batch, rect.x, rect.y, rect.w, rect.h, look.panel, 1, row * look.round * 1.6);
    setUiClip(batch, rect.x, rect.y, rect.x + rect.w, rect.y + rect.h);
    for (const { node, row: one } of rows) {
      if (node.hidden) continue;
      const { x, y, w, h } = node.rect;
      if (y + h < rect.y || y > rect.y + rect.h) continue;
      this.one(
        batch,
        node,
        one,
        x,
        y,
        w,
        h,
        input.focused === node,
        input.pressed === node,
        binds,
        density,
      );
    }
    setUiClip(batch, -Infinity, -Infinity, Infinity, Infinity);
    /* There is more of it than is seen. */
    const { contentSpanY: all, scrollY } = list;
    if (all > rect.h) {
      const long = (rect.h * rect.h) / all;
      drawUiBox(
        batch,
        rect.x + rect.w - row * 0.16,
        rect.y + ((rect.h - long) * scrollY) / Math.max(1, all - rect.h + list.paddingTop * 2),
        row * 0.08,
        long,
        look.quiet,
        0.6,
        row * 0.04,
      );
    }
  }

  private one(
    batch: UiBatch,
    node: UiNode,
    row: MenuRow,
    x: number,
    y: number,
    w: number,
    h: number,
    isOn: boolean,
    isPressed: boolean,
    binds: string | null,
    density: number,
  ): void {
    const { look } = this;
    const pad = h * 0.4;
    const label = textOf(row.label);
    if (row.kind === 'head')
      return this.text(
        batch,
        label,
        look.face,
        look.accent,
        h * 0.44,
        x + pad,
        y + h * 0.2,
        w - pad * 2,
        h * 0.8,
        0,
      );
    if (row.kind === 'words')
      return this.text(
        batch,
        label,
        look.face,
        look.text,
        h * 0.62,
        x + pad,
        y,
        w - pad * 2,
        h,
        look.place === 'left' ? 0 : 0.5,
      );
    const isPlain = row.kind === 'go' || row.kind === 'do' || row.kind === 'back';
    if (isOn)
      drawUiBox(
        batch,
        x,
        y,
        w,
        h,
        look.accent,
        isPlain ? (isPressed ? 0.8 : 1) : 0.16,
        h * look.round,
        look.accent,
        isPlain ? 0 : Math.max(1.5, h * 0.045),
      );
    const color = isOn && isPlain ? look.onAccent : look.text;
    const size = h * 0.46;
    if (isPlain)
      return this.text(
        batch,
        label,
        look.face,
        color,
        size,
        x + pad,
        y,
        w - pad * 2,
        h,
        look.place === 'left' ? 0 : 0.5,
      );
    const [from, wide] = this.valueOf(node);
    this.text(batch, label, look.face, color, size, x + pad, y, from - x - pad * 1.6, h, 0);
    const middle = y + h / 2;
    switch (row.kind) {
      case 'switch': {
        const on = row.get();
        const [sw, sh] = [h * 1.05, h * 0.56];
        const sx = from + wide - sw;
        drawUiBox(
          batch,
          sx,
          middle - sh / 2,
          sw,
          sh,
          on ? look.accent : look.quiet,
          on ? 1 : 0.35,
          sh / 2,
        );
        const knob = sh * 0.76;
        drawUiBox(
          batch,
          on ? sx + sw - knob - sh * 0.12 : sx + sh * 0.12,
          middle - knob / 2,
          knob,
          knob,
          on ? look.onAccent : look.text,
          1,
          knob / 2,
        );
        break;
      }
      case 'choice': {
        const value = row.get();
        const at = row.of.findIndex((one) => one.value === value);
        const chosen = row.of[at];
        this.text(
          batch,
          '‹',
          look.face,
          look.quiet,
          size * 1.3,
          from,
          y - h * 0.05,
          h * 0.5,
          h,
          0.5,
          at > 0 ? 1 : 0.35,
        );
        this.text(
          batch,
          '›',
          look.face,
          look.quiet,
          size * 1.3,
          from + wide - h * 0.5,
          y - h * 0.05,
          h * 0.5,
          h,
          0.5,
          at < row.of.length - 1 ? 1 : 0.35,
        );
        this.text(
          batch,
          chosen === undefined ? '' : textOf(chosen.label),
          look.face,
          isOn ? look.accent : look.text,
          size,
          from + h * 0.55,
          y,
          wide - h * 1.1,
          h,
          0.5,
        );
        break;
      }
      case 'slide': {
        const share = Math.max(0, Math.min(1, (row.get() - row.from) / (row.to - row.from)));
        const said = row.show?.(row.get()) ?? `${Math.round(share * 100)}`;
        const line = h * 0.12;
        drawUiBox(batch, from, middle - line / 2, wide, line, look.quiet, 0.4, line / 2);
        drawUiBox(batch, from, middle - line / 2, wide * share, line, look.accent, 1, line / 2);
        const knob = h * 0.42;
        drawUiBox(
          batch,
          from + wide * share - knob / 2,
          middle - knob / 2,
          knob,
          knob,
          look.text,
          1,
          knob / 2,
        );
        this.text(
          batch,
          said,
          look.face,
          look.quiet,
          size * 0.8,
          from - h * 1.45,
          y,
          h * 1.1,
          h,
          1,
        );
        break;
      }
      case 'bind': {
        if (binds === row.action) {
          this.text(batch, '…', look.face, look.accent, size * 1.4, from, y - h * 0.1, wide, h, 1);
          break;
        }
        const high = h * 0.66;
        if (this.signs !== null) {
          const own = this.signs.width(row.action, high, density);
          this.signs.draw(
            batch,
            row.action,
            from + wide - own,
            middle - high / 2,
            high,
            1,
            density,
          );
        } else {
          const all = this.actions?.bindingsFor(row.action) ?? [];
          this.text(
            batch,
            all
              .map((one) =>
                one.device === 'keyboard' ? one.code.replace(/^Key|^Digit/, '') : one.button,
              )
              .join(', '),
            look.face,
            look.quiet,
            size,
            from,
            y,
            wide,
            h,
            1,
          );
        }
      }
    }
  }

  /** One line in a box, smaller where it does not fit. */
  private text(
    batch: UiBatch,
    text: string,
    face: GlyphFace,
    color: Color,
    size: number,
    x: number,
    y: number,
    w: number,
    h: number,
    align: number,
    opacity = 1,
  ): void {
    if (text === '' || w <= 0) return;
    const key = `${face.weight} ${text}`;
    let lines = this.texts.get(key);
    if (lines === undefined) {
      /* A number that goes by, a hundred of them, is not to be kept for ever. */
      if (this.texts.size > 300) this.texts.clear();
      this.texts.set(key, (lines = new TextLines()));
    }
    const { style, box, ink } = this;
    style.face = face;
    style.size = size;
    style.wrap = 0;
    lines.set(this.atlas, text, style);
    const fit = Math.min(1, w / Math.max(1, lines.width));
    if (fit < 1) {
      /* A little smaller first, then on two lines where the row has room for them, and smaller again if that is not enough. */
      const isLong = fit < 0.75 && h > size * 1.3;
      style.size = size * (isLong ? 0.72 : fit);
      style.wrap = isLong ? w : 0;
      lines.set(this.atlas, text, style);
      const again = Math.min(
        1,
        w / Math.max(1, lines.width),
        h / Math.max(1, lines.lines * style.size * 1.15),
      );
      if (again < 1) {
        style.size *= again;
        lines.set(this.atlas, text, style);
      }
    }
    box.x = x;
    box.y = y;
    box.w = w;
    box.h = h;
    box.tall = style.size * 1.15;
    box.align = align;
    ink.size = style.size;
    ink.color = color;
    ink.opacity = opacity;
    drawUiText(batch, lines, box, ink);
  }
}
const BLACK = [0, 0, 0] as const;
