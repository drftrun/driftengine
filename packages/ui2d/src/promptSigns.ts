/**
 * The sign for what to press, drawn: a key with its letter, a mouse with its button lit, a pad's button as it looks on that pad, a finger.
 *
 * Out of boxes, circles and letters, so a game has signs for every pad and every keyboard without a picture for any of them, sharp at any size, and one a player rebinds is right at once. A game with signs of its own asks
 * `PromptFinder` for the name and draws those.
 *
 * What it gives up is the plastic: these are signs and not pictures of a controller. What would make it wrong is a font without the four shapes of one maker's buttons, which are letters here: such a one shows them in whichever font the
 * page has instead.
 */
import { srgbColor } from '@driftengine/core';
import type { GamepadFamily, Prompt, PromptFinder } from '@driftengine/core';
import type { GlyphAtlas, GlyphFace } from './glyphAtlas.ts';
import { TextLines } from './textLines.ts';
import { drawUiBox, drawUiText } from './uiBatch.ts';
import type { UiBatch, UiTextBox, UiTextInk } from './uiBatch.ts';

type Color = readonly [number, number, number];
const rgb = (r: number, g: number, b: number): Color =>
  srgbColor(r / 255, g / 255, b / 255) as unknown as Color;

/** The colours of a prompt. */
export interface PromptLook {
  /** What a key is made of, its edge, and what is written on it. */
  plate: Color;
  edge: Color;
  ink: Color;
  /** What is lit of a mouse, a cross and a stick. */
  lit: Color;
}
/** Its colours, and the letters it writes with. */
export interface PromptSignsOptions extends Partial<PromptLook> {
  readonly face?: GlyphFace;
}

/** What the four buttons of a pad are painted, by the maker. */
const PAINTED: Readonly<Partial<Record<GamepadFamily, Readonly<Record<string, Color>>>>> = {
  xbox: {
    faceDown: rgb(108, 192, 74),
    faceRight: rgb(232, 76, 66),
    faceLeft: rgb(66, 148, 232),
    faceUp: rgb(244, 186, 48),
  },
  playstation: {
    faceDown: rgb(140, 178, 236),
    faceRight: rgb(238, 112, 108),
    faceLeft: rgb(218, 138, 194),
    faceUp: rgb(98, 206, 172),
  },
};
const SHAPES: Readonly<Record<string, string>> = {
  faceDown: '✕',
  faceRight: '○',
  faceLeft: '□',
  faceUp: '△',
};
const NOTHING = [0, 0, 0, 0] as const;
const FACES = ['faceDown', 'faceRight', 'faceLeft', 'faceUp'];
/** Where each of the four is about their middle. */
const ABOUT: Readonly<Record<string, readonly [number, number]>> = {
  faceDown: [0, 1],
  faceRight: [1, 0],
  faceLeft: [-1, 0],
  faceUp: [0, -1],
  dpadDown: [0, 1],
  dpadRight: [1, 0],
  dpadLeft: [-1, 0],
  dpadUp: [0, -1],
};

/** Draws prompts without a picture. */
export class PromptSigns {
  readonly look: PromptLook;
  private readonly face: GlyphFace;
  private readonly texts = new Map<string, TextLines>();
  private readonly style = {
    face: { family: '', weight: 0 } as GlyphFace,
    size: 0,
    wrap: 0,
    density: 1,
  };
  private readonly box: UiTextBox = {
    x: 0,
    y: 0,
    w: 0,
    h: 0,
    tall: 0,
    align: 0.5,
    density: 1,
    swell: 1,
    down: 0,
  };
  private readonly ink: UiTextInk = { size: 0, color: [1, 1, 1], opacity: 1, soft: 0 };

  constructor(
    private readonly atlas: GlyphAtlas,
    private readonly finder: PromptFinder,
    { face = { family: 'system-ui, sans-serif', weight: 700 }, ...look }: PromptSignsOptions = {},
  ) {
    this.face = face;
    this.look = {
      plate: rgb(38, 42, 48),
      edge: rgb(150, 160, 172),
      ink: rgb(244, 246, 248),
      lit: rgb(255, 214, 102),
      ...look,
    };
  }

  /** How wide the sign for an action is at this height, for laying a line of words out around it. 0 for one that nothing is bound to. */
  width(action: string, height: number, density = 1): number {
    const prompt = this.finder.of(action);
    return prompt === null ? 0 : this.widthOf(prompt, height, density);
  }

