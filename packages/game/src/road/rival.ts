/**
 * Somebody else at the wheel: they look down the road, pick where to be on it, and go as fast as the next bend allows.
 *
 * They drive the same car by the same pedals as a player, so what beats them is driving. How good they are is how much of
 * the tyres they use and how late they brake. `catchUp` is the one thing that is not driving: a little more or less engine
 * by how far the player is, which makes a race closer, and nought switches it off.
 */
import { exactCos, exactSin } from '@driftengine/core';
import { angleTo, headingFrom, headingOf } from '../runtime/math.ts';
import type { Play } from '../runtime/play.ts';
import type { Thing } from '../runtime/thing.ts';
import type { Car } from '../runtime/vehicle.ts';
import { onRoad, roadPlace } from './line.ts';
import type { OnRoad, RoadPlace } from './line.ts';
import type { Race } from './race.ts';
import { roadFor, roadOf } from './roads.ts';

const spot: RoadPlace = { x: 0, y: 0, z: 0, heading: 0 };
/** Metres a second it can lose each second, which is what a bend has to be seen coming by. */
const BRAKES = 9;

export function drive(play: Play, thing: Thing, car: Car, dt: number): void {
  const [holder] = play.having('race');
  const race = holder?.memory.get('race') as Race | null | undefined;
  const road = race === null || race === undefined ? roadFor(play, '', thing) : undefined;
  const line = race?.line ?? (road === undefined ? undefined : roadOf(road));
  if (line === undefined) return;
  const racer = race?.racers.find((one) => one.thing === thing);
  const on =
    racer?.on ??
    thing.remember<OnRoad>('onRoad', () =>
      onRoad(line, thing.x, thing.y, thing.z, -1, {
        index: 0,
        along: 0,
        left: 0,
        above: 0,
        far: 0,
      }),
    );
  if (racer === undefined) onRoad(line, thing.x, thing.y, thing.z, on.index, on);
  const skill = Math.max(0, Math.min(1, thing.number('vehicle', 'skill')));
  const speed = Math.max(0, car.speed);
  const { count, step, bend, loop, width } = line;
  const at = (i: number): number =>
    loop ? ((i % count) + count) % count : Math.max(0, Math.min(count - 1, i));

  /* As fast as every bend in sight lets it be by the time it gets there. */
  const hold = (7.5 + skill * 7.5) * Math.sqrt(Math.max(0.1, thing.number('vehicle', 'grip')));
  const sees = Math.ceil(((speed * speed) / (2 * BRAKES) + 14) / step);
  let allowed = Infinity;
  for (let k = 0; k <= sees; k += 1) {
    const turn = Math.abs(bend[at(on.index + k)] as number);
    if (turn < 0.002) continue;
    const there = hold / turn;
    allowed = Math.min(allowed, Math.sqrt(there + 2 * BRAKES * (0.55 + skill * 0.4) * k * step));
  }
  const top = Math.max(1, thing.number('vehicle', 'speed'));
  let pull = 1;
  if (race !== null && race !== undefined && racer !== undefined && holder !== undefined) {
    const person = race.me;
    if (person !== undefined && person !== racer) {
      const behind = (person.gone - racer.gone) / 110;
      pull = 1 + holder.number('race', 'catchUp') * Math.max(-0.2, Math.min(0.22, behind * 0.2));
    }
  }
  allowed = Math.min(allowed, top * pull);

  /* Where to be on the road: in on the bend that is nearest, and beside whoever is in front. */
  let turning = 0;
  const near = Math.max(6, Math.round((12 + speed * 0.9) / step));
  for (let k = 0; k < near; k += 1) turning += bend[at(on.index + k)] as number;
  turning /= near;
  const room = Math.max(0, width / 2 - 1.7);
  let left = Math.max(-room, Math.min(room, turning * 130 * (0.4 + skill * 0.6)));
  const mood = thing.remember('mood', () => ({
    left: ((thing.serial * 37) % 7) / 3 - 1,
    now: on.left,
  }));
  left = Math.max(-room, Math.min(room, left + mood.left * 0.8));
  for (const other of play.having('vehicle')) {
    if (other === thing || !other.shown) continue;
    const [dx, dz] = [other.x - thing.x, other.z - thing.z];
    const heading = headingFrom(thing.node.rotation);
    const [s, c] = [exactSin(heading), exactCos(heading)];
    const [ahead, aside] = [dx * s + dz * c, dx * c - dz * s];
    if (ahead < -1 || ahead > 9 + speed * 0.55 || Math.abs(aside) > 2.6) continue;
    const theirs = on.left + aside;
    /* Round them on the side with more road. */
    left = Math.max(-room, Math.min(room, theirs > 0 ? theirs - 2.9 : theirs + 2.9));
    if (ahead < 6.5 && Math.abs(aside) < 1.5) allowed = Math.min(allowed, Math.max(3, speed - 1.2));
  }
  mood.now += (left - mood.now) * Math.min(1, dt * 1.8);

  const look = 5.5 + speed * 0.42;
  roadPlace(line, on.along + look, mood.now, spot);
  const off = angleTo(
    headingFrom(thing.node.rotation),
    headingOf(spot.x - thing.x, spot.z - thing.z),
  );
  const { pedals } = car;
  const wanted = Math.max(-1, Math.min(1, off * (2.6 - Math.min(1.2, speed * 0.02))));
  pedals.steer += (wanted - pedals.steer) * Math.min(1, dt * 9);
  if (speed > allowed + 1) {
    pedals.throttle = 0;
    pedals.brake = Math.min(1, (speed - allowed) * 0.22);
  } else {
    pedals.throttle =
      Math.max(0, Math.min(1, (allowed - speed) * 0.5)) *
      Math.max(0, 1 - speed / (top * pull)) *
      pull;
    pedals.brake = 0;
  }
}
