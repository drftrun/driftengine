/**
 * What was found of somebody who is watched: each kind of fault once for each joint, how long it lasted, where it was worst and when.
 *
 * **One or two pictures of some of them are a blur**, so a fault is kept only once it has gone on for so long without a break, and then with all of that. What was shorter is told to whoever listens and is not in `found`. It goes by time and not by pictures: at 144 of them a second three are nothing, and at 30 they are a tenth
 * of one.
 *
 * What it gives up is what comes and goes in every other picture, which is never long enough: `shakes` is for that. What would make it wrong is a fault that is one for a moment only and is given a time to last.
 */

/** What is looked for in what is drawn, and what each is told in. */
export type FaultKind =
  /** Somewhere else in one picture, in millimetres from where it was going, and more than what it was given is. */
  | 'leaps'
  /** Faster than a person's goes, in metres a second. */
  | 'races'
  /** There and back from each picture to the next: how far to either side of its middle, in millimetres. */
  | 'shakes'
  /** Turning otherwise than a picture ago, more than what it was given does, in degrees. */
  | 'jerks'
  /** On the ground and going along it, in millimetres a second, and neither coming down nor leaving. */
  | 'slides'
  /** The hips lower on one foot than on the other, or one foot farther out than the other, step after step, in millimetres. */
  | 'limps'
  /** A foot that carries somebody on the other one's side of their hips, step after step, in millimetres. */
  | 'crosses'
  /** In the ground, or a body that stands with both feet over it, in millimetres. */
  | 'sinks'
  | 'floats'
  /** Past its limit, in degrees. */
  | 'past'
  /** What they hold beside the hand that has it, in millimetres. */
  | 'drops'
  /** Where a limb is sent, out of its reach: too far for it out straight or too near for it folded, in millimetres. */
  | 'misses'
  /** A limb in the rest of them, in millimetres. */
  | 'inside'
  /** Not a number, in what the watch was told. */
  | 'lost';
/** One thing that was found: which joint, how much, when, and a sentence for a test to fail with. */
export interface FigureFound {
  readonly kind: FaultKind;
  /** The joint, or the limb, by name. */
  readonly name: string;
  /** How much where it is worst, in what its kind is told in, and when that was. */
  readonly much: number;
  readonly seconds: number;
  /** For how many pictures it was so, without those that were over before they counted. */
  readonly pictures: number;
  readonly says: string;
}
/** A fault in the picture it is seen in: see `WatchOptions.onFault`. The same object each time, written to again. */
export interface FigureFault {
  readonly kind: FaultKind;
  readonly name: string;
  /** The joint by its place in the skeleton, or -1 for what is no joint of its own: both feet, a limb. */
  readonly joint: number;
  /** How much in this picture, and which second of it all that is. */
  readonly much: number;
  readonly seconds: number;
  /** For how many pictures without a break it has been so, this one included. */
  readonly pictures: number;
  /** Whether that is long enough for `found` to have it. */
  readonly isFound: boolean;
}

/** How long each lasts before it is one, in seconds: nothing of those that are seen in a single picture. A hair less than three pictures of sixty, and twelve. */
const LASTS: Readonly<Record<FaultKind, number>> = {
  leaps: 0,
  races: 0,
  shakes: 0,
  jerks: 0,
  slides: 0.045,
  limps: 0,
  crosses: 0,
  sinks: 0.045,
  floats: 0.195,
  past: 0.045,
  drops: 0,
  misses: 0.045,
  inside: 0.045,
  lost: 0,
};
const UNIT: Readonly<Record<FaultKind, string>> = {
  leaps: 'mm off the way it was going',
  races: 'm/s',
  shakes: 'mm there and back between pictures',
  jerks: 'degrees off the way it was turning',
  slides: 'mm/s along the ground it stands on',
  limps: 'mm otherwise on one foot than on the other',
  crosses: 'mm over on the side of the other foot while it carries them',
  sinks: 'mm in the ground',
  floats: 'mm over the ground',
  past: 'degrees past where it goes',
  drops: 'mm beside the hand that has it',
  misses: 'mm out of its reach',
  inside: 'mm inside of them',
  lost: 'is not a number',
};

