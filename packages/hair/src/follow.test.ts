/** Locks that go after a few guides, against every one of them worked out by itself. */
import { describe, expect, it } from 'vitest';

import { hanging } from './fixture.ts';
import type { HairLocks } from './locks.ts';
import { HairMotion } from './motion.ts';

const [STEPS, LONG] = [7, 0.3];
/**
 * A head of `many` locks, `apart` from one to the next: a curtain of them, 20 to 30 cm long. Every one swings by how long it is, as `HairLocks.free` has it
 * where nobody said.
 */
function curtain(many: number, apart: number): HairLocks {
  const locks = hanging(many, LONG, STEPS);
  for (let k = 0; k < many; k += 1)
    for (let s = 0; s < STEPS; s += 1) {
      const o = (k * STEPS + s) * 3;
      const long = 0.2 + 0.1 * (0.5 + 0.5 * Math.sin(k * apart * 40));
      locks.line.set([k * apart, -(long * s) / (STEPS - 1), 0.01 * Math.sin(k * 1.7)], o);
    }
  return locks;
}
const head = (x: number, turn = 0): Float32Array =>
  new Float32Array([
    ...[Math.cos(turn), 0, -Math.sin(turn), 0],
    ...[0, 1, 0, 0],
    ...[Math.sin(turn), 0, Math.cos(turn), 0],
    ...[x, 0, 0, 1],
  ]);
/** Somebody who steps aside and turns their head, for two seconds: in a fight, or a third as far. */
const shaken = (motion: HairMotion, each?: () => void, far = 1): void => {
  for (let i = 0; i < 120; i += 1) {
    motion.step(head(0.12 * far * Math.sin(i * 0.1), 0.6 * far * Math.sin(i * 0.07)), 1 / 60);
    each?.();
  }
};
const farthest = (a: Float32Array, b: Float32Array): number => {
  let most = 0;
  for (let i = 0; i < a.length; i += 3)
    most = Math.max(
      most,
      Math.hypot(...[0, 1, 2].map((c) => (a[i + c] as number) - (b[i + c] as number))),
    );
  return most;
};

