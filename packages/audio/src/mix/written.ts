/**
 * Where a parameter is at any moment, from what was written to it.
 *
 * `AudioParam.value` says where it is now, and only while a context runs: rendered offline, everything is written before the first
 * sample is made, and it answers what the parameter began at for all of it. A fade that is to start from where the last one had got to
 * then starts from there instead, and jumps. So what is written is remembered here, and asked.
 *
 * What it gives up is a parameter that something else writes as well, or that a node drives: those it does not know of.
 */
interface Move {
  readonly at: number;
  readonly from: number;
  readonly to: number;
  /** A straight line that long, or for `toward` how slowly it comes nearer. */
  readonly seconds: number;
  readonly isStraight: boolean;
}

/** Enough for whoever writes ahead; more than this and the oldest is long over. */
const MOST = 32;

/** What a parameter of the sound has been told to do, so that a fade can begin where the last one had got to, offline as well. */
export class Written {
  private moves: Move[] = [];
  private first: number;

  constructor(private readonly param: AudioParam) {
    this.first = param.value;
  }

  /** Begin at a value, before anything is written: it is there and does not go there. */
  begin(value: number): void {
    this.first = value;
    this.param.value = value;
  }

  valueAt(time: number): number {
    let value = this.first;
    for (const { at, from, to, seconds, isStraight } of this.moves) {
      if (at > time) break;
      const gone = time - at;
      value = isStraight
        ? gone >= seconds
          ? to
          : from + ((to - from) * gone) / seconds
        : to + (from - to) * Math.exp(-gone / seconds);
    }
    return value;
  }

  /** Forget what was to come, and stand where the last of it had got to. */
  private cut(at: number): number {
    const value = this.valueAt(at);
    const last = this.moves.filter((move) => move.at < at).at(-1);
    this.param.cancelScheduledValues(at);
    /* A straight line is written by its end, so forgetting that forgets all of it, the part before this as well: that is written again. */
    if (last?.isStraight === true && last.at + last.seconds > at)
      this.param.linearRampToValueAtTime(value, at);
    this.moves = this.moves.filter((move) => move.at < at).slice(-MOST);
    return value;
  }

  /** Nearer and nearer to a value, `seconds` for two thirds of the way. */
  toward(value: number, at: number, seconds: number): void {
    const from = this.cut(at);
    this.param.setTargetAtTime(value, at, seconds);
    this.moves.push({ at, from, to: value, seconds, isStraight: false });
  }

  /** There in a straight line, and really there. */
  line(value: number, at: number, seconds: number): void {
    const from = this.cut(at);
    this.param.setValueAtTime(from, at);
    this.param.linearRampToValueAtTime(value, at + seconds);
    this.moves.push({ at, from, to: value, seconds, isStraight: true });
  }
}
