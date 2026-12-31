import { describe, expect, it } from 'vitest';

import { JOINTS, PARTS, about, at, seenAt, standing, turned } from './fixture.ts';
import type { V } from './fixture.ts';
import { ankle, ball, bendLeg, foldOf, legOf } from './legBend.ts';
import { places, standIn } from './standing.ts';
import { StillStep } from './stillStep.ts';

describe('a step of somebody who turns where they stand', () => {
  /** Where the foot is round, over the ground, picture by picture, for a body that turns by so much a second and stops. */
  const steps = (
    turns: number,
    stops: number,
    rate: number,
  ): { round: number[]; high: number[] } => {
    const step = new StillStep();
    const [round, high]: [number[], number[]] = [[-0.55], [0]];
    let body = 0;
    step.begin(0, 0, -0.55);
    for (let k = 0; k < rate; k += 1) {
      const by = k / rate < stops ? turns / rate : 0;
      body += by;
      const isDown = step.step({ x: 0, z: 0, round: by, far: 0.2 }, 1 / rate);
      round.push(body + step.round);
      high.push(step.high);
      if (isDown) break;
    }
    return { round, high };
  };
  it('GOES FROM STANDING STILL TO STANDING STILL, is down in good time, and gains no speed faster than a leg does', () => {
    for (const rate of [60, 144])
      for (const [turns, stops] of [
        [3, 9],
        [3, 0.05],
        [10, 9],
        [10, 0.06],
        [0, 9],
      ] as const) {
        const { round, high } = steps(turns, stops, rate);
        const say = `${turns} until ${stops} at ${rate}`;
        /* Three tenths of a second, and a picture more for whoever spins on at five hundred and seventy degrees in one: in more of a hurry a foot was thrown where they stop. */
        expect(round.length / rate, say).toBeLessThan(0.32);
        const goes = round.slice(1).map((one, k) => one - (round[k] as number));
        /* As far as it is off its way in a sixtieth of a second, in metres, with the foot 0.2 from the middle. */
        const off = [0, ...goes, 0]
          .slice(1)
          .map((one, k) => Math.abs(one - ([0, ...goes][k] as number)) * 0.2 * (rate / 60) ** 2);
        expect(Math.max(...off), say).toBeLessThan(turns > 5 ? 0.045 : 0.026);
        expect(Math.max(...high), say).toBeGreaterThan(0.03);
        expect(high[high.length - 1], say).toBeCloseTo(0, 5);
      }
  });
});

describe('a leg that is bent', () => {
  it('HAS ITS KNEE AHEAD, whatever two movements that were mixed made of it', () => {
    standIn(JOINTS, standing());
    const leg = { ...legOf(JOINTS, PARTS.left), fold: foldOf(legOf(JOINTS, PARTS.left).thigh) };
    /* A finger's breadth behind the line from hip to ankle. */
    const pose = turned(standing(), 'leftThigh', about([1, 0, 0], 0.17));
    turned(pose, 'leftShin', about([1, 0, 0], -0.34));
    const ahead = (one: typeof pose): number => {
      const [hip, knee, foot] = ['leftThigh', 'leftShin', 'leftFoot'].map((name) =>
        seenAt(one, at(0, 0, 0), name),
      ) as [V, V, V];
      const u = (hip[1] - knee[1]) / (hip[1] - foot[1]);
      return knee[2] - (hip[2] + (foot[2] - hip[2]) * u);
    };
    expect(ahead(pose)).toBeLessThan(-0.01);
    standIn(JOINTS, pose);
    for (let c = 0; c < 3; c += 1) {
      ball[c] = (places[leg.toe * 3 + c] as number) + (c === 1 ? 0.06 : 0);
      ankle[c] = (places[leg.foot * 3 + c] as number) + (c === 1 ? 0.06 : 0);
    }
    bendLeg(leg, pose, 0);
    expect(ahead(pose)).toBeGreaterThan(0.08);
  });
});

it('A FOOT THAT GOES A LONG WAY UNDER A BODY THAT STANDS COMES DOWN TO THE FLOOR, and is not on it in the next picture', () => {
  /*
   * Asked anew in each picture how long it takes over what was left to go along the ground, which was sooner and sooner nothing, it was put down from its highest at once: 32 millimetres, and its heel 54 off the way
   * it was going.
   */
  for (const far of [0.15, 0.25, 0.34, 0.45]) {
    const step = new StillStep();
    step.begin(-far, 0, 0);
    const high = [0];
    let isDown = false;
    for (let f = 0; f < 60 && !isDown; f += 1) {
      isDown = step.step({ x: 0, z: 0, round: 0, far: 0.1 }, 1 / 60);
      high.push(isDown ? 0 : step.high);
    }
    expect(isDown).toBe(true);
    expect(Math.max(...high)).toBeGreaterThan(0.03);
    const falls = high.slice(1).map((y, i) => high[i]! - y);
    expect(Math.max(...falls)).toBeLessThan(0.02);
  }
});
