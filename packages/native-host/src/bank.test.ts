/** Banks and scores as they are heard, rendered by a real audio engine. */
import { MixConsole, RoomEcho, Score, SoundBank } from '@driftengine/audio';
import type { BankIndex } from '@driftengine/audio';
import { describe, expect, test } from 'vitest';
import { hostAudioContexts } from './audio.ts';

const { OfflineAudioContext } = hostAudioContexts({ sink: 'none' });
const RATE = 8000;
/** A buffer that is `levels[i]` for the i-th second. */
function steps(context: BaseAudioContext, levels: readonly number[]): AudioBuffer {
  const buffer = context.createBuffer(1, levels.length * RATE, RATE);
  buffer.copyToChannel(
    Float32Array.from(
      { length: levels.length * RATE },
      (_, i) => levels[Math.floor(i / RATE)] as number,
    ),
    0,
  );
  return buffer;
}
function mixed(seconds: number): {
  readonly context: OfflineAudioContext;
  readonly mix: MixConsole;
  readonly heard: (at: readonly number[]) => Promise<number[]>;
} {
  const context = new OfflineAudioContext(1, RATE * seconds, RATE);
  const mix = new MixConsole(context);
  mix.at(0);
  return {
    context,
    mix,
    heard: async (at) => {
      const samples = (await context.startRendering()).getChannelData(0);
      return at.map((time) => Math.round((samples[Math.round(time * RATE)] as number) * 100) / 100);
    },
  };
}
const INDEX: BankIndex = {
  version: 1,
  files: ['a.ogg'],
  sounds: {
    step: {
      takes: [
        [0, 0, 1, 1],
        [0, 1, 1, 1],
        [0, 2, 1, 1],
      ],
    },
    bell: { takes: [[0, 3, 1, 0.5]], volume: 0.5, most: 1 },
    hum: { takes: [[0, 1, 1, 1]], loop: true },
    knock: { takes: [[0, 0, 1, 1]], again: 0.5 },
  },
};

describe('a bank of sounds', () => {
  test('A TAKE NEVER FOLLOWS ITSELF, and all of them have been heard before one comes again', () => {
    const { context, mix } = mixed(1);
    let seed = 7;
    const bank = new SoundBank(mix, INDEX, [steps(context, [0.1, 0.2, 0.3, 0.4])], {
      random: () => (seed = (seed * 16807) % 2147483647) / 2147483647,
    });
    const heard = Array.from({ length: 300 }, () => bank.play('step')!.take);
    for (let i = 1; i < heard.length; i++) expect(heard[i]).not.toBe(heard[i - 1]);
    for (let i = 0; i < heard.length; i += 3) expect(new Set(heard.slice(i, i + 3)).size).toBe(3);
  });

  test('EACH IS CUT OUT OF ITS FILE, as loud as its take, its rule and its caller say', async () => {
    const { context, mix, heard } = mixed(4);
    const bank = new SoundBank(mix, INDEX, [steps(context, [0.1, 0.2, 0.3, 0.4])]);
    bank.play('step', { at: 0, take: 1 });
    bank.play('bell', { at: 1.5, volume: 2 });
    expect(await heard([0.5, 1.2, 2, 2.7])).toEqual([0.2, 0, 0.2, 0]);
  });

  test('ONE THAT MAY SOUND ONCE MAKES ROOM, one that was just heard is left out, and one that goes round goes on until it is told', async () => {
    const { context, mix, heard } = mixed(4);
    const bank = new SoundBank(mix, INDEX, [steps(context, [0.1, 0.2, 0.3, 0.8])]);
    bank.play('bell', { at: 0 });
    mix.at(0.4);
    bank.play('bell', { at: 0.4 });
    expect(bank.play('knock', { at: 1, volume: 0.001 })).not.toBeNull();
    expect(bank.play('knock', { at: 1.3 })).toBeNull();
    const hum = bank.play('hum', { at: 1.5 });
    mix.at(3.5);
    hum!.stop(0.1);
    /* 0.8 at a quarter: one bell after another and never both. */
    expect(await heard([0.2, 0.7, 1.45, 1.6, 3.4, 3.7])).toEqual([0.2, 0.2, 0, 0.2, 0.2, 0]);
    expect(() => bank.play('belll')).toThrow(/no sound "belll" in the bank: it has step, bell/);
  });
});

describe('a score', () => {
  test('ANOTHER MOOD COMES ON THE NEXT BAR, silence is one, and what comes back is where it would have been', async () => {
    const { context, mix, heard } = mixed(12);
    const score = new Score(mix, {
      bpm: 120,
      layers: { pad: steps(context, [0.2, 0.4]), drums: steps(context, [0.1]) },
      moods: { calm: { pad: 1 }, tense: { pad: 0.5, drums: 1 } },
    });
    score.start('calm', 0);
    mix.at(2.6);
    expect(score.play('tense', { fade: 0.1 })).toBe(4);
    mix.at(6);
    expect(score.play(null, { at: 'beat', fade: 0.1 })).toBe(6);
    mix.at(8.1);
    expect(score.play('calm', { at: 'now', fade: 0.1 })).toBeCloseTo(8.1);
    expect(await heard([0.5, 1.5, 3.9, 4.5, 5.5, 6.5, 8.5, 9.5])).toEqual([
      0.2, 0.4, 0.4, 0.2, 0.3, 0, 0.2, 0.4,
    ]);
    expect(() => new Score(mix, { bpm: 90, layers: {}, moods: { calm: { pad: 1 } } })).toThrow(
      /a layer "pad" that the score has not got/,
    );
  });
});

describe('an echo from the walls', () => {
  /** How far to the inside of a box round the middle, by a ray from anywhere in it; `lid` false leaves the top open. */
  const box =
    (half: number, lid = true) =>
    (x: number, y: number, z: number, dx: number, dy: number, dz: number): number | null => {
      const far = [
        [x, dx],
        [y, dy],
        [z, dz],
      ].map(([at, d]) => (d === 0 ? Infinity : ((d! > 0 ? half : -half) - at!) / d!));
      const best = Math.min(...far);
      return !lid && best === far[1] && dy > 0 ? null : best;
    };
  const settled = (
    cast: ConstructorParameters<typeof RoomEcho>[0],
    swallows?: number,
  ): ReturnType<RoomEcho['update']> => {
    const echo = new RoomEcho(cast, swallows === undefined ? {} : { swallows });
    for (let i = 0; i < 200; i++) echo.update(0, 0, 0, 1 / 20);
    return { ...echo.room };
  };
  test('A HALL RINGS LONGER THAN A CUPBOARD, tiles longer than curtains, and an open field not at all', () => {
    const [cupboard, room, hall] = [settled(box(0.6)), settled(box(2)), settled(box(12))];
    expect(cupboard.seconds).toBeLessThan(room.seconds);
    expect(room.seconds).toBeLessThan(hall.seconds / 3);
    /* A cube of four metres with a seventh swallowed: Eyring says 0.161 V / (S · 0.1625), two thirds of a second. */
    expect(room.seconds).toBeGreaterThan(0.45);
    expect(room.seconds).toBeLessThan(0.9);
    expect(settled(box(2), 0.5).seconds).toBeLessThan(room.seconds / 2);
    const field = settled(() => null);
    expect(field.amount).toBeLessThan(0.01);
    expect(field.open).toBeGreaterThan(0.99);
    const yard = settled(box(6, false));
    expect(yard.amount).toBeLessThan(settled(box(6)).amount * 0.8);
  });
});
