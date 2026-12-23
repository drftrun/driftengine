/**
 * Somebody who fights: where they stand, what they are in the middle of, and what they can do about it.
 *
 * A fighter always faces the other one, walks towards and away from them, and goes round them a step at a time. At any
 * moment they are doing one thing, and everything that can happen next is asked of that: whoever is in the middle of a
 * kick cannot guard, and whoever is in the air cannot kick from standing.
 */
import { motionNamed, MOTIONS } from '../people/motions.ts';
import type { Motion, MotionName } from '../people/motions.ts';
import { MOVE, NEXT } from '../project/movesTable.ts';
import { filled } from '../project/fields.ts';
import type { AnimationData, ComponentData, MovesData } from '../project/types.ts';
import { angleTo, headingFrom, headingOf, quaternionFrom } from '../runtime/math.ts';
import { burst, noise } from '../runtime/noises.ts';
import type { Play } from '../runtime/play.ts';
import { SOLID } from '../runtime/solids.ts';
import type { Thing } from '../runtime/thing.ts';
import { exactCos, exactSin } from '@driftengine/core';
import { BASIC_MOVES } from './basic.ts';
import { Presses, readCommand } from './commands.ts';
import type { Command } from './commands.ts';

export interface Next {
  readonly move: string;
  readonly command: Command | null;
  readonly after: number;
  readonly when: string;
}

/** A move ready to be used: its row with everything filled in, its buttons read, its motion found. */
export interface Move {
  readonly id: string;
  readonly name: string;
  readonly command: Command | null;
  readonly from: string;
  readonly motion: Motion;
  readonly clip: string;
  readonly mirrored: boolean;
  readonly startup: number;
  readonly active: number;
  readonly recovery: number;
  readonly total: number;
  readonly height: string;
  readonly reach: number;
  readonly damage: number;
  readonly onHit: number;
  readonly onGuard: number;
  readonly does: string;
  readonly push: number;
  readonly step: number;
  readonly rise: number;
  /** Its own, or empty for that of whoever does it. */
  readonly sound: string;
  readonly effect: string;
  readonly next: readonly Next[];
}

export type State =
  /** Free to do anything. */
  | 'free'
  | 'crouch'
  | 'dash'
  | 'aside'
  | 'jump'
  | 'move'
  /** Has guarded, and is pushed back behind the guard. */
  | 'guarding'
  | 'stunned'
  /** Thrown up, and can be hit again. */
  | 'up'
  | 'down'
  | 'rising'
  /** Holding, and held. */
  | 'holding'
  | 'held'
  /** Nobody acts: before a round and after it. */
  | 'still';

export interface Fighter {
  readonly thing: Thing;
  readonly moves: ReadonlyMap<string, Move>;
  readonly presses: Presses;
  foe: Fighter | null;
  state: State;
  /** Steps in this state, and how many it lasts where that is known. */
  since: number;
  lasts: number;
  move: Move | null;
  /** What the move has done so far: nothing, or what it met. */
  met: 'nothing' | 'hit' | 'guard';
  /** Steps both stand still for when one is hit, which is what makes it heavy. */
  stop: number;
  heading: number;
  /** Metres a second along the ground, beside what a move carries. */
  vx: number;
  vz: number;
  /** Off the ground, and how fast. */
  y: number;
  vy: number;
  floor: number;
  health: number;
  /** Hits since the one hurt could last do anything. */
  combo: number;
  taken: number;
  /** What they ask for this step, whoever asks: a player's pad, or the computer. */
  forward: number;
  rise: number;
  wants: string | null;
  answered: number;
  crouched: boolean;
  serial: number;
  /** 1 where forward is to the right of the screen. */
  side: number;
  /** Whether the stick's up and down are steps and leaps, as they are in a view from the side. */
  taps: boolean;
  /** Round the other one, from -1 to 1, and over the ground where there is no other. */
  aside: number;
  roamX: number;
  roamZ: number;
  /** A step aside or a dash that was asked for by whoever has no stick to tap. */
  steps: number;
  dashes: boolean;
  /** Whether the fall that ends it was told. */
  fell: boolean;
  breaks: boolean;
}

