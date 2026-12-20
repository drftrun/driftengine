/** A screen that is laid out, drawn into a batch: parents before what is in them, so that what is later is over what is sooner. */
import { drawUiBox, drawUiPicture, drawUiText, setUiClip } from '@driftengine/ui2d/interface';
import type { UiRect } from '@driftengine/ui2d';
import type { UiBatch, UiTextBox, UiTextInk } from '@driftengine/ui2d/interface';
import type { Made } from './made.ts';
import type { BarLook, BoxLook, Part, SetLook, TextLook } from './parts.ts';
import type { Ink } from './style.ts';

const BLACK: Ink = Float32Array.of(0, 0, 0, 1);
const WHITE: Ink = Float32Array.of(1, 1, 1, 1);
/** The colour something is drawn in now, refilled for each. */
const now: Ink = new Float32Array(4);

function between(a: Ink, b: Ink, part: number): Ink {
  for (let i = 0; i < 4; i += 1)
    now[i] = (a[i] as number) + ((b[i] as number) - (a[i] as number)) * part;
  return now;
}

/** What it is drawn into, and the line of a pixel of the device, which letters stand on. */
export interface Painting {
  readonly batch: UiBatch;
  /** Device pixels to a pixel of the screen that is drawn. */
  density: number;
  /** The line round what the keys are on, or 0 where nothing says where they are. */
  focusWidth: number;
  focusInk: Ink;
  focus: Part | null;
}

export function paintMade(made: Made, to: Painting, opacity: number): void {
  setUiClip(to.batch, -1e9, -1e9, 1e9, 1e9);
  paintPart(made.root, to, opacity, -1e9, -1e9, 1e9, 1e9);
}

function paintPart(
  part: Part,
  to: Painting,
  opacity: number,
  left: number,
  top: number,
  right: number,
  bottom: number,
): void {
  const { ui } = part;
  if (ui.hidden) return;
  const { x, y, w, h } = ui.rect;
  const { batch } = to;
  const seen = part.holds ? opacity : opacity * part.pale;
  if (part.box !== null) paintBox(batch, part.box, part, x, y, w, h, seen);
  if (part.image !== null && part.image.file.slot >= 0)
    drawUiPicture(
      batch,
      part.image.file.slot,
      x,
      y,
      w,
      h,
      part.image.ink,
      seen * part.image.opacity,
      part.image.radius,
    );
  if (part.text !== null) paintText(batch, part.text, ui.rect, seen, to.density);
  if (part.bar !== null) paintBar(batch, part.bar, x, y, w, h, seen);
  if (part.set !== null)
    if (part.set.slider) paintSlider(batch, part.set, part, x, y, w, h, seen);
    else paintSwitch(batch, part.set, x, y, w, h, seen);
  if (ui.clip) {
    const cl = Math.max(left, x);
    const ct = Math.max(top, y);
    const cr = Math.min(right, x + w);
    const cb = Math.min(bottom, y + h);
    setUiClip(batch, cl, ct, cr, cb);
    for (let i = 0; i < part.parts.length; i += 1)
      paintPart(part.parts[i] as Part, to, seen, cl, ct, cr, cb);
    paintScroll(batch, part, x, y, w, h, seen);
    setUiClip(batch, left, top, right, bottom);
  } else
    for (let i = 0; i < part.parts.length; i += 1)
      paintPart(part.parts[i] as Part, to, seen, left, top, right, bottom);
  if (to.focus === part && to.focusWidth > 0) {
    const round = (part.box?.radius ?? 6) + to.focusWidth + 2;
    const off = to.focusWidth + 2;
    /* Round something in a list it goes over the list's edge, where it would be a line at the top and none at the sides. */
    setUiClip(batch, left - off, top - off, right + off, bottom + off);
    drawUiBox(
      batch,
      x - off,
      y - off,
      w + off * 2,
      h + off * 2,
      CLEAR,
      opacity,
      round,
      to.focusInk,
      to.focusWidth,
    );
    setUiClip(batch, left, top, right, bottom);
  }
}

const CLEAR: Ink = new Float32Array(4);

function paintBox(
  batch: UiBatch,
  box: BoxLook,
  part: Part,
  x: number,
  y: number,
  w: number,
  h: number,
  seen: number,
): void {
  if (box.lifted) drawUiBox(batch, x, y + 7, w, h, BLACK, seen * 0.34, box.radius, BLACK, 0, 22);
  /* One that is only words is a light behind them while it is pointed at. */
  const opacity = part.own && box.opacity === 0 ? part.lit * 0.5 : box.opacity;
  if (opacity > 0 || box.lineWidth > 0) {
    const lit = between(box.ink, box.hovered, part.lit);
    const ink = part.down > 0 ? between(lit, box.pressed, part.down) : lit;
    ink[3] = opacity;
    drawUiBox(batch, x, y, w, h, ink, seen, box.radius, box.line, box.lineWidth);
  }
  const picture = box.picture;
  if (picture === null || picture.slot < 0 || picture.height === 0 || h <= 0) return;
  /* Fills it, and is cut where it is the other shape. */
  const own = picture.width / picture.height;
  const shape = w / h;
  const u = own > shape ? (1 - shape / own) / 2 : 0;
  const v = own > shape ? 0 : (1 - own / shape) / 2;
  drawUiPicture(batch, picture.slot, x, y, w, h, WHITE, seen, box.radius, u, v, 1 - u, 1 - v);
}

