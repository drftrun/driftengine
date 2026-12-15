/** Spawners and launchers: what makes copies of a prefab as the game goes on. */
import { activeCamera, lookFrom, orbitFrom } from './aim.ts';
import { headingOf, turned } from './math.ts';
import { shove } from './character.ts';
import { burst, noise } from './noises.ts';
import type { Play } from './play.ts';
import { CHARACTER, SEEN, SOLID } from './solids.ts';
import type { Thing } from './thing.ts';
import type { EntityData } from '../project/types.ts';

interface Making {
  wait: number;
  made: number;
  readonly alive: Thing[];
}

export function stepSpawners(play: Play, dt: number): void {
  for (const thing of [...play.having('spawner')]) {
    if (!thing.shown) continue;
    const making = thing.remember<Making>('making', () => ({
      wait: thing.number('spawner', 'first'),
      made: 0,
      alive: [],
    }));
    for (let i = making.alive.length - 1; i >= 0; i -= 1)
      if (making.alive[i]?.gone === true) making.alive.splice(i, 1);
    if (!thing.on('spawner', 'running')) continue;
    making.wait -= dt;
    if (making.wait > 0) continue;
    const most = thing.number('spawner', 'alive');
    const total = thing.number('spawner', 'total');
    if ((most > 0 && making.alive.length >= most) || (total > 0 && making.made >= total)) continue;
    making.wait = thing.number('spawner', 'every');
    const [w, h, d] = thing.triple('spawner', 'area');
    const at = (size: number): number => (size === 0 ? 0 : (play.chance() - 0.5) * size);
    const made = play.make(
      thing.text('spawner', 'prefab'),
      thing.x + at(w),
      thing.y + at(h),
      thing.z + at(d),
    );
    if (made === undefined) {
      making.wait = 1e9;
      continue;
    }
    making.made += 1;
    making.alive.push(made);
    noise(play, thing, 'spawner', 'sound', 0.5, play.place(made));
    burst(play, thing, 'spawner', 'effect', 0.8, play.place(made));
  }
}

const BALL: EntityData = {
  name: 'Shot',
  tags: ['shot'],
  components: {
    shape: { kind: 'sphere', size: [0.22, 0.22, 0.22], color: '#ffd36a', glow: 3, shadow: false },
    body: { kind: 'loose', mass: 0.2, bounce: 0.2 },
    life: { touch: true },
  },
};

const direction = new Float64Array(3);
const muzzle = new Float64Array(3);
const look: [number, number, number] = [0, 0, -1];

/** Something that was thrown: what it is called, where from, and which way and how fast. */
export interface Shot {
  readonly name: string;
  readonly from: readonly [number, number, number];
  readonly speed: readonly [number, number, number];
}

const focus: [number, number, number] = [0, 0, 0];
const eye: [number, number, number] = [0, 0, 0];
/** How far away what is under the cross is taken to be, where nothing is. */
const FAR = 250;

/** From where it is thrown to what is in the middle of the picture, which is seen from somewhere else. */
function underCross(
  play: Play,
  thing: Thing,
  camera: Thing,
  yaw: number,
  pitch: number,
  from: readonly [number, number, number],
): void {
  orbitFrom(camera, yaw, pitch, focus, eye);
  const ways = [focus[0] - eye[0], focus[1] - eye[1], focus[2] - eye[2]] as const;
  const length = Math.sqrt(ways[0] * ways[0] + ways[1] * ways[1] + ways[2] * ways[2]) || 1;
  const middle = play.solids.outline(thing)?.offset[1] ?? 0;
  const near = [thing.x + focus[0], thing.y + middle + focus[1], thing.z + focus[2]] as const;
  const far = near.map((one, i) => one + ((ways[i] as number) / length) * FAR);
  const hit = play.solids.along(near, far, SOLID | CHARACTER | SEEN, thing.body);
  /* Against something as near as their own hand it goes straight on, and not back past whoever holds it. */
  const at = hit === null ? FAR : Math.max(2.5, hit.at * FAR);
  for (let i = 0; i < 3; i += 1)
    look[i] = (near[i] as number) + ((ways[i] as number) / length) * at - (from[i] as number);
}

