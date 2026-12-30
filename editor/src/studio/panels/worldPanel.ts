/** The sky, the light, the air and the look of the scene, and the rules that belong to all of it. */
import {
  LOOKS,
  WORLD,
  WORLD_GROUPS,
  applies,
  defaultsOf,
  lookOf,
  touches,
  worldOf,
} from '@driftengine/game';
import type { Edit, LookName } from '@driftengine/game';
import type { Session } from '../session.ts';
import { fill, h, soon } from '../ui/dom.ts';
import { icon } from '../ui/icons.ts';
import type { ControlContext } from './fieldControl.ts';
import { focusIn, rowsFor } from './inspector.ts';
import { rulesOf } from './rules.ts';

/** A look in one step back: what it says is written down, and what it leaves as usual is taken out. */
function wear(session: Session, scene: string, name: LookName): void {
  const usual = defaultsOf(WORLD);
  const held = session.project.scenes[scene]?.world ?? {};
  const same = (a: unknown, b: unknown): boolean => JSON.stringify(a) === JSON.stringify(b);
  session.change({
    label: `Look: ${LOOKS[name].name}`,
    edits: Object.entries(worldOf(name)).flatMap(([field, to]): Edit[] => {
      const path = ['scenes', scene, 'world', field];
      if (!same(to, usual[field])) return [{ set: path, to }];
      return Object.hasOwn(held, field) ? [{ remove: path }] : [];
    }),
  });
}

export function worldPanel(session: Session, context: ControlContext): HTMLElement {
  const body = h('div', { class: 'inspector' });
  const draw = (): void => {
    if (session.place[0] !== 'scenes') {
      fill(
        body,
        h(
          'div',
          { class: 'blank' },
          h('p', null, 'A prefab has no world of its own.'),
          h('p', { class: 'empty' }, 'It stands in whatever scene it is put in.'),
        ),
      );
      return;
    }
    const [, id] = session.place;
    const scene = session.project.scenes[id];
    if (scene === undefined) return;
    const worn = lookOf(scene.world);
    const at = body.scrollTop;
    const keep = focusIn(body);
    fill(
      body,
      h(
        'div',
        { class: 'looks', role: 'group', attrs: { 'aria-label': 'Looks to start from' } },
        (Object.keys(LOOKS) as LookName[]).map((name) => {
          const { name: said, colors } = LOOKS[name];
          const [sky, horizon, ground] = colors;
          const picture = h('i', null);
          picture.style.background = `linear-gradient(to bottom, ${sky}, ${horizon} 64%, ${ground} 65%)`;
          return h(
            'button',
            {
              class: 'look',
              attrs: { 'aria-pressed': String(worn === name) },
              on: { click: () => wear(session, id, name) },
            },
            picture,
            h('span', null, said),
          );
        }),
      ),
      WORLD_GROUPS.map((group) => {
        const fields = group.fields.filter((field) => applies(field, WORLD, scene.world));
        return h(
          'section',
          { class: 'card', data: { component: `world-${group.label}` } },
          h(
            'header',
            null,
            h(
              'div',
              { class: 'card-fold' },
              icon(
                (
                  {
                    Sky: 'sun',
                    Light: 'light',
                    'Baked light': 'light',
                    Air: 'water',
                    Look: 'palette',
                    Music: 'music',
                    Stage: 'flag',
                    World: 'globe',
                  } as const
                )[group.label as 'Sky'] ?? 'globe',
                15,
              ),
              h('h3', null, group.label),
            ),
          ),
          h(
            'div',
            { class: 'rows' },
            rowsFor(fields, scene.world, context, (name, value, live) => {
              session.change({
                label: `${group.label}: ${WORLD.fields.find((field) => field.name === name)?.label ?? name}`,
                edits: [
                  value === undefined
                    ? { remove: ['scenes', id, 'world', name] }
                    : { set: ['scenes', id, 'world', name], to: value },
                ],
                merge: `world/${id}/${name}`,
              });
              if (!live) session.doc.seal();
            }),
            group.label === 'Baked light' && context.light !== undefined ? context.light : null,
          ),
        );
      }),
      rulesOf(session, context, { owner: null, rules: scene.rules, path: ['scenes', id, 'rules'] }),
    );
    body.scrollTop = at;
    keep();
  };
  const redraw = soon(draw, body);
  session.on('place', draw);
  session.on(
    'change',
    (paths) => (touches(paths, 'scenes', session.place[1]) || touches(paths, 'assets')) && redraw(),
  );
  draw();
  return body;
}