  private widthOf(prompt: Prompt, high: number, density: number): number {
    switch (prompt.kind) {
      case 'key':
        return Math.max(high, this.lettered(prompt.label, high * 0.5, density).width + high * 0.62);
      case 'keys':
        return high * 1.6;
      case 'mouse':
        return high * 0.72;
      case 'pad':
        return FACES.includes(prompt.button) ||
          prompt.button.startsWith('dpad') ||
          prompt.button === 'l3' ||
          prompt.button === 'r3'
          ? high
          : Math.max(
              high * 1.3,
              this.lettered(prompt.label, high * 0.44, density).width + high * 0.7,
            );
      case 'stick':
        return high;
      case 'touch':
        return prompt.label === ''
          ? high
          : Math.max(high, this.lettered(prompt.label, high * 0.42, density).width + high * 0.7);
    }
  }

  /** The sign for an action with its top left corner at a place. Answers how wide it is. */
  draw(
    batch: UiBatch,
    action: string,
    x: number,
    y: number,
    height: number,
    opacity = 1,
    density = 1,
  ): number {
    const prompt = this.finder.of(action);
    if (prompt === null) return 0;
    const { look } = this;
    const wide = this.widthOf(prompt, height, density);
    const line = Math.max(1, height * 0.045);
    const cx = x + wide / 2;
    const cy = y + height / 2;
    switch (prompt.kind) {
      case 'key':
        this.key(batch, prompt.label, x, y, wide, height, opacity, density);
        break;
      case 'keys': {
        /* Three beside each other and one over the middle one, as they lie. */
        const each = height * 0.48;
        const step = (wide - each) / 2;
        const [up, left, down, right] = prompt.labels;
        this.key(batch, up, x + step, y, each, each, opacity, density);
        this.key(batch, left, x, y + height - each, each, each, opacity, density);
        this.key(batch, down, x + step, y + height - each, each, each, opacity, density);
        this.key(batch, right, x + step * 2, y + height - each, each, each, opacity, density);
        break;
      }
      case 'mouse': {
        const round = wide / 2;
        drawUiBox(batch, x, y, wide, height, look.plate, opacity, round, look.edge, line);
        const { button } = prompt;
        const [w, h] = [wide / 2 - line * 1.6, height * 0.36];
        if (button === 'left' || button === 'right')
          drawUiBox(
            batch,
            button === 'left' ? x + line * 1.2 : cx + line * 0.4,
            y + line * 1.6 + height * 0.06,
            w,
            h,
            look.lit,
            opacity,
            round * 0.55,
          );
        const wheel = button === 'middle';
        drawUiBox(
          batch,
          cx - height * 0.05,
          y + height * 0.14,
          height * 0.1,
          height * 0.24,
          wheel ? look.lit : look.edge,
          opacity,
          height * 0.05,
        );
        if (button === 'back' || button === 'forward')
          drawUiBox(
            batch,
            x - line,
            y + height * (button === 'forward' ? 0.42 : 0.6),
            line * 2.4,
            height * 0.15,
            look.lit,
            opacity,
            line,
          );
        break;
      }
      case 'pad':
        this.pad(batch, prompt, x, y, wide, height, line, opacity, density);
        break;
      case 'stick':
        drawUiBox(batch, x, y, height, height, look.plate, opacity, height / 2, look.edge, line);
        drawUiBox(
          batch,
          x + height * 0.2,
          y + height * 0.2,
          height * 0.6,
          height * 0.6,
          look.lit,
          opacity,
          height * 0.3,
        );
        this.letter(
          batch,
          prompt.stick === 'left' ? 'L' : 'R',
          cx,
          cy,
          height * 0.42,
          look.plate,
          opacity,
          density,
        );
        break;
      case 'touch':
        if (prompt.label !== '') {
          drawUiBox(
            batch,
            x,
            y,
            wide,
            height,
            look.plate,
            opacity * 0.8,
            height / 2,
            look.edge,
            line,
          );
          this.letter(batch, prompt.label, cx, cy, height * 0.42, look.ink, opacity, density);
          break;
        }
        /* A finger that is put down: where it is, and the ring that goes out from it. */
        drawUiBox(batch, x, y, height, height, NOTHING, opacity, height / 2, look.lit, line * 1.4);
        drawUiBox(
          batch,
          x + height * 0.27,
          y + height * 0.27,
          height * 0.46,
          height * 0.46,
          look.lit,
          opacity,
          height * 0.23,
        );
    }
    return wide;
  }

