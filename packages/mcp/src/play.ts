import type * as Played from '@driftengine/core/scripts/play.mjs';
import type { Game, Page } from './game.ts';
import type { Content } from './protocol.ts';

/**
 * A game played by a list of steps: keys held, places clicked, time let pass, values read, pictures taken.
 *
 * The keys and the pointer are the page's own, given to it by the browser's debugging protocol. The
 * machine's are never touched, so a person can go on working while it plays.
 */
export interface Step {
  readonly keys?: readonly string[];
  readonly ms?: number;
  readonly click?: readonly number[];
  readonly drag?: readonly number[];
  /** Fingers on glass, each `[x, y, x, y]`, all at once: one is a swipe, two a pinch. */
  readonly fingers?: readonly (readonly number[])[];
  /** A gamepad held like this for `ms`, and let go of. */
  readonly pad?: Played.PadTold;
  /** `[x, y, down]`, in pixels. */
  readonly wheel?: readonly number[];
  /** `[alpha, beta, gamma]` in degrees, and it stays so. */
  readonly tilt?: readonly number[];
  readonly wait?: number;
  readonly eval?: string;
  readonly shot?: string;
}

/** The part of the installed engine's `play.mjs` this goes by. */
export type PlayModule = Pick<typeof Played, 'padScript' | 'padTold' | 'touchesBetween'>;

export const MOST_SHOTS = 6;

export interface KeyPress {
  readonly code: string;
  readonly key: string;
  readonly windowsVirtualKeyCode: number;
}

const NAMED: Readonly<Record<string, readonly [string, number]>> = {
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
};

/** A key by its `KeyboardEvent.code`, which is what the engine's input reads. */
export function keyOf(code: string): KeyPress {
  const letter = /^Key([A-Z])$/.exec(code)?.[1];
  if (letter !== undefined) {
    return { code, key: letter.toLowerCase(), windowsVirtualKeyCode: letter.charCodeAt(0) };
  }
  const digit = /^Digit(\d)$/.exec(code)?.[1];
  if (digit !== undefined) return { code, key: digit, windowsVirtualKeyCode: 48 + Number(digit) };
  const f = /^F(\d{1,2})$/.exec(code)?.[1];
  if (f !== undefined) return { code, key: code, windowsVirtualKeyCode: 111 + Number(f) };
  const named = NAMED[code];
  if (named === undefined) {
    throw new Error(
      `${code} is not a key this can press. Use KeyboardEvent.code names: KeyW, Digit1, F1, ${Object.keys(NAMED).join(', ')}`,
    );
  }
  return { code, key: named[0], windowsVirtualKeyCode: named[1] };
}

const sleep = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));

async function pointer(page: Page, type: string, x: number, y: number): Promise<void> {
  const pressed = type !== 'mouseReleased';
  await page.call('Input.dispatchMouseEvent', {
    type,
    x,
    y,
    button: 'left',
    buttons: pressed && type !== 'mouseMoved' ? 1 : 0,
    clickCount: 1,
  });
}

const pair = (at: readonly number[], from: number, what: string): [number, number] => {
  const [x, y] = [at[from], at[from + 1]];
  if (x === undefined || y === undefined) throw new Error(`${what} needs an x and a y, in pixels`);
  return [x, y];
};

