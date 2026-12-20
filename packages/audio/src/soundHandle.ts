/**
 * What a sound that was begun can be asked, and told: the same for one played through the mix and one placed in the world.
 */
import type { ScheduleClock } from './ambientLoop.ts';
import { loudnessAt } from './loudness.ts';

/**
 * A sound that is playing.
 *
 * Hold on to it to stop it, or to move a mouth by it, and let go of it whenever: it plays to its end either way, and nothing
 * has to be disposed of.
 */
export interface SoundHandle {
  /** The moment it began, in seconds of the audio clock. `Infinity` for one that has not been started. */
  readonly startedAt: number;
  /** Whether nothing more will be heard of it: it came to its end, or it was stopped and has gone. */
  readonly over: boolean;
  /**
   * How loud it is now, from 0 to 1, the loudest there is of it, going down with it as it is stopped. Read off the recording:
   * see `loudnessAt`, and ask that once as a recording is loaded so the first frame of a voice does not work it out.
   */
  readonly loudness: number;
  /**
   * It goes away over so many seconds, and at once for a hit that cuts it off. At once is eight thousandths of a second, since
   * less is a click. One that is going already can be told to go sooner, and never later.
   */
  stop(overSec?: number): void;
}

/** The least a sound takes to go, in seconds: `FADE_OUT` in the graph says why it is not nothing. */
export const LEAST_FADE = 0.008;

/** When a sound is, on the clock its mix is scheduled by: begun, going, over. What plays it has the nodes. */
export class SoundTimes {
  startedAt = Infinity;
  /** When the recording runs out. Never, for one that goes round. */
  private endsAt = Infinity;
  /** When it was told to go, its level before anybody said so, the share of that it had then, and when none of it is left. */
  private goesAt = Infinity;
  private full = 1;
  private share = 1;
  private goneAt = Infinity;

  constructor(
    private readonly clock: ScheduleClock,
    private readonly buffer: AudioBuffer,
    private readonly loop = false,
  ) {}

  begin(at: number): void {
    this.startedAt = at;
    if (!this.loop) this.endsAt = at + this.buffer.duration;
  }

  get over(): boolean {
    return this.isOver(this.clock());
  }

  private isOver(now: number): boolean {
    return now >= this.endsAt || now >= this.goneAt;
  }

  /** Whether it was told to go, from which moment on its level is nobody else's to write. */
  get going(): boolean {
    return this.goesAt < Infinity;
  }

  get loudness(): number {
    const now = this.clock();
    if (!(now >= this.startedAt) || this.isOver(now)) return 0;
    const into = now - this.startedAt;
    return loudnessAt(this.buffer, this.loop ? into % this.buffer.duration : into) * this.left(now);
  }

  /** The share of its level that is left of it at a moment. */
  private left(now: number): number {
    if (now <= this.goesAt) return this.share;
    return (this.share * (this.goneAt - now)) / (this.goneAt - this.goesAt);
  }

  /** Take `level`, which stood at `gain`, down to nothing over so many seconds, and stop the source there. */
  end(source: AudioBufferSourceNode, level: AudioParam, gain: number, overSec: number): void {
    const now = this.clock();
    const gone = now + Math.max(LEAST_FADE, overSec);
    if (this.isOver(now) || gone >= this.goneAt) return;
    /* Worked out and not read off the parameter, which for a mix being rendered has not moved yet. */
    const again = this.going;
    if (!again) this.full = gain;
    this.share = this.left(now);
    this.goesAt = now;
    this.goneAt = gone;
    level.cancelScheduledValues(now);
    /* Cancelled, the line it was going down by is gone from its beginning: one to here puts that part of it back. */
    if (again) level.linearRampToValueAtTime(this.full * this.share, now);
    else level.setValueAtTime(this.full, now);
    level.linearRampToValueAtTime(0, gone);
    source.stop(gone);
  }
}

/** A sound through the mix: its times, with the two nodes that a stop reaches. */
export class PlayedSound extends SoundTimes implements SoundHandle {
  constructor(
    clock: ScheduleClock,
    buffer: AudioBuffer,
    private readonly source: AudioBufferSourceNode,
    private readonly level: GainNode,
    private readonly gain: number,
  ) {
    super(clock, buffer);
  }

  stop(overSec = 0): void {
    this.end(this.source, this.level.gain, this.gain, overSec);
  }
}
