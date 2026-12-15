/** Cars: the physics' raycast vehicle under a box, with the pedals read from the player or set by a script. */
import { Vehicle, boxShape, defaultTyreCurve } from '@driftengine/physics';
import { RADIANS, exactAtan2 } from './math.ts';
import { exactCos, exactSin } from '@driftengine/core';
import { drive } from '../road/rival.ts';
import { carBox, wheelOf } from './carShape.ts';
import type { Outline } from './outline.ts';
import { burst, noise } from './noises.ts';
import type { Play } from './play.ts';
import type { Thing } from './thing.ts';

export interface Car {
  vehicle: Vehicle;
  readonly pedals: { throttle: number; brake: number; steer: number };
  readonly wheels: readonly {
    readonly x: number;
    readonly y: number;
    readonly z: number;
    readonly steers: boolean;
  }[];
  readonly radius: number;
  /** How far each wheel has rolled, in radians, for drawing. */
  readonly roll: Float32Array;
  speed: number;
  /** On the grid: the brakes are on whatever anybody presses. */
  held: boolean;
  /** What is left of the boost, from 0 to 1, and whether it is being used. */
  boost: number;
  boosting: boolean;
  /** How far it slides sideways against how fast it goes, from 0 to 1, for smoke and for the sound of it. */
  slide: number;
}

export function carOf(play: Play, thing: Thing): Car {
  return thing.remember('car', () => {
    const look = thing.components.has('car');
    const [width, height, length] = look ? carBox(thing) : thing.triple('vehicle', 'size');
    const [hx, hy, hz] = [width / 2, height / 2, length / 2];
    const radius = look ? wheelOf(thing).radius : Math.max(0.15, Math.min(0.5, length * 0.09));
    const standing = thing.components.has('model') || look;
    const mass = thing.number('vehicle', 'mass');
    const middle = standing ? hy + radius * (look ? 0.62 : 0.8) : 0;
    const outline: Outline = {
      shape: boxShape(hx, hy, hz),
      volume: 8 * hx * hy * hz,
      offset: [0, middle, 0],
      half: [hx, hy, hz],
    };
    play.solids.addFound(thing, outline, mass);
    const grip = thing.number('vehicle', 'grip');
    const at = look ? wheelOf(thing) : { x: hx * 0.92, front: hz * 0.64, back: hz * 0.64 };
    /* Hung so that its springs hold it where its arches are. */
    const y = look ? radius - middle + 0.22 : -hy * 0.6;
    const wheels = [
      { x: -at.x, y, z: at.front, steers: true },
      { x: at.x, y, z: at.front, steers: true },
      { x: -at.x, y, z: -at.back, steers: false },
      { x: at.x, y, z: -at.back, steers: false },
    ];
    const steer = Math.min(70, thing.number('vehicle', 'steer')) * RADIANS;
    const make = (body: number): Vehicle =>
      new Vehicle(body, {
        wheels: wheels.map((one) => ({
          ...one,
          radius,
          driven: true,
          stiffness: mass * 45,
          damping: mass * 4.2,
        })),
        engineForce: mass * 7 * thing.number('vehicle', 'power'),
        brakeForce: mass * 12,
        maxSteerTangent: exactSin(steer) / exactCos(steer),
        longitudinal: defaultTyreCurve(1.25 * grip),
        lateral: defaultTyreCurve(1.45 * grip),
      });
    const car: Car = {
      vehicle: make(thing.body),
      pedals: { throttle: 0, brake: 0, steer: 0 },
      wheels,
      radius,
      roll: new Float32Array(4),
      speed: 0,
      held: false,
      boost: 1,
      boosting: false,
      slide: 0,
    };
    /* A vehicle holds its body's number, and the number changes when another body leaves the world. */
    thing.memory.set('rebind', (body: number) => {
      car.vehicle = make(body);
    });
    return car;
  });
}

/**
 * What makes a car pleasant to drive that is not in its tyres: it goes where it points, turns as far as it is asked to, and
 * slides when the handbrake says so. `assist` is how much of that there is, and at nought the physics is left alone.
 */
