/**
 * Music: one piece at a time, and the change from one to the next.
 *
 * Which piece is said every frame, so a scene, a menu, an ending and a rule that changes it are all one thing here: what is
 * wanted now. The same piece wanted again goes on as it is, whatever scene it was wanted by, and another one comes up as the
 * one before it goes down.
 */
import type { FieldValue } from '../project/types.ts';

export interface MusicWish {
  /** The name of a tune, or a path under `assets/`. */
  readonly piece: string;
  /** Played once before it, with no gap after. Empty is none. */
  readonly intro: string;
  readonly volume: number;
  /** Seconds one takes to become the other. */
  readonly fade: number;
  readonly loops: boolean;
  /** Where each round after the first begins and where it ends, in seconds of the piece. An end of 0 is its own. */
  readonly from?: number;
  readonly to?: number;
}

/** Which screen somebody is on: the music of a game's own screens goes before the scene's. */
export type MusicScreen = 'menu' | 'won' | 'lost' | 'game';

type Data = Readonly<Record<string, FieldValue>>;

const nameIn = (value: FieldValue | undefined): string =>
  typeof value !== 'string' || value === 'none' ? '' : value;
const numberIn = (value: FieldValue | undefined, or: number): number =>
  typeof value === 'number' && Number.isFinite(value) ? value : or;

/** What should be heard, out of the scene's settings and the game's, or null for nothing. */
export function musicFor(world: Data, settings: Data, screen: MusicScreen): MusicWish | null {
  const fade = numberIn(world['musicFade'], 1.5);
  const own =
    screen === 'game'
      ? ''
      : nameIn(settings[{ menu: 'menuMusic', won: 'winMusic', lost: 'loseMusic' }[screen]]);
  if (own !== '')
    return {
      piece: own,
      intro: '',
      volume: numberIn(settings['menuVolume'], 0.5),
      fade,
      loops: true,
    };
  /* The first screen stands over a scene that has not begun, and its music begins with it. */
  if (screen === 'menu') return null;
  const piece = nameIn(world['music']);
  if (piece === '') return null;
  return {
    piece,
    intro: nameIn(world['musicIntro']),
    volume: numberIn(world['musicVolume'], 0.5),
    fade,
    loops: world['musicLoops'] !== false,
    from: numberIn(world['musicFrom'], 0),
    to: numberIn(world['musicTo'], 0),
  };
}

interface Playing {
  readonly piece: string;
  readonly gain: GainNode;
  readonly sources: readonly AudioBufferSourceNode[];
  volume: number;
}

/** The least a piece takes to come or go: less than this is a click. */
const LEAST = 0.03;

export class Music {
  private now: Playing | null = null;
  private wanted = '';

  constructor(private readonly read: (piece: string) => Promise<AudioBuffer | null>) {}

  /** Bring what is heard towards what is wanted. `changes` counts nothing: it can be called every frame. */
  want(ctx: AudioContext, out: AudioNode, wish: MusicWish | null): void {
    const piece = wish?.piece ?? '';
    if (piece !== this.wanted) {
      this.wanted = piece;
      const fade = wish?.fade ?? 1;
      const before = this.now;
      this.now = null;
      if (wish === null) this.drop(ctx, before, fade);
      else void this.begin(ctx, out, wish, before);
      return;
    }
    const { now } = this;
    if (now === null || wish === null || now.volume === wish.volume) return;
    now.volume = wish.volume;
    now.gain.gain.cancelScheduledValues(ctx.currentTime);
    now.gain.gain.setTargetAtTime(wish.volume, ctx.currentTime, 0.1);
  }

  private async begin(
    ctx: AudioContext,
    out: AudioNode,
    wish: MusicWish,
    before: Playing | null,
  ): Promise<void> {
    const [piece, intro] = await Promise.all([
      this.read(wish.piece),
      wish.intro === '' ? null : this.read(wish.intro),
    ]);
    /* The one before it plays until this one is there, and goes even where this one never comes. */
    this.drop(ctx, before, wish.fade);
    if (piece === null || this.wanted !== wish.piece || this.now !== null) return;
    const at = ctx.currentTime + 0.02;
    const gain = ctx.createGain();
    const over = Math.max(LEAST, intro === null || before !== null ? wish.fade : LEAST);
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(wish.volume, at + over);
    gain.connect(out);
    const sources: AudioBufferSourceNode[] = [];
    const play = (buffer: AudioBuffer, when: number, loop: boolean): void => {
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.loop = loop;
      const end = Math.min(
        buffer.duration,
        (wish.to ?? 0) > 0 ? (wish.to as number) : buffer.duration,
      );
      /* A round with no length is a tone nobody asked for: then it goes round whole. */
      if (
        loop &&
        ((wish.from ?? 0) > 0 || end < buffer.duration) &&
        end - (wish.from ?? 0) > 0.05
      ) {
        source.loopStart = wish.from ?? 0;
        source.loopEnd = end;
      }
      source.connect(gain);
      source.start(when);
      sources.push(source);
    };
    if (intro !== null) play(intro, at, false);
    play(piece, at + (intro?.duration ?? 0), wish.loops);
    this.now = { piece: wish.piece, gain, sources, volume: wish.volume };
  }

  private drop(ctx: AudioContext, one: Playing | null, fade: number): void {
    if (one === null) return;
    const over = Math.max(LEAST, fade);
    const { gain } = one.gain;
    const from = gain.value;
    gain.cancelScheduledValues(ctx.currentTime);
    gain.setValueAtTime(from, ctx.currentTime);
    gain.linearRampToValueAtTime(0, ctx.currentTime + over);
    for (const source of one.sources) source.stop(ctx.currentTime + over + 0.05);
  }

  stop(ctx: AudioContext): void {
    this.drop(ctx, this.now, 0);
    this.now = null;
    this.wanted = '';
  }
}
