/**
 * Long music, played as it arrives. A song that is decoded first is held whole as it is heard, at four bytes for each moment of each ear: four minutes are eighty megabytes, on a phone whose page is closed for a few hundred. Played
 * through the page's own element a few seconds are held, whatever its length, and it begins when the first of it is there.
 *
 * One song at a time, and the next comes in while the last goes. It goes round from its end to where the tune begins, not to the count before it, by the same means: a second one of it is let in as the first comes to its turn.
 *
 * **What it gives up is the exact moment.** An element begins when it is ready, a few hundredths of a second after it was asked, so layers that have to be on one beat, and a song the game is played to, stay with `AudioGraph`, which
 * holds them whole for that. What would make it wrong is a platform whose element cannot be led into a mix; one that has none at all (a native host) gets the song decoded whole, and it is said once.
 */
import type { FetchLike } from './registry.ts';

/** What of a page's `<audio>` is used here. */
export interface SongElement {
  src: string;
  crossOrigin: string | null;
  preload: string;
  currentTime: number;
  readonly duration: number;
  readonly paused: boolean;
  readonly ended: boolean;
  play(): Promise<void>;
  pause(): void;
  load(): void;
  removeAttribute(name: string): void;
}

/** Where the music plays, and what fetches it. */
export interface MusicOptions {
  /** Where it is heard: a bus of the mix (`mix.bus('music').input`), or the context's own output where absent. */
  readonly into?: AudioNode;
  /** Makes an element. Null is a host without one, whose songs are decoded whole. */
  readonly element?: (() => SongElement) | null;
  readonly fetch?: FetchLike;
}
/** How one song begins, how loud it is and where it goes round. */
export interface SongOptions {
  /** Seconds the last one takes to go and this one to come: 1.5 where absent. */
  readonly fadeSec?: number;
  /** Its level, for a song that was made louder than the rest: 1 where absent. */
  readonly gain?: number;
  /** Where in it to begin, in seconds. */
  readonly startSec?: number;
  /** `false` plays it once. */
  readonly loop?: boolean;
  /** Where it goes round to, and from: its beginning and its end where absent. */
  readonly loopFromSec?: number;
  readonly loopToSec?: number;
  /** Seconds the one turn takes to go over into the next: 0.06 where absent, which hides a turn that is cut on a beat. */
  readonly turnSec?: number;
}

/** One song on its way to the ear, by either means. */
interface Deck {
  readonly level: GainNode;
  /** Begin, or go on from where it was. Rejects where the page may not be heard yet. */
  play(): Promise<void>;
  pause(): void;
  place: number;
  readonly length: number;
  readonly hasEnded: boolean;
  letGo(): void;
}

interface Song {
  readonly from: string;
  readonly how: Required<Omit<SongOptions, 'fadeSec' | 'startSec'>>;
  deck: Deck;
}
interface Going {
  readonly deck: Deck;
  readonly goneAt: number;
  /** Kept to be gone on with, rather than let go of. */
  readonly isHeld: boolean;
}

/** Long songs played as they arrive, one coming in while the last goes. */
export class Music {
  /** All of it, for its level or an effect of its own. */
  readonly output: GainNode;
  private song: Song | null = null;
  private readonly going: Going[] = [];
  private readonly ready = new Map<string, Deck>();
  private isHeld = false;
  private isWaiting = false;
  private hasSaid = false;
  private readonly element: (() => SongElement) | null;
  private readonly fetch: FetchLike;

  constructor(
    private readonly context: BaseAudioContext,
    { into = context.destination, element = pageElement(), fetch: fetcher }: MusicOptions = {},
  ) {
    this.output = context.createGain();
    this.output.connect(into);
    this.element = element;
    // platform: browser default — `MusicOptions.fetch` is the seam, used where there is no element
    this.fetch = fetcher ?? ((url) => globalThis.fetch(url));
  }

  /** The address of the song that is on, or null. */
  get playing(): string | null {
    return this.song?.from ?? null;
  }
  /** Where in it the ear is, in seconds. */
  get place(): number {
    return this.song?.deck.place ?? 0;
  }

