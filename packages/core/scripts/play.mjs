/**
 * A round of a game played by a script: keys held, places clicked, fingers put down, the game's own state read, pictures taken.
 *
 * `look.mjs` sees the first seconds of a game, and this sees the rest: that a round can be won, that it can be lost, that it starts
 * again, and that a thumb on a phone's glass does what it should. A project started with `npm create @driftengine` has it as
 * `npm run play`, in `scripts/play.mjs`, which is the part that knows the game:
 *
 * ```js
 * const ok = await play({ url }, async (game) => {
 *   await game.shoot('1-start');
 *   game.keys('KeyW');                                          // hold exactly this
 *   await game.until('globalThis.game.round.gathered > 0', 20); // the game's own state
 *   game.check('an orb can be reached', true);
 * });
 * ```
 *
 * **Whoever plays has to be able to see.** Keys held for a time somebody guessed win nothing but the simplest game, so a game puts what
 * its player goes by on `globalThis` while it is developed, and the script steers by that, as somebody steers by the picture.
 *
 * The keys, the pointer and the fingers are the page's own, given to it by the browser. The machine's are never touched, so a person can go on
 * working while it plays. A hardware GPU is wanted, as by `look`: a game drawn by a software rasteriser runs at a few frames a second, and nobody
 * could win it.
 */
import { mkdir } from 'node:fs/promises';
import path from 'node:path';

import { launch, requireHardwareGpu } from './browser.mjs';
import { MOBILE_DEVICE, connect, sleep } from './cdp.mjs';
import { LOOK_BACKENDS, gpuFlagsFor, lookUrl } from './look.mjs';

/** Keys whose `key` is not in their code, and the number old pages read. */
const NAMED = Object.freeze({
  Space: [' ', 32],
  Enter: ['Enter', 13],
  Escape: ['Escape', 27],
  Tab: ['Tab', 9],
  Backspace: ['Backspace', 8],
  ShiftLeft: ['Shift', 16],
  ShiftRight: ['Shift', 16],
  ControlLeft: ['Control', 17],
  ControlRight: ['Control', 17],
  AltLeft: ['Alt', 18],
  AltRight: ['Alt', 18],
  ArrowLeft: ['ArrowLeft', 37],
  ArrowUp: ['ArrowUp', 38],
  ArrowRight: ['ArrowRight', 39],
  ArrowDown: ['ArrowDown', 40],
});

/** A key by its `KeyboardEvent.code`, which is what the engine's input reads, as the browser is told of it. */
export function keyOf(code) {
  const letter = /^Key([A-Z])$/.exec(code)?.[1];
  if (letter !== undefined)
    return { code, key: letter.toLowerCase(), windowsVirtualKeyCode: letter.charCodeAt(0) };
  const digit = /^Digit(\d)$/.exec(code)?.[1];
  if (digit !== undefined) return { code, key: digit, windowsVirtualKeyCode: 48 + Number(digit) };
  const named = NAMED[code];
  if (named === undefined)
    throw new Error(
      `${code} is not a key this can press. Use KeyboardEvent.code names: KeyW, Digit1, ${Object.keys(NAMED).join(', ')}`,
    );
  return { code, key: named[0], windowsVirtualKeyCode: named[1] };
}

/**
 * What to tell the browser for the fingers on the glass to go from `before` to `after`, each a map from a finger to where it is.
 *
 * One message a finger that lands or lifts, and one for all that moved: a message that says two things at once is taken for one of them. A finger
 * that lifts is the one named, and not those that stay.
 */
export function touchesBetween(before, after) {
  const point = ([id, { x, y }]) => ({ id, x, y });
  const said = [];
  const down = new Map(before);
  for (const [id, at] of before)
    if (!after.has(id)) {
      down.delete(id);
      said.push({ type: 'touchEnd', touchPoints: down.size === 0 ? [] : [point([id, at])] });
    }
  let moved = false;
  for (const [id, at] of after) {
    const was = down.get(id);
    if (was === undefined || (was.x === at.x && was.y === at.y)) continue;
    down.set(id, at);
    moved = true;
  }
  if (moved) said.push({ type: 'touchMove', touchPoints: [...down].map(point) });
  for (const [id, at] of after)
    if (!down.has(id)) {
      down.set(id, at);
      said.push({ type: 'touchStart', touchPoints: [...down].map(point) });
    }
  return said;
}

/** Whoever plays, on one page. */
class Player {
  constructor(page, backend, isPhone, out, say) {
    this.page = page;
    this.backend = backend;
    this.isPhone = isPhone;
    this.ok = true;
    this.out = out;
    this.say = say;
    this.held = new Set();
    this.fingers = new Map();
  }

