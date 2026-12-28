/**
 * What the engine's badge looks like: its mark, the bar under it and the words under that.
 *
 * **A file of its own, importing nothing, because a build reads it too.** The badge is mounted by code in a bundle, and
 * until that bundle has come the page is empty. A page that would rather begin with the badge writes `splashPlate()` into
 * its own HTML as it is built, and `createRenderer` takes that plate over where it stands instead of putting a second one
 * on top: one screen from the first paint to the first frame, and one thing to say words on.
 *
 * **Everything is scoped under the host's class**, the keyframes included, because it lives in a document the engine does
 * not own and a bare `@keyframes fade` would be a name collision with whatever the page already defined.
 */

/** Said on a page's own plate, for the badge to find it. */
export const PLATE = 'data-drift-plate';

/** Said on a plate whose game will not start. */
export const FAILED = 'data-drift-splash-failed';

/** How long the plate takes to leave. Short: this is a handoff, not a transition. */
export const SPLASH_FADE_MS = 420;

/** How the bar looks. Each is CSS, and what is left out is the badge's own. */
export interface SplashBar {
  /** What it is filled with: a colour. */
  readonly color?: string;
  /** What it is filled over. */
  readonly track?: string;
  /** How long and how thick it is: `'320px'`, `'min(420px, 60vw)'`. */
  readonly width?: string;
  readonly height?: string;
}

/** What the plate says while it stands. What is left out stays as it was. */
export interface SplashSays {
  /** One line under the bar, such as what is being fetched. '' for none. */
  readonly words?: string;
  /** How much of it is done, 0 to 1, or null where nobody can say, which is a bar that sweeps. */
  readonly done?: number | null;
  /** How the bar looks from here on. A page's own stylesheet can say the same: `--drift-splash-bar`, `-track`, `-width`, `-height`. */
  readonly bar?: SplashBar;
  /** It will not start. The bar goes and the plate stays for as long as the page does, with `words` to say why. */
  readonly failed?: boolean;
}

/**
 * The lockup. One constant string, interpolated into nothing.
 *
 * **Its own `:root` rule is dropped on the way in.** In its own file that rule sets the colour of the SVG document;
 * inlined into a page, `:root` is the *page's* html element, so the file would recolour the game it is covering and flip
 * to near-black on a machine that prefers a light scheme: an invisible mark on a black plate. The colour is set on the
 * element instead.
 */
