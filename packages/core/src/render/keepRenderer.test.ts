import { afterEach, expect, test, vi } from 'vitest';
import type { CreatedRenderer } from './backend/createRenderer.ts';
import { keepRenderer } from './keepRenderer.ts';

/** Renderers that do nothing but be lost and come back, as a test says so. */
function card() {
  const made: { lose(): void; giveBack(): void; isGone: boolean }[] = [];
  const create = async (): Promise<CreatedRenderer> => {
    const lost: (() => void)[] = [];
    const back: (() => void)[] = [];
    const one = {
      isGone: false,
      lose: () => lost.forEach((tell) => tell()),
      giveBack: () => back.forEach((tell) => tell()),
    };
    made.push(one);
    const renderer = {
      onContextLost: (tell: () => void) => lost.push(tell),
      onContextRestored: (tell: () => void) => back.push(tell),
      dispose: () => (one.isGone = true),
    };
    return { renderer, backend: 'webgl2' } as unknown as CreatedRenderer;
  };
  return { made, create };
}
const settled = async (): Promise<void> => {
  for (let i = 0; i < 12; i++) await Promise.resolve();
};
const canvas = {} as HTMLCanvasElement;
afterEach(() => void vi.restoreAllMocks());

test('A PICTURE IS BUILT AGAIN ONCE THE CARD IS BACK, by the function that built it, and what drew the old one is ended first', async () => {
  const { made, create } = card();
  const seen: string[] = [];
  const stop = await keepRenderer(
    canvas,
    {},
    (_, times) => {
      seen.push(`built ${times}`);
      return () => seen.push(`ended ${times}`);
    },
    { onLost: () => seen.push('lost') },
    create,
  );
  expect(seen).toEqual(['built 0']);
  made[0]!.lose();
  /* Nothing is built on a card that is not there. */
  await settled();
  expect(seen).toEqual(['built 0', 'ended 0', 'lost']);
  made[0]!.giveBack();
  await settled();
  expect(seen).toEqual(['built 0', 'ended 0', 'lost', 'built 1']);
  expect(made.map(({ isGone }) => isGone)).toEqual([true, false]);
  /* The one that was let go of has nothing to say any more. */
  made[0]!.lose();
  made[0]!.giveBack();
  await settled();
  expect(made).toHaveLength(2);
  stop();
  expect(seen.at(-1)).toBe('ended 1');
  made[1]!.giveBack();
  await settled();
  expect(made).toHaveLength(2);
});

test('A CARD THAT IS LOST IN THE MIDDLE OF BUILDING is waited for as well, whether it is back before that is done or after', async () => {
  for (const isEarly of [true, false]) {
    const { made, create } = card();
    const built: number[] = [];
    await keepRenderer(
      canvas,
      {},
      (_, times) => {
        built.push(times);
        if (times > 0) return;
        made[0]!.lose();
        if (isEarly) made[0]!.giveBack();
        throw new Error('no texture');
      },
      {},
      create,
    );
    if (!isEarly) made[0]!.giveBack();
    await settled();
    expect(built).toEqual([0, 1]);
  }
});

test('ONE THAT IS LOST AGAIN AND AGAIN IS LET GO OF, and what fails for another reason is thrown', async () => {
  const { made, create } = card();
  const gone: string[] = [];
  await keepRenderer(canvas, {}, () => {}, { onGone: (why) => gone.push(why) }, create);
  for (let i = 0; i < 6; i++) {
    made.at(-1)!.lose();
    made.at(-1)!.giveBack();
    await settled();
  }
  expect(made).toHaveLength(4);
  expect(gone).toEqual(['the graphics card was lost 4 times within a minute']);
  await expect(
    keepRenderer(
      canvas,
      {},
      () => {
        throw new Error('no such level');
      },
      {},
      create,
    ),
  ).rejects.toThrow('no such level');
  expect(made.at(-1)!.isGone).toBe(true);
});
