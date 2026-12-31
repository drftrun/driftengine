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