function feel(
  play: Play,
  thing: Thing,
  car: Car,
  forward: readonly [number, number, number],
  dt: number,
  handbrake: boolean,
  wantsBoost: boolean,
): void {
  const b = play.solids.world.bodies;
  const i = thing.body;
  const assist = Math.max(0, Math.min(1, thing.number('vehicle', 'assist')));
  let down = 0;
  for (let k = 0; k < 4; k += 1) down += car.vehicle.grounded[k] ?? 0;

  const strength = thing.number('vehicle', 'boost');
  const before = car.boosting;
  car.boosting = wantsBoost && strength > 0 && car.boost > 0 && down > 0 && car.speed > 1;
  if (car.boosting && !before) noise(play, thing, 'vehicle', 'boostSound', 0.5);
  if (car.boosting) {
    car.boost = Math.max(0, car.boost - dt / 2.6);
    const most = thing.number('vehicle', 'speed') * (1 + 0.28 * strength);
    if (car.speed < most) {
      const add = 11 * strength * dt;
      b.velX[i] = (b.velX[i] as number) + forward[0] * add;
      b.velZ[i] = (b.velZ[i] as number) + forward[2] * add;
    }
  } else car.boost = Math.min(1, car.boost + dt * (0.07 + car.slide * 0.35));

  const flat = Math.sqrt(forward[0] * forward[0] + forward[2] * forward[2]) || 1;
  const [fx, fz] = [forward[0] / flat, forward[2] / flat];
  const [vx, vz] = [b.velX[i] as number, b.velZ[i] as number];
  const along = vx * fx + vz * fz;
  const aside = vx * fz - vz * fx;
  car.slide = down < 2 ? 0 : Math.max(0, Math.min(1, (Math.abs(aside) - 1.2) / 7));
  if (assist === 0 || down < 2) return;
  const turns = Math.min(70, thing.number('vehicle', 'steer')) * RADIANS;
  const angle = car.pedals.steer * turns;
  const base = Math.max(1.2, Math.abs((car.wheels[0]?.z ?? 1) - (car.wheels[2]?.z ?? -1)));
  /* No faster round than its tyres would hold it, and further round with its tail out. */
  const holds =
    (14 * thing.number('vehicle', 'grip') * (handbrake ? 1.7 : 1)) / Math.max(4, Math.abs(along));
  const wanted = Math.max(
    -holds,
    Math.min(holds, (along * exactSin(angle)) / (exactCos(angle) * base)),
  );
  const turning = b.angY[i] as number;
  b.angY[i] = turning + (wanted - turning) * Math.min(1, dt * 7 * assist);
  if (Math.abs(along) < 1) return;
  const keeps = Math.max(0, 1 - dt * (handbrake ? 0.7 : 4.2) * assist);
  const lost = aside * (1 - keeps);
  /* What went sideways goes forwards: a bend taken cleanly costs no speed. */
  const back = Math.abs(lost) * 0.35 * Math.sign(along);
  b.velX[i] = vx - fz * lost + fx * back;
  b.velZ[i] = vz + fx * lost + fz * back;
}

/** The wheels go round as fast as the car goes, whoever says how fast that is. */
function roll(car: Car, dt: number): void {
  for (let k = 0; k < 4; k += 1)
    car.roll[k] = ((car.roll[k] as number) + (car.speed * dt) / car.radius) % (Math.PI * 2);
}

