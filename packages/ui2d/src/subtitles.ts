/**
 * What is said, on the screen: who says it, in a line or two at the bottom, inside the edges of every screen it may be shown on.
 *
 * How large the words are goes by the screen and by what the player chose, and how many letters stand on a line goes by that: a subtitle that is twice as large has shorter lines and more pages, and not a box that is off the
 * screen. Each speaker has one line at a time. Two who speak at once stand over each other, the later one under the earlier, and none of them moves while it is read.
 *
 * What it gives up is a place beside whoever speaks, which is a game's to know. What would make it wrong is a screen with something of its own at the bottom: `lift` keeps clear of that.
 */
import { srgbToLinear, subtitlePages } from '@driftengine/core';
import type { Said, SubtitlePage } from '@driftengine/core';
import type { GlyphAtlas, GlyphFace } from './glyphAtlas.ts';
import { TextLines } from './textLines.ts';
import { drawUiBox, drawUiText } from './uiBatch.ts';
import type { UiBatch, UiTextBox, UiTextInk } from './uiBatch.ts';

/** How they look: a player's to choose, so any of it can be written to between two frames. */
export interface SubtitleLook {
  /** 1 is as large as a broadcaster makes them, about a twenty-second of the screen's height. */
  size: number;
  /** Who speaks, before what they say, over it, or not at all. */
  speaker: 'before' | 'over' | 'none';
  /** How wide the dark line round each letter is, as a share of its size: up to a seventh. */
  outline: number;
  /** How dark the box behind them is, from 0 for none to 1. */
  box: number;
  /** Linear light. */
  color: readonly [number, number, number];
  /** How much of the screen is kept free at every edge, as a share of it: a television cuts some of it off. */
  safe: number;
}
/** How subtitles look, and what they are written with. */
export interface SubtitleOptions extends Partial<SubtitleLook> {
  readonly face?: GlyphFace;
  /** Lines of one speaker at once. */
  readonly lines?: number;
}
/** What is not to be drawn on, in the units of the screen: a notch, a bar the system draws. */
export interface ScreenInsets {
  readonly left?: number;
  readonly right?: number;
  readonly bottom?: number;
}

/** So long a line takes to come and to go. */
const FADES = 0.12;
/** The least that anybody reads on a phone, in CSS pixels. */
const LEAST = 15;
/** How wide a letter is on the whole, as a share of its size, and the most of them on a line. */
const [WIDE, LONGEST, SHORTEST] = [0.5, 42, 14];
const TALL = 1.28;
const DARK = [0, 0, 0] as const;

interface Line {
  said: Said;
  seconds: number;
  at: number;
  pages: readonly SubtitlePage[];
  /** For how many letters to a line those were cut. */
  room: number;
  page: number;
  readonly rows: TextLines[];
  readonly name: TextLines;
  shown: readonly string[];
}

/** Subtitles: who speaks, and what they say, a page at a time. */
export class Subtitles {
  readonly look: SubtitleLook;
  /** How far over the bottom they begin, in the units of the screen: over what a game shows there. */
  lift = 0;
  private readonly face: GlyphFace;
  private readonly most: number;
  private readonly lines: Line[] = [];
  private readonly spare: Line[] = [];
  private readonly box: UiTextBox = {
    x: 0,
    y: 0,
    w: 0,
    h: 0,
    tall: 0,
    align: 0,
    density: 0,
    swell: 1,
    down: 0,
  };
  private readonly ink: UiTextInk & { grow: number } = {
    size: 0,
    color: DARK,
    opacity: 1,
    soft: 0,
    grow: 0,
  };
  private readonly style = {
    face: { family: '', weight: 0 } as GlyphFace,
    size: 0,
    wrap: 0,
    density: 1,
  };
  private readonly colors = new Map<string, readonly [number, number, number]>();

  constructor(
    private readonly atlas: GlyphAtlas,
    {
      face = { family: 'system-ui, sans-serif', weight: 600 },
      lines = 2,
      ...look
    }: SubtitleOptions = {},
  ) {
    this.face = face;
    this.most = lines;
    this.look = {
      size: 1,
      speaker: 'before',
      outline: 0.07,
      box: 0,
      color: [1, 1, 1],
      safe: 0.05,
      ...look,
    };
  }