const SPLASH_MARK = `<svg viewBox="0 0 233.30 207.08" style="color:#ececf0" aria-hidden="true" focusable="false">
<g transform="translate(27.96,0)">
<polygon points="38.04,54.65 4.00,71.67 4.00,82.07 38.04,65.05" fill="#2ac79c"/>
<polygon points="38.04,83.02 4.00,100.04 4.00,110.44 38.04,93.42" fill="#116352"/>
<polygon points="49.39,43.31 88.69,66.00 88.69,111.39 49.39,88.69" fill="#0f5b49"/>
<polygon points="88.69,66.00 128.00,43.31 128.00,88.69 88.69,111.39" fill="#1c9b7c"/>
<polygon points="88.69,20.61 128.00,43.31 88.69,66.00 49.39,43.31" fill="#35e0b0"/>
</g>
<g transform="translate(0.00,196.96)">
<path transform="translate(0.00,0.00) scale(0.04600,-0.04600)" d="M247 685H111V0H258C399 0 566 64 566 348C566 630 406 685 247 685ZM255 635C375 635 503 599 503 348C503 102 380 50 262 50H171V635Z" fill="currentColor"/>
<path transform="translate(29.37,0.00) scale(0.04600,-0.04600)" d="M309 534C236 534 189 492 161 406L156 523H106V0H164V320C192 427 231 479 304 479C322 479 335 477 350 473L361 528C347 532 329 534 309 534Z" fill="currentColor"/>
<path transform="translate(46.83,0.00) scale(0.04600,-0.04600)" d="M134 753C108 753 91 734 91 711C91 688 108 669 134 669C161 669 178 688 178 711C178 734 161 753 134 753ZM164 523H106V0H164Z" fill="currentColor"/>
<path transform="translate(59.55,0.00) scale(0.04600,-0.04600)" d="M260 695C293 695 325 687 359 672L379 715C340 733 302 743 257 743C166 743 112 691 112 609V523H21V476H112V0H170V476H300L308 523H170V607C170 669 201 695 260 695Z" fill="currentColor"/>
<path transform="translate(74.62,0.00) scale(0.04600,-0.04600)" d="M321 62C295 47 270 39 241 39C188 39 164 69 164 130V476H292L299 523H164V655L106 648V523H18V476H106V127C106 36 155 -11 234 -11C276 -11 312 1 344 22Z" fill="currentColor"/>
<path transform="translate(90.60,0.00) scale(0.04600,-0.04600)" d="M486 692H73V0H488V108H220V299H438V405H220V585H470Z" fill="#35e0b0"/>
<path transform="translate(115.19,0.00) scale(0.04600,-0.04600)" d="M366 546C298 546 247 516 204 463L193 530H70V0H212V366C241 413 273 440 314 440C350 440 372 423 372 362V0H514V386C514 486 459 546 366 546Z" fill="#35e0b0"/>
<path transform="translate(142.12,0.00) scale(0.04600,-0.04600)" d="M509 610C445 574 383 543 261 546C128 546 35 471 35 354C35 286 63 239 129 203C91 179 67 142 67 104C67 48 113 0 224 0H302C358 0 385 -22 385 -58C385 -96 359 -123 261 -123C160 -123 138 -101 138 -51H11C11 -157 64 -220 258 -220C435 -220 528 -155 528 -48C528 40 451 104 331 104H250C198 104 189 121 189 139C189 153 197 166 209 174C228 169 248 167 271 167C406 167 489 242 489 345C489 412 456 452 391 481C455 481 505 486 544 501ZM264 451C323 451 352 421 352 358C352 293 322 259 265 259C211 259 177 295 177 356C177 414 210 451 264 451Z" fill="#35e0b0"/>
<path transform="translate(167.45,0.00) scale(0.04600,-0.04600)" d="M140 803C89 803 54 767 54 720C54 673 89 637 140 637C191 637 227 673 227 720C227 767 191 803 140 803ZM212 530H70V0H212Z" fill="#35e0b0"/>
<path transform="translate(180.72,0.00) scale(0.04600,-0.04600)" d="M366 546C298 546 247 516 204 463L193 530H70V0H212V366C241 413 273 440 314 440C350 440 372 423 372 362V0H514V386C514 486 459 546 366 546Z" fill="#35e0b0"/>
<path transform="translate(207.65,0.00) scale(0.04600,-0.04600)" d="M518 277C518 446 429 546 279 546C124 546 38 422 38 262C38 96 127 -16 297 -16C380 -16 446 14 498 56L439 136C393 104 355 90 310 90C242 90 194 120 184 222H515C516 237 518 259 518 277ZM377 311H184C191 411 226 449 282 449C350 449 377 397 377 317Z" fill="#35e0b0"/>
</g>
</svg>`;

/**
 * The plate, as the packaged badge with its window taken away.
 *
 * Same flat near-black with one very soft lift behind the mark, which is what stops a full screen
 * of `#0b0b0d` reading as a page that failed to paint. Sized in `vmin` rather than the packaged
 * page's fixed pixels: that page knew its window was 420x300, and this one is asked to look
 * deliberate on a phone held upright and on an ultrawide.
 *
 * **The reset before the layout is the popover's, not decoration.** A `[popover]` element
 * carries a UA border, padding, a background and `width:fit-content`, and it is `display:none`
 * until shown — so the four resets below are what turn the browser's dialog-shaped default back
 * into a full-bleed plate. `max-width`/`max-height` are the ones that are easy to miss: the UA
 * caps a popover at the viewport minus its margin, which crops the plate by a hair on some
 * platforms and looks like a rounding fault.
 *
 * The words hang from the stack rather than stand in it, so that the mark does not move when there are some.
 */
