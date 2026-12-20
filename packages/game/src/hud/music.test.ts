import { expect, it } from 'vitest';
import { Music, musicFor } from './music.ts';
import type { MusicWish } from './music.ts';

const WORLD = {
  music: 'calm',
  musicIntro: 'none',
  musicVolume: 0.4,
  musicFade: 2,
  musicLoops: true,
};

it("A GAME'S OWN SCREENS GO BEFORE THE SCENE, and nothing plays under a first screen that has none", () => {
  const settings = {
    menuMusic: 'wonder',
    winMusic: 'none',
    loseMusic: 'assets/sad.ogg',
    menuVolume: 0.3,
  };
  expect(musicFor(WORLD, settings, 'menu')).toMatchObject({ piece: 'wonder', volume: 0.3 });
  expect(musicFor(WORLD, settings, 'lost')).toMatchObject({ piece: 'assets/sad.ogg' });
  expect(musicFor(WORLD, settings, 'won')).toMatchObject({ piece: 'calm', volume: 0.4 });
  expect(musicFor(WORLD, {}, 'menu')).toBeNull();
  expect(musicFor({ ...WORLD, music: 'none' }, {}, 'game')).toBeNull();
  expect(musicFor({ music: 'calm' }, {}, 'game')).toEqual({
    piece: 'calm',
    intro: '',
    volume: 0.5,
    fade: 1.5,
    loops: true,
    from: 0,
    to: 0,
  });
});

interface Heard {
  readonly name: string;
  readonly from: number;
  until: number;
  loop: boolean;
  loopStart: number;
  loopEnd: number;
}

/** As much of a sound device as music touches, which writes down what was begun and when it ends. */
function device(): { ctx: AudioContext; heard: Heard[]; pass: (seconds: number) => void } {
  const heard: Heard[] = [];
  const clock = { currentTime: 0 };
  const param = (): object => ({
    value: 0,
    setValueAtTime: () => {},
    linearRampToValueAtTime: () => {},
    cancelScheduledValues: () => {},
    setTargetAtTime: () => {},
  });
  const ctx = Object.assign(clock, {
    createGain: () => ({ gain: param(), connect: () => {} }),
    createBufferSource: () => {
      const one = {
        name: '',
        from: 0,
        until: Number.POSITIVE_INFINITY,
        loop: false,
        loopStart: 0,
        loopEnd: 0,
      };
      return {
        set buffer(made: { name: string }) {
          one.name = made.name;
        },
        set loop(on: boolean) {
          one.loop = on;
        },
        set loopStart(at: number) {
          one.loopStart = at;
        },
        set loopEnd(at: number) {
          one.loopEnd = at;
        },
        connect: () => {},
        start: (at: number) => heard.push(Object.assign(one, { from: at })),
        stop: (at: number) => (one.until = at),
      };
    },
  });
  return { ctx: ctx as unknown as AudioContext, heard, pass: (by) => (clock.currentTime += by) };
}

const wish = (piece: string, more: Partial<MusicWish> = {}): MusicWish => ({
  piece,
  intro: '',
  volume: 0.5,
  fade: 2,
  loops: true,
  ...more,
});
const settle = (): Promise<void> => new Promise((done) => setTimeout(done, 5));

it('THE SAME PIECE GOES ON FROM ONE SCENE TO THE NEXT, and another one comes as it goes', async () => {
  const { ctx, heard, pass } = device();
  const music = new Music(async (name) => ({ name, duration: 4 }) as unknown as AudioBuffer);
  const out = {} as AudioNode;
  for (let i = 0; i < 5; i += 1) music.want(ctx, out, wish('one'));
  await settle();
  music.want(ctx, out, wish('one', { intro: 'start', volume: 0.2 }));
  await settle();
  expect(heard.map((one) => one.name)).toEqual(['one']);
  pass(10);
  music.want(ctx, out, wish('two'));
  await settle();
  expect(heard.map((one) => one.name)).toEqual(['one', 'two']);
  expect(heard[0]?.until).toBeCloseTo(12.05);
  expect(heard[1]?.until).toBe(Number.POSITIVE_INFINITY);
  music.want(ctx, out, null);
  expect(heard[1]?.until).toBeLessThan(13);
});

it('WHAT COMES BEFORE IT ENDS WHERE IT BEGINS, and one that was changed while it was read is not heard', async () => {
  const { ctx, heard } = device();
  const music = new Music(async (name) => ({ name, duration: 4 }) as unknown as AudioBuffer);
  const out = {} as AudioNode;
  music.want(ctx, out, wish('late'));
  music.want(ctx, out, wish('loop', { intro: 'start', loops: false }));
  await settle();
  expect(heard.map((one) => [one.name, one.loop])).toEqual([
    ['start', false],
    ['loop', false],
  ]);
  expect((heard[1]?.from ?? 0) - (heard[0]?.from ?? 0)).toBeCloseTo(4);
});

it('a piece that cannot be read leaves silence and not the one before it', async () => {
  const { ctx, heard } = device();
  const music = new Music(async (name) =>
    name === 'gone' ? null : ({ name, duration: 4 } as unknown as AudioBuffer),
  );
  const out = {} as AudioNode;
  music.want(ctx, out, wish('one'));
  await settle();
  music.want(ctx, out, wish('gone'));
  await settle();
  expect(heard).toHaveLength(1);
  expect(heard[0]?.until).toBeLessThan(5);
});

it('GOES ROUND BETWEEN TWO PLACES OF ITSELF, and whole where they are no round at all', async () => {
  const { ctx, heard } = device();
  const music = new Music(async (name) => ({ name, duration: 40 }) as unknown as AudioBuffer);
  const out = {} as AudioNode;
  const rounds: Partial<MusicWish>[] = [
    { from: 8, to: 32 },
    { from: 8, to: 0 },
    { from: 12, to: 12 },
    { from: 8, to: 900 },
    {},
  ];
  for (const [i, more] of rounds.entries()) {
    music.want(ctx, out, wish(`piece ${i}`, more));
    await settle();
  }
  expect(heard.map((one) => [one.loopStart, one.loopEnd])).toEqual([
    [8, 32],
    [8, 40],
    [0, 0],
    [8, 40],
    [0, 0],
  ]);
});