  private key(
    batch: UiBatch,
    label: string,
    x: number,
    y: number,
    w: number,
    h: number,
    opacity: number,
    density: number,
  ): void {
    const { look } = this;
    const line = Math.max(1, h * 0.05);
    /* Its side, which is what says that it goes down. */
    drawUiBox(batch, x, y + h * 0.08, w, h * 0.92, look.edge, opacity * 0.55, h * 0.2);
    drawUiBox(batch, x, y, w, h * 0.9, look.plate, opacity, h * 0.2, look.edge, line);
    this.letter(batch, label, x + w / 2, y + h * 0.45, h * 0.5, look.ink, opacity, density);
  }

  private pad(
    batch: UiBatch,
    { family, button, label }: Extract<Prompt, { kind: 'pad' }>,
    x: number,
    y: number,
    w: number,
    h: number,
    line: number,
    opacity: number,
    density: number,
  ): void {
    const { look } = this;
    const [cx, cy] = [x + w / 2, y + h / 2];
    const way = ABOUT[button];
    if (button.startsWith('dpad') && way !== undefined) {
      const arm = h * 0.32;
      drawUiBox(batch, x, cy - arm / 2, h, arm, look.edge, opacity, arm * 0.25);
      drawUiBox(batch, cx - arm / 2, y, arm, h, look.edge, opacity, arm * 0.25);
      const inner = h * 0.36;
      drawUiBox(
        batch,
        cx - arm / 2 + (way[0] * (h - arm)) / 2 - (way[0] !== 0 ? (inner - arm) / 2 : 0),
        cy - arm / 2 + (way[1] * (h - arm)) / 2 - (way[1] !== 0 ? (inner - arm) / 2 : 0),
        way[0] !== 0 ? inner : arm,
        way[1] !== 0 ? inner : arm,
        look.lit,
        opacity,
        arm * 0.25,
      );
      return;
    }
    if (FACES.includes(button)) {
      const painted = PAINTED[family]?.[button];
      if (family === 'generic' && way !== undefined) {
        /* Nobody knows what is written on it, so it is said by where it is. */
        const dot = h * 0.34;
        for (const face of FACES) {
          const at = ABOUT[face] as readonly [number, number];
          drawUiBox(
            batch,
            cx + at[0] * h * 0.31 - dot / 2,
            cy + at[1] * h * 0.31 - dot / 2,
            dot,
            dot,
            face === button ? look.lit : look.plate,
            opacity,
            dot / 2,
            look.edge,
            line,
          );
        }
        return;
      }
      drawUiBox(batch, x, y, h, h, look.plate, opacity, h / 2, painted ?? look.edge, line * 1.5);
      const shape = family === 'playstation' ? (SHAPES[button] ?? label) : label;
      this.letter(
        batch,
        shape,
        cx,
        cy,
        h * (family === 'playstation' ? 0.62 : 0.58),
        painted ?? look.ink,
        opacity,
        density,
      );
      return;
    }
    if (button === 'l3' || button === 'r3') {
      drawUiBox(batch, x, y, h, h, look.plate, opacity, h / 2, look.lit, line * 2);
      this.letter(batch, label, cx, cy, h * 0.42, look.ink, opacity, density);
      return;
    }
    /* A shoulder and a trigger, and the small ones in the middle: wide, and a trigger higher at the front. */
    const isTrigger = button === 'l2' || button === 'r2';
    drawUiBox(
      batch,
      x,
      y + h * (isTrigger ? 0.04 : 0.16),
      w,
      h * (isTrigger ? 0.92 : 0.68),
      look.plate,
      opacity,
      h * (isTrigger ? 0.4 : 0.3),
      look.edge,
      line,
    );
    this.letter(batch, label, cx, cy, h * 0.44, look.ink, opacity, density);
  }

  private lettered(text: string, size: number, density: number): TextLines {
    let lines = this.texts.get(text);
    if (lines === undefined) this.texts.set(text, (lines = new TextLines()));
    this.style.face = this.face;
    this.style.size = size;
    this.style.density = density;
    lines.set(this.atlas, text, this.style);
    return lines;
  }
  private letter(
    batch: UiBatch,
    text: string,
    cx: number,
    cy: number,
    size: number,
    color: Color,
    opacity: number,
    density: number,
  ): void {
    if (text === '') return;
    const lines = this.lettered(text, size, density);
    const { box, ink } = this;
    box.w = lines.width;
    box.x = cx - box.w / 2;
    box.h = box.tall = size * 1.2;
    box.y = cy - box.h / 2;
    box.density = density;
    ink.size = size;
    ink.color = color;
    ink.opacity = opacity;
    drawUiText(batch, lines, box, ink);
  }
}