export const BODY = 0.31;

/**
 * What times a move shown with an animation of the game's own: how long that lasts, and when it lands. One that does not say is
 * gone through evenly. A clip out of a model's file is not known here and is timed as a jab is.
 */
function timedAs(own: AnimationData | undefined, before: number, after: number): Motion {
  if (own === undefined) return MOTIONS.jab;
  const hit = own.lands ?? (own.length * before) / Math.max(1, before + after);
  return { ...MOTIONS.jab, seconds: own.length, hit: Math.min(Math.max(hit, 0), own.length) };
}

/** The moves of a set by its id, ready to be used: rows filled in, buttons read, motions found. An empty id is the all-round set. */
export function movesOf(play: Play, id: string): ReadonlyMap<string, Move> {
  const held: MovesData = (id === '' ? undefined : play.project.moves[id]) ?? BASIC_MOVES;
  const made = new Map<string, Move>();
  for (const [key, one] of Object.entries(held.moves)) {
    const row = filled(MOVE, one.data);
    const n = (name: string): number => Number(row[name]);
    const read = readCommand(String(row['input']));
    /* The game's own animation before the engine's motion of the same name, as everywhere a motion is named. */
    const named = String(row['motion']);
    const own = play.project.animations[named];
    const theirs = own === undefined ? motionNamed(named) : undefined;
    const motion = theirs ?? timedAs(own, n('startup'), n('active') + n('recovery'));
    made.set(key, {
      id: key,
      name: one.name,
      command: 'why' in read ? null : read,
      from: String(row['from']),
      motion,
      clip: theirs === undefined ? named : '',
      mirrored: row['mirrored'] === true,
      startup: n('startup'),
      active: n('active'),
      recovery: n('recovery'),
      total: n('startup') + n('active') + n('recovery'),
      height: String(row['height']),
      reach: n('reach'),
      damage: n('damage'),
      onHit: n('onHit'),
      onGuard: n('onGuard'),
      does: String(row['does']),
      push: n('push'),
      step: n('step'),
      rise: n('rise'),
      sound: String(row['sound'] ?? ''),
      effect: String(row['effect'] ?? ''),
      next: (one.next ?? []).map((each) => {
        const next = filled(NEXT, each as ComponentData);
        const own = readCommand(String(next['input']));
        return {
          move: String(next['move']),
          command: 'why' in own ? null : own,
          after: Number(next['after']),
          when: String(next['when']),
        };
      }),
    });
  }
  return made;
}

export function fighterOf(play: Play, thing: Thing): Fighter {
  return thing.remember('fighter', () => {
    const fighter: Fighter = {
      thing,
      moves: movesOf(play, thing.text('fighter', 'moves')),
      presses: new Presses(),
      foe: null,
      state: 'free',
      since: 0,
      lasts: 0,
      move: null,
      met: 'nothing',
      stop: 0,
      heading: headingFrom(thing.node.rotation),
      vx: 0,
      vz: 0,
      y: 0,
      vy: 0,
      floor: thing.y,
      health: thing.number('fighter', 'health'),
      combo: 0,
      taken: 0,
      forward: 0,
      rise: 0,
      wants: null,
      answered: 1000,
      crouched: false,
      serial: 0,
      side: 1,
      taps: false,
      aside: 0,
      roamX: 0,
      roamZ: 0,
      steps: 0,
      dashes: false,
      fell: false,
      breaks: false,
    };
    return fighter;
  });
}

// ---------------------------------------------------------------- what is seen

interface Acting {
  motion: Motion;
  clip: string;
  mirrored: boolean;
  seconds: number;
  /** Where it was a step ago, for a picture between two of them. */
  before: number;
  /** How far into it they were when the blow that caused it let go of them. */
  taken: number;
  serial: number;
  blend: number;
}