export function stepVehicles(play: Play, dt: number): void {
  const b = play.solids.world.bodies;
  for (const thing of play.having('vehicle')) {
    if (!thing.shown) continue;
    const car = carOf(play, thing);
    if (!play.moves(thing)) {
      roll(car, dt);
      continue;
    }
    const seat = play.seatOf(thing);
    const input = seat?.input ?? play.input;
    const i = thing.body;
    const q = thing.node.rotation;
    const [x, y, z, w] = [q[0] as number, q[1] as number, q[2] as number, q[3] as number];
    const forward = [2 * (x * z + w * y), 2 * (y * z - w * x), 1 - 2 * (x * x + y * y)] as const;
    car.speed =
      (b.velX[i] as number) * forward[0] +
      (b.velY[i] as number) * forward[1] +
      (b.velZ[i] as number) * forward[2];

    const control = thing.text('vehicle', 'control');
    const end = control === 'second' && seat === null ? '-2' : '';
    let handbrake = false;
    let wantsBoost = false;
    if (control === 'rival') {
      drive(play, thing, car, dt);
      wantsBoost =
        car.pedals.throttle > 0.8 && Math.abs(car.pedals.steer) < 0.15 && car.boost > 0.55;
    } else if (control === 'player' || control === 'second') {
      const [right, up] = input.sticks[`${thing.text('vehicle', 'stick')}${end}`] ?? [0, 0];
      wantsBoost = input.held.has(`${thing.text('vehicle', 'boosts')}${end}`);
      const top = Math.max(1, thing.number('vehicle', 'speed'));
      const going = car.speed / top;
      /* The engine fades to nothing at the top speed, and reverse is a third of it. */
      const pull = up > 0 ? up * Math.max(0, 1 - going) : up * Math.max(0, 1 + going * 3);
      const against = (up < 0 && car.speed > 1) || (up > 0 && car.speed < -1);
      car.pedals.throttle = against ? 0 : pull;
      car.pedals.brake = against ? Math.abs(up) : up === 0 ? 0.06 : 0;
      handbrake = input.held.has(`${thing.text('vehicle', 'brake')}${end}`);
      if (handbrake) car.pedals.brake = thing.number('vehicle', 'assist') > 0 ? 0.35 : 1;
      /* A wheel turned all the way at speed is a spin, so it turns less the faster it goes. */
      const wanted = -right / (1 + Math.abs(going) * 1.8);
      car.pedals.steer += (wanted - car.pedals.steer) * Math.min(1, dt * 8);
    }
    if (car.held) {
      car.pedals.throttle = 0;
      car.pedals.brake = 1;
    }
    play.solids.world.wakeIsland(i);
    car.vehicle.update(play.solids.world, dt, car.pedals);
    feel(play, thing, car, forward, dt, handbrake, wantsBoost && !car.held);
    roll(car, dt);

    if (play.tick % 4 === 0 && (car.slide > 0.22 || car.boosting)) {
      const rear = car.wheels[2];
      const m = thing.node.worldMatrix;
      const behind = (rear?.z ?? -1.4) - (car.boosting ? 0.9 : 0);
      const spot = [
        (m[12] as number) + (m[8] as number) * behind,
        (m[13] as number) + (car.boosting ? 0.3 : 0.05),
        (m[14] as number) + (m[10] as number) * behind,
      ] as const;
      if (car.boosting) burst(play, thing, 'vehicle', 'boostEffect', 0.12, spot);
      else burst(play, thing, 'vehicle', 'slideEffect', 0.1 + car.slide * 0.2, spot);
    }
    play.setVariable(thing.text('vehicle', 'shows'), Math.round(Math.abs(car.speed) * 3.6), seat);
    play.setVariable(thing.text('vehicle', 'boostShows'), Math.round(car.boost * 100), seat);

    /* Upside down and stopped: a player has no way out of that, so it is set back on its wheels. */
    const upright = 1 - 2 * (x * x + z * z);
    const turned = thing.remember('turned', () => ({ ticks: 0 }));
    turned.ticks = upright < 0.2 && Math.abs(car.speed) < 1.5 ? turned.ticks + 1 : 0;
    if (turned.ticks > 120) {
      turned.ticks = 0;
      const heading = exactAtan2(forward[0], forward[2]);
      thing.node.rotation.set([0, exactSin(heading / 2), 0, exactCos(heading / 2)]);
      thing.node.markMoved();
      play.teleport(thing, thing.x, thing.y + 1.2, thing.z);
    }
  }
}