  /** Whether anything stands there. */
  get isShown(): boolean {
    return this.lines.length > 0;
  }

  /** Somebody says a line, from `at` seconds into it: what they said before is gone. It goes by itself after `seconds`. */
  say(said: Said, seconds = said.seconds, at = 0): void {
    this.hush(said.who);
    const line = this.spare.pop() ?? {
      said,
      seconds,
      at,
      pages: [],
      room: 0,
      page: -1,
      rows: [],
      name: new TextLines(),
      shown: [],
    };
    line.said = said;
    line.seconds = seconds;
    line.at = at;
    line.room = 0;
    line.page = -1;
    this.lines.push(line);
  }
  /** One speaker is cut off, or all of them. */
  hush(who?: string): void {
    for (let i = this.lines.length - 1; i >= 0; i -= 1) {
      const line = this.lines[i] as Line;
      if (who !== undefined && line.said.who !== who) continue;
      this.lines.splice(i, 1);
      this.spare.push(line);
    }
  }

  /** On by so much. `at` puts a speaker's line where the sound is instead: one that is played late or stands still. */
  step(dtSec: number): void {
    for (let i = this.lines.length - 1; i >= 0; i -= 1) {
      const line = this.lines[i] as Line;
      line.at += dtSec;
      if (line.at < line.seconds + FADES) continue;
      this.lines.splice(i, 1);
      this.spare.push(line);
    }
  }
  /** Where a speaker's line is, by whatever plays it. */
  at(who: string, seconds: number): void {
    for (const line of this.lines) if (line.said.who === who) line.at = seconds;
  }

  /** Into a batch that is drawn over the frame, on a screen of so many units. Answers how high they stand, from the bottom, so that something else can keep over them. */
  draw(
    batch: UiBatch,
    width: number,
    height: number,
    density = 1,
    insets: ScreenInsets = NO_INSETS,
  ): number {
    const { look, box } = this;
    const left = Math.max(width * look.safe, insets.left ?? 0);
    const right = Math.max(width * look.safe, insets.right ?? 0);
    const bottom = Math.max(height * look.safe, insets.bottom ?? 0) + this.lift;
    const free = width - left - right;
    /* As large as the screen is high, and no larger than leaves a line of letters its width on one that is narrow. */
    const size = Math.max(LEAST, Math.min(height / 22, free / (LONGEST * WIDE))) * look.size;
    const room = Math.max(SHORTEST, Math.min(LONGEST, Math.floor(free / (size * WIDE))));
    this.style.face = this.face;
    this.style.density = density;
    box.density = density;
    let base = height - bottom;
    /* From the last one up, so that who began first keeps on top. */
    for (let i = this.lines.length - 1; i >= 0; i -= 1) {
      const line = this.lines[i] as Line;
      this.turn(line, room);
      const page = line.pages[line.page];
      if (page === undefined) continue;
      base -= this.one(batch, line, left, free, base, size);
      base -= size * 0.35;
    }
    return height - base;
  }

  /** The page for where its line is now, cut anew where a line may be of another length than it was. */
  private turn(line: Line, room: number): void {
    if (line.room !== room) {
      line.pages = subtitlePages(line.said.text, { line: room, lines: this.most });
      line.room = room;
      line.page = -1;
    }
    const share = line.at / Math.max(line.seconds, 1e-6);
    let page = 0;
    while (page < line.pages.length - 1 && share >= (line.pages[page] as SubtitlePage).to)
      page += 1;
    if (page === line.page) return;
    line.page = page;
    line.shown = line.pages[page]?.text.split('\n') ?? [];
    while (line.rows.length < line.shown.length) line.rows.push(new TextLines());
  }

