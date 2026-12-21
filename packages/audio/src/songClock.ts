/**
 * Where a song is, worked out from the clock it was begun on.
 *
 * A source will not say where it has got to, so this keeps count: from where, since when, how fast, and between which two
 * places it goes round. It has no nodes and reads no clock of its own.
 */
export class SongClock {
  /** The place it goes round from and the one it turns at. A song that is not started has neither yet. */
  loopStart = 0;
  loopEnd = Infinity;
  /**
   * The seconds of it that had been played at `since`, counted on past every turn: layers of different lengths are each
   * somewhere else in their own, and only the whole count says where.
   */
  private played = 0;
  /** `Infinity` while it does not go: not begun, or held. */
  private since = Infinity;
  /** The speed it is on its way to, the one it had when that was asked, and when that was. */
  private rate = 1;
  private was = 1;
  private turned = 0;

  /** `settle` is the time constant a source's speed is brought to its new value with, in seconds. */
  constructor(private readonly settle: number) {}

  get speed(): number {
    return this.rate;
  }

  /** How long until it is heard, for one begun a little ahead. 0 for one that does not go. */
  startsIn(now: number): number {
    return this.since < Infinity ? Math.max(0, this.since - now) : 0;
  }

  /** It is begun at a moment, with so much of it played, at its full speed at once. */
  begin(at: number, played: number): void {
    this.since = at;
    this.played = played;
    this.was = this.rate;
  }

  /** It stays where it has got to, until it is begun again. */
  hold(now: number): void {
    this.played = this.playedBy(now);
    this.since = Infinity;
  }

  goesRound(from: number, to: number): void {
    this.loopStart = from;
    this.loopEnd = to;
  }

  /** The seconds of it that have been played by `now`. */
  playedBy(now: number): number {
    if (now <= this.since) return this.played;
    /* The speed goes to its new value as exp(-t / settle), so what it was still short of it by is the area under that. */
    const left = (at: number): number => Math.exp(-Math.max(0, at - this.turned) / this.settle);
    const short = (this.was - this.rate) * this.settle * (left(this.since) - left(now));
    return this.played + this.rate * (now - this.since) + short;
  }

  /** Its speed is another from `now`. */
  turn(now: number, rate: number): void {
    const was = this.rate + (this.was - this.rate) * Math.exp(-(now - this.turned) / this.settle);
    if (now > this.since) {
      this.played = this.playedBy(now);
      this.since = now;
    }
    this.was = was;
    this.rate = rate;
    this.turned = now;
  }

  /** Where in the song so many seconds of playing it come to. */
  placeOf(played: number): number {
    return placeInLoop(played, this.loopStart, this.loopEnd);
  }
}

/** Where a song is after `played` seconds of it, when what comes before `start` is played once and it goes round to `end`. */
export function placeInLoop(played: number, start: number, end: number): number {
  if (played < end) return played;
  return start + ((played - start) % (end - start));
}