/** Show a motion from its start, or from so far into it, coming out of the last one in so many seconds. */
export function show(
  fighter: Fighter,
  name: MotionName | Motion,
  blend = 0.09,
  mirrored = false,
  clip = '',
  begins = 0,
): void {
  fighter.serial += 1;
  const acting: Acting = {
    motion: typeof name === 'string' ? MOTIONS[name] : name,
    clip,
    mirrored,
    seconds: begins,
    before: begins,
    taken: begins,
    serial: fighter.serial,
    blend,
  };
  fighter.thing.memory.set('acting', acting);
}
/** And have them do what their maker chose for a moment, `opens` or `wins`: an animation of the game's own, or a motion of the engine's by its name. */
export function showChosen(
  play: Play,
  fighter: Fighter,
  field: 'opens' | 'wins',
  otherwise: MotionName,
  blend: number,
): void {
  const named = fighter.thing.text('fighter', field);
  const own = play.project.animations[named];
  if (own === undefined) {
    show(fighter, motionNamed(named) ?? otherwise, blend);
    return;
  }
  show(
    fighter,
    { ...MOTIONS.ready, seconds: own.length, loop: own.loop === true },
    blend,
    false,
    named,
  );
}
const acting = (fighter: Fighter): Acting | undefined =>
  fighter.thing.memory.get('acting') as Acting | undefined;

function keep(fighter: Fighter, name: MotionName, blend = 0.12): void {
  if (acting(fighter)?.motion !== MOTIONS[name]) show(fighter, name, blend);
}

/** Where a move's motion is at a step of the move: stretched, so that it lands on the first step that can hit. */
export function momentOf(move: Move, since: number): number {
  const { hit, seconds } = move.motion;
  if (since <= move.startup) return (hit * since) / Math.max(1, move.startup);
  const held = Math.min(since - move.startup, move.active);
  const over = since - move.startup - held;
  const after = hit + Math.min(0.05, (seconds - hit) * 0.2) * (held / Math.max(1, move.active));
  return after + (seconds - after) * Math.min(1, over / Math.max(1, move.recovery));
}

// ---------------------------------------------------------------- what changes

export function enter(fighter: Fighter, state: State, lasts = 0): void {
  fighter.state = state;
  fighter.since = 0;
  fighter.lasts = lasts;
  if (state !== 'move' && state !== 'holding') fighter.move = null;
}

export function begin(play: Play, fighter: Fighter, move: Move): void {
  enter(fighter, 'move', move.total);
  fighter.move = move;
  fighter.met = 'nothing';
  fighter.crouched = move.from === 'crouching' && move.height !== 'mid';
  fighter.answered = 0;
  fighter.wants = null;
  if (move.rise > 0 && fighter.y === 0)
    fighter.vy = Math.sqrt(2 * fighter.thing.number('fighter', 'weight') * move.rise);
  show(fighter, move.motion, 0.07, move.mirrored, move.clip);
  noise(play, fighter.thing, 'fighter', 'swingSound', 0.28);
  play.rules.emit({ type: 'message', message: `move:${move.id}`, who: fighter.thing });
}

const FREE: ReadonlySet<State> = new Set(['free', 'crouch', 'dash', 'aside']);
export const isFree = (fighter: Fighter): boolean => FREE.has(fighter.state);

/** The move that was asked for, out of the ones that can begin here: the one that says the most about what was pressed. */
function chosen(fighter: Fighter): Move | null {
  if (fighter.wants !== null) {
    const asked = fighter.moves.get(fighter.wants) ?? null;
    fighter.wants = null;
    return asked;
  }
  const from =
    fighter.state === 'dash'
      ? ['running', 'standing']
      : fighter.state === 'jump'
        ? ['jumping']
        : fighter.state === 'crouch'
          ? ['crouching', 'standing']
          : ['standing'];
  let best: Move | null = null;
  let most = -1;
  for (const move of fighter.moves.values()) {
    if (move.command === null || !from.includes(move.from)) continue;
    if (fighter.presses.match(move.command, fighter.answered) < 0) continue;
    const weight =
      move.command.moments.reduce(
        (sum, one) => sum + one.buttons.length * 3 + (one.way ? 2 : 0) + 1,
        0,
      ) *
        4 +
      (from.length - from.indexOf(move.from));
    if (weight > most) [best, most] = [move, weight];
  }
  return best;
}