  /** Have one ready to come in at once: the next level's, while this one is played. */
  prepare(from: string): void {
    if (!this.ready.has(from)) this.ready.set(from, this.deckOf(from));
  }

  /** This one from now on. One that is on already stays where it is, at the level asked for. */
  play(
    from: string,
    {
      fadeSec = 1.5,
      startSec = 0,
      gain = 1,
      loop = true,
      loopFromSec = 0,
      loopToSec = Infinity,
      turnSec = 0.06,
    }: SongOptions = {},
  ): void {
    const how = { gain, loop, loopFromSec, loopToSec, turnSec };
    if (this.song?.from === from) {
      this.song = { ...this.song, how };
      if (!this.isHeld) this.lead(this.song.deck, gain, fadeSec);
      else this.resume(fadeSec);
      return;
    }
    this.stop(fadeSec);
    const deck = this.ready.get(from) ?? this.deckOf(from);
    this.ready.delete(from);
    if (startSec > 0) deck.place = startSec;
    this.isHeld = false;
    this.song = { from, how, deck };
    this.begin(deck, gain, fadeSec);
  }

  /** It waits where it is. */
  pause(fadeSec = 0.3): void {
    if (this.song === null || this.isHeld) return;
    this.isHeld = true;
    this.fade(this.song.deck, fadeSec, true);
  }
  resume(fadeSec = 0.3): void {
    if (this.song === null || !this.isHeld) return;
    this.isHeld = false;
    const { deck, how } = this.song;
    const at = this.going.findIndex((one) => one.deck === deck);
    if (at >= 0) this.going.splice(at, 1);
    this.begin(deck, how.gain, fadeSec);
  }

  /** No music from now. */
  stop(fadeSec = 1.5): void {
    if (this.song === null) return;
    const { deck } = this.song;
    this.song = null;
    const at = this.going.findIndex((one) => one.deck === deck);
    if (at >= 0) this.going.splice(at, 1);
    this.fade(deck, this.isHeld ? 0 : fadeSec, false);
    this.isHeld = false;
  }

  /** From inside a tap, a click or a key, as `AudioGraph.wake`: before the first of those no browser lets a page be heard. */
  wake(): void {
    if (this.isWaiting && this.song !== null && !this.isHeld)
      this.begin(this.song.deck, this.song.how.gain, 0.3);
  }

  /** Once a frame: turns a song round as it comes to its end, and lets go of what has faded. */
  update(): void {
    const now = this.context.currentTime;
    for (let i = this.going.length - 1; i >= 0; i -= 1) {
      const { deck, goneAt, isHeld } = this.going[i] as Going;
      if (now < goneAt) continue;
      this.going.splice(i, 1);
      deck.pause();
      if (!isHeld) deck.letGo();
    }
    const { song } = this;
    if (song === null || this.isHeld || this.isWaiting) return;
    const { deck, how } = song;
    if (!how.loop) {
      if (deck.hasEnded) this.stop(0);
      return;
    }
    const end = Math.min(how.loopToSec, deck.length);
    if (!Number.isFinite(end)) return;
    /* The next one is made ready a few seconds ahead, so the turn is not a wait for the network. */
    if (deck.place > end - 4 && !this.ready.has(song.from)) {
      const next = this.deckOf(song.from);
      next.place = how.loopFromSec;
      this.ready.set(song.from, next);
    }
    if (!deck.hasEnded && deck.place < end - how.turnSec) return;
    const next = this.ready.get(song.from) ?? this.deckOf(song.from);
    this.ready.delete(song.from);
    next.place = how.loopFromSec;
    song.deck = next;
    this.fade(deck, how.turnSec, false);
    this.begin(next, how.gain, how.turnSec);
  }

  dispose(): void {
    for (const { deck } of this.going) deck.letGo();
    for (const deck of this.ready.values()) deck.letGo();
    this.song?.deck.letGo();
    this.going.length = 0;
    this.ready.clear();
    this.song = null;
    this.output.disconnect();
  }

