import { describe, expect, it } from 'vitest';

import { hanging } from './fixture.ts';
import { HairMotion } from './motion.ts';

/** A head there, tilted so far about the line it looks along. */
function head(x = 0, y = 0, z = 0, tilt = 0): Float32Array {
  const [c, s] = [Math.cos(tilt), Math.sin(tilt)];
  return new Float32Array([c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, x, y, z, 1]);
}
const tip = (motion: HairMotion): number[] => [...motion.line.subarray(18, 21)];
const run = (motion: HairMotion, seconds: number, at: Float32Array, rate = 60): void => {
  for (let i = 0; i < Math.round(seconds * rate); i += 1) motion.step(at, 1 / rate);
};

describe('hair that swings', () => {
  it('HANGS AS IT WAS MODELLED WHERE THE HEAD IS STILL, and says that nothing moves', () => {
    const locks = hanging(3);
    const motion = new HairMotion(locks);
    run(motion, 2, head(1, 2, 3));
    motion.line.forEach((v, i) => expect(v).toBeCloseTo(locks.line[i] as number, 5));
    expect(motion.hasMoved).toBe(false);
  });

  it('IS LEFT BEHIND BY A HEAD THAT GOES, and catches up', () => {
    const motion = new HairMotion(hanging(1));
    motion.step(head(), 1 / 60);
    for (let i = 1; i <= 12; i += 1) motion.step(head(i * 0.02), 1 / 60);
    /* To the head's other side from the way it went, by centimetres. */
    expect(tip(motion)[0]).toBeLessThan(-0.05);
    expect(motion.hasMoved).toBe(true);
    run(motion, 4, head(0.24));
    expect(tip(motion)[0]).toBeCloseTo(0, 2);
  });

  it('IS AS LONG AS IT WAS, however it is thrown about', () => {
    const motion = new HairMotion(hanging(2));
    for (let i = 0; i < 90; i += 1) {
      motion.step(
        head(Math.sin(i * 0.4) * 0.15, Math.cos(i * 0.3) * 0.1, 0, Math.sin(i * 0.2)),
        1 / 60,
      );
      for (let s = 2; s < 7; s += 1) {
        const o = s * 3;
        const far = Math.hypot(
          ...[0, 1, 2].map(
            (c) => (motion.line[o + c] as number) - (motion.line[o - 3 + c] as number),
          ),
        );
        expect(far).toBeCloseTo(0.05, 5);
      }
    }
  });

  it('FALLS TO THE GROUND AND NOT TO THE NECK OF A HEAD THAT LIES DOWN', () => {
    const motion = new HairMotion(hanging(1));
    motion.step(head(), 1 / 60);
    for (let i = 1; i <= 30; i += 1) motion.step(head(0, 0, 0, (i / 30) * (Math.PI / 2)), 1 / 60);
    run(motion, 3, head(0, 0, 0, Math.PI / 2));
    /* Turned a quarter, the world's down is the head's -x: most of the way there, held back by how stiff it is at the root. */
    const [x = 0, y = 0] = tip(motion);
    expect(x).toBeLessThan(-0.15);
    expect(y).toBeGreaterThan(-0.24);
  });

  it('KEEPS A SIDE TO BE WIDE TO, blown straight out from the head as well', () => {
    const locks = hanging(1);
    const motion = new HairMotion(locks);
    /* Hanging it lies against what is behind it. A gale from there lifts it to run the very way that was out. */
    for (let i = 0; i < 400; i += 1) motion.step(head(), 1 / 60, undefined, [0, 0, 60]);
    expect(tip(motion)[2]).toBeGreaterThan(0.15);
    for (let s = 2; s < 7; s += 1) {
      const [a, b] = [(s - 1) * 3, Math.min(6, s + 1) * 3];
      const way = [0, 1, 2].map(
        (c) => (motion.line[b + c] as number) - (motion.line[a + c] as number),
      );
      const l = Math.hypot(...way);
      const out = [...motion.out.subarray(s * 3, s * 3 + 3)];
      expect(Math.hypot(...out)).toBeCloseTo(1, 4);
      expect(out.reduce((sum, v, c) => sum + (v * (way[c] as number)) / l, 0)).toBeCloseTo(0, 3);
    }
  });

  it('SHORT HAIR STAYS ON THE HEAD, AND SWINGS WHERE IT IS ASKED TO', () => {
    const goes = (swing?: number): number => {
      const motion = new HairMotion(hanging(1, 0.03), swing === undefined ? {} : { swing });
      const at = head();
      motion.step(at, 1 / 60);
      let most = 0;
      for (let i = 1; i <= 30; i += 1) {
        at[12] = i * 0.004;
        motion.step(at, 1 / 60);
        most = Math.max(most, Math.abs(tip(motion)[0]));
      }
      return most;
    };
    expect(goes()).toBe(0);
    expect(goes(0.5)).toBeGreaterThan(0.0005);
    expect(goes(1)).toBeGreaterThan(goes(0.5));
    /* And no farther than it is long. */
    expect(goes(1)).toBeLessThan(0.03);
  });

  it('is kept out of a shoulder', () => {
    const motion = new HairMotion(hanging(1));
    const at = head();
    /* A bar across, eight centimetres about, 25 below and a little behind: what hangs through it has to come before it. */
    const shoulder = (z: number): number[] => [-1, -0.25, z, 1, -0.25, z, 0.08];
    /* It comes up from behind in half a second, and stays. */
    for (let i = 0; i < 240; i += 1)
      motion.step(at, 1 / 60, shoulder(Math.min(-0.04, -0.2 + (i / 30) * 0.16)));
    for (let s = 2; s < 7; s += 1) {
      const [y, z] = [motion.line[s * 3 + 1] as number, motion.line[s * 3 + 2] as number];
      expect(Math.hypot(y + 0.25, z + 0.04)).toBeGreaterThan(0.075);
    }
    expect(motion.line[5 * 3 + 2]).toBeGreaterThan(0.03);
    /* Over it and on down, and not back up on itself: no place is nearer to the last but one than three quarters of a straight lock. */
    for (let s = 2; s < 7; s += 1) {
      const [o, p] = [s * 3, (s - 2) * 3];
      const far = Math.hypot(
        ...[0, 1, 2].map((c) => (motion.line[o + c] as number) - (motion.line[p + c] as number)),
      );
      expect(far, `${s}`).toBeGreaterThan(0.072);
    }
  });

  it('LIES AS CLOSE AS IT WAS MODELLED, on a head that is told a little too large', () => {
    const locks = hanging(1);
    const motion = new HairMotion(locks);
    /* A ball the third place is a centimetre inside of: it was drawn there, and there it stays. */
    const ball = (x: number): number[] => [x, -0.1, -0.09, x, -0.1, -0.09, 0.1];
    for (let i = 0; i < 120; i += 1) motion.step(head(), 1 / 60, ball(0));
    motion.line.forEach((v, i) => expect(v).toBeCloseTo(locks.line[i] as number, 5));
    /* And it goes no deeper: pressed against it, no place comes nearer to its middle than it was. */
    for (let i = 0; i < 120; i += 1) motion.step(head(), 1 / 60, ball(0), [0, 0, -14]);
    const deep = Math.hypot((motion.line[7] as number) + 0.1, (motion.line[8] as number) + 0.09);
    expect(deep).toBeGreaterThan(0.0899);
  });

  it('is blown', () => {
    const motion = new HairMotion(hanging(1));
    const at = head();
    for (let i = 0; i < 240; i += 1) motion.step(at, 1 / 60, undefined, [6, 0, 0]);
    expect(tip(motion)[0]).toBeGreaterThan(0.04);
  });

  it('IS THE SAME AT THIRTY PICTURES A SECOND AND AT SIXTY, for a head that goes evenly', () => {
    const [a, b] = [new HairMotion(hanging(1)), new HairMotion(hanging(1))];
    a.step(head(), 1 / 60);
    b.step(head(), 1 / 30);
    for (let i = 1; i <= 30; i += 1) a.step(head(i * 0.01), 1 / 60);
    for (let i = 1; i <= 15; i += 1) b.step(head(i * 0.02), 1 / 30);
    a.line.forEach((v, i) => expect(v).toBeCloseTo(b.line[i] as number, 4));
  });

  it('IS NOT WHIPPED ACROSS A CUT: a head that is somewhere else has its hair as it was modelled', () => {
    const locks = hanging(1);
    const motion = new HairMotion(locks);
    motion.step(head(), 1 / 60);
    for (let i = 1; i <= 10; i += 1) motion.step(head(i * 0.02), 1 / 60);
    motion.step(head(5), 1 / 60);
    expect([...motion.line]).toEqual([...locks.line]);
    /* And for one that is near where it was, somebody has to say so. */
    for (let i = 1; i <= 10; i += 1) motion.step(head(5 + i * 0.02), 1 / 60);
    motion.reset();
    motion.step(head(5.2), 1 / 60);
    expect([...motion.line]).toEqual([...locks.line]);
  });
});
