import { expect, test, vi } from 'vitest';
import { stubParam } from './audioHarness.ts';
import { Music } from './music.ts';
import type { SongElement } from './music.ts';

/** A context whose clock is set by hand, and elements that go on with it. */
function desk({ isRefused = false, length = 60 } = {}) {
  const clock = { now: 0 };
  const node = (): object => ({ gain: stubParam(), connect: () => {}, disconnect: () => {} });
  const made: (SongElement & { isGone: boolean; begun: number; at: number; refuses: boolean })[] =
    [];
  const context = {
    get currentTime() {
      return clock.now;
    },
    destination: {},
    createGain: node,
    createMediaElementSource: node,
  } as unknown as BaseAudioContext;
  const element = (): SongElement => {
    let from = 0;
    let since = -1;
    const one = {
      src: '',
      crossOrigin: null,
      preload: '',
      duration: length,
      isGone: false,
      begun: 0,
      at: 0,
      refuses: isRefused,
      get currentTime() {
        return Math.min(length, since < 0 ? from : from + clock.now - since);
      },
      set currentTime(sec: number) {
        from = sec;
        if (since >= 0) since = clock.now;
      },
      get paused() {
        return since < 0;
      },
      get ended() {
        return this.currentTime >= length;
      },
      play() {
        if (this.refuses)
          return Promise.reject(
            Object.assign(new Error('a tap first'), { name: 'NotAllowedError' }),
          );
        if (since < 0) since = clock.now;
        this.begun += 1;
        return Promise.resolve();
      },
      pause() {
        from = this.currentTime;
        since = -1;
      },
      load() {},
      removeAttribute() {
        this.isGone = true;
      },
    };
    made.push(one);
    return one;
  };
  const music = new Music(context, { element });
  const to = (sec: number): void => {
    for (; clock.now < sec; clock.now = Math.min(sec, clock.now + 1 / 60)) music.update();
    music.update();
  };
  return { music, made, to, clock };
}

test('A SONG IS STREAMED: an element with its address and nothing decoded, let go of when the next has come in', () => {
  const { music, made, to } = desk();
  music.play('calm.ogg');
  to(5);
  music.play('storm.ogg', { fadeSec: 2 });
  expect([made.length, made[0]?.paused, music.playing]).toEqual([2, false, 'storm.ogg']);
  to(6.9);
  expect(made[0]?.isGone).toBe(false);
  to(7.1);
  expect([made[0]?.isGone, made[1]?.paused]).toEqual([true, false]);
});

test('IT GOES ROUND TO WHERE THE TUNE BEGINS, with the next one ready before the turn', () => {
  const { music, made, to } = desk();
  music.play('calm.ogg', { loopFromSec: 8, loopToSec: 50, turnSec: 0.1 });
  to(45);
  expect(made.length).toBe(1);
  to(47);
  expect([made.length, made[1]?.paused, made[1]?.currentTime]).toEqual([2, true, 8]);
  to(50);
  expect(made[1]?.paused).toBe(false);
  expect(music.place).toBeGreaterThan(8);
  expect(music.place).toBeLessThan(8.2);
  to(51);
  expect(made[0]?.isGone).toBe(true);
  to(120);
  expect(made.filter(({ isGone }) => !isGone).length).toBeLessThanOrEqual(2);
});

test('it waits where it is and goes on from there, and one that is on already is not begun again', () => {
  const { music, made, to } = desk();
  music.play('calm.ogg');
  to(10);
  music.pause(0.2);
  to(20);
  expect(made[0]?.paused).toBe(true);
  expect(music.place).toBeCloseTo(10.2, 1);
  music.resume();
  to(25);
  music.play('calm.ogg', { gain: 0.5 });
  expect([made.length, Math.round(music.place)]).toEqual([1, 15]);
});

test('A PAGE THAT MAY NOT BE HEARD YET IS WAITED FOR, and begins in the first tap', async () => {
  const { music, made } = desk({ isRefused: true });
  const said = vi.spyOn(console, 'warn').mockImplementation(() => {});
  music.play('calm.ogg');
  await Promise.resolve();
  await Promise.resolve();
  expect([made[0]?.begun, said.mock.calls.length]).toEqual([0, 0]);
  (made[0] as { refuses: boolean }).refuses = false;
  music.wake();
  expect(made[0]?.begun).toBe(1);
  said.mockRestore();
});

test('one that is played once is over at its end, and what was made ready is there when it is asked for', () => {
  const { music, made, to } = desk({ length: 5 });
  music.prepare('sting.ogg');
  music.play('sting.ogg', { loop: false });
  expect(made.length).toBe(1);
  to(5.1);
  expect(music.playing).toBeNull();
  music.dispose();
});
