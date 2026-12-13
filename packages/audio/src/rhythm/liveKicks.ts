import { DEEP_STEP, LOW_RATE, ORDER, countIn, weigh } from './lowEnd.ts';
import { clamp, levelAt, lowPass, type Sections } from './signal.ts';

/**
 * Kicks heard as they are played, 25 ms after each is struck.
 *
 * `kicks.ts` finds the kicks of a finished track, and what it asks needs little of the future: whether
 * the low end stopped being what came before it is known as it happens, and what the hit brought shows in
 * its first 25 ms, in how much of the sound is its own and how fast it turns. So this asks the same of
 * music as it arrives, and keeps half a second of it.
 *
 * **What it gives up against that** is what only comes later: whether the sound held, how far its pitch
 * fell, and whether something louder was about to follow. It is for what reacts in the moment, a light or
 * a camera; what is cut to music should be cut to `analyseTrack`.
 *
 * Everything is made once and `push` allocates nothing. What it hears does not depend on how the music
 * was cut into pieces, so a game at 30 frames a second hears what one at 144 does.
 */

/** What is measured of a hit in its first 25 ms. */
export const LIVE_MEASURES = [
  /** The low end's loudness after the attack, and before it, against the loudest of the last seconds. */
  'body',
  'before',
  /** The surprise against the largest of the last seconds, and the log of it against its usual size. */
  'stands',
  'novel',
  /** How much of the body is the hit's own, with what was ringing taken away. */
  'own',
  /** How fast that turns, in hundreds of crossings a second: a drum starts high, a bass note does not. */
  'turns',
  /** The onset curve of `onsetCurve.ts` as the frame that sees the hit has it, against its own largest. */
  'starts',
  /** The log, to ten, of the low end after the attack against before it. */
  'rise',
] as const;

/**
 * What each of those is worth: a logistic regression on the music `kicks.ts` was fitted to, which says
 * there what that is. On tracks left out of it, a hit heard counting within 80 ms of a real one, F is 0.88
 * on the drum-machine beats, 0.70 on the songs and 0.91 on the random beats, 25 ms after each is struck.
 * Reading how fast the bands of a spectrum rise, as this did, had 0.55 and 0.53, 60 ms after.
 */
const WEIGHTS = [6.0984, -0.9295, 2.3103, 0.5133, 1.0448, 0.7828, 3.5472, -2.1133] as const;
const BIAS = -11.285;
const KEEP = 0.7;

const HEARD_SEC = 0.5;
/** How long after an attack it is judged. */
const JUDGED_SEC = 0.025;
/** How long either side of a moment is compared for what arrived at it. */
const ARRIVES_SEC = 0.02;
const PAST_SEC = 0.029;
/** How far back an attack has to be the largest surprise, and the share of the last it has to reach. */
const APART_SEC = 0.03;
const LEAST_SHARE = 0.015;
/** An attack begins where the surprise is first this share of its largest, with no gap this long. */
const BEGINS = 0.3;
const GAP = 12;
/** What was loudest is forgotten by half in this long. */
const FORGET_SEC = 1.5;
/** How fast the usual surprise is learned, a sample. */
const LEARN = 0.0006;
const RINGING_SEC = 0.08;
/** After a gap, how long until what begins is known to. */
const UNKNOWN_SEC = 0.05;
/** One hit is one pulse. */
const AGAIN_SEC = 0.06;
/** A frame of the onset curve, how many samples apart they are, and its bins. */
const FRAME_SEC = 0.0464;
const FRAME_HOP = 16;
const BINS_HZ = [43, 172] as const;

/** A filter that remembers where it was: two second-order sections, a sample at a time. */
class Streamed {
  private readonly held: Float64Array;
  constructor(private readonly sections: Sections) {
    this.held = new Float64Array(sections.length * 4);
  }
  next(sample: number): number {
    const { held } = this;
    let value = sample;
    for (let i = 0; i < this.sections.length; i++) {
      const [b0, b1, b2, a1, a2] = this.sections[i] as Sections[number];
      const at = i * 4;
      const out =
        b0 * value +
        b1 * (held[at] as number) +
        b2 * (held[at + 1] as number) -
        a1 * (held[at + 2] as number) -
        a2 * (held[at + 3] as number);
      held[at + 1] = held[at] as number;
      held[at] = value;
      held[at + 3] = held[at + 2] as number;
      held[at + 2] = out;
      value = out;
    }
    return value;
  }
  clear(): void {
    this.held.fill(0);
  }
}

