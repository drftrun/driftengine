/**
 * The whole screen, for a game that somebody's page holds in a frame.
 *
 * **The button is on the page round it, and the full screen has to be the game's own.** Where that page takes it, a phone
 * tells the frame neither where its camera is, so buttons lie under it, nor that its way back was pressed, so a game cannot
 * go back a menu; measured with Chrome 162 on Android 13. A browser that lets one page hand a press to another
 * (`delegate: 'fullscreen'` of `postMessage`) lets the game take it itself. So the game says that it can, waits for
 * `{ drift: 'fill' }`, and says how a phone is held for it, which is all that page needs where the browser cannot.
 */
import type { ScreenWay } from '@driftengine/game';

/** What this needs of a page, so that it can be tried without one. */
export interface Fillable {
  /** Calls back with each message, and whether the page round this one sent it. */
  readonly listen: (heard: (data: unknown, fromAround: boolean) => void) => void;
  /** Once the game's file was read. */
  readonly way: Promise<ScreenWay>;
  readonly fill: () => Promise<void>;
  readonly turn: (way: ScreenWay) => Promise<void>;
  readonly tell: (message: Record<string, unknown>) => void;
}

export function fillWhenAsked(page: Fillable): void {
  page.listen((data, fromAround) => {
    if (!fromAround || (data as { drift?: unknown } | null)?.drift !== 'fill') return;
    /* At once, and turned after: a press that was handed on is good for a moment, and the file may not be here yet. */
    page.fill().then(
      async () => {
        const way = await page.way;
        /* A desk has nothing to turn and says no, which is no fault. */
        if (way !== 'any') await page.turn(way).catch(() => undefined);
      },
      () => page.tell({ full: false }),
    );
  });
  void page.way.then((way) => page.tell({ screen: way }));
  page.tell({ fills: true });
}

/** This page's own. */
export function fillThisPage(way: Promise<ScreenWay>, tell: Fillable['tell']): void {
  if (parent === window) return;
  fillWhenAsked({
    listen: (heard) =>
      addEventListener('message', ({ data, source }) => heard(data, source === parent)),
    way,
    /* Written so that a browser that has not got them, as on an iPhone, says no rather than stops. */
    fill: async () => document.documentElement.requestFullscreen({ navigationUI: 'hide' }),
    turn: async (to) =>
      (screen.orientation as ScreenOrientation & { lock(to: string): Promise<void> }).lock(to),
    tell,
  });
}
