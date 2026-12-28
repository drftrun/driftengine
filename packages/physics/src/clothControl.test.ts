import { expect, it } from 'vitest';

import { ClothControl } from './clothControl.ts';
import type { ClothDevice } from './clothControl.ts';
import type { SkinnedClothSetup } from './skinnedClothSetup.ts';

/** Two particles, one link: the schedule is what is under test, not the cloth. */
function setup(parameters: SkinnedClothSetup['parameters']): SkinnedClothSetup {
  return {
    positions: new Float32Array([0, 0, 0, 1, 0, 0]),
    inverseMass: new Float32Array([0, 1]),
    distance: {
      pairs: new Uint32Array([0, 1]),
      rest: new Float32Array([1]),
      compliance: new Float32Array(1),
    },
    parameters,
  };
}

/** A device that writes down what it was asked, in order. */
function recorder(): { device: ClothDevice; calls: string[]; shares: number[] } {
  const calls: string[] = [];
  const shares: number[] = [];
  return {
    calls,
    shares,
    device: {
      targetsChanged: (change) => calls.push(change),
      rest: () => calls.push('rest'),
      step: (fraction, blend, share) => {
        calls.push(`step ${fraction} ${blend}`);
        shares.push(share);
      },
    },
  };
}

const IDENTITY = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
const moved = (x: number): Float32Array => {
  const m = new Float32Array(IDENTITY);
  m[12] = x;
  return m;
};

/*
 * **What a device is told, in the order it is told it** — the contract the GPU solver keeps its own
 * copy of the skinned positions by. The first pose resets: posed, settled, every particle to rest,
 * the settle steps with the first time it is given, unblended. A frame's time is whole steps at even fractions of
 * the way to its pose, each blended by the share a reset's blend has reached — ½ then 1 over two
 * steps, then none — and then the pose is consumed. A jump past the teleport distance resets again.
 */
it('TELLS ITS DEVICE EACH POSE, RESET, STEP AND BLEND, IN ORDER', () => {
  const { device, calls } = recorder();
  const control = new ClothControl(
    setup({ step: 0.25, settleSteps: 2, settleOver: 1, blendSteps: 2, teleportDistance: 5 }),
    device,
    false,
  );
  control.setPose(IDENTITY, IDENTITY);
  expect(calls.splice(0)).toEqual(['posed', 'settled', 'rest']);
  /* No time at all is enough to settle by: a caller that draws one picture gives none. */
  control.advance(0);
  expect(calls.splice(0)).toEqual(['step 0 0', 'step 0 0']);

  control.setPose(IDENTITY, moved(1));
  expect(control.advance(0.5)).toBe(2);
  expect(calls.splice(0)).toEqual(['posed', 'step 0.5 0.5', 'step 1 1', 'consumed']);

  control.setPose(IDENTITY, moved(2));
  control.advance(0.3);
  expect(calls.splice(0)).toEqual(['posed', 'step 1 0', 'consumed']);
  expect(control.alpha).toBeCloseTo(0.2, 6);

  /* No whole step: nothing stepped and nothing consumed — the next frame still starts from here. */
  control.advance(0.1);
  expect(calls.splice(0)).toEqual([]);

  control.setPose(IDENTITY, moved(20));
  expect(calls.splice(0)).toEqual(['posed', 'settled', 'rest']);
});

/*
 * **What a body moved is shared out over the steps that follow it**: all of it in the one there is, a half each in two, none
 * of it once it has been, nor while a reset settles, when nothing moved.
 */
it("SHARES A BODY'S WAY OUT OVER THE STEPS OF A FRAME, once", () => {
  const { device, shares } = recorder();
  const control = new ClothControl(
    setup({ step: 0.25, substeps: 2, settleSteps: 1 }),
    device,
    false,
  );
  control.setPose(IDENTITY, IDENTITY);
  control.setPose(IDENTITY, moved(1));
  control.advance(0.25);
  expect(shares.splice(0)).toEqual([0, 1]);
  control.setPose(IDENTITY, moved(2));
  control.advance(0.5);
  expect(shares.splice(0)).toEqual([0.5, 0.5]);
  control.advance(0.25);
  expect(shares.splice(0)).toEqual([0]);
});

/*
 * **A frame runs at most `maxSteps`, and the time past them is dropped rather than owed.** At a step
 * of ¼ s and a cap of two, 1.1 s holds four whole steps: two run, at ½ and 1 of the way to the pose,
 * and the two past the cap are gone, so 0.1 s is left and `alpha` is 0.4. The next 0.2 s makes 0.3,
 * one step and not three. Unbounded, the same 1.1 s runs all four.
 */
it('RUNS AT MOST maxSteps A FRAME AND DROPS THE TIME PAST THEM', () => {
  const { device, calls } = recorder();
  const control = new ClothControl(setup({ step: 0.25, maxSteps: 2 }), device, false);
  control.setPose(IDENTITY, IDENTITY);
  calls.splice(0);
  control.setPose(IDENTITY, moved(1));
  expect(control.advance(1.1)).toBe(2);
  expect(calls.splice(0)).toEqual(['posed', 'step 0.5 0', 'step 1 0', 'consumed']);
  expect(control.alpha).toBeCloseTo(0.4, 6);
  expect(control.advance(0.2)).toBe(1);

  const unbounded = new ClothControl(setup({ step: 0.25 }), recorder().device, false);
  unbounded.setPose(IDENTITY, IDENTITY);
  expect(unbounded.advance(1.1)).toBe(4);
});

/*
 * **A game resets a garment and then says where it is now**, and the jump there resets it again: it was settled twice in one
 * picture, once where nobody was any more. 160 steps of a coat's sixteen passes, twice over, held a strong card for half a
 * second at the start of every round.
 */
it('SETTLES ONCE, HOWEVER OFTEN IT IS RESET BEFORE IT IS DRAWN, and a share of it a picture', () => {
  const { device, calls } = recorder();
  const control = new ClothControl(
    setup({ step: 0.25, settleSteps: 8, blendSteps: 2, teleportDistance: 5 }),
    device,
    false,
  );
  control.setPose(IDENTITY, IDENTITY);
  control.reset();
  control.setPose(IDENTITY, moved(100));
  expect(calls.splice(0).filter((call) => call.startsWith('step'))).toEqual([]);
  const settling = (): number => {
    control.advance(0.25);
    return calls.splice(0).filter((call) => call === 'step 0 0').length;
  };
  /* Two of the eight in each of four pictures, beside the picture's own step, and then no more. */
  expect([settling(), settling(), settling(), settling(), settling()]).toEqual([2, 2, 2, 2, 0]);
});

it('settles on toward the pose its body has, before the steps that carry it to the next', () => {
  const { device, calls } = recorder();
  const control = new ClothControl(
    setup({ step: 0.25, settleSteps: 4, blendSteps: 3, teleportDistance: 5 }),
    device,
    false,
  );
  control.setPose(IDENTITY, IDENTITY);
  control.setPose(IDENTITY, moved(1));
  control.advance(0.5);
  expect(calls.slice(-4)).toEqual(['step 0 0', `step 0.5 ${1 / 3}`, `step 1 ${2 / 3}`, 'consumed']);
});