/* Refilled for each text: what `drawUiText` reads. */
const box: UiTextBox = { x: 0, y: 0, w: 0, h: 0, tall: 0, align: 0, density: 0, swell: 1, down: 0 };
const pen: UiTextInk = { size: 0, color: BLACK, opacity: 1, soft: 0 };

function paintText(
  batch: UiBatch,
  text: TextLook,
  rect: UiRect,
  seen: number,
  density: number,
): void {
  const { lines } = text;
  box.x = rect.x;
  box.y = rect.y;
  box.w = rect.w;
  box.h = rect.h;
  box.tall = text.tall;
  box.align = text.align;
  box.density = density;
  box.swell = text.swell;
  pen.size = text.size;
  if (text.edge) {
    /* A shadow a little under it, and a tight dark line round it: read over snow, and over a white wall in the sun. */
    pen.color = BLACK;
    pen.opacity = seen * 0.62;
    pen.soft = 1;
    box.down = 1.2;
    drawUiText(batch, lines, box, pen, true);
    pen.opacity = seen * 0.5;
    pen.soft = 0.34;
    box.down = 0;
    drawUiText(batch, lines, box, pen, true);
  }
  pen.color = text.ink;
  pen.opacity = seen;
  pen.soft = 0;
  box.down = 0;
  drawUiText(batch, lines, box, pen);
}

function paintBar(
  batch: UiBatch,
  bar: BarLook,
  x: number,
  y: number,
  w: number,
  h: number,
  seen: number,
): void {
  const round = h / 2;
  drawUiBox(batch, x, y, w, h, bar.back, seen, round);
  /* Over the empty part and not in place of it: it is seen through. */
  if (bar.lineWidth > 0) drawUiBox(batch, x, y, w, h, CLEAR, seen, round, bar.line, bar.lineWidth);
  if (bar.trail && bar.lost > bar.part + 0.002)
    fillBar(batch, bar, bar.lost, WHITE, seen * 0.75, x, y, w, h);
  fillBar(batch, bar, Math.max(0, bar.part), bar.ink, seen, x, y, w, h);
}

function fillBar(
  batch: UiBatch,
  bar: BarLook,
  part: number,
  ink: Ink,
  opacity: number,
  x: number,
  y: number,
  w: number,
  h: number,
): void {
  const wide = w * part;
  if (wide > 0.5) drawUiBox(batch, bar.flip ? x + w - wide : x, y, wide, h, ink, opacity, h / 2);
}

function paintSwitch(
  batch: UiBatch,
  set: SetLook,
  x: number,
  y: number,
  w: number,
  h: number,
  seen: number,
): void {
  drawUiBox(batch, x, y, w, h, between(set.back, set.ink, set.part), seen, h / 2);
  const knob = h - 6;
  drawUiBox(batch, x + 3 + (w - h) * set.part, y + 3, knob, knob, WHITE, seen, knob / 2);
}

/** How wide the knob of a slider is: where it can go is so much less than how wide the slider is. */
export const knobOf = (h: number): number => Math.min(22, h);

function paintSlider(
  batch: UiBatch,
  set: SetLook,
  part: Part,
  x: number,
  y: number,
  w: number,
  h: number,
  seen: number,
): void {
  const knob = knobOf(h);
  const at = x + (w - knob) * set.part;
  const middle = y + h / 2;
  drawUiBox(batch, x, middle - 3, w, 6, set.back, seen, 3);
  drawUiBox(batch, x, middle - 3, at + knob / 2 - x, 6, set.ink, seen, 3);
  const grown = knob * (1 + 0.12 * Math.max(part.lit, part.down));
  drawUiBox(
    batch,
    at + (knob - grown) / 2,
    middle - grown / 2,
    grown,
    grown,
    WHITE,
    seen,
    grown / 2,
  );
}

/** Where in it a list is, at its edge, while there is more of it than is seen. */
function paintScroll(
  batch: UiBatch,
  part: Part,
  x: number,
  y: number,
  w: number,
  h: number,
  seen: number,
): void {
  const { ui } = part;
  const row = ui.direction === 'row';
  const room = row ? w : h;
  const whole =
    (row ? ui.contentSpanX + ui.paddingRight : ui.contentSpanY + ui.paddingBottom) +
    (row ? ui.paddingLeft : ui.paddingTop);
  if (whole <= room + 1) return;
  const long = Math.max(18, (room * room) / whole);
  const at = ((row ? ui.scrollX : ui.scrollY) / (whole - room)) * (room - long);
  if (row) drawUiBox(batch, x + at, y + h - 5, long, 4, WHITE, seen * 0.35, 2);
  else drawUiBox(batch, x + w - 5, y + at, 4, long, WHITE, seen * 0.35, 2);
}
