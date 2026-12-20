/**
 * What the engine draws over a game, said to whoever cannot see it.
 *
 * A canvas is one picture to a screen reader. So the same words and the same buttons are kept beside it as elements nobody
 * sees, made again when what is on the screens is something else, and a press on one of those is a press on the screen. The
 * keys stay with the screen itself: none of these takes the focus by itself.
 */
import type { Interface } from './layer.ts';
import { wordsOf } from './words.ts';

/** Seconds between one reading and the next: a score that runs is not read to anybody a hundred times a second. */
const EVERY = 0.3;

export class ScreenReader {
  private readonly room: HTMLElement;
  private revision = -1;
  private wait = 0;

  constructor(
    parent: HTMLElement,
    private readonly face: Interface,
  ) {
    // platform: browser default — a reader reads elements of the page, and where there is no page there is none
    const room = document.createElement('div');
    room.className = 'game-screens-said';
    room.style.cssText =
      'position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap;pointer-events:none';
    room.setAttribute('role', 'region');
    room.setAttribute('aria-live', 'polite');
    this.room = room;
    parent.append(room);
  }

  frame(dt: number): void {
    this.wait -= dt;
    if (this.wait > 0 || this.face.revision === this.revision) return;
    this.wait = EVERY;
    this.revision = this.face.revision;
    const made: HTMLElement[] = [];
    const put = (words: string, press: (() => void) | null, pale = false): void => {
      // platform: browser default — the words of a screen as elements, for the same reader
      const one = document.createElement(press === null ? 'p' : 'button');
      one.textContent = words;
      if (press !== null) {
        one.tabIndex = -1;
        if (pale) one.setAttribute('aria-disabled', 'true');
        one.addEventListener('click', press);
      }
      made.push(one);
    };
    for (const { words, press } of this.face.hud.read()) put(words, press);
    for (const { made: screen, part } of this.face.read()) {
      const words = wordsOf(part);
      if (words === '') continue;
      if (part.ui.interactive) put(words, () => this.face.press(screen, part), !part.holds);
      else if (part.type === 'text') put(words, null);
    }
    this.room.replaceChildren(...made);
  }

  dispose(): void {
    this.room.remove();
  }
}
