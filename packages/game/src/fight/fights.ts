/**
 * Every fight in a scene, one step: who faces whom, what each of them asks for, and whose blow lands.
 *
 * **Both blows of a step are found before either is dealt**, so two who hit each other on the same step are both hit and
 * the one who was made first has nothing over the other.
 */
import { exactCos, exactSin } from '@driftengine/core';
import { BUTTONS } from '../project/movesTable.ts';
import type { FightButton } from '../project/movesTable.ts';
import { activeCamera, viewYaw } from '../runtime/aim.ts';
import type { Play } from '../runtime/play.ts';
import { BODY, fighterOf, gapOf, keepIn, partBodies, stepFighter } from './fighter.ts';
import type { Fighter } from './fighter.ts';
import { deal, lands, stepHold } from './hits.ts';
import { stepMatch } from './match.ts';
import { pairOf } from './pair.ts';
import { think } from './opponent.ts';

/** What the buttons are called among a game's inputs. A second player's end in `-2`. */
export const INPUT_OF: Readonly<Record<FightButton, string>> = {
  'left punch': 'left-punch',
  'right punch': 'right-punch',
  'left kick': 'left-kick',
  'right kick': 'right-kick',
};
/** How far off somebody is still somebody's business where no match says who fights whom. */
const SEES = 14;

const beaten = (one: Fighter): boolean => one.health <= 0;

function choose(play: Play, all: readonly Fighter[]): void {
  const pair = play.having('match').length > 0 ? pairOf(play) : null;
  for (const one of all) {
    if (pair !== null) {
      const other = one.thing === pair[0] ? pair[1] : one.thing === pair[1] ? pair[0] : null;
      one.foe = other === null ? null : fighterOf(play, other);
      continue;
    }
    const team = one.thing.text('fighter', 'team');
    let best: Fighter | null = null;
    let least = SEES;
    for (const other of all) {
      if (other === one || beaten(other)) continue;
      if (team !== '' && other.thing.text('fighter', 'team') === team) continue;
      /* Whoever is faced already is let go of only for somebody a good deal nearer. */
      const gap = gapOf(one, other) - (one.foe === other ? 1.2 : 0);
      if (gap < least) [best, least] = [other, gap];
    }
    /* Nobody turns from one to another in the middle of a blow. */
    if (one.state === 'free' || one.state === 'crouch' || one.foe === null || beaten(one.foe))
      if (one.state !== 'holding') one.foe = best;
  }
}

const fresh = new Set<FightButton>();
const down = new Set<FightButton>();

/** What a player's hands say, turned towards the other one. */
function read(play: Play, fighter: Fighter, second: boolean): void {
  const seat = play.seatOf(fighter.thing);
  const input = seat?.input ?? play.input;
  /* Two at one keyboard press the same buttons under two names. Somebody at a computer of their own has the first. */
  const end = second && seat === null ? '-2' : '';
  const [x, y] = input.sticks[`move${end}`] ?? [0, 0];
  const { foe, thing } = fighter;
  const yaw = viewYaw(play, thing);
  const kind = activeCamera(play)?.text('camera', 'kind');
  const across = kind === 'versus' || kind === 'side';
  const [rightX, rightZ] = [exactCos(yaw), -exactSin(yaw)];
  const [toX, toZ] = foe === null ? [0, 0] : [foe.thing.x - thing.x, foe.thing.z - thing.z];
  let forward = 0;
  let rise = 0;
  fighter.roamX = 0;
  fighter.roamZ = 0;
  fighter.aside = 0;
  if (across && foe !== null) {
    fighter.side = toX * rightX + toZ * rightZ >= 0 ? 1 : -1;
    forward = Math.abs(x) > 0.4 ? Math.sign(x) * fighter.side : 0;
    rise = Math.abs(y) > 0.45 ? Math.sign(y) : 0;
  } else {
    /* Seen from anywhere else the stick is a way over the ground, as it is for anybody who walks. */
    const [s, c] = [exactSin(yaw), exactCos(yaw)];
    const wx = x * c - y * s;
    const wz = -x * s - y * c;
    if (foe === null) {
      fighter.roamX = wx;
      fighter.roamZ = wz;
    } else {
      const gap = Math.max(1e-4, Math.hypot(toX, toZ));
      const ahead = (wx * toX + wz * toZ) / gap;
      const aside = (wx * toZ - wz * toX) / gap;
      forward = Math.abs(ahead) > 0.4 ? Math.sign(ahead) : 0;
      fighter.aside = Math.abs(aside) > 0.35 ? aside : 0;
    }
    rise = input.held.has(`jump${end}`) ? 1 : input.held.has(`crouch${end}`) ? -1 : 0;
  }
  fresh.clear();
  down.clear();
  for (const button of BUTTONS) {
    const name = `${INPUT_OF[button]}${end}`;
    if (input.pressed.has(name)) fresh.add(button);
    if (input.held.has(name)) down.add(button);
  }
  fighter.forward = forward;
  fighter.rise = rise;
  fighter.taps = across;
  fighter.presses.push({ forward, up: rise, down: new Set(down), fresh: new Set(fresh) });
  if (fighter.state === 'held' && (fresh.has('left punch') || fresh.has('right punch')))
    fighter.breaks = true;
}

export function stepFights(play: Play, dt: number): void {
  const things = play.having('fighter');
  if (things.length === 0) return;
  const all = things.filter((one) => one.shown).map((one) => fighterOf(play, one));
  choose(play, all);
  const [match] = play.having('match');
  if (match !== undefined) stepMatch(play, match);

  for (const one of all) {
    const control = one.thing.text('fighter', 'control');
    if (control === 'player' || control === 'second') read(play, one, control === 'second');
    else if (control === 'computer' && one.state !== 'still' && !beaten(one)) think(play, one);
    else [one.forward, one.rise] = [0, 0];
  }
  for (const one of all) {
    if (one.state === 'holding') stepHold(play, one);
    else if (one.state !== 'held') stepFighter(play, one, dt);
  }
  for (const [i, one] of all.entries())
    for (const other of all.slice(i + 1)) partBodies(one, other);
  if (match !== undefined) {
    const arena = match.number('match', 'arena');
    if (arena > 0) for (const one of all) keepIn(one, match.x, match.z, arena - BODY);
  }
  const blows = all.flatMap((one) => lands(one) ?? []);
  for (const blow of blows) deal(play, blow);

  for (const one of all) {
    const name = one.thing.text('fighter', 'shows');
    if (name !== '') play.setVariable(name, Math.ceil(one.health));
    if (beaten(one) && !one.fell) {
      one.fell = true;
      play.rules.emit({ type: 'fight', what: 'falls', who: one.thing, by: one.foe?.thing });
    }
  }
}
