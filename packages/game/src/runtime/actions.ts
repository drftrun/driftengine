/** What a rule does, one function a step. Each field has its default filled in before it arrives here. */
import { isLook, worldOf } from '../project/looks.ts';
import type { LookName } from '../project/looks.ts';
import type { RuleStep, Triple } from '../project/types.ts';
import { shove } from './character.ts';
import { damage } from './harm.ts';
import type { Play } from './play.ts';
import { filledWords, seatIn } from './rules.ts';
import type { Context } from './rules.ts';
import type { Thing } from './thing.ts';

const triple = (value: unknown): Triple => (Array.isArray(value) ? (value as Triple) : [0, 0, 0]);

const here = (play: Play, context: Context): readonly [number, number, number] | null => {
  const thing = context.self ?? context.other;
  return thing === null ? null : play.place(thing);
};

export function act(play: Play, step: RuleStep, context: Context): void {
  const who = (field: string): readonly Thing[] => play.rules.who(step[field], context);
  const word = (field: string): string =>
    typeof step[field] === 'string' ? (step[field] as string) : '';
  const count = (field: string): number => Number(step[field] ?? 0);
  const seat = seatIn(play, context);
  /* What is shown because of one player is shown to that player. */
  const to = seat === null || play.seats.length < 2 ? {} : { to: seat.id };
  const mine = seat === null || seat === play.me;

  switch (step.type) {
    case 'set': {
      const value = step['value'];
      if (typeof value === 'number' || typeof value === 'string' || typeof value === 'boolean')
        play.setVariable(word('variable'), value, seat);
      return;
    }
    case 'add':
      play.setVariable(
        word('variable'),
        play.number(word('variable'), seat) + count('amount'),
        seat,
      );
      return;
    case 'destroy':
      for (const one of who('who')) play.destroy(one);
      return;
    case 'make': {
      const [dx, dy, dz] = triple(step['offset']);
      for (const one of who('at'))
        play.make(word('prefab'), one.x + dx, one.y + play.feetOf(one) + dy, one.z + dz);
      if (word('at') === '') play.make(word('prefab'), dx, dy, dz);
      return;
    }
    case 'move': {
      const [dx, dy, dz] = triple(step['place']);
      const [to] = who('to');
      for (const one of who('who'))
        play.teleport(one, (to?.x ?? 0) + dx, (to?.y ?? 0) + dy, (to?.z ?? 0) + dz);
      return;
    }
    case 'home': {
      const [at] = who('at');
      if (at !== undefined) for (const one of who('who')) play.setHome(one, at);
      return;
    }
    case 'glide': {
      const by = triple(step['by']);
      for (const one of who('who'))
        play.rules.glide(
          one,
          'position',
          [...one.node.position].map((at, i) => at + (by[i] as number)),
          count('seconds'),
        );
      return;
    }
    case 'push': {
      const [x, y, z] = triple(step['speed']);
      for (const one of who('who')) shove(play, one, x, y, z);
      return;
    }
    case 'show':
      for (const one of who('who'))
        play.setHidden(one, word('how') === 'toggle' ? !one.hidden : word('how') === 'hide');
      return;
    case 'change':
      for (const one of who('who')) play.write(one, word('property'), step['value'] ?? null);
      return;
    case 'tag':
      for (const one of who('who')) {
        if (word('how') === 'remove') one.tags.delete(word('tag'));
        else one.tags.add(word('tag'));
      }
      return;
    case 'damage':
      for (const one of who('who')) damage(play, one, count('amount'), true, context.other);
      return;
    case 'sound':
      play.cue({
        kind: 'sound',
        file: typeof step['file'] === 'string' ? step['file'] : null,
        built: word('built'),
        volume: count('volume'),
        pitch: count('pitch'),
        at: here(play, context),
        ...(step['alone'] === true ? { voice: context.self?.id ?? 'nobody' } : {}),
      });
      return;
    case 'burst':
      for (const one of who('at'))
        play.cue({
          kind: 'burst',
          look: word('kind'),
          amount: count('amount'),
          color: word('color'),
          at: play.place(one),
        });
      return;
    case 'play':
      play.timelines.start(word('timeline'), word('how'), context.self);
      return;
    case 'camera':
      if (mine) play.camera.chosen = who('camera')[0] ?? null;
      if (!mine || seat === null)
        play.cue({ kind: 'camera', camera: who('camera')[0]?.id ?? null, ...to });
      return;
    case 'shake':
      if (mine) {
        play.camera.shake = count('strength');
        play.camera.shakeLeft = count('seconds');
      }
      play.cue({ kind: 'shake', strength: count('strength'), seconds: count('seconds'), ...to });
      return;
    case 'rumble':
      play.cue({
        kind: 'rumble',
        strong: count('strong'),
        weak: count('weak'),
        seconds: count('seconds'),
        ...to,
      });
      return;
    case 'slow':
      play.slow(count('speed'), count('seconds'));
      return;
    case 'replay': {
      const way = word('way');
      play.cue({
        kind: 'replay',
        seconds: count('seconds'),
        speed: count('speed'),
        way: way === 'backwards' || way === 'both' ? way : 'forwards',
        camera: who('camera')[0]?.id ?? null,
        ...to,
      });
      return;
    }
    case 'world': {
      const field = word('property').replace(/^world\./, '');
      const value = step['value'] ?? null;
      if (count('seconds') > 0 && typeof value === 'number')
        play.rules.glide(null, field, [value], count('seconds'));
      else play.setWorld(field, value);
      return;
    }
    case 'look': {
      const look = word('look');
      if (isLook(look)) turnTo(play, look, count('seconds'));
      return;
    }
    case 'stages':
      play.cue({ kind: 'stages' });
      return;
    case 'music':
      play.setWorld('musicIntro', 'none');
      /* Where a round begins and ends was said of the piece before it. */
      play.setWorld('musicFrom', 0);
      play.setWorld('musicTo', 0);
      play.setWorld('musicFade', count('seconds'));
      play.setWorld('musicVolume', count('volume'));
      play.setWorld('music', word('music') === '' ? 'none' : word('music'));
      return;
    case 'say':
      play.cue({
        kind: 'say',
        text: filledWords(play, word('text'), seat),
        who: word('who'),
        seconds: count('seconds'),
        ...to,
      });
      return;
    case 'screen': {
      const item = word('item');
      const how = word('how');
      const up = how === 'toggle' && play.screens.isUp(item, seat ?? play.me);
      play.screens.show(item, how === 'toggle' ? !up : how !== 'hide', seat);
      return;
    }
    case 'send':
      play.rules.emit({
        type: 'message',
        message: word('message'),
        who: context.self ?? undefined,
        by: (seat?.thing ?? context.other) || undefined,
      });
      return;
    case 'scene':
      play.cue({
        kind: 'scene',
        scene: word('scene') === '' ? null : word('scene'),
        reset: step['reset'] === true,
      });
      return;
    case 'win':
      play.end(
        true,
        filledWords(play, word('text'), seat),
        word('next') === '' ? null : word('next'),
        seat,
        word('sound'),
      );
      return;
    case 'lose':
      play.end(false, filledWords(play, word('text'), seat), null, seat, word('sound'));
      return;
    case 'save':
      play.cue({ kind: 'save', ...to });
      return;
    default:
  }
}

/** Every number goes there a little at a time, the hour by the shorter way round, and what is no number changes at once. */
function turnTo(play: Play, look: LookName, seconds: number): void {
  for (const [field, to] of Object.entries(worldOf(look))) {
    const from = play.world[field];
    if (seconds <= 0 || typeof to !== 'number' || typeof from !== 'number') {
      play.setWorld(field, to);
      continue;
    }
    const around = field === 'hour' ? Math.round((from - to) / 24) * 24 : 0;
    play.rules.glide(null, field, [to + around], seconds);
  }
}
