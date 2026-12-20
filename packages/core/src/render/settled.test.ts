import { describe, expect, it } from 'vitest';
import { whenSettled } from './settled.ts';

/** A page whose frames come when the test says, and a device that has finished when it says. */
function page(): {
  readonly frame: (ms: number) => Promise<void>;
  readonly next: (call: (now: number) => void) => void;
  readonly renderer: { firstFrameSettled: boolean };
} {
  let now = 0;
  let asked: ((now: number) => void)[] = [];
  return {
    renderer: { firstFrameSettled: false },
    next: (call) => void asked.push(call),
    frame: async (ms) => {
      now += ms;
      const calls = asked;
      asked = [];
      for (const call of calls) call(now);
      await Promise.resolve();
      await Promise.resolve();
    },
  };
}

describe('a picture that is ready to be shown', () => {
  it('IS ONE WHOSE FIRST FRAME THE DEVICE HAS FINISHED AND WHOSE FRAMES COME QUICKLY, three running', async () => {
    const { frame, next, renderer } = page();
    let done: string | null = null;
    void whenSettled(renderer, { frame: next }).then((how) => (done = how));
    /* Quick frames say nothing while the device is still at the first: they are the page's and not the picture's. */
    for (let i = 0; i < 6; i += 1) await frame(16);
    expect(done).toBeNull();
    renderer.firstFrameSettled = true;
    await frame(900);
    await frame(16);
    await frame(400);
    await frame(16);
    await frame(16);
    expect(done).toBeNull();
    await frame(16);
    expect(done).toBe('settled');
  });

  it('and one that never gets there is shown all the same, and said to be late', async () => {
    const { frame, next, renderer } = page();
    renderer.firstFrameSettled = true;
    let done: string | null = null;
    void whenSettled(renderer, { frame: next, mostMs: 1000 }).then((how) => (done = how));
    for (let i = 0; i < 5; i += 1) await frame(180);
    expect(done).toBeNull();
    await frame(180);
    await frame(180);
    expect(done).toBe('late');
  });

  it('a page that is given no frames is not waited for', async () => {
    const how = await whenSettled(
      { firstFrameSettled: false },
      { frame: () => undefined, mostMs: 20 },
    );
    expect(how).toBe('late');
  });
});
