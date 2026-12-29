/**
 * A mouth that speaks: a line's track played on the shapes of a face, over whatever else that face does.
 *
 * Lips are on their way to a sound before anybody hears it and are slow to leave it, and a mouth that is only ever where the sound is chatters. But
 * for an M, a B and a P they have to meet, and that is what people see at once: so lips that shut do it by a clock of their own, are shut when the track
 * says so, and are over everything else there is, a jaw that is slow to leave an A among it.
 *
 * Where a mouth is is known from the track and the time alone, so it is the same at any number of pictures a second, after a pause and after a leap. The
 * one thing kept is the last picture: a line that is cut off, or begun in the middle, is gone to and not leapt to.
 *
 * What it gives up is how loud somebody speaks and what a face does between the words, which are the track's and a mood's. What would make it wrong is a
 * mesh whose shapes do not meet at rest: lips are shut by taking away what opens them.
 */
import type { FaceShape } from './awakeFace.ts';
import { MOUTH, isShort, momentAt, momentsOf, mouthAt } from './speechTrack.ts';
import type { MouthMove, SpeechTrack } from './speechTrack.ts';
import { within } from './standing.ts';

/**
 * Which shapes of a face say each of the five, by the names the mesh has, and how much of each. A number above nought puts so much of the shape on where
 * the face has less; one below takes so much of it away, whoever put it there: `round: { smile: -0.7 }`.
 *
 * What `open`, `round` and `bite` put on and what `shut` puts on take each other away without being told. A number says otherwise, and nought is none:
 * `shut: { pucker: 0 }` for a shape that keeps the lips together.
 */
export type MouthShapes = Readonly<Partial<Record<MouthMove, Readonly<Record<string, number>>>>>;

/** The five by the names `AwakeFace` has for a face, with a `round` and a `bite`, which `speechShapes` makes for a head without. */
export const SPEAKS = {
  /* As far as a jaw drops for an A: a shape that is all of it is a shout. */
  open: { jaw: 0.6 },
  wide: { smile: 0.5 },
  round: { round: 1, smile: -0.7, bare: -0.5 },
  /* A lip that is under the teeth has its jaw nearly shut, however slowly that leaves the sound before. */
  bite: { bite: 1, jaw: -0.7, bare: -0.5 },
  shut: { press: 0.9, bare: -1 },
} as const satisfies MouthShapes &
  Record<MouthMove, Partial<Record<FaceShape | 'round' | 'bite', number>>>;

/** How a mouth speaks: which shapes of its face say what, and how long before a sound and after it they are on their way. */
export interface SpeakingOptions {
  /** Which shapes say what. `SPEAKS` unless said. */
  readonly shapes?: MouthShapes;
  /** How many seconds before a sound a mouth sets out for it, to be there with it. 0.08 unless said, and a track's own is over it. Not for lips that shut. */
  readonly lead?: number;
  /** How many seconds it takes to leave one. 0.12 unless said, and a track's own is over it. Not for lips that shut. */
  readonly lag?: number;
}

const MOVES = MOUTH.length;
const [OPEN, BITE, SHUT] = [MOUTH.indexOf('open'), MOUTH.indexOf('bite'), MOUTH.indexOf('shut')];
/** What parts the lips, which is what cannot be while they are shut. */
const PARTED = ['open', 'round', 'bite'] as const;
/** How long lips take to meet and to part, in seconds: they are shut when the track says so, and from the one before to the other after they are on their way. */
const [MEETS, PARTS] = [0.07, 0.06];
/** How fast any of the five may go, a second: just over what the way to lips that shut asks for, so it holds nothing back but a leap. And how fast it goes where nobody speaks any more. */
const [LEAPS, ENDS] = [27, 8];

const goal = new Float64Array(MOVES);

/** A mouth that speaks: `step` says which line and how far into its sound they are, and `over` puts that on a face's weights. */
export class Speaking {
  /** The five of `MOUTH` as they are now, 0 to 1: for a jaw that is a joint, or a face that is no mesh. */
  readonly mouth = new Float32Array(MOVES);
  /** The same before lips that shut have had their way with the others, which a face's shapes are given one by one. */
  private readonly told = new Float32Array(MOVES);
  private readonly lead: number;
  private readonly lag: number;
  /** For each shape five numbers, what each of the five puts on or takes away. */
  private readonly goes: Float32Array;
  private readonly used: readonly number[];

