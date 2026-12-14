/** Spawners and launchers: what makes copies of a prefab as the game goes on. */
import { activeCamera, lookFrom } from './aim.ts';
import { headingOf, turned } from './math.ts';
import { shove } from './character.ts';
import type { Play } from './play.ts';
import { SOLID } from './solids.ts';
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

/** Throw one now. Answers whether it was thrown. */
export function launch(play: Play, thing: Thing, at: Thing | null): boolean {
  const uses = thing.text('launcher', 'uses');
  if (uses !== '' && play.number(uses) <= 0) return false;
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
    if (free) lookFrom(play.camera.yaw, play.camera.pitch, look);
    else {
      const m = camera?.node.worldMatrix;
      look[0] = -(m?.[8] ?? 0);
      look[1] = 0;
      look[2] = -(m?.[10] ?? 1);
    }
    const length = Math.sqrt(look[0] * look[0] + look[1] * look[1] + look[2] * look[2]) || 1;
    direction.set([look[0] / length, look[1] / length, look[2] / length]);
  } else turned(thing.node.rotation, 0, 0, 1, direction);

  const [dx, dy, dz] = [direction[0] as number, direction[1] as number, direction[2] as number];
  const prefab = thing.text('launcher', 'prefab');
  const heading = (headingOf(dx, dz) * 180) / Math.PI;
  const shot =
    prefab === ''
      ? play.put({ ...BALL, position: from })
      : play.make(prefab, from[0], from[1], from[2], heading, true);
  if (shot === undefined) return false;
  if (uses !== '') play.setVariable(uses, play.number(uses) - 1);
  if (!shot.components.has('life')) shot.components.set('life', { seconds: 0, touch: false });
  if (shot.number('life', 'seconds') === 0 || prefab === '')
    shot.data('life')['seconds'] = thing.number('launcher', 'life');
  if (!play.having('life').includes(shot)) play.adopt(shot, 'life');
  shot.memory.set('thrower', thing);
  const speed = thing.number('launcher', 'speed');
  if (play.solids.isLoose(shot) || shot.memory.has('walker'))
    shove(play, shot, dx * speed, dy * speed, dz * speed);
  else shot.memory.set('flight', [dx * speed, dy * speed, dz * speed]);
  const sound = thing.text('launcher', 'sound');
  if (sound !== 'none')
    play.cue({ kind: 'sound', file: null, built: sound, volume: 0.4, at: from });
  return true;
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
    if (!thing.shown) continue;
    const ready = thing.remember('ready', () => ({ wait: 0 }));
    ready.wait = Math.max(0, ready.wait - dt);
    if (ready.wait > 0) continue;
    const control = thing.text('launcher', 'control');
    let fired = false;
    if (control === 'player' && play.input.held.has(thing.text('launcher', 'action')))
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
