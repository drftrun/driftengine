/**
 * Who speaks now: one line at a time for each speaker, who may interrupt whom, and the music stepping back while somebody does.
 *
 * A game asks for a line whenever something happens, and three things happen at once. So a line waits its turn, or cuts off a lesser one, or is dropped when its moment has gone: a guard who says that he heard something may be
 * interrupted by his alarm and never by another guess. What decides is a number each line has, its rank, unless a game says otherwise.
 *
 * A line that nobody recorded is said as well, for as long as it takes to read, so that a game is played with its words long before it has its voices.
 *
 * What it gives up is two takes of one line and lines that are put together from parts. What would make it wrong is a line whose sound comes late: it is on its way from when it is asked for, and holds its place while it is;
 * `prepare` has it there before.
 */
import { LEAST_FADE } from './soundHandle.ts';
import type { MixConsole } from './mix/console.ts';
import { loudnessAt } from './loudness.ts';

/** What of a line this has to know: `Said` of `@driftengine/core`, and anything else that has as much. */
export interface Speakable {
  readonly line: string;
  readonly who: string;
  readonly recording: string | null;
  /** How long it takes where there is no recording. */
  readonly seconds: number;
}
/** How much a line matters, how long it may wait and how loud it is. */
export interface SayOptions {
  /** A higher one cuts off a lower one. 0 where absent. */
  readonly rank?: number;
  /** How long it may wait for its turn, in seconds, before nobody wants to hear it any more. For ever where absent. */
  readonly waits?: number;
  /** 1 where absent. */
  readonly volume?: number;
}
/** A line that is being said, or was. */
export interface Voice<Line extends Speakable = Speakable> {
  readonly said: Line;
  readonly rank: number;
  /** Seconds into it: what a mouth and a subtitle go by. Less than nought while it is about to begin. */
  readonly at: number;
  readonly seconds: number;
  /** How loud it is now, from 0 to 1. */
  readonly loudness: number;
  readonly isOver: boolean;
}
/** What plays a line, and what steps back for it. */
export interface VoicesOptions<Line extends Speakable> {
  /** A recording as samples: fetched and decoded by whoever knows where they are. */
  readonly load: (recording: string) => Promise<AudioBuffer>;
  /** Which bus they are heard through: `voice` where absent. */
  readonly bus?: string;
  /** Which buses step back while somebody speaks, and to how much of what they are: music to two fifths where absent. */
  readonly ducks?: Readonly<Record<string, number>>;
  /** Whom a line shares the word with: only one of those speaks at a time. Each speaker by themselves where absent; one name for all of them is a stage where nobody talks over another. */
  readonly floorOf?: (line: Line) => string;
  /** Whether `next` may cut `now` off. Where its rank is higher, where absent. */
  readonly mayCut?: (
    now: Voice<Line>,
    next: { readonly said: Line; readonly rank: number },
  ) => boolean;
  /** Where a speaker is heard from: a node of the mix's own, such as a placed source. The bus where absent or undefined. */
  readonly into?: (line: Line) => AudioNode | undefined;
  /** A line began, was cut off, or came to its end: for its subtitle. */
  readonly onBegin?: (voice: Voice<Line>) => void;
  readonly onEnd?: (voice: Voice<Line>, wasCut: boolean) => void;
  /** Recordings that are kept once they were said. 24 where absent. */
  readonly keeps?: number;
}

/** How fast the music goes back and comes again, how long after the last word it waits, and how fast somebody is cut off, in seconds. */
const [AWAY, BACK, LINGERS, CUTS] = [0.25, 0.8, 0.4, 0.07];
/** Between two lines of one speaker. */
const BREATH = 0.12;

class Turn<Line extends Speakable> implements Voice<Line> {
  buffer: AudioBuffer | null = null;
  isReady = false;
  begins = Infinity;
  isOver = false;
  source: AudioBufferSourceNode | null = null;
  level: GainNode | null = null;

  constructor(
    private readonly mix: MixConsole,
    readonly said: Line,
    readonly rank: number,
    readonly until: number,
    readonly volume: number,
  ) {}
  get seconds(): number {
    return this.buffer?.duration ?? this.said.seconds;
  }
  get at(): number {
    return this.mix.scheduleAt() - this.begins;
  }
  get loudness(): number {
    const { at, buffer } = this;
    return this.isOver || buffer === null || at < 0 || at > buffer.duration
      ? 0
      : loudnessAt(buffer, at);
  }
}
interface Floor<Line extends Speakable> {
  now: Turn<Line> | null;
  /** When the next may begin. */
  freeAt: number;
  readonly waiting: Turn<Line>[];
}

/** Who speaks when: one line at a time for each speaker, and the music back while they do. */
export class Voices<Line extends Speakable = Speakable> {
  private readonly floors = new Map<string, Floor<Line>>();
  private readonly buffers = new Map<string, Promise<AudioBuffer>>();
  private isDucked = false;
  private quietAt = Infinity;
  private readonly bus: string;
  private readonly ducks: readonly (readonly [bus: string, to: number])[];

  constructor(
    private readonly mix: MixConsole,
    private readonly options: VoicesOptions<Line>,
  ) {
    this.bus = options.bus ?? 'voice';
    this.ducks = Object.entries(options.ducks ?? { music: 0.4 });
    if (this.ducks.some(([name]) => name === this.bus))
      throw new Error(`Voices: ${this.bus} is where they are heard, and cannot step back for them`);
  }

  /** Have a line's recording there before it is said. */
  async prepare(...lines: readonly Line[]): Promise<void> {
    await Promise.all(
      lines.flatMap(({ recording }) => (recording === null ? [] : [this.fetched(recording)])),
    );
  }