  private one(
    batch: UiBatch,
    line: Line,
    left: number,
    free: number,
    base: number,
    size: number,
  ): number {
    const { look, box, ink, style, atlas } = this;
    const { said, shown, rows, name } = line;
    const count = shown.length;
    const hasName = said.name !== '' && look.speaker !== 'none';
    const isOver = hasName && look.speaker === 'over';
    const isBefore = hasName && !isOver;
    style.size = size;
    let wide = 0;
    if (hasName) name.set(atlas, isBefore ? `${said.name}: ` : said.name, style);
    /* The space after a name is not in its width, and is a quarter of a letter in every font. */
    const before = isBefore ? name.width + size * 0.28 : 0;
    for (let r = 0; r < count; r += 1) {
      const row = rows[r] as TextLines;
      row.set(atlas, shown[r] as string, style);
      wide = Math.max(wide, row.width + (r === 0 ? before : 0));
    }
    /* A font that is wider than most, or one long word: smaller, and all of it there. */
    const fit = Math.min(1, free / Math.max(wide, 1));
    const tall = size * TALL * fit;
    const high = tall * (count + (isOver ? 1 : 0));
    const top = base - high;
    const opacity = Math.max(
      0,
      Math.min(1, line.at / FADES + 0.2, (line.seconds + FADES - line.at) / FADES),
    );
    if (look.box > 0) {
      const pad = size * 0.4;
      drawUiBox(
        batch,
        left + (free - wide * fit) / 2 - pad,
        top - pad * 0.4,
        wide * fit + pad * 2,
        high + pad * 0.8,
        DARK,
        look.box * opacity,
        size * 0.18,
      );
    }
    ink.size = size * fit;
    ink.opacity = opacity;
    box.h = box.tall = tall;
    /* All of the dark first and then the letters: one letter's outline is not to lie over the one before it. */
    for (let pass = look.outline > 0 ? 0 : 1; pass < 2; pass += 1) {
      ink.grow = pass === 0 ? look.outline * ink.size : 0;
      for (let r = 0; r < count; r += 1) {
        const row = rows[r] as TextLines;
        const own = row.width * fit;
        const all = own + (r === 0 ? before * fit : 0);
        const from = left + (free - all) / 2;
        box.y = top + tall * (r + (isOver ? 1 : 0));
        box.align = 0;
        const isBack = row.rightToLeft;
        if (r === 0 && isBefore) {
          box.x = isBack ? from + own + (before - name.width) * fit : from;
          box.w = name.width * fit;
          ink.color = pass === 0 ? DARK : this.colorOf(said.color);
          this.text(batch, name, fit, pass === 0);
        }
        box.x = r === 0 && !isBack ? from + before * fit : from;
        box.w = own;
        ink.color = pass === 0 ? DARK : look.color;
        this.text(batch, row, fit, pass === 0);
      }
      if (isOver) {
        box.x = left + (free - name.width * fit) / 2;
        box.w = name.width * fit;
        box.y = top;
        ink.color = pass === 0 ? DARK : this.colorOf(said.color);
        this.text(batch, name, fit, pass === 0);
      }
    }
    return high;
  }

  /** Laid out at its own size and drawn at the one that fits, round the middle of its box. */
  private text(batch: UiBatch, lines: TextLines, fit: number, isDark: boolean): void {
    const { box, ink } = this;
    if (fit === 1) return drawUiText(batch, lines, box, ink, isDark);
    const { x, w } = box;
    const own = ink.size;
    box.swell = fit;
    box.w = w / fit;
    box.x = x + (w - box.w) / 2;
    ink.size = own / fit;
    drawUiText(batch, lines, box, ink, isDark);
    box.swell = 1;
    box.x = x;
    box.w = w;
    ink.size = own;
  }

  private colorOf(hex: string | null): readonly [number, number, number] {
    if (hex === null) return this.look.color;
    let color = this.colors.get(hex);
    if (color === undefined) {
      const [r, g, b] = [1, 3, 5].map((at) =>
        srgbToLinear(Number.parseInt(hex.slice(at, at + 2), 16) / 255),
      );
      this.colors.set(hex, (color = [r ?? 1, g ?? 1, b ?? 1]));
    }
    return color;
  }
}
const NO_INSETS: ScreenInsets = {};
