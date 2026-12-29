/**
 * A page's clock that goes on only when it is told, what it sounds like by that clock, and what is pressed when: on a page made of a few lines, since that a
 * film comes out of a real one is for a browser with a GPU and is looked at there.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { film, formatFilm } from '../scripts/film.mjs';
import { installFilmClock, momentOf } from '../scripts/filmClock.mjs';
import { planScript } from '../scripts/filmScript.mjs';
import { installFilmSound } from '../scripts/filmSound.mjs';

/** A window whose real time goes on by `each` milliseconds with every frame of the browser's, whatever the film does. */
function pageOf({ each = 125, ...more } = {}) {
  let now = 5000;
  let last = 0;
  const frames = new Map();
  const timers = new Map();
  const said = [];
  const page = {
    performance: { now: () => now },
    Date: class extends Date {
      constructor(...args) {
        super(...(args.length > 0 ? args : [1e12 + now]));
      }
      static now() {
        return 1e12 + now;
      }
    },
    requestAnimationFrame: (callback) => {
      frames.set((last += 1), callback);
      return last;
    },
    cancelAnimationFrame: (id) => frames.delete(id),
    setTimeout: (run, ms) => {
      timers.set((last += 1), { at: now + ms, run });
      return last;
    },
    clearTimeout: (id) => timers.delete(id),
    reportError: (error) => said.push(error.message),
    ...more,
  };
  /** One frame of the browser's own. */
  const turn = async () => {
    now += each;
    for (const [id, { at, run }] of timers)
      if (at <= now) {
        timers.delete(id);
        run();
      }
    const due = [...frames];
    frames.clear();
    for (const [, callback] of due) callback(now);
    await new Promise((go) => setImmediate(go));
  };
  /** Let the browser go on until something is done. */
  const until = async (promise) => {
    let isDone = false;
    void promise.then(
      () => (isDone = true),
      () => (isDone = true),
    );
    while (!isDone) await turn();
    return await promise;
  };
  return { page, turn, until, said };
}

test('EVERY PICTURE IS EXACTLY ONE LATER THAN THE ONE BEFORE, however long they take', async () => {
  for (const each of [4, 125, 900]) {
    const { page, turn, until } = pageOf({ each });
    let isReady = false;
    const clock = installFilmClock(page, { ready: () => isReady });
    const seen = [];
    const draw = (at) => {
      page.requestAnimationFrame(draw);
      seen.push([at, page.performance.now(), page.Date.now(), new page.Date().getTime()]);
    };
    page.requestAnimationFrame(draw);
    await turn();
    await turn();
    /* Its own until it is ready, by the clock of the world. */
    assert.equal(seen[1][0] - seen[0][0], each);
    isReady = true;
    await turn();
    assert.equal(clock.isTaken, true);
    const from = page.performance.now();
    const day = page.Date.now();
    await turn();
    await turn();
    assert.equal(page.performance.now(), from, 'it stands still while nobody steps it');
    seen.length = 0;
    for (let i = 0; i < 60; i += 1) await until(clock.step(1000 / 60));
    assert.equal(seen.length, 60);
    seen.forEach(([at, now, date, made], i) => {
      assert.ok(Math.abs(at - from - ((i + 1) * 1000) / 60) < 1e-6);
      assert.equal(now, at);
      assert.ok(Math.abs(date - day - (at - from)) < 1e-3);
      assert.equal(made, Math.trunc(date));
    });
  }
});

test('A GAME OF SIXTY STEPS A SECOND TAKES ONE FOR EVERY PICTURE, whenever its loop was started', async () => {
  for (const each of [7, 16.7, 33.3, 125]) {
    const { page, turn, until } = pageOf({ each });
    const clock = installFilmClock(page, { ready: () => true });
    await turn();
    /* Started once the clock was taken, as a page that is still loading does: its first moment is that of a picture, to the bit. */
    let last = page.performance.now();
    let kept = 0;
    let steps = 0;
    const taken = [];
    const loop = (at) => {
      page.requestAnimationFrame(loop);
      kept += (at - last) / 1000;
      last = at;
      for (steps = 0; kept >= 1 / 60; kept -= 1 / 60) steps += 1;
      taken.push(steps);
    };
    page.requestAnimationFrame(loop);
    const from = clock.now();
    for (let i = 1; i <= 600; i += 1) await until(clock.step(from + momentOf(i, 60) - clock.now()));
    assert.deepEqual([...new Set(taken)], [1], `${each}`);
    assert.ok(Math.abs(clock.now() - from - 10_000) < 0.01);
  }
});

