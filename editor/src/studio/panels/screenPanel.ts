/** What is drawn over the picture: words, bars, counters, buttons. */
import { HUD, applies, hudKind, idFrom, touches } from '@driftengine/game';
import type { HudItem } from '@driftengine/game';
import type { Session } from '../session.ts';
import { giveMenu } from '../ui/context.ts';
import { fill, h, soon } from '../ui/dom.ts';
import { icon } from '../ui/icons.ts';
import type { IconName } from '../ui/icons.ts';
import type { ControlContext } from './fieldControl.ts';
import { addButton, focusIn, rowsFor } from './inspector.ts';

const FACES: Readonly<Record<string, IconName>> = {
  text: 'text',
  bar: 'minus',
  counter: 'coins',
  button: 'point',
  picture: 'image',
  cross: 'cross',
};

export function screenPanel(session: Session, context: ControlContext): HTMLElement {
  const body = h('div', { class: 'inspector' });
  const folded = new Set<string>();
  const draw = (): void => {
    const [kind, id] = session.place;
    const scene = session.project.scenes[id];
    if (kind !== 'scenes' || scene === undefined) {
      fill(body, h('div', { class: 'blank' }, h('p', null, 'A prefab has no screen of its own.')));
      return;
    }
    const at = body.scrollTop;
    const keep = focusIn(body);
    const items = Object.entries(scene.hud);
    fill(
      body,
      items.length === 0
        ? h(
            'p',
            { class: 'empty is-lead' },
            'Nothing is on the screen yet. Add the score, a health bar, a button or a few words. Press Play to see them in place.',
          )
        : null,
      items.map(([key, item]) => {
        const table = hudKind(item.type);
        const open = !folded.has(key);
        const take = (): void =>
          void session.change({
            label: `Remove ${table?.label ?? key}`,
            edits: [{ remove: ['scenes', id, 'hud', key] }],
          });
        const card = h(
          'section',
          { class: 'card', data: { component: `hud-${key}` } },
          h(
            'header',
            null,
            h(
              'button',
              {
                class: 'card-fold',
                attrs: { 'aria-expanded': String(open) },
                on: { click: () => (open ? folded.add(key) : folded.delete(key), draw()) },
              },
              icon(open ? 'down' : 'right', 13),
              icon(FACES[item.type] ?? 'plain', 15),
              h('h3', null, table?.label ?? item.type),
              h('small', null, key),
            ),
            h(
              'button',
              {
                class: 'tool',
                title: 'Remove',
                on: { click: take },
              },
              icon('close', 14),
            ),
          ),
          open && table !== undefined
            ? h(
                'div',
                { class: 'rows' },
                rowsFor(
                  table.fields.filter((field) => applies(field, table, item)),
                  item,
                  context,
                  (name, value, live) => {
                    session.change({
                      label: `${table.label}: ${name}`,
                      edits: [
                        value === undefined
                          ? { remove: ['scenes', id, 'hud', key, name] }
                          : { set: ['scenes', id, 'hud', key, name], to: value },
                      ],
                      merge: `hud/${id}/${key}/${name}`,
                    });
                    if (!live) session.doc.seal();
                  },
                ),
              )
            : null,
        );
        return giveMenu(card, () => [
          {
            label: 'Duplicate',
            icon: 'copy',
            act: () =>
              void session.change({
                label: `Duplicate ${table?.label ?? key}`,
                edits: [
                  {
                    set: ['scenes', id, 'hud', idFrom(table?.label ?? key, scene.hud)],
                    to: structuredClone(item),
                  },
                ],
              }),
          },
          { label: 'Remove', icon: 'delete', danger: true, act: take },
        ]);
      }),
      h(
        'div',
        { class: 'add-row' },
        addButton(
          () =>
            HUD.map((one) => ({
              label: one.label,
              icon: FACES[one.type] ?? 'plain',
              hint: one.help,
              act: () => {
                const made: HudItem = { type: one.type };
                session.change({
                  label: `Add ${one.label}`,
                  edits: [{ set: ['scenes', id, 'hud', idFrom(one.label, scene.hud)], to: made }],
                });
              },
            })),
          'Add to the screen',
        ),
      ),
      h(
        'p',
        { class: 'empty' },
        'A menu, a shop, or anything with more on it and things to press is one of the game’s own screens: make it under Screens, below.',
      ),
    );
    body.scrollTop = at;
    keep();
  };
  const redraw = soon(draw, body);
  session.on('place', draw);
  session.on(
    'change',
    (paths) =>
      (touches(paths, 'scenes', session.place[1], 'hud') || touches(paths, 'assets')) && redraw(),
  );
  draw();
  return body;
}
