/** Things that move by themselves: turning, bobbing, rocking, and going from point to point. */
import { exactCos, exactSin } from '@driftengine/core';
import { RADIANS } from './math.ts';
import type { Play } from './play.ts';
import type { Thing } from './thing.ts';

interface Travel {
  time: number;
  /** Where its node stood when it began, which every offset is from. */
  readonly base: Float32Array;
  readonly baseTurn: Float32Array;
  from: number;
  to: number;
  along: number;
  wait: number;
  over: boolean;
}

const spin = new Float32Array(4);

function about(axis: readonly [number, number, number], radians: number, out: Float32Array): void {
  const length = Math.sqrt(axis[0] * axis[0] + axis[1] * axis[1] + axis[2] * axis[2]) || 1;
  const s = exactSin(radians / 2) / length;
  out[0] = axis[0] * s;
  out[1] = axis[1] * s;
  out[2] = axis[2] * s;
  out[3] = exactCos(radians / 2);
}

function multiply(a: ArrayLike<number>, b: ArrayLike<number>, out: Float32Array): void {
  const [ax, ay, az, aw] = [a[0] as number, a[1] as number, a[2] as number, a[3] as number];
  const [bx, by, bz, bw] = [b[0] as number, b[1] as number, b[2] as number, b[3] as number];
  out[0] = aw * bx + ax * bw + ay * bz - az * by;
  out[1] = aw * by - ax * bz + ay * bw + az * bx;
  out[2] = aw * bz + ax * by - ay * bx + az * bw;
  out[3] = aw * bw - ax * bx - ay * by - az * bz;
}

function stepPath(thing: Thing, travel: Travel, dt: number): void {
  const points = thing.components.get('motion')?.['points'] as readonly (readonly [
    number,
    number,
    number,
  ])[];
  if (points.length < 2 || travel.over) return;
  let left = Math.abs(thing.number('motion', 'speed')) * dt;
  for (let guard = 0; left > 0 && guard < 16; guard += 1) {
    if (travel.wait > 0) {
      travel.wait -= dt;
      return;
    }
    const a = points[travel.from] ?? [0, 0, 0];
    const b = points[travel.to] ?? [0, 0, 0];
    const length = Math.sqrt((b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2 + (b[2] - a[2]) ** 2);
    if (travel.along + left < length) {
      travel.along += left;
      left = 0;
    } else {
      left -= length - travel.along;
      travel.along = 0;
      const forward = travel.to >= travel.from;
      const here = travel.to;
      travel.wait = thing.number('motion', 'wait');
      let next = here + (forward ? 1 : -1);
      if (thing.text('motion', 'ends') === 'around') next = (here + 1) % points.length;
      else if (next >= points.length || next < 0) {
        if (thing.text('motion', 'ends') === 'stop') {
          travel.over = true;
          travel.from = here;
          travel.to = here;
          break;
        }
        next = here + (forward ? -1 : 1);
      }
      travel.from = here;
      travel.to = next;
    }
  }
  const a = points[travel.from] ?? [0, 0, 0];
  const b = points[travel.to] ?? [0, 0, 0];
  const length = Math.sqrt((b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2 + (b[2] - a[2]) ** 2);
  const t = length === 0 ? 0 : travel.along / length;
  thing.node.setPosition(
    (travel.base[0] as number) + a[0] + (b[0] - a[0]) * t,
    (travel.base[1] as number) + a[1] + (b[1] - a[1]) * t,
    (travel.base[2] as number) + a[2] + (b[2] - a[2]) * t,
  );
}

export function stepMotion(play: Play, dt: number): void {
  for (const thing of play.having('motion')) {
    if (!thing.shown || !thing.on('motion', 'running')) continue;
    if (
      thing.components.has('character') ||
      thing.components.has('vehicle') ||
      play.solids.isLoose(thing)
    )
      continue;
    const travel = thing.remember<Travel>('travel', () => ({
      time: 0,
      base: thing.node.position.slice(),
      baseTurn: thing.node.rotation.slice(),
      from: 0,
      to: 1,
      along: 0,
      wait: 0,
      over: false,
    }));
    travel.time += dt;
    const axis = thing.triple('motion', 'axis');
    const speed = thing.number('motion', 'speed');
    switch (thing.text('motion', 'kind')) {
      case 'spin':
        about(axis, speed * RADIANS * dt, spin);
        multiply(thing.node.rotation, spin, thing.node.rotation);
        thing.node.markMoved();
        break;
      case 'bob': {
        const far =
          exactSin(((travel.time * speed) / 60) * Math.PI * 2) * thing.number('motion', 'amount');
        const length = Math.sqrt(axis[0] * axis[0] + axis[1] * axis[1] + axis[2] * axis[2]) || 1;
        thing.node.setPosition(
          (travel.base[0] as number) + (axis[0] / length) * far,
          (travel.base[1] as number) + (axis[1] / length) * far,
          (travel.base[2] as number) + (axis[2] / length) * far,
        );
        break;
      }
      case 'sway':
        about(
          axis,
          exactSin(((travel.time * speed) / 60) * Math.PI * 2) *
            thing.number('motion', 'amount') *
            RADIANS,
          spin,
        );
        multiply(travel.baseTurn, spin, thing.node.rotation);
        thing.node.markMoved();
        break;
      default:
        stepPath(thing, travel, dt);
    }
  }
}