  /** Somebody wants to say a line. It is said now, or in its turn, and may never be: `onBegin` says when it is. */
  say(said: Line, { rank = 0, waits = Infinity, volume = 1 }: SayOptions = {}): Voice<Line> {
    const { mix, options } = this;
    const now = mix.scheduleAt();
    const key = options.floorOf?.(said) ?? said.who;
    let floor = this.floors.get(key);
    if (floor === undefined) this.floors.set(key, (floor = { now: null, freeAt: 0, waiting: [] }));
    const turn = new Turn<Line>(mix, said, rank, now + waits, volume);
    if (said.recording === null) turn.isReady = true;
    else
      void this.fetched(said.recording).then(
        (buffer) => {
          turn.buffer = buffer;
          turn.isReady = true;
        },
        (error: unknown) => {
          /* A voice that is not there is no reason to lose the words. */
          turn.isReady = true;
          console.warn(`Voices: "${said.line}" is said without its recording: ${String(error)}`);
        },
      );
    /* The higher first, and of the same rank who came first. */
    const at = floor.waiting.findIndex((other) => other.rank < rank);
    floor.waiting.splice(at < 0 ? floor.waiting.length : at, 0, turn);
    const speaking = floor.now;
    const mayCut =
      options.mayCut ??
      ((a: Voice<Line>, b: { readonly rank: number }): boolean => b.rank > a.rank);
    if (speaking !== null && floor.waiting[0] === turn && mayCut(speaking, turn))
      this.cut(floor, now);
    this.step();
    return turn;
  }

  /** Who speaks on a speaker's floor now, or null. */
  now(who: string): Voice<Line> | null {
    return this.floors.get(who)?.now ?? null;
  }
  /** Whether anybody does, or is about to. */
  get isSpeaking(): boolean {
    for (const { now, waiting } of this.floors.values())
      if (now !== null || waiting.length > 0) return true;
    return false;
  }

  /** One is cut off with all they had yet to say, or everybody is. */
  hush(who?: string, overSec = CUTS): void {
    const now = this.mix.scheduleAt();
    for (const [key, floor] of this.floors) {
      if (who !== undefined && key !== who) continue;
      floor.waiting.length = 0;
      if (floor.now !== null) this.cut(floor, now, overSec);
    }
    this.step();
  }

  /** Once a frame: whose turn it is, whose moment has gone, and how loud the music is. */
  step(): void {
    const now = this.mix.scheduleAt();
    let isHeard = false;
    for (const floor of this.floors.values()) {
      const { now: speaking } = floor;
      if (speaking !== null && now >= speaking.begins + speaking.seconds)
        this.end(floor, speaking, false, now + BREATH);
      while (floor.now === null && floor.waiting.length > 0) {
        const next = floor.waiting[0] as Turn<Line>;
        if (now > next.until) {
          floor.waiting.shift();
          next.isOver = true;
          continue;
        }
        if (!next.isReady || now < floor.freeAt) break;
        floor.waiting.shift();
        this.begin(floor, next, now);
      }
      isHeard ||= floor.now !== null && floor.now.buffer !== null;
    }
    this.duck(isHeard, now);
  }

  private begin(floor: Floor<Line>, turn: Turn<Line>, now: number): void {
    const { mix, options, bus } = this;
    floor.now = turn;
    turn.begins = now;
    if (turn.buffer !== null) {
      const source = mix.context.createBufferSource();
      source.buffer = turn.buffer;
      const level = mix.context.createGain();
      level.gain.value = turn.volume;
      source.connect(level).connect(options.into?.(turn.said) ?? mix.bus(bus).input);
      source.start(now);
      turn.source = source;
      turn.level = level;
    }
    options.onBegin?.(turn);
  }

  private cut(floor: Floor<Line>, now: number, over = CUTS): void {
    const turn = floor.now;
    if (turn === null) return;
    const gone = now + Math.max(LEAST_FADE, over);
    if (turn.level !== null) {
      turn.level.gain.setValueAtTime(turn.volume, now);
      turn.level.gain.linearRampToValueAtTime(0, gone);
      turn.source?.stop(gone);
    }
    this.end(floor, turn, true, gone);
  }
  private end(floor: Floor<Line>, turn: Turn<Line>, wasCut: boolean, freeAt: number): void {
    floor.now = null;
    floor.freeAt = freeAt;
    this.options.onEnd?.(turn, wasCut);
    turn.isOver = true;
  }

  /** The music goes back with the first word and comes again a moment after the last, so that it does not breathe between two lines. */
  private duck(isHeard: boolean, now: number): void {
    if (isHeard) this.quietAt = Infinity;
    else if (this.isDucked && this.quietAt === Infinity) this.quietAt = now + LINGERS;
    const wants = isHeard || (this.isDucked && now < this.quietAt);
    if (wants === this.isDucked) return;
    this.isDucked = wants;
    for (const [name, to] of this.ducks)
      this.mix.find(name)?.duck(wants ? to : 1, wants ? AWAY : BACK);
  }

  private fetched(recording: string): Promise<AudioBuffer> {
    const { buffers, options } = this;
    let one = buffers.get(recording);
    if (one === undefined) {
      one = options.load(recording);
      /* One that failed is asked for again the next time. */
      one.catch(() => buffers.delete(recording));
    }
    /* The last one asked for is the last one let go of. */
    buffers.delete(recording);
    buffers.set(recording, one);
    if (buffers.size > (options.keeps ?? 24)) buffers.delete(buffers.keys().next().value as string);
    return one;
  }
}
