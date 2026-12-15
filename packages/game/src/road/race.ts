/**
 * A race: everybody on the grid, the count, where each of them is along the road, and who is first over the line.
 *
 * How far somebody has got is how far along the road they have been followed, place by place, and never where they are: so
 * a lap is a lap driven, and one who cuts across the grass is put back where they left it. Everything there is to show is
 * written to variables, and everything there is to say is a setting.
 */
import { exactCos, exactSin } from '@driftengine/core';
import { noise } from '../runtime/noises.ts';
import type { Play } from '../runtime/play.ts';
import type { Thing } from '../runtime/thing.ts';
import { carOf } from '../runtime/vehicle.ts';
import { BESIDE, followRoad, onRoad, roadPlace } from './line.ts';
import type { OnRoad, RoadLine, RoadPlace } from './line.ts';
import { roadFor, roadOf } from './roads.ts';

export interface Racer {
  readonly thing: Thing;
  readonly on: OnRoad;
  /** Metres driven along the road since the line, with the laps in it. Below 0 on the grid. */
  gone: number;
  lap: number;
  /** Steps since the line was last crossed, and the fewest a lap took. */
  since: number;
  best: number;
  finished: number;
  /** Steps off the road, or stopped. */
  off: number;
  still: number;
}

export interface Race {
  stage: 'count' | 'race' | 'over';
  since: number;
  line: RoadLine;
  readonly racers: Racer[];
  /** Whose race it is told as: the player's, whoever is at the wheel. */
  readonly me: Racer | undefined;
  /** In order, the first first. */
  readonly order: Racer[];
  /** Steps since the start. */
  time: number;
  done: number;
  /** Steps that those who are over the line have waited for the others. */
  waits: number;
}

const RATE = 60;
const spot: RoadPlace = { x: 0, y: 0, z: 0, heading: 0 };

/** Set a car down on the road, at rest and facing along it. */
export function setDown(
  play: Play,
  thing: Thing,
  line: RoadLine,
  along: number,
  left: number,
): void {
  roadPlace(line, along, left, spot);
  thing.node.rotation.set([0, exactSin(spot.heading / 2), 0, exactCos(spot.heading / 2)]);
  thing.node.markMoved();
  const car = carOf(play, thing);
  const standing = thing.components.has('model') || thing.components.has('car');
  const half = play.solids.outline(thing)?.half[1] ?? 0.4;
  play.teleport(thing, spot.x, spot.y + (standing ? 0.12 : half + car.radius), spot.z);
  car.pedals.throttle = car.pedals.steer = 0;
}

const isPerson = (thing: Thing): boolean =>
  ['player', 'second'].includes(thing.text('vehicle', 'control'));

function begin(play: Play, thing: Thing): Race | null {
  const road = roadFor(play, thing.text('race', 'road'), thing);
  if (road === undefined) return null;
  const line = roadOf(road);
  const cars = play
    .having('vehicle')
    .filter((one) => one.shown && one.text('vehicle', 'control') !== 'none');
  /* Whoever plays starts behind everybody or in front of them. */
  const people = cars.filter(isPerson);
  const rivals = cars.filter((one) => !isPerson(one));
  const grid =
    thing.text('race', 'starts') === 'first' ? [...people, ...rivals] : [...rivals, ...people];
  /* An open road has its line far enough in for the last of them to stand on it. */
  const gap = 7.5;
  const from = line.loop ? 0 : Math.min(line.length * 0.3, grid.length * gap + 4);
  const racers = grid.map((one, i): Racer => {
    const gone = -(5 + i * gap);
    setDown(play, one, line, from + gone, (i % 2 === 0 ? 1 : -1) * line.width * 0.23);
    const on: OnRoad = { index: 0, along: 0, left: 0, above: 0, far: 0 };
    onRoad(line, one.x, one.y, one.z, -1, on);
    carOf(play, one).held = true;
    return { thing: one, on, gone, lap: 1, since: 0, best: 0, finished: 0, off: 0, still: 0 };
  });
  play.camera.cut += 1;
  const me = racers.find((one) => one.thing.text('vehicle', 'control') === 'player') ?? racers[0];
  return {
    stage: 'count',
    since: 0,
    line,
    me,
    racers,
    order: [...racers],
    time: 0,
    done: 0,
    waits: 0,
  };
}

const clock = (steps: number): string => {
  const hundredths = Math.floor((steps / RATE) * 100 + 1e-6);
  const [minutes, seconds, rest] = [
    Math.floor(hundredths / 6000),
    Math.floor(hundredths / 100) % 60,
    hundredths % 100,
  ];
  return `${minutes}:${String(seconds).padStart(2, '0')}.${String(rest).padStart(2, '0')}`;
};
const ordinal = (n: number): string =>
  `${n}${n % 10 === 1 && n % 100 !== 11 ? 'st' : n % 10 === 2 && n % 100 !== 12 ? 'nd' : n % 10 === 3 && n % 100 !== 13 ? 'rd' : 'th'}`;

export const raceOf = (play: Play, thing: Thing): Race | null =>
  thing.remember<Race | null>('race', () => begin(play, thing));