test('TIMERS COME DUE IN THE TIME OF THE FILM, each at its own moment, and those from before go over to it', async () => {
  const { page, turn, until } = pageOf();
  let isReady = false;
  const clock = installFilmClock(page, { ready: () => isReady });
  const done = [];
  const say = (what) => () => done.push([what, page.performance.now()]);
  page.setTimeout(say('before'), 1000);
  const stopped = page.setTimeout(say('never'), 1000);
  isReady = true;
  await turn();
  const from = page.performance.now();
  page.clearTimeout(stopped);
  page.setTimeout(say('late'), 45);
  page.setTimeout((...given) => done.push(['given', ...given]), 30, 'a', 'b');
  const often = page.setInterval(say('often'), 20);
  /* Seconds of the world go by, and nothing comes due but what gives way to other work. */
  page.setTimeout(say('at once'), 0);
  for (let i = 0; i < 20; i += 1) await turn();
  assert.deepEqual(done, [['at once', from]]);
  await until(clock.step(50));
  assert.deepEqual(done.slice(1), [
    ['often', from + 20],
    ['given', 'a', 'b'],
    ['often', from + 40],
    ['late', from + 45],
  ]);
  page.clearInterval(often);
  await until(clock.step(825));
  assert.equal(done.length, 6, 'what was asked for 125 ms before the clock was taken has 875 left');
  assert.equal(done[5][0], 'before');
  await until(clock.step(1000));
  assert.equal(done.length, 6);
});

test('a frame is looked at in the same turn it was drawn in, one that is taken back is not given, and one that throws is said and stops nobody', async () => {
  const { page, turn, until, said } = pageOf();
  const clock = installFilmClock(page, { ready: () => true });
  await turn();
  const order = [];
  page.requestAnimationFrame(() => {
    order.push('drawn');
    page.cancelAnimationFrame(taken);
    void Promise.resolve().then(() => order.push('in its promise'));
    throw new Error('a frame that fails');
  });
  const taken = page.requestAnimationFrame(() => order.push('taken back'));
  page.requestAnimationFrame(() => order.push('the other'));
  setImmediate(() => order.push('later'));
  const looked = await until(clock.step(20, () => order.push('looked at')));
  assert.deepEqual(order.slice(0, 4), ['drawn', 'the other', 'in its promise', 'looked at']);
  assert.equal(looked, 4);
  assert.deepEqual(said, ['a frame that fails']);
});

test('the page’s own animations go by it too, and one that ends is finished', async () => {
  const one = (endTime) => ({
    playState: 'running',
    currentTime: 0,
    playbackRate: 1,
    effect: { getComputedTiming: () => ({ endTime }) },
    pause() {
      this.playState = 'paused';
    },
    finish() {
      this.playState = 'finished';
    },
  });
  const [long, short, still] = [one(Infinity), one(30), { ...one(100), playState: 'paused' }];
  const { page, turn, until } = pageOf({
    document: { getAnimations: () => [long, short, still] },
  });
  const clock = installFilmClock(page, { ready: () => true });
  await turn();
  for (let i = 0; i < 4; i += 1) await until(clock.step(10));
  assert.deepEqual([long.currentTime, short.playState, still.currentTime], [40, 'finished', 0]);
});

/** An offline context as far as `filmSound.mjs` uses one: it stops where it is told, rounded up to a block, and remembers what was started when. */
class Offline extends EventTarget {
  constructor(channels, length, sampleRate) {
    super();
    Object.assign(this, {
      channels,
      length,
      sampleRate,
      destination: {},
      at: 0,
      stop: null,
      started: [],
    });
    Offline.made.push(this);
  }
  static made = [];
  get currentTime() {
    return this.at;
  }
  suspend(sec) {
    if (sec <= this.at) return Promise.reject(new Error('InvalidStateError'));
    const block = 128 / this.sampleRate;
    return new Promise((go) => {
      this.stop = { at: Math.ceil(sec / block) * block, go };
    });
  }
  resume() {
    if (this.stop === null) {
      this.at = this.length / this.sampleRate;
      this.whole?.({ of: this, duration: this.at });
    } else {
      this.at = this.stop.at;
      setImmediate(this.stop.go);
      this.stop = null;
    }
    return Promise.resolve();
  }
  startRendering() {
    const { length } = this;
    if (this.started.length > 0 || this.channels === null)
      return Promise.resolve({ length, getChannelData: () => new Float32Array(4).fill(0.5) });
    const all = new Promise((go) => (this.whole = go));
    void Offline.prototype.resume.call(this);
    return all;
  }
  createGain() {
    return { gain: {}, connect: (to) => to };
  }
  createBufferSource() {
    return {
      connect: (to) => to,
      start: (...when) => this.started.push(when.map((v) => Number(v.toFixed(3)))),
    };
  }
}

