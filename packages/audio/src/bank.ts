/**
 * A bank of sounds: a few files with many sounds in them, each of several takes, and an index that says where every one is.
 *
 * `driftengine sound` writes one out of a folder. What a game says is a name; which take it hears, how the next one differs from the
 * last, how many of them may sound at once and how soon again are told in one table and never where the sound is played. A take never
 * follows itself: they come out of a bag that is shuffled anew when it is empty.
 *
 * What it gives up is a sound that begins before its file is there: a bank is decoded whole, about 200 KB of memory for each second.
 */
import type { MixConsole } from './mix/console.ts';
import { loudnessAt } from './loudness.ts';
import type { FetchLike } from './registry.ts';
import { LEAST_FADE } from './soundHandle.ts';
import type { SoundHandle } from './soundHandle.ts';

/** One take: which file, from where, how long, and by how much it is louder than it was encoded. */
export type BankTake = readonly [file: number, start: number, seconds: number, gain: number];

/** How a sound is played, whoever plays it. */
export interface SoundRule {
  /** 1 where absent. */
  readonly volume?: number;
  /** Which bus of the mix: `effects` where absent. */
  readonly bus?: string;
  /** How many of it at once: the oldest makes room. No end to them where absent. */
  readonly most?: number;
  /** How soon again, in seconds: one asked for sooner is not played. */
  readonly again?: number;
  /** How much one differs from the next: 0.05 is five in a hundred higher or lower, and louder or softer. */
  readonly vary?: number;
  /** It goes round until it is stopped. */
  readonly loop?: boolean;
}

/** Where in the files of a bank each sound and each of its takes is. */
export interface BankIndex {
  readonly version: 1;
  readonly files: readonly string[];
  readonly sounds: Readonly<Record<string, { readonly takes: readonly BankTake[] } & SoundRule>>;
}

/** How one sound differs from how it lies in the bank: louder, higher, to a side, later. */
export interface PlayOptions {
  readonly volume?: number;
  readonly rate?: number;
  /** -1 left to 1 right. */
  readonly pan?: number;
  /** When, on the mix's own clock; now where absent. */
  readonly at?: number;
  /** Into this node and not into its bus: a place in the world, `SpatialSource.input`. */
  readonly into?: AudioNode;
  /** This take, for a test or a cutscene that is cut to it. */
  readonly take?: number;
}

/** One that is playing: a `SoundHandle` that knows its name and which of its takes it is. */
export interface Playing extends SoundHandle {
  readonly name: string;
  readonly take: number;
  readonly seconds: number;
}

interface Voice extends Playing {
  readonly until: number;
}

/** Plays sounds by their names out of a bank, another take each time. */
export class SoundBank {
  private readonly bags = new Map<string, { readonly left: number[]; last: number }>();
  private readonly voices = new Map<string, Voice[]>();
  private readonly lastAt = new Map<string, number>();
  private readonly random: () => number;

  constructor(
    private readonly mix: MixConsole,
    readonly index: BankIndex,
    private readonly buffers: readonly AudioBuffer[],
    options: {
      readonly random?: () => number;
      readonly rules?: Readonly<Record<string, SoundRule>>;
    } = {},
  ) {
    /* Which take is heard changes nothing that is simulated; a game that films itself hands in its own. */
    this.random = options.random ?? Math.random;
    this.rules = options.rules ?? {};
  }
  private readonly rules: Readonly<Record<string, SoundRule>>;

  /** A bank from where it was written, its files beside its index. */
  static async load(
    mix: MixConsole,
    url: string,
    options: {
      readonly fetch?: FetchLike;
      readonly random?: () => number;
      readonly rules?: Readonly<Record<string, SoundRule>>;
    } = {},
  ): Promise<SoundBank> {
    // platform: browser default — `options.fetch` is the seam
    const get = options.fetch ?? ((at: string) => fetch(at));
    const sure = async (at: string): Promise<Response> => {
      const answer = await get(at);
      if (!answer.ok) throw new Error(`the sounds at ${at} are not there (${answer.status})`);
      return answer;
    };
    const index = (await (await sure(url)).json()) as BankIndex;
    if (index.version !== 1)
      throw new Error(`${url} was written by a later engine, or is no bank of sounds`);
    const folder = url.slice(0, url.lastIndexOf('/') + 1);
    const buffers = await Promise.all(
      index.files.map(
        async (file) =>
          await mix.context.decodeAudioData(await (await sure(folder + file)).arrayBuffer()),
      ),
    );
    return new SoundBank(mix, index, buffers, options);
  }

