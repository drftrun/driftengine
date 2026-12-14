/** The sky, the light, the air and the look of the scene, and the rules that belong to all of it. */
import { WORLD, WORLD_GROUPS, applies, touches } from '@driftengine/game';
import type { Session } from '../session.ts';
import { fill, h, soon } from '../ui/dom.ts';
import { icon } from '../ui/icons.ts';
import type { ControlContext } from './fieldControl.ts';
import { focusIn, rowsFor } from './inspector.ts';
import { rulesOf } from './rules.ts';

const LOOKS: readonly {
  readonly label: string;
  readonly world: Readonly<Record<string, string | number>>;
}[] = [
  {
    label: 'Morning',
    world: { sky: 'day', hour: 7.2, clouds: 0.3, fog: 0.3, weather: 'clear', exposure: 1 },
  },
  {
    label: 'Noon',
    world: { sky: 'day', hour: 12.5, clouds: 0.25, fog: 0.1, weather: 'clear', exposure: 1 },
  },
  {
    label: 'Evening',
    world: { sky: 'day', hour: 20, clouds: 0.45, fog: 0.25, weather: 'clear', exposure: 1.1 },
  },
  {
    label: 'Night',
    world: {
      sky: 'day',
      hour: 23.8,
      clouds: 0.2,
      fog: 0.2,
      weather: 'clear',
      exposure: 1.4,
      bloom: 0.5,
    },
  },
  {
    label: 'Storm',
    world: {
      sky: 'day',
      hour: 16,
      clouds: 0.95,
      fog: 0.4,
      weather: 'storm',
      wind: 1.6,
      exposure: 1.1,
    },
  },
  {
    label: 'Snow',
    world: { sky: 'day', hour: 11, clouds: 0.8, fog: 0.45, weather: 'snow', exposure: 1.05 },
  },
];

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
    const at = body.scrollTop;
    const keep = focusIn(body);
    fill(
      body,
      h(
        'div',
        { class: 'looks', role: 'group', attrs: { 'aria-label': 'Looks to start from' } },
        LOOKS.map((look) =>
          h(
            'button',
            {
              class: 'chip',
              on: {
                click: () =>
                  session.change({
                    label: `Look: ${look.label}`,
                    edits: Object.entries(look.world).map(([name, to]) => ({
                      set: ['scenes', id, 'world', name],
                      to,
                    })),
                  }),
              },
            },
            look.label,
          ),
        ),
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
                    Air: 'water',
                    Look: 'palette',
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