/** Do the steps in order, and say what each came to. */
export async function play(
  game: Game,
  page: Page,
  steps: readonly Step[],
  signal: AbortSignal,
  tell: (done: number, said: string) => void,
  { padTold, touchesBetween }: PlayModule,
  isBare = false,
): Promise<{ readonly said: string[]; readonly pictures: Content[] }> {
  const said: string[] = [];
  const pictures: Content[] = [];
  const shoot = async (name: string): Promise<void> => {
    if (pictures.length >= MOST_SHOTS) {
      said.push(`no picture of ${name}: ${MOST_SHOTS} is the most a call takes`);
      return;
    }
    pictures.push(await game.picture(page));
    said.push(`picture ${pictures.length}: ${name}`);
  };
  for (const [i, step] of steps.entries()) {
    if (signal.aborted) break;
    tell(i, `step ${i + 1} of ${steps.length}`);
    if (step.keys !== undefined) {
      const keys = step.keys.map(keyOf);
      for (const key of keys)
        await page.call('Input.dispatchKeyEvent', { type: 'keyDown', ...key });
      await sleep(step.ms ?? 100);
      for (const key of keys) await page.call('Input.dispatchKeyEvent', { type: 'keyUp', ...key });
      said.push(`held ${step.keys.join(' and ')} for ${step.ms ?? 100} ms`);
    }
    if (step.click !== undefined) {
      const [x, y] = pair(step.click, 0, 'click');
      await pointer(page, 'mouseMoved', x, y);
      await pointer(page, 'mousePressed', x, y);
      await sleep(step.ms ?? 60);
      await pointer(page, 'mouseReleased', x, y);
      said.push(`clicked ${x}, ${y}`);
    }
    if (step.drag !== undefined) {
      const [x0, y0] = pair(step.drag, 0, 'drag');
      const [x1, y1] = pair(step.drag, 2, 'drag');
      const moves = Math.max(4, Math.round((step.ms ?? 300) / 16));
      await pointer(page, 'mouseMoved', x0, y0);
      await pointer(page, 'mousePressed', x0, y0);
      for (let m = 1; m <= moves; m++) {
        const t = m / moves;
        await page.call('Input.dispatchMouseEvent', {
          type: 'mouseMoved',
          x: x0 + (x1 - x0) * t,
          y: y0 + (y1 - y0) * t,
          button: 'left',
          buttons: 1,
        });
        await sleep(16);
      }
      await pointer(page, 'mouseReleased', x1, y1);
      said.push(`dragged from ${x0}, ${y0} to ${x1}, ${y1}`);
    }
    if (step.fingers !== undefined) {
      const ways = step.fingers.map(
        (one) => [pair(one, 0, 'a finger'), pair(one, one.length > 2 ? 2 : 0, 'a finger')] as const,
      );
      const moves = Math.max(2, Math.round((step.ms ?? 300) / 16));
      let on = new Map<number, { x: number; y: number }>();
      const go = async (t: number | null): Promise<void> => {
        const next = new Map(
          t === null
            ? []
            : ways.map(([a, b], id) => [
                id,
                { x: a[0] + (b[0] - a[0]) * t, y: a[1] + (b[1] - a[1]) * t },
              ]),
        );
        for (const told of touchesBetween(on, next))
          await page.call('Input.dispatchTouchEvent', told);
        on = next;
      };
      for (let m = 0; m <= moves; m++) {
        await go(m / moves);
        await sleep(16);
      }
      await go(null);
      said.push(`${ways.length} ${ways.length === 1 ? 'finger' : 'fingers'} over the glass`);
    }
    if (step.pad !== undefined) {
      await page.eval(padTold(step.pad));
      await sleep(step.ms ?? 100);
      await page.eval(padTold({}));
      said.push(`a gamepad held ${JSON.stringify(step.pad)} for ${step.ms ?? 100} ms`);
    }
    if (step.wheel !== undefined) {
      const [x, y] = pair(step.wheel, 0, 'wheel');
      await page.call('Input.dispatchMouseEvent', {
        type: 'mouseWheel',
        x,
        y,
        deltaX: 0,
        deltaY: step.wheel[2] ?? 100,
      });
      await sleep(50);
      said.push(`turned the wheel by ${step.wheel[2] ?? 100} at ${x}, ${y}`);
    }
    if (step.tilt !== undefined) {
      const [alpha = 0, beta = 0, gamma = 0] = step.tilt;
      await page.call('DeviceOrientation.setDeviceOrientationOverride', { alpha, beta, gamma });
      await sleep(50);
      said.push(`held the device at ${alpha}, ${beta}, ${gamma} degrees`);
    }
    if (step.wait !== undefined) {
      await sleep(step.wait);
      said.push(`waited ${step.wait} ms`);
    }
    if (step.eval !== undefined) {
      const value = await page.eval(step.eval).then(
        (result) => JSON.stringify(result) ?? 'undefined',
        (error: Error) => `threw: ${error.message}`,
      );
      said.push(`${step.eval} = ${value.length > 4000 ? `${value.slice(0, 4000)}…` : value}`);
    }
    if (step.shot !== undefined) await shoot(step.shot);
  }
  if (pictures.length === 0 && !isBare) await shoot('where it ended');
  return { said, pictures };
}