  get names(): readonly string[] {
    return Object.keys(this.index.sounds);
  }

  has(name: string): boolean {
    return this.index.sounds[name] !== undefined;
  }

  private takeOf(name: string, count: number): number {
    if (count < 2) return 0;
    let bag = this.bags.get(name);
    if (bag === undefined) this.bags.set(name, (bag = { left: [], last: -1 }));
    if (bag.left.length === 0) for (let i = 0; i < count; i++) bag.left.push(i);
    let at = Math.min(bag.left.length - 1, Math.floor(this.random() * bag.left.length));
    /* The first out of a new bag may be the last out of the old one, and that is the one that must not come. */
    if (bag.left[at] === bag.last) at = (at + 1) % bag.left.length;
    const take = bag.left.splice(at, 1)[0] as number;
    bag.last = take;
    return take;
  }

  /** Play one by its name. Null where its own rule says not now; a name the bank has not got is a mistake, and says so. */
  play(name: string, options: PlayOptions = {}): Playing | null {
    const sound = this.index.sounds[name];
    if (sound === undefined)
      throw new Error(
        `there is no sound "${name}" in the bank: it has ${this.names.slice(0, 12).join(', ')}${this.names.length > 12 ? ' and more' : ''}`,
      );
    const rule: SoundRule = { ...sound, ...this.rules[name] };
    const at = options.at ?? this.mix.scheduleAt();
    if (rule.again !== undefined && at - (this.lastAt.get(name) ?? -Infinity) < rule.again)
      return null;
    this.lastAt.set(name, at);
    const take = options.take ?? this.takeOf(name, sound.takes.length);
    const [file, start, seconds, gain] = sound.takes[take] ?? (sound.takes[0] as BankTake);
    const vary = rule.vary ?? 0;
    const spread = (): number => 1 + (this.random() * 2 - 1) * vary;
    const rate = (options.rate ?? 1) * spread();
    const { context } = this.mix;
    const source = context.createBufferSource();
    source.buffer = this.buffers[file] ?? null;
    source.playbackRate.value = rate;
    const level = context.createGain();
    const loud = gain * (rule.volume ?? 1) * (options.volume ?? 1) * spread();
    level.gain.value = loud;
    source.connect(level);
    let last: AudioNode = level;
    if (options.pan !== undefined && options.pan !== 0) {
      const panner = context.createStereoPanner();
      panner.pan.value = Math.min(1, Math.max(-1, options.pan));
      last = level.connect(panner);
    }
    last.connect(options.into ?? this.mix.bus(rule.bus ?? 'effects').input);
    if (rule.loop === true) {
      source.loop = true;
      source.loopStart = start;
      source.loopEnd = start + seconds;
      source.start(at, start);
    } else source.start(at, start, seconds);
    const voices = (this.voices.get(name) ?? []).filter((one) => one.until > at);
    const buffer = this.buffers[file];
    const clock = (): number => this.mix.scheduleAt();
    let until = rule.loop === true ? Infinity : at + seconds / rate;
    const voice: Voice = {
      name,
      take,
      seconds: seconds / rate,
      startedAt: at,
      get until() {
        return until;
      },
      get over() {
        return clock() >= until;
      },
      get loudness() {
        const into = (clock() - at) * rate;
        if (buffer === undefined || into < 0 || clock() >= until) return 0;
        return loudnessAt(buffer, start + (rule.loop === true ? into % seconds : into));
      },
      stop: (over = LEAST_FADE) => {
        const now = Math.max(at, clock());
        if (now >= until) return;
        const gone = now + Math.max(LEAST_FADE, over);
        level.gain.setValueAtTime(loud, now);
        level.gain.linearRampToValueAtTime(0, gone);
        source.stop(gone);
        until = Math.min(until, gone);
        this.voices.set(
          name,
          (this.voices.get(name) ?? []).filter((one) => one !== voice),
        );
      },
    };
    if (rule.most !== undefined)
      while (voices.length >= rule.most) (voices.shift() as Voice).stop();
    this.voices.set(name, [...voices, voice]);
    return voice;
  }

  /** Everything of that name, or everything. */
  stop(name?: string, fade?: number): void {
    for (const [one, voices] of this.voices)
      if (name === undefined || one === name) for (const voice of [...voices]) voice.stop(fade);
  }
}