export class LiveKicks {
  /** How sure the last hit was and how loud, 0 to 1: what a pulse is made of. */
  strength = 0;
  /** Seconds from the last hit's attack to the end of what has been pushed. */
  ago = Infinity;

  private readonly step: number;
  private readonly rate: number;
  private readonly tops: Streamed;
  private readonly deeps: Streamed;
  /** Half a second and as much again, so it is moved back twice a second and not every sample. */
  private readonly low: Float64Array;
  private readonly sums: Float64Array;
  private readonly surprise: Float64Array;
  private readonly deep: Float64Array;
  private end = 0;
  private skip = 0;
  private readonly look: number;
  private readonly about: number;
  private readonly past: number;
  private readonly apart: number;
  private readonly forget: number;
  private readonly table = new Float64Array(ORDER * (ORDER + 1));
  private readonly counted = new Float64Array(ORDER * (ORDER + 1));
  private readonly weights = new Float64Array(ORDER);
  private readonly ringing: Float64Array;
  private readonly measured = new Float64Array(LIVE_MEASURES.length);
  private readonly frame: {
    readonly size: number;
    readonly bins: number;
    readonly cosine: Float64Array;
    readonly sine: Float64Array;
    readonly level: Float64Array;
    readonly phase: Float64Array;
    readonly before: Float64Array;
    /** The last five values, round and round. */
    readonly last: Float64Array;
    seen: number;
  };
  private loudest = 0;
  private largest = 0;
  private usual = 0;
  private startsMost = 0;
  private since = Infinity;
  private heard = 0;
  /** How many samples after a gap something has to begin to be known to have begun. */
  private unknown = 0;