/** What the move being done goes on into, where something was pressed for it. */
function followed(fighter: Fighter): Move | null {
  const { move, since, met } = fighter;
  if (move === null) return null;
  for (const next of move.next) {
    const from = next.after > 0 ? next.after : move.startup + move.active;
    if (since < from || since > move.total - 2) continue;
    if (
      (next.when === 'hit' && met !== 'hit') ||
      (next.when === 'guard' && met !== 'guard') ||
      (next.when === 'touch' && met === 'nothing')
    )
      continue;
    const into = fighter.moves.get(next.move);
    if (into === undefined) continue;
    if (fighter.wants === next.move) return into;
    const command = next.command ?? into.command;
    if (
      command !== null &&
      fighter.presses.match(
        command,
        Math.min(fighter.answered, since),
        fighter.thing.number('fighter', 'strings'),
      ) >= 0
    )
      return into;
  }
  return null;
}

/**
 * Whether a blow is on its way that would reach: whoever holds back then stands behind their guard and does not walk out
 * from under it, or every guard would be a retreat and no low kick would ever land.
 */
function threatened(fighter: Fighter): boolean {
  const { foe } = fighter;
  if (foe === null || foe.move === null || foe.state !== 'move') return false;
  const { startup, active, reach, step } = foe.move;
  return foe.since < startup + active && gapOf(fighter, foe) < reach + step + BODY + 0.35;
}

const turn = new Float32Array(4);

/** Towards the other one, quickly while free and not at all in the middle of anything. */
function face(fighter: Fighter, rate: number): void {
  const { foe, thing } = fighter;
  if (foe === null || rate <= 0) return;
  fighter.heading +=
    angleTo(fighter.heading, headingOf(foe.thing.x - thing.x, foe.thing.z - thing.z)) * rate;
}

/** Put somebody at a place, turned the way they face. */
export function stand({ thing, heading }: Fighter, x: number, y: number, z: number): void {
  thing.node.setPosition(x, y, z);
  quaternionFrom([0, (heading * 180) / Math.PI, 0], turn);
  thing.node.rotation.set(turn);
  thing.node.markMoved();
  thing.node.updateWorld();
}

function put(play: Play, fighter: Fighter, dt: number): void {
  const { thing } = fighter;
  let [dx, dz] = [fighter.vx * dt, fighter.vz * dt];
  const far = Math.sqrt(dx * dx + dz * dz);
  if (far > 1e-6) {
    /* A wall stops a fighter where their body would touch it. */
    const ahead = (far + BODY) / far;
    const from = [thing.x, thing.y + 0.9, thing.z];
    const hit = play.solids.along(
      from,
      [thing.x + dx * ahead, thing.y + 0.9, thing.z + dz * ahead],
      SOLID,
      thing.body,
    );
    if (hit !== null) {
      const left = Math.max(0, hit.at * (far + BODY) - BODY);
      [dx, dz] = [(dx * left) / far, (dz * left) / far];
    }
  }
  const [x, z] = [thing.x + dx, thing.z + dz];
  if (fighter.y === 0 && far > 1e-6) {
    const under = play.solids.along(
      [x, thing.y + 0.6, z],
      [x, thing.y - 0.7, z],
      SOLID,
      thing.body,
    );
    if (under !== null) fighter.floor = thing.y + 0.6 - under.at * 1.3;
  }
  stand(fighter, x, fighter.floor + fighter.y, z);
}

/** Go along the way they face, and to its side, so many metres a second. */
function go(fighter: Fighter, forward: number, aside = 0): void {
  const [s, c] = [exactSin(fighter.heading), exactCos(fighter.heading)];
  fighter.vx = s * forward + c * aside;
  fighter.vz = c * forward - s * aside;
}

/** What somebody is in who was hit, and how fast what it does to them goes on while the blow holds them: seven tenths of its pace. */
const HIT: ReadonlySet<State> = new Set(['stunned', 'guarding', 'up', 'down']);
const TAKES = 0.7;

