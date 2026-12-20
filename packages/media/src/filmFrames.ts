/**
 * Frames that come when they are asked for, so that a game is drawn picture after picture for a film.
 */
import type { FrameSource } from '@driftengine/core';

/**
 * The frames of a film at `fps` pictures a second, given to `startLoop` as its `frameSource`.
 *
 * Each `next` has the loop take the steps that have come due and draw once, exactly one picture's time after the one
 * before, however long that one took to draw, to compress or to send somewhere. The game is the same game: whole steps of
 * its own length, drawn at the right fraction between two of them, so at 120 pictures of a game that steps 60 times every
 * other one is half way. Any rate will do, whether or not it is a whole share of the step.
 *
 * What it leaves to whoever films: the size (`renderer.lockDrawingBuffer`), copying each picture before the page
 * composites it (`stillFrame`), and a moment for the page between two pictures, without which nothing else on it moves.
 * While an engine badge holds the screen the loop draws nothing, so let it go by first.
 */
export class FilmFrames implements FrameSource {
  private waiting: ((timeMs: number) => void) | null = null;
  private drawn = 0;

  constructor(readonly fps: number) {
    if (!(fps > 0) || !Number.isFinite(fps))
      throw new RangeError(`FilmFrames: ${fps} pictures a second is not a rate.`);
  }

  /** Draw the next picture. Answers which one it was, from 0, as `ClipEncoder.addFrame` takes it. */
  next(): number {
    const draw = this.waiting;
    if (draw === null)
      throw new Error(
        'FilmFrames: nothing draws these frames. Give them to startLoop as its frameSource, and film before it is stopped.',
      );
    this.waiting = null;
    const index = this.drawn;
    this.drawn += 1;
    draw((index * 1000) / this.fps);
    return index;
  }

  requestAnimationFrame(callback: (timeMs: number) => void): number {
    this.waiting = callback;
    return 1;
  }

  cancelAnimationFrame(): void {
    this.waiting = null;
  }
}
