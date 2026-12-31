import { expect, test } from 'vitest';
import { PictureCheck } from './pictureCheck.ts';
import type { LostPicture } from './pictureCheck.ts';
import type { SurfaceTexture } from './surfaceTexture.ts';

/** A card that answers what it is asked of a picture with one number for all of it: what a test says is in there. */
function card() {
  const on: { picture: Picture | null } = { picture: null };
  let answer = 0;
  const gl = new Proxy({} as Record<string, unknown>, {
    get: (of, name: string) => {
      if (name in of) return of[name];
      if (/^[A-Z_0-9]+$/.test(name)) return name;
      if (/^create|^fenceSync/.test(name)) return () => ({});
      if (name === 'getProgramParameter' || name === 'getShaderParameter') return () => true;
      if (name === 'getParameter')
        return (what: string) => (what === 'COLOR_WRITEMASK' ? [true, true, true, true] : null);
      if (name === 'isEnabled') return () => false;
      if (name === 'clientWaitSync') return () => 'ALREADY_SIGNALED';
      if (name === 'drawArrays') return () => void (answer = on.picture?.holds() ?? 0);
      if (name === 'getBufferSubData')
        return (_: unknown, __: unknown, into: Uint8Array) => void into.fill(answer);
      return () => null;
    },
  }) as unknown as WebGL2RenderingContext;
  class Picture {
    isDisposed = false;
    filling = 0;
    levels = 1;
    isLightPage = false;
    size = [64, 64] as const;
    keepsSource = true;
    /** How it is got once more, or null where nobody said how. */
    again: (() => Promise<void>) | null = null;
    /** Drawn with by the game since it was asked last. */
    isSeen = false;
    asked = 0;
    private isRight = true;
    /** Read wrong this once and right again. */
    slips = 0;
    constructor(private readonly value: number) {}
    holds(): number {
      if (this.slips > 0) {
        this.slips -= 1;
        return 250;
      }
      return this.isRight ? this.value : 0;
    }
    spoil(): void {
      this.isRight = false;
    }
    bind(): void {
      on.picture = this;
      this.asked += 1;
    }
    bringBack(): Promise<boolean> | null {
      if (this.again === null) return null;
      return this.again().then(() => {
        this.isRight = true;
        this.filling += 1;
        return true;
      });
    }
    putBack(): boolean {
      if (!this.keepsSource) return false;
      this.isRight = true;
      this.filling += 1;
      return true;
    }
  }
  const check = new PictureCheck(gl);
  const told: LostPicture[] = [];
  check.onLost((lost) => told.push(lost));
  let now = 1000;
  /** So many pictures of the game's, sixty a second. */
  const draw = (many: number): void => {
    for (let i = 0; i < many; i++) check.step((now += 1000 / 60));
  };
  const picture = (value: number): Picture => {
    const made = new Picture(value);
    check.watch(made as unknown as SurfaceTexture);
    return made;
  };
  return { check, told, draw, picture, away: (ms: number) => void (now += ms) };
}

test('A PICTURE THAT IS NO LONGER WHAT WAS PUT THERE IS FOUND BY ITSELF and put there again, once and not every time', () => {
  const { told, draw, picture } = card();
  const [one, other] = [picture(10), picture(20)];
  draw(200);
  expect(told).toEqual([]);
  one.spoil();
  draw(200);
  expect(told).toMatchObject([{ texture: one, kind: 'picture', isPutBack: true }]);
  other.keepsSource = false;
  other.spoil();
  draw(400);
  expect(told).toHaveLength(2);
  expect(told[1]).toMatchObject({ texture: other, isPutBack: false });
});

test('ONE WRONG ANSWER IS NO FAULT: a card is asked again before anything is said', () => {
  const { told, draw, picture } = card();
  const one = picture(10);
  draw(100);
  one.slips = 1;
  draw(300);
  expect([told, one.slips]).toEqual([[], 0]);
});

test('ALL OF THEM ARE ASKED WHEN THE PAGE WAS AWAY, one a picture, and whoever asks waits for every answer', async () => {
  const { check, told, draw, picture, away } = card();
  const all = Array.from({ length: 30 }, (_, i) => picture(i + 1));
  draw(200);
  for (const at of [3, 17, 29]) all[at]!.spoil();
  away(60_000);
  draw(80);
  expect(told).toHaveLength(3);
  for (const at of [5, 6]) all[at]!.spoil();
  const found = check.all();
  all[9]!.isDisposed = true;
  draw(80);
  expect((await found).map(({ texture }) => texture).sort()).toEqual([all[5], all[6]].sort());
  expect(await new PictureCheck({} as WebGL2RenderingContext).all()).toEqual([]);
});

test('WHAT IT WAS MADE OF IS GONE AND IS GOT ONCE MORE, by whoever said how, and nobody is told before it is there', async () => {
  const { check, told, draw, picture } = card();
  const page = picture(10);
  page.isLightPage = true;
  page.keepsSource = false;
  let arrives = (): void => {};
  let times = 0;
  page.again = () => {
    times += 1;
    return new Promise((done) => void (arrives = done));
  };
  draw(100);
  page.spoil();
  const found = check.all();
  draw(300);
  /* It is on its way: asked for once and not at every look at it, and no word of it yet. */
  expect([times, told]).toEqual([1, []]);
  arrives();
  await Promise.resolve();
  expect(await found).toMatchObject([{ texture: page, kind: 'light page', isPutBack: true }]);
  expect(told).toHaveLength(1);
  /* And it is looked after again. */
  draw(100);
  page.spoil();
  draw(200);
  expect(times).toBe(2);
});

test('ONE THAT DOES NOT COME BACK IS TOLD WITH THE REASON, and is asked for no more than that once', async () => {
  const { told, draw, picture } = card();
  const page = picture(10);
  page.keepsSource = false;
  let times = 0;
  page.again = () => {
    times += 1;
    return Promise.reject(new Error('no net'));
  };
  draw(100);
  page.spoil();
  draw(200);
  await new Promise((done) => setTimeout(done, 0));
  draw(400);
  expect(told).toMatchObject([{ texture: page, isPutBack: false, why: 'no net' }]);
  expect(times).toBe(1);
});

test('WHERE ONE IS LOST THE OTHERS ARE ASKED AT ONCE, those that are drawn before those that are not', () => {
  const { told, draw, picture } = card();
  const all = Array.from({ length: 60 }, (_, i) => picture(i + 1));
  draw(400);
  for (const at of [7, 21, 58]) all[at]!.spoil();
  for (const one of all) one.isSeen = false;
  for (const at of [21, 58]) all[at]!.isSeen = true;
  /* A round of sixty is half a minute at one every half a second; the two that are seen are found within three seconds. */
  draw(180);
  expect(told.map(({ texture }) => texture)).toEqual(expect.arrayContaining([all[21], all[58]]));
  draw(200);
  expect(told).toHaveLength(3);
});

test('WHOEVER ASKS CAN SAY WHICH FIRST: a game that knows what it is about to draw', async () => {
  const { check, draw, picture } = card();
  const all = Array.from({ length: 40 }, (_, i) => picture(i + 1));
  draw(300);
  for (const one of all) one.asked = 0;
  void check.all([all[33]!, all[2]!]);
  draw(5);
  expect(all.flatMap(({ asked }, i) => (asked > 0 ? [i] : []))).toEqual(
    expect.arrayContaining([2, 33]),
  );
});