/** One step of one fighter: what they ask for, what comes of it, and where it takes them. */
export function stepFighter(play: Play, fighter: Fighter, dt: number): void {
  const now = acting(fighter);
  if (now !== undefined) now.before = now.seconds;
  if (fighter.stop > 0) {
    fighter.stop -= 1;
    /* A blow takes hold of whoever it hits while it holds both of them still, or it would not be seen until it was over. */
    if (now !== undefined && HIT.has(fighter.state)) {
      now.seconds = Math.min(now.motion.seconds, now.seconds + dt * TAKES);
      now.taken = now.seconds;
    }
    return;
  }
  fighter.since += 1;
  fighter.answered += 1;
  const { forward, rise, thing, presses } = fighter;
  const walk = thing.number('fighter', 'speed');
  const weight = thing.number('fighter', 'weight');
  /* Read each step, so that a rule or a timeline that changes one is felt at once. */
  presses.kept = thing.number('fighter', 'kept');
  presses.apart = thing.number('fighter', 'apart');
  presses.buttonsApart = thing.number('fighter', 'together');
  presses.tap = thing.number('fighter', 'tap');

  switch (fighter.state) {
    case 'free':
    case 'crouch': {
      face(fighter, 0.4);
      const move = chosen(fighter);
      if (move !== null) {
        begin(play, fighter, move);
        break;
      }
      const { presses } = fighter;
      if (fighter.dashes || presses.twice(1, 0)) {
        fighter.dashes = false;
        enter(fighter, 'dash', 18);
        show(fighter, 'dash', 0.05);
        break;
      }
      if (presses.twice(-1, 0)) {
        enter(fighter, 'dash', 18);
        fighter.lasts = -18;
        show(fighter, 'retreat', 0.05);
        break;
      }
      /* A tap up is a step into the picture and a longer one a leap; down twice is a step out of it. */
      const steps =
        fighter.steps !== 0
          ? fighter.steps
          : !fighter.taps
            ? 0
            : presses.tapped(1)
              ? 1
              : presses.twice(0, -1)
                ? -1
                : 0;
      if (steps !== 0) {
        fighter.steps = 0;
        enter(fighter, 'aside', 20 * steps);
        show(fighter, 'aside', 0.05);
        break;
      }
      if (
        rise > 0 &&
        fighter.state === 'free' &&
        (!fighter.taps || presses.heldFor(1) > presses.tap)
      ) {
        enter(fighter, 'jump');
        fighter.vy = thing.number('fighter', 'jump');
        if (fighter.foe === null)
          [fighter.vx, fighter.vz] = [fighter.roamX * 2.6, fighter.roamZ * 2.6];
        else go(fighter, forward * 2.2);
        show(fighter, 'jump', 0.05);
        noise(play, fighter.thing, 'fighter', 'jumpSound', 0.3);
        break;
      }
      if (fighter.foe === null && rise >= 0) {
        roam(fighter, walk, dt);
        break;
      }
      fighter.crouched = rise < 0;
      if (fighter.crouched !== (fighter.state === 'crouch'))
        enter(fighter, fighter.crouched ? 'crouch' : 'free');
      if (fighter.crouched) {
        go(fighter, forward * walk * 0.35);
        keep(fighter, 'low');
      } else {
        const braced = forward < 0 && threatened(fighter);
        const back = thing.number('fighter', 'back') * walk;
        const ahead =
          forward > 0 ? thing.number('fighter', 'walk') * walk : forward < 0 && !braced ? -back : 0;
        go(fighter, ahead, fighter.aside * back);
        keep(
          fighter,
          forward > 0
            ? 'step'
            : forward < 0 && !braced
              ? 'retreat'
              : fighter.aside === 0
                ? 'guard'
                : 'step',
        );
      }
      const shown = acting(fighter);
      if (shown !== undefined && shown === now) {
        shown.seconds += dt * (shown.motion.loop ? 1 : 1.05);
        if (!shown.motion.loop && shown.seconds > shown.motion.seconds)
          shown.seconds -= shown.motion.seconds;
      }
      break;
    }
    case 'dash': {
      const back = fighter.lasts < 0;
      const t = fighter.since / Math.abs(fighter.lasts);
      face(fighter, 0.3);
      go(fighter, (back ? -5.2 : 5.6) * (1 - t) * (1 - t * 0.4));
      if (now !== undefined) now.seconds = t * now.motion.seconds;
      const move = back ? null : chosen(fighter);
      if (move !== null) begin(play, fighter, move);
      else if (fighter.since >= Math.abs(fighter.lasts)) enter(fighter, 'free');
      break;
    }
    case 'aside': {
      const t = fighter.since / Math.abs(fighter.lasts);
      face(fighter, 0.18);
      go(fighter, 0.3, (fighter.lasts > 0 ? 3.6 : -3.6) * fighter.side * (1 - t));
      if (now !== undefined) now.seconds = t * now.motion.seconds;
      const move = fighter.since > 8 ? chosen(fighter) : null;
      if (move !== null) begin(play, fighter, move);
      else if (fighter.since >= Math.abs(fighter.lasts)) enter(fighter, 'free');
      break;
    }
    case 'jump': {
      fighter.vy -= weight * dt;
      if (now !== undefined) now.seconds += dt;
      const move = fighter.since > 4 ? chosen(fighter) : null;
      if (move !== null) {
        const [vx, vz, vy] = [fighter.vx, fighter.vz, fighter.vy];
        begin(play, fighter, move);
        [fighter.vx, fighter.vz, fighter.vy] = [vx, vz, vy];
      }
      break;
    }
    case 'move':
    case 'holding': {
      const move = fighter.move as Move;
      /* Whoever swings follows the other until it is on its way, and no further: that is what stepping aside is for. */
      if (fighter.since <= move.startup * 0.6) face(fighter, 0.22);
      const going = move.startup + move.active;
      const travel = fighter.since <= going ? (move.step / going / dt) * 1 : 0;
      if (fighter.y === 0 || move.step > 0) go(fighter, travel);
      if (fighter.y > 0 || fighter.vy > 0) fighter.vy -= weight * dt;
      if (now !== undefined) now.seconds = momentOf(move, fighter.since);
      const into = fighter.state === 'move' ? followed(fighter) : null;
      if (into !== null) begin(play, fighter, into);
      else if (fighter.since >= move.total && fighter.y === 0)
        enter(fighter, fighter.rise < 0 ? 'crouch' : 'free');
      break;
    }
    case 'guarding':
    case 'stunned': {
      fighter.vx *= 0.84;
      fighter.vz *= 0.84;
      if (now !== undefined)
        now.seconds = Math.min(
          now.motion.seconds,
          now.taken +
            (fighter.since / Math.max(1, fighter.lasts)) * (now.motion.seconds - now.taken),
        );
      if (fighter.since >= fighter.lasts) {
        fighter.combo = 0;
        enter(fighter, 'free');
      }
      break;
    }
    case 'up': {
      fighter.vy -= weight * 0.65 * dt;
      if (now !== undefined) now.seconds = Math.min(now.motion.seconds, now.seconds + dt);
      break;
    }
    case 'down': {
      fighter.vx *= 0.86;
      fighter.vz *= 0.86;
      if (now !== undefined) {
        now.seconds = Math.min(now.motion.seconds, now.seconds + dt);
        if (now.seconds >= now.motion.seconds && now.motion !== MOTIONS.lie)
          show(fighter, 'lie', 0.2);
      }
      if (fighter.since >= fighter.lasts && fighter.health > 0) {
        fighter.combo = 0;
        enter(fighter, 'rising', 40);
        show(fighter, 'rise', 0.16);
      }
      break;
    }
    case 'rising': {
      face(fighter, 0.14);
      go(fighter, 0);
      if (now !== undefined) now.seconds = (fighter.since / fighter.lasts) * now.motion.seconds;
      if (fighter.since >= fighter.lasts) enter(fighter, 'free');
      break;
    }
    case 'held': {
      if (now !== undefined) now.seconds = Math.min(now.motion.seconds, now.seconds + dt);
      go(fighter, 0);
      break;
    }
    case 'still': {
      go(fighter, 0);
      if (now !== undefined) now.seconds += dt;
      break;
    }
  }

  fighter.y += fighter.vy * dt;
  if (fighter.y <= 0 && fighter.vy <= 0) {
    const fell = fighter.y < 0 || fighter.vy < 0;
    fighter.y = 0;
    fighter.vy = 0;
    if (fell) land(play, fighter);
  }
  put(play, fighter, dt);
}