/** Throw one now. Answers whether it was thrown. */
export function launch(play: Play, thing: Thing, at: Thing | null): boolean {
  const seat = play.seatOf(thing);
  const uses = thing.text('launcher', 'uses');
  if (uses !== '' && play.number(uses, seat) <= 0) {
    noise(play, thing, 'launcher', 'emptySound', 0.4);
    return false;
  }
  const [fx, fy, fz] = thing.triple('launcher', 'from');
  /* Whoever stands on their place throws from their middle, as whoever is placed by it does. */
  const middle = play.solids.outline(thing)?.offset[1] ?? 0;
  turned(thing.node.rotation, fx, fy, fz, muzzle);
  const from: [number, number, number] = [
    thing.x + (muzzle[0] as number),
    thing.y + middle + (muzzle[1] as number),
    thing.z + (muzzle[2] as number),
  ];
  if (at !== null) {
    const aim = play.solids.outline(at)?.offset[1] ?? 0;
    const [dx, dy, dz] = [at.x - from[0], at.y + aim - from[1], at.z - from[2]];
    const far = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1;
    direction.set([dx / far, dy / far, dz / far]);
  } else if (thing.text('launcher', 'aim') === 'camera') {
    const camera = activeCamera(play);
    const free = camera !== undefined && ['orbit', 'first'].includes(camera.text('camera', 'kind'));
    const { yaw, pitch } = seat ?? play.camera;
    if (free && camera.text('camera', 'kind') === 'orbit')
      underCross(play, thing, camera, yaw, pitch, from);
    else if (seat !== null || free) lookFrom(yaw, pitch, look);
    else {
      const m = camera?.node.worldMatrix;
      look[0] = -(m?.[8] ?? 0);
      look[1] = 0;
      look[2] = -(m?.[10] ?? 1);
    }
    const length = Math.sqrt(look[0] * look[0] + look[1] * look[1] + look[2] * look[2]) || 1;
    direction.set([look[0] / length, look[1] / length, look[2] / length]);
  } else turned(thing.node.rotation, 0, 0, 1, direction);

  const speed = thing.number('launcher', 'speed');
  const thrown: Shot = {
    name: play.nameShot(thing),
    from,
    speed: [
      (direction[0] as number) * speed,
      (direction[1] as number) * speed,
      (direction[2] as number) * speed,
    ],
  };
  if (throwShot(play, thing, thrown) === null) return false;
  if (uses !== '') play.setVariable(uses, play.number(uses, seat) - 1, seat);
  noise(play, thing, 'launcher', 'sound', 0.4, from);
  burst(play, thing, 'launcher', 'effect', 0.3, from, {
    way: [direction[0] as number, direction[1] as number, direction[2] as number],
    hand: thing.id,
  });
  play.shots?.(thing, thrown);
  return true;
}

/** Put a shot in the world as it was thrown, here or at another computer. */
export function throwShot(play: Play, thing: Thing, thrown: Shot): Thing | null {
  const { from } = thrown;
  const [dx, dy, dz] = thrown.speed;
  const prefab = thing.text('launcher', 'prefab');
  const heading = (headingOf(dx, dz) * 180) / Math.PI;
  const shot = play.as(thing.seat, () =>
    prefab === ''
      ? play.put({ ...BALL, position: [...from] }, thrown.name)
      : play.make(prefab, from[0], from[1], from[2], heading, true, thrown.name),
  );
  if (shot === undefined) return null;
  if (!shot.components.has('life')) shot.components.set('life', { seconds: 0, touch: false });
  if (shot.number('life', 'seconds') === 0 || prefab === '')
    shot.data('life')['seconds'] = thing.number('launcher', 'life');
  if (!play.having('life').includes(shot)) play.adopt(shot, 'life');
  shot.memory.set('thrower', thing);
  if (play.solids.isLoose(shot) || shot.memory.has('walker')) shove(play, shot, dx, dy, dz);
  else shot.memory.set('flight', [dx, dy, dz]);
  return shot;
}

function nearest(play: Play, thing: Thing): Thing | null {
  let best: Thing | null = null;
  let near = thing.number('launcher', 'range') ** 2;
  for (const one of play.tagged(thing.text('launcher', 'target'))) {
    if (!one.shown || one === thing) continue;
    const d = (one.x - thing.x) ** 2 + (one.y - thing.y) ** 2 + (one.z - thing.z) ** 2;
    if (d >= near) continue;
    const hit = play.solids.along(
      [thing.x, thing.y + 0.5, thing.z],
      [one.x, one.y + 0.5, one.z],
      SOLID,
      thing.body,
    );
    if (hit !== null && hit.thing !== one && hit.thing !== thing) continue;
    near = d;
    best = one;
  }
  return best;
}

export function stepLaunchers(play: Play, dt: number): void {
  for (const thing of [...play.having('launcher')]) {
    if (!thing.shown || !play.moves(thing)) continue;
    const ready = thing.remember('ready', () => ({ wait: 0 }));
    ready.wait = Math.max(0, ready.wait - dt);
    if (ready.wait > 0) continue;
    const control = thing.text('launcher', 'control');
    let fired = false;
    if (control === 'player' && play.inputOf(thing).held.has(thing.text('launcher', 'action')))
      fired = launch(play, thing, null);
    else if (control === 'near') {
      const at = nearest(play, thing);
      if (at !== null) fired = launch(play, thing, at);
    }
    if (fired) ready.wait = thing.number('launcher', 'every');
  }
  /* A thing thrown that has no weight of its own flies straight. */
  for (const thing of play.having('life')) {
    const flight = thing.memory.get('flight') as readonly [number, number, number] | undefined;
    if (flight === undefined || thing.gone) continue;
    const p = thing.node.position;
    thing.node.setPosition(
      (p[0] as number) + flight[0] * dt,
      (p[1] as number) + flight[1] * dt,
      (p[2] as number) + flight[2] * dt,
    );
  }
}
