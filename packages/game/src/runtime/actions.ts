/** What a rule does, one function a step. Each field has its default filled in before it arrives here. */
import type { RuleStep, Triple } from '../project/types.ts';
import { shove } from './character.ts';
import { damage } from './harm.ts';
import type { Play } from './play.ts';
import { filledWords } from './rules.ts';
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

  switch (step.type) {
    case 'set': {
      const value = step['value'];
      if (typeof value === 'number' || typeof value === 'string' || typeof value === 'boolean')
        play.setVariable(word('variable'), value);
      return;
    }
    case 'add':
      play.setVariable(word('variable'), play.number(word('variable')) + count('amount'));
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
      for (const one of who('who')) damage(play, one, count('amount'), true);
      return;
    case 'sound':
      play.cue({
        kind: 'sound',
        file: typeof step['file'] === 'string' ? step['file'] : null,
        built: word('built'),
        volume: count('volume'),
        at: here(play, context),
      });
      return;
    case 'burst':
      for (const one of who('at'))
        play.cue({
          kind: 'burst',
          look: word('kind'),
          amount: count('amount'),
          at: play.place(one),
        });
      return;
    case 'play':
      play.timelines.start(word('timeline'), word('how'), context.self);
      return;
    case 'camera':
      play.camera.chosen = who('camera')[0] ?? null;
      return;
    case 'shake':
      play.camera.shake = count('strength');
      play.camera.shakeLeft = count('seconds');
      play.cue({ kind: 'shake', strength: count('strength'), seconds: count('seconds') });
      return;
    case 'slow':
      play.slow(count('speed'), count('seconds'));
      return;
    case 'world': {
      const field = word('property').replace(/^world\./, '');
      const value = step['value'] ?? null;
      if (count('seconds') > 0 && typeof value === 'number')
        play.rules.glide(null, field, [value], count('seconds'));
      else play.setWorld(field, value);
      return;
    }
    case 'say':
      play.cue({
        kind: 'say',
        text: filledWords(play, word('text')),
        who: word('who'),
        seconds: count('seconds'),
      });
      return;
    case 'screen':
      play.cue({ kind: 'screen', item: word('item'), shown: word('how') !== 'hide' });
      return;
    case 'send':
      play.rules.emit({
        type: 'message',
        message: word('message'),
        who: context.self ?? undefined,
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
      play.end(true, filledWords(play, word('text')), word('next') === '' ? null : word('next'));
      return;
    case 'lose':
      play.end(false, filledWords(play, word('text')), null);
      return;
    case 'save':
      play.cue({ kind: 'save' });
      return;
    default:
  }
}