const STYLE = `.drift-splash{position:fixed;inset:0;width:auto;height:auto;max-width:none;max-height:none;border:0;padding:0;z-index:2147483647;margin:0;display:grid;place-items:center;background:#0b0b0d;background-image:radial-gradient(60% 55% at 50% 42%,#12161a 0%,#0b0b0d 70%);color-scheme:dark;overflow:hidden;opacity:1;transition:opacity ${SPLASH_FADE_MS}ms linear}
.drift-splash[hidden]{display:none}
.drift-splash::backdrop{background:#0b0b0d}
.drift-splash[data-drift-splash-leaving]{opacity:0}
.drift-splash .drift-splash-stack{position:relative;display:grid;justify-items:center;gap:clamp(18px,3vmin,26px)}
.drift-splash svg{width:min(232px,30vmin);height:auto;animation:drift-splash-arrive 640ms cubic-bezier(0.16,0.84,0.44,1) both}
@keyframes drift-splash-arrive{from{opacity:0;transform:translateX(-16px)}to{opacity:1;transform:translateX(0)}}
.drift-splash .drift-splash-line{width:var(--drift-splash-width,min(168px,24vmin));height:var(--drift-splash-height,2px);border-radius:99px;background:var(--drift-splash-track,#1a2320);overflow:hidden;animation:drift-splash-fade 700ms 260ms both}
.drift-splash .drift-splash-line::after{content:'';display:block;width:42%;height:100%;border-radius:99px;background:linear-gradient(90deg,transparent,var(--drift-splash-bar,#35e0b0),transparent);animation:drift-splash-sweep 1500ms cubic-bezier(0.45,0,0.55,1) infinite}
.drift-splash .drift-splash-line[aria-valuenow]::after{width:calc(var(--drift-splash-done,0)*100%);background:var(--drift-splash-bar,#35e0b0);transition:width 260ms ease-out;animation:none}
.drift-splash[${FAILED}] .drift-splash-line{visibility:hidden}
.drift-splash .drift-splash-words{position:absolute;top:100%;left:50%;transform:translateX(-50%);width:min(46ch,calc(100vw - 48px));margin-top:clamp(14px,2.4vmin,20px);font:400 14px/1.5 system-ui,sans-serif;font-variant-numeric:tabular-nums;color:#a3adaa;text-align:center}
.drift-splash[${FAILED}] .drift-splash-words{color:#ececf0;font-size:16px}
@keyframes drift-splash-fade{from{opacity:0}to{opacity:1}}
@keyframes drift-splash-sweep{from{transform:translateX(-100%)}to{transform:translateX(340%)}}
@media (prefers-reduced-motion:reduce){.drift-splash svg{animation:drift-splash-fade 300ms both}.drift-splash .drift-splash-line:not([aria-valuenow])::after{animation:none;width:100%;opacity:0.5}}`;

const escaped = (words: string): string =>
  words.replace(/[&<>"]/g, (one) => `&#${one.charCodeAt(0)};`);

/** What is inside the plate. */
export const plateInside = (words = ''): string =>
  `<style>${STYLE}</style><div class="drift-splash-stack">${SPLASH_MARK}<div class="drift-splash-line" role="progressbar" aria-label="Loading"></div><div class="drift-splash-words">${escaped(words)}</div></div>`;

/**
 * The plate as HTML for a page's `<body>`, for a build to write there: the badge from the page's first paint, saying `words`
 * until `saySplash` says something else. `createRenderer` takes it over, and hides it when it would have left. **A page that
 * declines the badge declines this one with it**, and would have to take it down by itself.
 */
export const splashPlate = (words = ''): string =>
  `<div class="drift-splash" ${PLATE}>${plateInside(words)}</div>`;

/** Write what is said onto a plate. What is not said is left. */
export function writeSplash(plate: HTMLElement, { words, done, bar, failed }: SplashSays): void {
  /* A reason stays said, whatever was still on its way as it was. */
  if (failed !== true && plate.hasAttribute(FAILED)) return;
  const line = plate.querySelector<HTMLElement>('.drift-splash-line');
  const text = plate.querySelector<HTMLElement>('.drift-splash-words');
  if (text !== null && words !== undefined) text.textContent = words;
  if (bar !== undefined) {
    const { color, track, width, height } = bar;
    for (const [name, value] of [
      ['bar', color],
      ['track', track],
      ['width', width],
      ['height', height],
    ] as const)
      if (value !== undefined) plate.style.setProperty(`--drift-splash-${name}`, value);
  }
  if (line !== null && done !== undefined) {
    if (done === null) line.removeAttribute('aria-valuenow');
    else {
      const share = Math.min(1, Math.max(0, done));
      line.setAttribute('aria-valuenow', String(Math.round(share * 100)));
      line.style.setProperty('--drift-splash-done', String(share));
    }
  }
  if (failed === true) {
    plate.setAttribute(FAILED, '');
    /* Read out as it is written, which the count of what has come is not. */
    text?.setAttribute('role', 'alert');
  }
}