/** With nobody to face, they walk and run wherever the stick says. */
function roam(fighter: Fighter, walk: number, dt: number): void {
  const { roamX, roamZ } = fighter;
  const push = Math.sqrt(roamX * roamX + roamZ * roamZ);
  const speed = push < 0.2 ? 0 : push > 0.75 ? 4.3 * walk : 1.42 * walk;
  if (speed > 0) fighter.heading += angleTo(fighter.heading, headingOf(roamX, roamZ)) * 0.22;
  fighter.vx = speed === 0 ? 0 : (roamX / push) * speed;
  fighter.vz = speed === 0 ? 0 : (roamZ / push) * speed;
  const before = acting(fighter);
  keep(fighter, speed === 0 ? 'stand' : speed > 2 ? 'run' : 'walk', 0.16);
  const shown = acting(fighter);
  if (shown !== undefined && shown === before) shown.seconds += dt * (speed === 0 ? 1 : walk);
}

function land(play: Play, fighter: Fighter): void {
  if (fighter.state === 'up') {
    enter(fighter, 'down', fighter.health > 0 ? 46 : 0);
    show(fighter, 'lie', 0.08);
    noise(play, fighter.thing, 'fighter', 'fallSound', 0.6);
    const under = [fighter.thing.x, fighter.floor + 0.05, fighter.thing.z] as const;
    burst(play, fighter.thing, 'fighter', 'fallEffect', 0.8, under);
    const hard = fighter.thing.number('fighter', 'shake');
    if (hard > 0) {
      const { camera } = play;
      camera.shake = Math.max(camera.shakeLeft > 0 ? camera.shake : 0, 0.25 * hard);
      camera.shakeLeft = Math.max(camera.shakeLeft, 0.16);
    }
  } else if (fighter.state === 'jump') {
    enter(fighter, 'free');
    show(fighter, 'guard', 0.12);
  }
}