  /** `names` are the shapes of the mesh in its own order, as `AwakeFace.into` takes them: null for one that has none. */
  constructor(
    names: readonly (string | null)[],
    { shapes = SPEAKS, lead = 0.08, lag = 0.12 }: SpeakingOptions = {},
  ) {
    isShort('Speaking: lead', lead);
    isShort('Speaking: lag', lag);
    this.lead = lead;
    this.lag = lag;
    this.goes = new Float32Array(
      names.flatMap((name) => (name === null ? NONE : saysOf(shapes, name))),
    );
    this.used = names.flatMap((_, i) =>
      this.goes.subarray(i * MOVES, (i + 1) * MOVES).some((each) => each !== 0) ? [i] : [],
    );
    /* A head may be without one or two of them, and speaks with what it has. One without any would say nothing, and nobody would be told. */
    if (this.used.length === 0)
      throw new Error(
        `Speaking: no shape of this face is one that speaks; it has ${names.join(', ')}, and those that do are ` +
          [...new Set(Object.values(shapes).flatMap((each) => Object.keys(each)))].join(', '),
      );
  }

  /**
   * On by `dtSec`: they say `track`, and are `seconds` into its sound, by whatever plays that. Below nought is a sound that is about to begin, for which a
   * mouth opens first. Null is nobody speaking, or no more. Answers with `mouth`.
   */
  step(dtSec: number, track: SpeechTrack | null, seconds: number): Float32Array {
    if (track === null) goal.fill(0);
    else towards(track, seconds, track.lead ?? this.lead, track.lag ?? this.lag);
    const { told, mouth } = this;
    const most = dtSec * (track === null ? ENDS : LEAPS);
    for (let k = 0; k < MOVES; k += 1) {
      const is = told[k] as number;
      told[k] = is + within((goal[k] as number) - is, -most, most);
    }
    mouth.set(told);
    /* Lips that have met are open on nothing, and a lower one that has met the upper is under no teeth. */
    const parted = 1 - (told[SHUT] as number);
    mouth[OPEN] = (told[OPEN] as number) * parted;
    mouth[BITE] = (told[BITE] as number) * parted;
    return mouth;
  }

  /** What the mouth does, put on a face's weights, in the order of its names: last, over a mood, eyes and whatever else has written there. A shape that says none of the five is left as it is. */
  over(weights: { [i: number]: number }): void {
    const { goes, told, used } = this;
    for (let u = 0; u < used.length; u += 1) {
      const i = used[u] as number;
      let much = weights[i] as number;
      let left = 1;
      for (let k = 0; k < SHUT; k += 1) {
        const by = (goes[i * MOVES + k] as number) * (told[k] as number);
        if (by > 0) much = Math.max(much, by);
        else left *= Math.max(0, 1 + by);
      }
      /* Lips that shut come after all the others, so none of those is in their way. */
      const by = (goes[i * MOVES + SHUT] as number) * (told[SHUT] as number);
      weights[i] = by > 0 ? Math.max(much * left, by) : much * left * Math.max(0, 1 + by);
    }
  }
}

const NONE: readonly number[] = MOUTH.map(() => 0);
/** What each of the five does to one shape. */
function saysOf(shapes: MouthShapes, name: string): readonly number[] {
  const told = (move: MouthMove): number | undefined => shapes[move]?.[name];
  const isParting = PARTED.some((move) => (told(move) ?? 0) > 0);
  const isShutting = (told('shut') ?? 0) > 0;
  return MOUTH.map((move) => {
    const isAgainst =
      move === 'shut' ? isParting : isShutting && PARTED.some((parted) => parted === move);
    return told(move) ?? (isAgainst ? -1 : 0);
  });
}

/** Into `goal`, where a mouth is so far into a line: at the sound there is, or as far on its way from the last or to the next as it is, whichever is more. */
function towards(track: SpeechTrack, seconds: number, lead: number, lag: number): void {
  mouthAt(track, seconds, goal);
  const { rate } = track;
  const first = Math.max(0, Math.ceil((seconds - Math.max(lag, PARTS)) * rate));
  const last = Math.min(momentsOf(track) - 1, Math.floor((seconds + Math.max(lead, MEETS)) * rate));
  for (let i = first; i <= last; i += 1) {
    const ahead = i / rate - seconds;
    for (let k = 0; k < MOVES; k += 1) {
      const takes = ahead > 0 ? (k === SHUT ? MEETS : lead) : k === SHUT ? PARTS : lag;
      const there = 1 - Math.abs(ahead) / takes;
      if (!(there > 0)) continue;
      const much = momentAt(track, i, k) * there * there * (3 - 2 * there);
      if (much > (goal[k] as number)) goal[k] = much;
    }
  }
}