  private begin(deck: Deck, gain: number, fadeSec: number): void {
    this.isWaiting = false;
    this.lead(deck, gain, fadeSec);
    deck.play().catch((error: unknown) => {
      if (this.song?.deck !== deck) return;
      const { name = '' } = error as { readonly name?: string };
      /* Refused before the first tap is how every page begins, and is waited for (`wake`). */
      if (name === 'NotAllowedError') this.isWaiting = true;
      else if (name !== 'AbortError')
        console.warn(`[driftengine] ${this.song.from} cannot be played: ${String(error)}`);
    });
  }

  /** From where its level is now to another, in a line. */
  private lead({ level }: Deck, to: number, overSec: number): void {
    const now = this.context.currentTime;
    const { gain } = level;
    const from = gain.value;
    gain.cancelScheduledValues(now);
    gain.setValueAtTime(from, now);
    gain.linearRampToValueAtTime(to, now + Math.max(0.01, overSec));
  }

  private fade(deck: Deck, overSec: number, isHeld: boolean): void {
    this.lead(deck, 0, overSec);
    this.going.push({ deck, goneAt: this.context.currentTime + Math.max(0.01, overSec), isHeld });
  }

  private deckOf(from: string): Deck {
    const level = this.context.createGain();
    level.gain.value = 0;
    level.connect(this.output);
    const { context } = this;
    if (this.element !== null && 'createMediaElementSource' in context) {
      const element = this.element();
      element.crossOrigin = 'anonymous';
      element.preload = 'auto';
      element.src = from;
      const source = (context as AudioContext).createMediaElementSource(
        element as unknown as HTMLMediaElement,
      );
      source.connect(level);
      return streamed(element, level);
    }
    if (!this.hasSaid)
      console.warn(
        '[driftengine] music is decoded whole here, since this host has no element to play it as it arrives',
      );
    this.hasSaid = true;
    return new WholeDeck(
      context,
      level,
      this.fetch(from).then(async (answer) => {
        if (!answer.ok) throw new Error(`the server answered ${answer.status}`);
        return await context.decodeAudioData(await answer.arrayBuffer());
      }),
    );
  }
}

function streamed(element: SongElement, level: GainNode): Deck {
  return {
    level,
    play: () => element.play(),
    pause: () => element.pause(),
    get place() {
      return element.currentTime;
    },
    set place(sec) {
      element.currentTime = sec;
    },
    get length() {
      return element.duration;
    },
    get hasEnded() {
      return element.ended;
    },
    letGo() {
      element.pause();
      /* Without its address it lets go of what it had fetched; with it, it keeps that until it is collected. */
      element.removeAttribute('src');
      element.load();
      level.disconnect();
    },
  };
}

/** A song held whole, for a host that has nothing to stream it with. */
class WholeDeck implements Deck {
  private buffer: AudioBuffer | null = null;
  private source: AudioBufferSourceNode | null = null;
  private since = 0;
  private from = 0;
  private isGone = false;

  constructor(
    private readonly context: BaseAudioContext,
    readonly level: GainNode,
    private readonly coming: Promise<AudioBuffer>,
  ) {
    coming.then(
      (buffer) => void (this.buffer = buffer),
      () => {},
    );
  }
  async play(): Promise<void> {
    const buffer = await this.coming;
    if (this.isGone || this.source !== null) return;
    this.source = this.context.createBufferSource();
    this.source.buffer = buffer;
    this.source.connect(this.level);
    this.since = this.context.currentTime;
    this.source.start(this.since, Math.min(this.from, buffer.duration));
  }
  pause(): void {
    this.from = this.place;
    this.source?.stop();
    this.source?.disconnect();
    this.source = null;
  }
  get place(): number {
    return this.source === null ? this.from : this.from + this.context.currentTime - this.since;
  }
  set place(sec) {
    this.from = sec;
  }
  get length(): number {
    return this.buffer?.duration ?? NaN;
  }
  get hasEnded(): boolean {
    return this.source !== null && this.place >= this.length;
  }
  letGo(): void {
    this.isGone = true;
    this.pause();
    this.buffer = null;
    this.level.disconnect();
  }
}

/** A page's own element, or null on a host that has none. */
function pageElement(): (() => SongElement) | null {
  // platform: browser default — `MusicOptions.element` is the seam
  return typeof Audio === 'function' ? () => new Audio() as SongElement : null;
}