/** How much of what two bodies are in each other they are put apart by in a step: most of it in four or five. */
const PARTS = 0.34;

/** How far apart two bodies are, from middle to middle, over the ground. */
export const gapOf = (a: Fighter, b: Fighter): number =>
  Math.hypot(a.thing.x - b.thing.x, a.thing.z - b.thing.z);

/**
 * Two who stand in the same place step out of each other, each by half. What they walked into each other in this step they are
 * put back by at once, as by a wall; what they were in each other before it, as when one comes down on the other or gets up under
 * them, goes over a few steps, or both would be somewhere else all of a sudden.
 */
export function partBodies(a: Fighter, b: Fighter): void {
  if (a.state === 'held' || b.state === 'held' || a.state === 'down' || b.state === 'down') return;
  if (Math.abs(a.y - b.y) > 1.2) return;
  const gap = gapOf(a, b);
  const least = BODY * 2;
  if (gap >= least) return;
  const [nx, nz] =
    gap < 1e-4 ? [1, 0] : [(a.thing.x - b.thing.x) / gap, (a.thing.z - b.thing.z) / gap];
  const [was, is] = [a.thing.before, b.thing.before];
  const before = Math.hypot(
    (was[12] as number) - (is[12] as number),
    (was[14] as number) - (is[14] as number),
  );
  const walked = Math.max(0, Math.min(least, before) - gap);
  const by = (walked + (least - gap - walked) * PARTS) / 2;
  for (const [one, way] of [
    [a, 1],
    [b, -1],
  ] as const) {
    one.thing.node.setPosition(
      one.thing.x + nx * by * way,
      one.thing.y,
      one.thing.z + nz * by * way,
    );
    one.thing.node.updateWorld();
  }
}

/** Nobody leaves the ring. */
export function keepIn(one: Fighter, x: number, z: number, far: number): void {
  const [dx, dz] = [one.thing.x - x, one.thing.z - z];
  const out = Math.sqrt(dx * dx + dz * dz);
  if (out <= far) return;
  one.thing.node.setPosition(x + (dx / out) * far, one.thing.y, z + (dz / out) * far);
  one.thing.node.updateWorld();
}