  constructor(sampleRate: number) {
    this.step = Math.max(1, Math.floor(sampleRate / LOW_RATE));
    const rate = sampleRate / this.step;
    this.rate = rate;
    this.tops = new Streamed(lowPass(rate * 0.22, sampleRate));
    this.deeps = new Streamed(lowPass(250, rate));
    /* A whole number of deep samples and of frames, so moving back moves them all by whole steps. */
    const kept = Math.ceil((HEARD_SEC * rate) / (FRAME_HOP * DEEP_STEP)) * FRAME_HOP * DEEP_STEP;
    this.low = new Float64Array(kept * 2);
    this.sums = new Float64Array(kept * 2 + 1);
    this.surprise = new Float64Array(kept * 2);
    this.deep = new Float64Array((kept * 2) / DEEP_STEP);
    this.look = Math.round(JUDGED_SEC * rate);
    this.about = Math.round(ARRIVES_SEC * rate);
    this.past = Math.round(PAST_SEC * rate);
    this.apart = Math.round(APART_SEC * rate);
    this.forget = Math.pow(0.5, 1 / (FORGET_SEC * rate));
    this.ringing = new Float64Array(ORDER + Math.floor(this.look / DEEP_STEP) + 1);
    const size = Math.round(FRAME_SEC * rate);
    const first = Math.max(1, Math.round((BINS_HZ[0] * size) / rate));
    const bins = Math.round((BINS_HZ[1] * size) / rate) - first + 1;
    const cosine = new Float64Array(bins * size);
    const sine = new Float64Array(bins * size);
    for (let k = 0; k < bins; k++) {
      for (let i = 0; i < size; i++) {
        const window = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (size - 1));
        const turn = (2 * Math.PI * (first + k) * i) / size;
        cosine[k * size + i] = window * Math.cos(turn);
        sine[k * size + i] = -window * Math.sin(turn);
      }
    }
    this.frame = {
      size,
      bins,
      cosine,
      sine,
      level: new Float64Array(bins),
      phase: new Float64Array(bins),
      before: new Float64Array(bins),
      last: new Float64Array(5),
      seen: 0,
    };
    this.clear();
    this.unknown = 0;
  }

  /**
   * Forget everything: after a gap, where what comes next did not follow what came before. What seems to
   * begin in the first moments after it is not called a kick, because it may have been going on.
   */
  clear(): void {
    const kept = this.low.length / 2;
    this.low.fill(0);
    this.sums.fill(0);
    this.surprise.fill(0);
    this.deep.fill(0);
    this.counted.fill(0);
    this.tops.clear();
    this.deeps.clear();
    /* As though half a second of silence had been heard, so nothing below asks what is before the first. */
    this.end = kept;
    this.skip = 0;
    this.frame.level.fill(0);
    this.frame.phase.fill(0);
    this.frame.before.fill(0);
    this.frame.last.fill(0);
    this.frame.seen = 0;
    this.loudest = this.largest = this.usual = this.startsMost = 0;
    this.strength = 0;
    this.ago = this.since = Infinity;
    this.heard = 0;
    this.unknown = Math.round(UNKNOWN_SEC * this.rate);
  }

  /** The next samples, `from` to `to` of `samples`. True where a kick was heard among them. */
  push(samples: Float32Array, from = 0, to = samples.length): boolean {
    let hit = false;
    for (let i = from; i < to; i++) {
      const value = this.tops.next(samples[i] as number);
      if (this.skip === 0) hit = this.hear(value) || hit;
      this.skip = this.skip + 1 === this.step ? 0 : this.skip + 1;
    }
    return hit;
  }

  /** One sample of the low end. */
  private hear(value: number): boolean {
    if (this.end === this.low.length) this.moveBack();
    const { low, sums, surprise, about, past } = this;
    const n = this.end;
    low[n] = value;
    sums[n + 1] = (sums[n] as number) + value * value;
    const deep = this.deeps.next(value);
    if (n % DEEP_STEP === 0) this.deep[n / DEEP_STEP] = deep;
    this.end = n + 1;
    this.heard++;
    this.ago += 1 / this.rate;
    this.since += 1 / this.rate;
    if (this.heard % FRAME_HOP === 0) this.seeFrame();

    /* How far the sample whose next 20 ms are now known was from its prediction, and what arrived. */
    const i = this.end - about;
    weigh(this.counted, this.table, this.weights);
    let missed = low[i] as number;
    for (let k = 0; k < ORDER; k++) {
      missed -= (this.weights[k] as number) * (low[i - 1 - k] as number);
    }
    this.count(i, 1);
    this.count(i - past, -1);
    const arrives = levelAt(sums, i, about) - levelAt(sums, i - about, about);
    const most = Math.abs(low[i] as number) + Math.abs(low[i - 1] as number);
    surprise[i] = Math.min(Math.abs(missed), most) * Math.sqrt(Math.max(0, arrives));
    return this.judge(this.end - 1 - this.look);
  }

  private readonly valueAt = (i: number): number => this.low[i] as number;
  private count(sample: number, sign: 1 | -1): void {
    countIn(this.counted, this.valueAt, sample, sign);
  }

  /** Whether the surprise at `c`, 25 ms ago, was a kick. */
  private judge(c: number): boolean {
    const { surprise, sums, about, look, rate } = this;
    const here = surprise[c] as number;
    this.loudest = Math.max(this.loudest * this.forget, levelAt(sums, c - 1 + look - about, about));
    this.usual += (here - this.usual) * LEARN;
    const before = this.largest * this.forget;
    this.largest = Math.max(before, here);
    if (!(here > 0) || here < LEAST_SHARE * this.largest) return false;
    for (let q = 1; q <= this.apart; q++) if ((surprise[c - q] as number) >= here) return false;
    for (let q = 1; q <= look - about; q++) if ((surprise[c + q] as number) > here) return false;

    let at = c;
    for (let q = c; at - q <= GAP; q--) if ((surprise[q] as number) >= BEGINS * here) at = q;
    const loudest = this.loudest + 1e-12;
    const after = levelAt(sums, at, look);
    const quiet = levelAt(sums, at - about, about);
    const body = Math.min(1.5, after / loudest);
    const measured = this.measured;
    const { last } = this.frame;
    let starts = 0;
    for (let q = 0; q < last.length; q++) starts = Math.max(starts, last[q] as number);
    const [own, turns] = this.ownSound(at);
    measured[0] = body;
    measured[1] = Math.min(1.5, quiet / loudest);
    measured[2] = Math.min(1, here / (before + 1e-12));
    measured[3] = Math.min(6, Math.log((here + 1e-12) / (this.usual + 1e-12)));
    measured[4] = Math.min(1.5, own * body);
    measured[5] = Math.min(4, turns / 100);
    measured[6] = Math.min(1.5, starts / (this.startsMost + 1e-12));
    measured[7] = Math.min(3, Math.log10((after + 1e-6) / (quiet + 1e-6)));
    let sum = BIAS;
    for (let m = 0; m < WEIGHTS.length; m++)
      sum += (WEIGHTS[m] as number) * (measured[m] as number);
    const sure = 1 / (1 + Math.exp(-sum));
    const since = this.since - (this.end - 1 - at) / rate;
    const begun = this.heard - (this.end - 1 - at);
    if (sure < KEEP || since < AGAIN_SEC || begun < this.unknown) return false;
    this.ago = this.since = (this.end - 1 - at) / rate;
    this.strength = Math.min(1, sure * Math.min(1, body));
    return true;
  }

  /** How much of the sound from `at` is its own, 0 to 1 and over, and how often that crosses zero a second. */
  private ownSound(at: number): readonly [number, number] {
    const { deep, ringing, weights, table } = this;
    const rate = this.rate / DEEP_STEP;
    const start = Math.round(at / DEEP_STEP) - 1;
    const size = Math.round(RINGING_SEC * rate);
    const ahead = ringing.length - ORDER - 1;
    OWN_SUMS.fill(0);
    let loudest = 0;
    for (let m = start - size; m < start; m++) {
      countIn(OWN_SUMS, this.deepAt, m, 1);
      loudest = Math.max(loudest, Math.abs(deep[m] as number));
    }
    weigh(OWN_SUMS, table, weights);
    for (let i = 0; i < ORDER; i++) ringing[i] = deep[start - ORDER + i] as number;
    let own = 0;
    let whole = 0;
    let was = 0;
    let first = 0;
    let latest = 0;
    let turns = 0;
    for (let n = 0; n < ahead; n++) {
      let goesOn = 0;
      for (let i = 0; i < ORDER; i++) {
        goesOn += (weights[i] as number) * (ringing[ORDER + n - 1 - i] as number);
      }
      ringing[ORDER + n] = clamp(goesOn, -loudest, loudest);
      const value = deep[start + n] as number;
      const fresh = value - (ringing[ORDER + n] as number);
      own += fresh * fresh;
      whole += value * value;
      if (n > 1 && fresh < 0 !== was < 0) {
        latest = n - fresh / (fresh - was);
        if (turns === 0) first = latest;
        turns++;
      }
      was = fresh;
    }
    OWN[0] = Math.sqrt(own / (whole + 1e-12));
    OWN[1] =
      turns > 1 ? ((turns - 1) / (latest - first)) * rate : turns === 1 ? rate / (2 * first) : 0;
    return OWN;
  }
  private readonly deepAt = (i: number): number => this.deep[i] as number;

  /** The onset curve's next value, over the frame that ends here. See `onsetCurve.ts`. */
  private seeFrame(): void {
    const { size, bins, cosine, sine, level, phase, before, last } = this.frame;
    const start = this.end - size;
    let apart = 0;
    for (let k = 0; k < bins; k++) {
      let re = 0;
      let im = 0;
      for (let i = 0, at = k * size; i < size; i++, at++) {
        const value = this.low[start + i] as number;
        re += value * (cosine[at] as number);
        im += value * (sine[at] as number);
      }
      const now = Math.sqrt(re * re + im * im);
      const was = level[k] as number;
      if (now >= was) {
        const expected = 2 * (phase[k] as number) - (before[k] as number);
        const x = re - was * Math.cos(expected);
        const y = im - was * Math.sin(expected);
        apart += Math.sqrt(x * x + y * y);
      }
      before[k] = phase[k] as number;
      phase[k] = Math.atan2(im, re);
      level[k] = now;
    }
    last[this.frame.seen % last.length] = apart;
    this.frame.seen++;
    this.startsMost = Math.max(this.startsMost * Math.pow(this.forget, FRAME_HOP), apart);
  }

  /** The older half forgotten and the newer moved to its place. */
  private moveBack(): void {
    const kept = this.low.length / 2;
    const base = this.sums[kept] as number;
    this.low.copyWithin(0, kept);
    this.surprise.copyWithin(0, kept);
    this.deep.copyWithin(0, kept / DEEP_STEP);
    for (let i = 0; i <= kept; i++) this.sums[i] = (this.sums[kept + i] as number) - base;
    this.end = kept;
    /* Counted again from what is kept: added to and taken from for hours, it would drift. */
    this.counted.fill(0);
    const next = this.end + 1 - this.about;
    for (let m = next - this.past; m < next; m++) this.count(m, 1);
  }
}

const OWN_SUMS = new Float64Array(ORDER * (ORDER + 1));
const OWN: [number, number] = [0, 0];
