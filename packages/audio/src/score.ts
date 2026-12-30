/**
 * Music that follows the game: layers that go round together, and moods that say how loud each of them is.
 *
 * Every layer runs from the first moment and is only heard or not, so whatever a mood brings in is in time with what is there. A mood is
 * taken up on the next bar, the next beat or at once. Silence is a mood like another one, and the music goes on under it: what comes back
 * comes back where it would have been.
 *
 * What it gives up is a mood with a song of its own: layers are as long as each other, or go into each other a whole number of times.
 */
import type { MixConsole } from './mix/console.ts';
import { Written } from './mix/written.ts';

/** Its layers, its beat, and which of them are heard in which mood. */
export interface ScoreOptions {
  /** Beats a minute, and to a bar. */
  readonly bpm: number;
  readonly beats?: number;
  readonly layers: Readonly<Record<string, AudioBuffer>>;
  /** How loud each layer is in each mood; one that is not named is not heard. */
  readonly moods: Readonly<Record<string, Readonly<Record<string, number>>>>;
  /** Which bus: `music` where absent. */
  readonly bus?: string;
}
/** When a mood is taken up, and how long it takes to be there. */
export interface MoodChange {
  readonly at?: 'bar' | 'beat' | 'now';
  /** How long it takes, in seconds: a beat where absent. */
  readonly fade?: number;
}

const NOTHING: Readonly<Record<string, number>> = {};

/** Music in layers that are always in time, louder and quieter by the mood of the game. */
export class Score {
  private readonly layers = new Map<
    string,
    { readonly source: AudioBufferSourceNode; readonly level: Written }
  >();
  private startedAt: number | null = null;
  private now: string | null = null;

  constructor(
    private readonly mix: MixConsole,
    private readonly options: ScoreOptions,
  ) {
    for (const [mood, levels] of Object.entries(options.moods))
      for (const layer of Object.keys(levels))
        if (options.layers[layer] === undefined)
          throw new Error(
            `the mood "${mood}" asks for a layer "${layer}" that the score has not got`,
          );
  }

  get mood(): string | null {
    return this.now;
  }
  /** One beat, in seconds. */
  get beat(): number {
    return 60 / this.options.bpm;
  }

  /** Begin, in a mood or silent. */
  start(mood: string | null = null, at = this.mix.scheduleAt()): void {
    if (this.startedAt !== null) return;
    this.startedAt = at;
    const { context } = this.mix;
    const into = this.mix.bus(this.options.bus ?? 'music').input;
    for (const [name, buffer] of Object.entries(this.options.layers)) {
      const source = context.createBufferSource();
      source.buffer = buffer;
      source.loop = true;
      const node = context.createGain();
      const level = new Written(node.gain);
      level.begin(this.levelOf(mood, name));
      source.connect(node).connect(into);
      source.start(at);
      this.layers.set(name, { source, level });
    }
    this.now = mood;
  }

  private levelOf(mood: string | null, layer: string): number {
    if (mood === null) return 0;
    const levels = this.options.moods[mood];
    if (levels === undefined)
      throw new Error(
        `the score has no mood "${mood}": it has ${Object.keys(this.options.moods).join(', ')}`,
      );
    return (levels ?? NOTHING)[layer] ?? 0;
  }

  /** When the next bar or beat begins. */
  next(of: 'bar' | 'beat', from = this.mix.scheduleAt()): number {
    if (this.startedAt === null) return from;
    const long = this.beat * (of === 'bar' ? (this.options.beats ?? 4) : 1);
    const gone = (from - this.startedAt) / long;
    /* On it already is on it: asked for in the moment a bar begins, it is not a bar late. */
    return this.startedAt + Math.max(0, Math.ceil(gone - 1e-6)) * long;
  }

  /** Take up another mood, or fall silent with null. Answers when that begins. */
  play(mood: string | null, { at = 'bar', fade = this.beat }: MoodChange = {}): number {
    if (this.startedAt === null) {
      this.start(mood);
      return this.startedAt ?? 0;
    }
    const when = at === 'now' ? this.mix.scheduleAt() : this.next(at);
    for (const [name, { level }] of this.layers)
      level.line(this.levelOf(mood, name), when, Math.max(0.005, fade));
    this.now = mood;
    return when;
  }

  stop(fade = 0.5): void {
    if (this.startedAt === null) return;
    const at = this.mix.scheduleAt();
    for (const { source, level } of this.layers.values()) {
      level.line(0, at, fade);
      source.stop(at + fade);
    }
    this.layers.clear();
    this.startedAt = null;
    this.now = null;
  }
}