describe('hair that goes after its guides', () => {
  it('KEEPS EVERY LOCK IN THE BOXES OF ITS GUIDES, by which a head is told how large it is', () => {
    const locks = curtain(400, 0.0005);
    const led = new HairMotion(locks, { guides: 40 });
    const far = [0, 1, 2].map(() => [Infinity, -Infinity]) as [number, number][];
    shaken(led, () => {
      const boxes = led.followers?.boxes(led) ?? new Float32Array(0);
      expect(boxes.length, 'and there are far fewer corners than places').toBeLessThan(
        locks.line.length / 4,
      );
      const span = (of: Float32Array, c: number): [number, number] => {
        let [low, high] = [Infinity, -Infinity];
        for (let i = c; i < of.length; i += 3) {
          low = Math.min(low, of[i] as number);
          high = Math.max(high, of[i] as number);
        }
        return [low, high];
      };
      for (let c = 0; c < 3; c += 1) {
        const [boxed, there] = [span(boxes, c), span(led.line, c)];
        expect(boxed[0]).toBeLessThanOrEqual(there[0] + 1e-6);
        expect(boxed[1]).toBeGreaterThanOrEqual(there[1] - 1e-6);
        const axis = far[c] as [number, number];
        axis[0] = Math.min(axis[0], there[0] - boxed[0]);
        axis[1] = Math.max(axis[1], there[0] - boxed[0], boxed[1] - there[1]);
      }
    });
    /* Two centimetres on a curtain that swings by twenty: the grid its shade is worked out in is hardly coarser. */
    for (const [, most] of far) expect(most).toBeLessThan(0.02);
  });

  it('WORKS OUT AS MANY AS IT IS TOLD AND NO MORE, and each of those as it would be by itself', () => {
    const locks = curtain(400, 0.0005);
    const led = new HairMotion(locks, { guides: 40 });
    const alone = new HairMotion(locks);
    expect(alone.guides).toHaveLength(400);
    expect(led.guides).toHaveLength(40);
    expect(new Set(led.guides).size).toBe(40);
    shaken(led);
    shaken(alone);
    for (const k of led.guides) {
      const [from, to] = [k * STEPS * 3, (k + 1) * STEPS * 3];
      expect([...led.line.subarray(from, to)]).toEqual([...alone.line.subarray(from, to)]);
    }
  });

  it('IS WHERE IT WOULD BE BY ITSELF, to a few millimetres of the centimetres it swings', () => {
    const locks = curtain(400, 0.0005);
    const led = new HairMotion(locks, { guides: 40 });
    const alone = new HairMotion(locks);
    let [swung, off] = [0, 0];
    shaken(led);
    shaken(alone, () => {
      swung = Math.max(swung, farthest(alone.line, locks.line));
    });
    off = farthest(led.line, alone.line);
    expect(swung).toBeGreaterThan(0.08);
    expect(off).toBeLessThan(0.006);
  });

  it('OPENS NO GAP between those that go after one guide and those that go after the next, and holds together better than locks do by themselves', () => {
    const locks = curtain(400, 0.0005);
    /* How far one tip goes from the next beyond how far it was, on the whole and at the most. */
    const parted = (guides: number): [mean: number, most: number] => {
      const motion = new HairMotion(locks, { guides });
      let [sum, count, most] = [0, 0, 0];
      shaken(motion, () => {
        for (let k = 1; k < 400; k += 1) {
          const [i, j] = [(k * STEPS - 1) * 3, ((k + 1) * STEPS - 1) * 3];
          const apart = Math.hypot(
            ...[0, 1, 2].map(
              (c) =>
                (motion.line[j + c] as number) -
                (motion.line[i + c] as number) -
                (locks.line[j + c] as number) +
                (locks.line[i + c] as number),
            ),
          );
          sum += apart;
          count += 1;
          most = Math.max(most, apart);
        }
      });
      return [sum / count, most];
    };
    const [alone, led] = [parted(Infinity), parted(24)];
    expect(led[0]).toBeLessThan(alone[0]);
    expect(led[1]).toBeLessThan(alone[1] * 1.2);
  });

  it('is as long as it was, whoever it goes after', () => {
    const locks = curtain(200, 0.001);
    const led = new HairMotion(locks, { guides: 10 });
    /* A lock from its root to its tip. */
    const long = (line: Float32Array, k: number): number => {
      let sum = 0;
      for (let s = 1; s < STEPS; s += 1) {
        const i = (k * STEPS + s) * 3;
        sum += Math.hypot(
          ...[0, 1, 2].map((c) => (line[i + c] as number) - (line[i - 3 + c] as number)),
        );
      }
      return sum;
    };
    shaken(
      led,
      () => {
        for (let k = 0; k < 200; k += 1)
          expect(long(led.line, k) / long(locks.line, k)).toBeCloseTo(1, 1);
      },
      1 / 3,
    );
  });

  it('DOES NOT GO ACROSS A PARTING: what falls to one side goes after what falls there, and not after what it takes root beside', () => {
    /* Roots a millimetre apart, one combed to the left and the next to the right. */
    const locks = hanging(80, LONG, STEPS);
    for (let k = 0; k < 80; k += 1)
      for (let s = 0; s < STEPS; s += 1)
        locks.line.set(
          [(k % 2 === 0 ? -1 : 1) * (0.0005 + 0.02 * s), -(LONG * s) / (STEPS - 1), k * 0.0005],
          (k * STEPS + s) * 3,
        );
    /* Blown to the right, where there is a rail beside those that lie there: they stop, and the others go on. */
    const rail = [0.15, -0.2, -0.3, 0.15, -0.2, 0.3, 0.05];
    const [led, alone] = [new HairMotion(locks, { guides: 10 }), new HairMotion(locks)];
    for (const one of [led, alone])
      for (let i = 0; i < 120; i += 1) one.step(head(0), 1 / 60, rail, [3, 0, 0]);
    const gone = (k: number): number =>
      (alone.line[((k + 1) * STEPS - 1) * 3] as number) -
      (locks.line[((k + 1) * STEPS - 1) * 3] as number);
    expect(gone(40) - gone(41)).toBeGreaterThan(0.015);
    expect(farthest(led.line, alone.line)).toBeLessThan(0.004);
  });

  it('GOES AS FREELY AS IT IS, and not as what lies in the same place', () => {
    const locks = { ...hanging(80, LONG, STEPS), free: new Float32Array(80 * STEPS) };
    /* Every other one stiff, among those that hang. */
    for (let k = 0; k < 80; k += 1)
      for (let s = 0; s < STEPS; s += 1) {
        locks.line[(k * STEPS + s) * 3] = k * 0.0002;
        locks.free[k * STEPS + s] = (k % 2 === 0 ? 1 : 0.15) * (s / (STEPS - 1));
      }
    const [led, alone] = [new HairMotion(locks, { guides: 8 }), new HairMotion(locks)];
    shaken(led);
    shaken(alone);
    expect(farthest(led.line, alone.line)).toBeLessThan(0.004);
  });

  it('turns the side it is wide to with it', () => {
    const locks = curtain(100, 0.001);
    const led = new HairMotion(locks, { guides: 10 });
    const alone = new HairMotion(locks);
    const gale = [0, 0, 60];
    for (let i = 0; i < 300; i += 1) {
      led.step(head(0), 1 / 60, undefined, gale);
      alone.step(head(0), 1 / 60, undefined, gale);
    }
    for (let i = 0; i < led.out.length; i += 3) {
      const [a, b] = [led.out, alone.out].map((one) => [...one.subarray(i, i + 3)]) as [
        number[],
        number[],
      ];
      const [la, lb] = [Math.hypot(...a), Math.hypot(...b)];
      expect(a.reduce((sum, v, c) => sum + v * (b[c] as number), 0) / la / lb).toBeGreaterThan(
        0.97,
      );
    }
  });

  it('hangs as it was modelled where the head is still, and is there again after a cut', () => {
    const locks = curtain(100, 0.001);
    const led = new HairMotion(locks, { guides: 10 });
    for (let i = 0; i < 60; i += 1) led.step(head(1), 1 / 60);
    expect(led.hasMoved).toBe(false);
    expect(farthest(led.line, locks.line)).toBeLessThan(1e-5);
    shaken(led);
    led.reset();
    led.step(head(0.02), 1 / 60);
    expect([...led.line]).toEqual([...locks.line]);
    expect([...led.out]).toEqual([...locks.out]);
  });

  it('leaves alone what stays on the head, and says no to no guide at all', () => {
    const locks = { ...hanging(20, LONG, STEPS), free: new Float32Array(20 * STEPS) };
    /* The last ten hang and the first ten do not. */
    for (let i = 10 * STEPS; i < 20 * STEPS; i += 1) locks.free[i] = (i % STEPS) / (STEPS - 1);
    const led = new HairMotion(locks, { guides: 3 });
    expect([...led.guides].every((k) => k >= 10)).toBe(true);
    shaken(led);
    expect([...led.line.subarray(0, 10 * STEPS * 3)]).toEqual([
      ...locks.line.subarray(0, 10 * STEPS * 3),
    ]);
    expect(() => new HairMotion(locks, { guides: 0 })).toThrow(/guides/);
  });
});