test('WHAT IS HEARD IS BY THE SAME CLOCK: a context is rendered as far as the film is, stands still while the page holds it, and begins when it is made', async () => {
  Offline.made.length = 0;
  const { page, turn, until } = pageOf({ OfflineAudioContext: Offline, Event });
  const clock = installFilmClock(page, { ready: () => true });
  const sound = installFilmSound(page, clock, { seconds: 60 });
  await turn();
  const from = clock.now() / 1000;
  const context = new page.AudioContext();
  assert.equal(context.state, 'running', 'nobody has to press anything first');
  const near = (a, b) =>
    assert.ok(a >= b - 1e-6 && a < b + 128 / 48_000 + 1e-6, `${a} is not at ${b}`);
  for (let i = 1; i <= 30; i += 1) {
    await until(clock.step(100));
    near(context.currentTime, i / 10);
  }
  await context.suspend();
  assert.equal(context.state, 'suspended');
  for (let i = 0; i < 10; i += 1) await until(clock.step(100));
  near(context.currentTime, 3);
  await context.resume();
  const second = new page.webkitAudioContext({ sampleRate: 44_100 });
  for (let i = 0; i < 10; i += 1) await until(clock.step(100));
  near(context.currentTime, 4);
  assert.ok(Math.abs(second.currentTime - 1) < 0.004);

  const { isSilent } = await sound.mix(from + 1, 4);
  assert.equal(isSilent, false);
  /* When in the film, from where in what was rendered, and how much of it: two pieces of the first, with a second between them, and the second from 3 on. */
  const [first, rest, other] = Offline.made.at(-1).started;
  assert.deepEqual(first, [
    0,
    1,
    Number((Math.ceil((3 * 48_000) / 128) * (128 / 48_000) - 1).toFixed(3)),
  ]);
  assert.ok(
    Math.abs(rest[0] - 3) < 0.004 && Math.abs(rest[1] - 3) < 0.004 && Math.abs(rest[2] - 1) < 0.004,
  );
  assert.ok(Math.abs(other[0] - 3) < 1e-3 && other[1] === 0 && Math.abs(other[2] - 1) < 0.004);
});

test('what no page can hear by another clock is named', () => {
  const { page } = pageOf({ OfflineAudioContext: Offline, Event });
  const sound = installFilmSound(page, installFilmClock(page, { ready: () => false }), {
    seconds: 1,
  });
  new page.AudioContext().createMediaElementSource({ localName: 'audio' });
  assert.match([...sound.unheard].join(), /<audio>/);
});

test('WHAT IS PRESSED IS PRESSED AT THE SAME SECOND AT ANY RATE, and a tap is let go of again', () => {
  const script = [
    { at: 1.5, tap: 'Space' },
    { at: 0, hold: ['KeyW'] },
    { at: -0.5, click: [10, 20] },
    { at: 2, hold: [], run: () => globalThis.done() },
  ];
  assert.deepEqual(
    [...planScript(script, 60, 60)],
    [
      [-30, [{ mouse: 'mousePressed', at: [10, 20] }]],
      [-27, [{ mouse: 'mouseReleased', at: [10, 20] }]],
      [0, [{ hold: ['KeyW'] }]],
      [90, [{ press: 'Space' }]],
      [93, [{ release: 'Space' }]],
      [120, [{ hold: [] }, { run: '(() => globalThis.done())()' }]],
    ],
  );
  assert.deepEqual([...planScript(script, 24, 24).keys()], [-12, -10, 0, 36, 38, 48]);
  /* Three tenths at ten a second are the third picture, though the sum comes out a hair over. */
  assert.deepEqual([...planScript([{ at: 0.1 + 0.2, run: 'x' }], 10).keys()], [3]);
  /* What is before anything is played is done first. */
  assert.deepEqual([...planScript([{ at: -9, run: 'x' }], 10, 5).keys()], [-5]);
});

test('a script that says what nobody does is refused in words', () => {
  const refused = (moment, says) => assert.throws(() => planScript([moment], 60), says);
  refused({ hold: ['KeyW'] }, /no `at`/);
  refused({ at: 1, hold: ['w'] }, /KeyW/);
  refused({ at: 1, jump: true }, /"jump", which is none of hold, tap/);
  refused({ at: 1, click: 40 }, /\[x, y\]/);
  refused({ at: 1 }, /does nothing/);
});

test('AND SO IS A FILM THAT CANNOT BE, before a browser is started', async () => {
  const url = 'http://localhost:1/';
  await assert.rejects(film({ seconds: 1 }), /`url`/);
  await assert.rejects(film({ url }), /`seconds`/);
  await assert.rejects(film({ url, seconds: 1, width: 641 }), /even numbers/);
  await assert.rejects(film({ url, seconds: 1, out: 'film.webm' }), /\.mp4/);
  await assert.rejects(film({ url, seconds: 1, sound: 'song.mp3' }), /`track`/);
});

test('a film says what it is, and what of the page is not in it', () => {
  const lines = formatFilm({
    out: '/a/film.mp4',
    pictures: 90,
    seconds: 3,
    fps: 30,
    width: 1920,
    height: 1080,
    drawn: [3840, 2160],
    encoder: 'the browser',
    sound: 'Opus',
    unheard: ['a <video> element'],
    complaints: [],
  });
  assert.match(lines[0], /90 pictures, 3 s at 30 a second, 1920x1080, from a canvas of 3840x2160/);
  assert.match(lines.join('\n'), /with Opus sound[\s\S]*ffmpeg[\s\S]*not heard: a <video> element/);
});
