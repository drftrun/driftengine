/** What a game has of what a script asks for by name: its inputs, its variables, its things. Offered where the name is written, so that nobody has to remember how it was spelt. */
import { EFFECTS } from '@driftengine/game';
import type { NamesOf } from '@driftengine/game';
import type { Session } from '../session.ts';
import { tagsIn } from '../panels/fieldControl.ts';
import { h } from '../ui/dom.ts';

const BURSTS = Object.keys(EFFECTS).filter((one) => one !== 'none');

export function namesIn(session: Session, of: NamesOf): readonly string[] {
  const { project } = session;
  switch (of) {
    case 'action':
      return Object.keys(project.game.input);
    case 'variable':
      return Object.keys(project.game.variables);
    case 'tag':
      return tagsIn(session);
    case 'thing':
      return [
        ...new Set(Object.values(project.scenes).flatMap((scene) => Object.keys(scene.entities))),
      ];
    case 'sound':
      return [
        'coin',
        'hit',
        'win',
        ...Object.entries(project.assets)
          .filter(([, one]) => one.kind === 'sound')
          .map(([path]) => path),
      ];
    case 'screen':
      return Object.keys(project.screens);
    case 'timeline':
      return Object.keys(project.timelines);
    case 'scene':
      return Object.keys(project.scenes);
    case 'prefab':
      return Object.keys(project.prefabs);
    case 'burst':
      return BURSTS;
    case 'message':
      /* Whatever any script sends or waits for. */
      return [
        ...new Set(
          Object.values(project.scripts).flatMap((source) =>
            [...source.matchAll(/game\.(?:send|heard)\("([^"]*)"\)/g)].map(
              (one) => one[1] as string,
            ),
          ),
        ),
      ];
    default:
      return [];
  }
}

/** One list a name is chosen from, which the browser shows under the field it is written in. */
export function listOf(session: Session, of: NamesOf, id: string): HTMLDataListElement {
  return h(
    'datalist',
    { id },
    namesIn(session, of).map((name) => h('option', { attrs: { value: name } })),
  );
}