interface Fault {
  readonly kind: FaultKind;
  readonly name: string;
  much: number;
  seconds: number;
  pictures: number;
  /** The run it is in: the picture it was seen in last, how long that has gone on, and the worst of it. */
  at: number;
  lasts: number;
  run: number;
  runMuch: number;
  runSeconds: number;
}

/** The faults of one body, as they are said picture by picture. */
export class Faults {
  private readonly all = new Map<string, Fault>();
  private picture = 0;
  private seconds = 0;
  private lasted = 0;
  private readonly heard = {
    kind: 'lost' as FaultKind,
    name: '',
    joint: -1,
    much: 0,
    seconds: 0,
    pictures: 0,
    isFound: false,
  };

  constructor(private readonly tells: ((fault: FigureFault) => void) | undefined) {}

  /** Another picture, so long after the last. */
  next(dtSec: number, seconds: number): void {
    this.picture += 1;
    this.lasted = dtSec;
    this.seconds = seconds;
  }
  /** What went on until now does not go on. */
  breaks(): void {
    this.picture += 1;
  }

  /** So it is in this picture. `lasts` is how long before it is a fault, where that is not what its kind says. */
  says(
    kind: FaultKind,
    name: string,
    joint: number,
    much: number,
    lasts: number = LASTS[kind],
  ): void {
    const key = `${kind} ${name}`;
    let one = this.all.get(key);
    if (one === undefined) {
      one = {
        kind,
        name,
        much: 0,
        seconds: 0,
        pictures: 0,
        at: -9,
        lasts: 0,
        run: 0,
        runMuch: 0,
        runSeconds: 0,
      };
      this.all.set(key, one);
    }
    if (one.at < this.picture - 1) one.lasts = one.run = one.runMuch = 0;
    one.at = this.picture;
    one.lasts += this.lasted;
    one.run += 1;
    if (much > one.runMuch) {
      one.runMuch = much;
      one.runSeconds = this.seconds;
    }
    const isFound = one.lasts >= lasts;
    if (isFound) {
      /* All of it, from its first picture on, the moment it has gone on for long enough. */
      one.pictures += one.run > 1 && one.lasts - this.lasted < lasts ? one.run : 1;
      if (one.runMuch > one.much) {
        one.much = one.runMuch;
        one.seconds = one.runSeconds;
      }
    }
    if (this.tells === undefined) return;
    const { heard } = this;
    heard.kind = kind;
    heard.name = name;
    heard.joint = joint;
    heard.much = much;
    heard.seconds = this.seconds;
    heard.pictures = one.run;
    heard.isFound = isFound;
    this.tells(heard);
  }

  /** Everything that was wrong so far, the worst first beside what is let by. */
  found(lets: Readonly<Record<FaultKind, number>>): readonly FigureFound[] {
    return [...this.all.values()]
      .filter(({ pictures }) => pictures > 0)
      .map(({ kind, name, much, seconds, pictures }) => {
        const told = much >= 100 || kind === 'slides' ? much.toFixed(0) : much.toFixed(1);
        const says =
          kind === 'lost'
            ? `"${name}" ${UNIT.lost} at ${seconds.toFixed(2)} s`
            : `"${name}" ${kind}: ${told} ${UNIT[kind]} at ${seconds.toFixed(2)} s, in ${pictures} picture${pictures === 1 ? '' : 's'}`;
        return { kind, name, much, seconds, pictures, says };
      })
      .sort((a, b) => b.much / Math.max(lets[b.kind], 1) - a.much / Math.max(lets[a.kind], 1));
  }

  clear(): void {
    this.all.clear();
    this.picture = 0;
  }
}