  /** Hold exactly these keys, by their codes, and let go of any other: `keys()` lets go of all. */
  async keys(...codes) {
    for (const code of [...this.held])
      if (!codes.includes(code)) {
        this.held.delete(code);
        await this.page.call('Input.dispatchKeyEvent', { type: 'keyUp', ...keyOf(code) });
      }
    for (const code of codes)
      if (!this.held.has(code)) {
        this.held.add(code);
        await this.page.call('Input.dispatchKeyEvent', { type: 'keyDown', ...keyOf(code) });
      }
  }

  /** Press a key and let go of it, beside whatever is held. */
  async tap(code, frames = 4) {
    const others = [...this.held].filter((one) => one !== code);
    await this.keys(...others, code);
    await this.page.frames(frames);
    await this.keys(...others);
    await this.page.frames(frames);
  }

  /** Click at a place, in pixels from the top left. */
  async click(x, y) {
    const at = { x, y, button: 'left', clickCount: 1 };
    await this.page.call('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y });
    await this.page.call('Input.dispatchMouseEvent', { type: 'mousePressed', ...at });
    await this.page.frames(2);
    await this.page.call('Input.dispatchMouseEvent', { type: 'mouseReleased', ...at });
    await this.page.frames(2);
  }

  /** Have exactly these fingers on the glass, each `{ x, y }` in the order of whose they are, or null for one that is not: `touch()` lifts all. */
  async touch(...points) {
    const after = new Map();
    points.forEach((at, id) => {
      if (at !== null && at !== undefined) after.set(id, at);
    });
    for (const message of touchesBetween(this.fingers, after))
      await this.page.call('Input.dispatchTouchEvent', message);
    this.fingers = after;
    await this.page.frames(2);
  }

  /** What an expression is in the page, such as `globalThis.game.round.remaining`. A promise is waited for, no longer than `answerMs`. */
  async read(expression) {
    return await this.page.eval(expression);
  }

  /** Wait until an expression is true in the page. Whether it was, within so many seconds. */
  async until(expression, seconds = 30) {
    const last = Date.now() + seconds * 1000;
    for (;;) {
      if (await this.page.eval(`Boolean(${expression})`)) return true;
      if (Date.now() > last) return false;
      await sleep(50);
    }
  }

  async wait(seconds) {
    await sleep(seconds * 1000);
  }

  /** Take a picture under this name, as a player sees it. */
  async shoot(name) {
    await this.page.frames(2);
    const file = path.join(this.out, `${this.isPhone ? 'phone' : this.backend}-${name}.png`);
    await this.page.screenshot(file);
    return file;
  }

  /** Say whether something is as it should be. One that is not fails the whole of it. */
  check(what, ok, said = '') {
    if (!ok) this.ok = false;
    this.say(
      `${ok ? 'ok  ' : 'FAIL'} ${this.isPhone ? 'phone' : this.backend}: ${what}${said === '' ? '' : ` (${said})`}`,
    );
  }
}

/**
 * Play a game that is being served at `url`: `round` is called once for each backend, with whoever plays, and once more on a phone's glass where
 * `phone` is asked for. Whether every check held and the console was silent.
 *
 * One after another and not at once, since a round is played in real time and two on one GPU are each slower.
 */
export async function play(
  {
    url,
    backends = LOOK_BACKENDS,
    phone = false,
    out = '.driftengine/play',
    width = 1280,
    height = 720,
    /** True in the page once the game can be played. */
    ready = "document.querySelector('canvas') !== null",
    bootMs = 30_000,
    /** How long a question to the page may take, in milliseconds: one that waits for ten seconds of play needs more than that. */
    answerMs = 10_000,
    /** A folder to keep the browser's compiled shaders in, for a start as somebody has it who comes back. See `launch`. */
    cache = null,
    flags = gpuFlagsFor(),
    headless = true,
    say = (line) => console.log(line),
  },
  round,
) {
  if (typeof url !== 'string') throw new Error('play: pass the address of the running game as url');
  await mkdir(out, { recursive: true });
  const browser = await launch({ flags, headless, cache });
  let ok = true;
  try {
    const client = await connect(browser.port, { timeoutMs: answerMs });
    try {
      say(`GPU: ${await requireHardwareGpu(client)}`);
      const asked = backends.map((backend) => ({ backend, isPhone: false }));
      if (phone) asked.push({ backend: backends.at(-1) ?? 'webgl2', isPhone: true });
      for (const { backend, isPhone } of asked) {
        const page = await client.page(
          lookUrl(url, backend),
          isPhone ? 390 : width,
          isPhone ? 844 : height,
          isPhone ? { device: MOBILE_DEVICE } : {},
        );
        const player = new Player(page, backend, isPhone, out, say);
        try {
          await page.settled(ready, { timeoutMs: bootMs, settleMs: 500 });
          await round(player);
          await player.keys();
          await player.touch();
        } finally {
          const complaints = [...new Set(page.complaints())];
          player.check('the console', complaints.length === 0, complaints.join('\n') || 'silent');
          ok &&= player.ok;
          await page.close();
        }
      }
    } finally {
      client.close();
    }
  } finally {
    await browser.close();
  }
  return ok;
}