export function stepRace(play: Play, thing: Thing): void {
  const race = raceOf(play, thing);
  if (race === null || !thing.shown) return;
  const { line, racers, order } = race;
  const open = line.loop ? 0 : Math.min(line.length * 0.3, racers.length * 7.5 + 4);
  const laps = line.loop ? Math.max(1, thing.number('race', 'laps')) : 1;
  const whole = line.loop ? line.length : line.length - open - 4;
  const word = (field: string, holes: Readonly<Record<string, string | number>> = {}): string =>
    thing
      .text('race', field)
      .replace(/\{(\w+)\}/g, (all, name: string) => String(holes[name] ?? all));
  race.since += 1;
  let announce = '';

  if (race.stage === 'count') {
    const count = Math.round(thing.number('race', 'count') * RATE);
    const left = Math.ceil((count - race.since) / RATE);
    if (left > 0) {
      announce = String(left);
      if ((count - race.since) % RATE === RATE - 1 || race.since === 1)
        noise(play, thing, 'race', 'countSound', 0.5, null);
    } else {
      race.stage = 'race';
      race.since = 0;
      for (const one of racers) carOf(play, one.thing).held = false;
      noise(play, thing, 'race', 'goSound', 0.6, null);
    }
  } else if (race.stage === 'race') {
    race.time += 1;
    if (race.since < 70) announce = word('wordGo');
  }

  for (const one of racers) {
    if (one.thing.gone) continue;
    const { on } = one;
    const was = on.along;
    followRoad(line, one.thing.x, one.thing.y, one.thing.z, on);
    let by = on.along - was;
    if (line.loop && by < -line.length / 2) by += line.length;
    if (line.loop && by > line.length / 2) by -= line.length;
    one.gone += by;
    if (race.stage !== 'race' || one.finished > 0) continue;
    one.since += 1;
    const lap = Math.max(1, Math.min(laps, Math.floor(Math.max(0, one.gone) / whole) + 1));
    if (lap > one.lap) {
      one.best = one.best === 0 ? one.since : Math.min(one.best, one.since);
      one.lap = lap;
      one.since = 0;
      play.rules.emit({ type: 'race', what: 'lap', who: one.thing });
      if (one === race.me) noise(play, thing, 'race', 'lapSound', 0.5, null);
    }
    if (one.gone >= whole * laps) {
      one.best = one.best === 0 ? one.since : Math.min(one.best, one.since);
      one.finished = race.time;
      race.done += 1;
      play.rules.emit({
        type: 'race',
        what: race.done === 1 ? 'wins' : 'finishes',
        who: one.thing,
      });
    }
    /* Off the road and staying off it, or under the world, or going nowhere: back where it left. */
    const car = carOf(play, one.thing);
    one.off = on.far > line.width / 2 + BESIDE || Math.abs(on.above) > 9 ? one.off + 1 : 0;
    one.still = Math.abs(car.speed) < 0.8 && !isPerson(one.thing) ? one.still + 1 : 0;
    if (one.off > 110 || one.still > 170 || on.above < -20) {
      one.off = one.still = 0;
      setDown(
        play,
        one.thing,
        line,
        on.along,
        Math.max(-1, Math.min(1, on.left)) * line.width * 0.2,
      );
    }
  }
  order.sort(
    (a, b) =>
      (a.finished > 0 || b.finished > 0
        ? (a.finished || Infinity) - (b.finished || Infinity)
        : b.gone - a.gone) || racers.indexOf(a) - racers.indexOf(b),
  );

  if (race.me === undefined) return;
  const people = racers.filter((one) => play.seatOf(one.thing) !== null && !one.thing.gone);
  const told = people.length > 0 ? people : [race.me];
  if (race.stage === 'race') {
    for (const one of told) {
      if (one.finished === 0) continue;
      /* Somebody else's hands on the wheel, so that it does not stop on the line with everybody behind it. */
      if (isPerson(one.thing)) one.thing.data('vehicle')['control'] = 'rival';
      race.waits = Math.max(1, race.waits + (race.waits === 0 ? 0 : 1));
    }
    /* The last of them is waited for, and not for ever. */
    if (told.every((one) => one.finished > 0) || race.waits > told.length * 45 * RATE) {
      race.stage = 'over';
      race.since = 0;
    }
  }
  const wins = Math.max(1, thing.number('race', 'wins'));
  for (const one of told) {
    const seat = play.seatOf(one.thing);
    const place = order.indexOf(one) + 1;
    let own = announce;
    if (race.stage === 'race' && one.off > 30) own = word('wordBack');
    if (
      race.stage === 'race' &&
      one.lap === laps &&
      laps > 1 &&
      one.since < 110 &&
      one.finished === 0
    )
      own = word('wordLast');
    if (race.stage === 'over' || one.finished > 0) own = word('wordEnd', { place: ordinal(place) });
    play.setVariable('lap', one.lap, seat);
    play.setVariable('place', place, seat);
    play.setVariable('time', clock(one.finished || race.time), seat);
    play.setVariable('lapTime', clock(one.since), seat);
    play.setVariable('bestLap', one.best === 0 ? '' : clock(one.best), seat);
    play.setVariable('announce', own, seat);
  }
  play.setVariable('laps', laps);
  play.setVariable('racers', racers.length);
  if (
    race.stage === 'over' &&
    race.since === Math.round(3.2 * RATE) &&
    thing.text('race', 'atEnd') === 'over'
  ) {
    const first = order.find((one) => told.includes(one)) ?? race.me;
    const place = order.indexOf(first) + 1;
    play.end(
      place <= wins,
      word('wordEnd', { place: ordinal(place) }),
      null,
      play.seatOf(first.thing),
    );
  }
}
