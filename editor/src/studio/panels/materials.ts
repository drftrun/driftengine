/**
 * The project's materials: surfaces with a name, which shapes and the parts of models wear.
 *
 * One is changed here and everything that wears it changes with it. The ball beside each is drawn by the page and not by the
 * engine: it says which is which, and what a surface is really like is seen in the scene, in its light.
 */
import { viewable } from '../ui/preview.ts';
import {
  MATERIAL,
  applies,
  idFrom,
  mapReferences,
  partsOf,
  referencesIn,
  sayParts,
  touches,
} from '@driftengine/game';
import type { ComponentData, EntityData, MaterialData } from '@driftengine/game';
import type { Session } from '../session.ts';
import type { ControlContext } from './fieldControl.ts';
import { focusIn, rowsFor } from './inspector.ts';
import { giveMenu } from '../ui/context.ts';
import { fill, h, soon } from '../ui/dom.ts';
import { icon } from '../ui/icons.ts';
import { askName, confirmFirst } from '../ui/popover.ts';
import type { MenuEntry } from '../ui/popover.ts';

/** A ball of it, near enough to tell one from another. */
export function ballOf(session: Session, surface: Readonly<ComponentData>): HTMLElement {
  const value = (name: string): unknown =>
    surface[name] ?? MATERIAL.fields.find((one) => one.name === name)?.default;
  const ball = h('i', { class: 'ball' });
  const color = String(value('color'));
  const [rough, metal] = [Number(value('roughness')), Number(value('metalness'))];
  const shine = Math.round((1 - rough) * 85 + metal * 15);
  ball.style.background = [
    `radial-gradient(circle at 34% 28%, rgb(255 255 255 / ${shine}%) 0, rgb(255 255 255 / 0) ${Math.round(16 + rough * 44)}%)`,
    `radial-gradient(circle at 66% 78%, rgb(0 0 0 / ${Math.round(45 + metal * 25)}%) 0, rgb(0 0 0 / 0) 62%)`,
    `linear-gradient(${color}, ${color})`,
  ].join(', ');
  if (Number(value('glow')) > 0) ball.style.boxShadow = `0 0 12px 2px ${color}`;
  ball.style.opacity = String(0.35 + 0.65 * Number(value('opacity')));
  const picture = value('texture');
  if (typeof picture === 'string' && picture !== '')
    void session.source.read(picture).then(async (read) => {
      if (read === null) return;
      const blob = await viewable(picture, read, 256).catch(() => read);
      const url = URL.createObjectURL(blob);
      ball.style.background = `radial-gradient(circle at 34% 28%, rgb(255 255 255 / ${shine}%) 0, rgb(255 255 255 / 0) 45%), radial-gradient(circle at 66% 78%, rgb(0 0 0 / 50%) 0, rgb(0 0 0 / 0) 62%), url("${url}") center / cover`;
      setTimeout(() => URL.revokeObjectURL(url), 4000);
    });
  return ball;
}

/** Make a material and say what it is called by the project. `surface` is what it begins as. */
export function makeMaterial(session: Session, name: string, surface: ComponentData = {}): string {
  const id = idFrom(name, session.project.materials);
  session.change({
    label: `New material: ${name}`,
    edits: [{ set: ['materials', id], to: { name, surface } satisfies MaterialData }],
  });
  return id;
}

/** What somebody calls the one they are about to make, or null where they thought better of it. */
export const askMaterial = (): Promise<string | null> =>
  askName('New material', 'What it is called', 'Red paint', 'Make it');

/** How many things wear one. */
function wearers(session: Session, id: string): number {
  return referencesIn(session.project).filter((one) => one.kind === 'material' && one.value === id)
    .length;
}

export function materialsPanel(
  session: Session,
  context: ControlContext,
): { readonly element: HTMLElement; readonly tools: HTMLElement; choose(id: string): void } {
  const body = h('div', { class: 'materials' });
  const tools = h('div', { class: 'tools' });
  let chosen: string | null = null;

  const rename = async (id: string, one: MaterialData): Promise<void> => {
    const name = await askName('Rename', 'Name', one.name, 'Rename');
    if (name !== null)
      session.change({
        label: 'Rename a material',
        edits: [{ set: ['materials', id, 'name'], to: name }],
      });
  };

  /** Gone from the project and from whatever wears it, which then looks as it did by itself. */
  const remove = async (id: string, one: MaterialData): Promise<void> => {
    const many = wearers(session, id);
    const yes =
      many === 0 ||
      (await confirmFirst(
        `Delete ${one.name}?`,
        `${many === 1 ? 'One thing wears' : `${many} things wear`} it, and will look as ${many === 1 ? 'it does' : 'they do'} without.`,
        'Delete',
      ));
    if (!yes) return;
    const without = (value: string, kind: string): string =>
      kind === 'material' && value === id ? '' : value;
    const places = (['scenes', 'prefabs'] as const).flatMap((part) =>
      Object.entries<{ readonly entities: Readonly<Record<string, EntityData>> }>(
        session.project[part],
      ).flatMap(([place, held]) =>
        Object.entries(held.entities).flatMap(([key, entity]) => {
          const copy = structuredClone(entity);
          mapReferences(copy, without);
          for (const data of Object.values(copy.components ?? {}))
            if (data['material'] === '') data['material'] = null;
          return JSON.stringify(copy) === JSON.stringify(entity)
            ? []
            : [{ set: [part, place, 'entities', key], to: copy }];
        }),
      ),
    );
    session.change({
      label: `Delete ${one.name}`,
      edits: [...places, { remove: ['materials', id] }],
    });
    chosen = null;
  };

  const add = async (): Promise<void> => {
    const name = await askMaterial();
    if (name === null) return;
    chosen = makeMaterial(session, name);
    draw();
  };

  const menu = (id: string, one: MaterialData): MenuEntry[] => [
    { label: 'Rename…', icon: 'text', act: () => void rename(id, one) },
    {
      label: 'Duplicate',
      icon: 'copy',
      act: () => {
        chosen = makeMaterial(session, `${one.name} 2`, structuredClone(one.surface));
        draw();
      },
    },
    'line',
    { label: 'Delete…', icon: 'delete', danger: true, act: () => void remove(id, one) },
  ];

  const details = (id: string, one: MaterialData): HTMLElement => {
    const many = wearers(session, id);
    return h(
      'div',
      { class: 'material-details' },
      h(
        'div',
        { class: 'material-title' },
        h('h3', null, one.name),
        h(
          'span',
          null,
          many === 0 ? 'Nothing wears it yet' : `Worn by ${many === 1 ? 'one thing' : many}`,
        ),
      ),
      h(
        'div',
        { class: 'rows' },
        rowsFor(
          MATERIAL.fields.filter((field) => applies(field, MATERIAL, one.surface)),
          one.surface,
          context,
          (name, value, live) => {
            session.change({
              label: `${one.name}: ${MATERIAL.fields.find((field) => field.name === name)?.label ?? name}`,
              edits: [
                value === undefined
                  ? { remove: ['materials', id, 'surface', name] }
                  : { set: ['materials', id, 'surface', name], to: value },
              ],
              merge: `materials/${id}/${name}`,
            });
            if (!live) session.doc.seal();
          },
        ),
      ),
    );
  };

  function draw(): void {
    const all = Object.entries(session.project.materials);
    if (chosen === null || session.project.materials[chosen] === undefined)
      chosen = all[0]?.[0] ?? null;
    const held = chosen === null ? undefined : session.project.materials[chosen];
    const at = body.querySelector('.material-details')?.scrollTop ?? 0;
    const keep = focusIn(body);
    fill(
      tools,
      h(
        'button',
        { class: 'button is-small', on: { click: () => void add() } },
        icon('add', 14),
        'New material',
      ),
    );
    fill(
      body,
      all.length === 0
        ? h(
            'div',
            { class: 'blank' },
            h('p', null, 'No materials yet.'),
            h(
              'p',
              { class: 'empty' },
              'One is a colour, a pattern or your own pictures, and how rough, metal or bright it is. Shapes wear it whole, and each part of a 3D model can wear another.',
            ),
          )
        : [
            h(
              'div',
              { class: 'material-list', role: 'listbox', attrs: { 'aria-label': 'Materials' } },
              all.map(([id, one]) =>
                giveMenu(
                  h(
                    'button',
                    {
                      class: 'material',
                      role: 'option',
                      attrs: { 'aria-selected': String(id === chosen) },
                      on: {
                        click: () => {
                          chosen = id;
                          draw();
                        },
                        dblclick: () => void rename(id, one),
                      },
                    },
                    ballOf(session, one.surface),
                    h('span', null, one.name),
                  ),
                  () => menu(id, one),
                ),
              ),
            ),
            chosen === null || held === undefined ? null : details(chosen, held),
          ],
    );
    const now = body.querySelector('.material-details');
    if (now !== null) now.scrollTop = at;
    keep();
  }
  const redraw = soon(draw, body);
  session.on('change', (paths) => {
    if (touches(paths, 'materials') || touches(paths, 'scenes') || touches(paths, 'prefabs'))
      redraw();
  });
  session.on('assets', redraw);
  draw();
  return {
    element: body,
    tools,
    choose: (id) => {
      chosen = id;
      draw();
    },
  };
}

/** Which material each part of a model wears, a row for each part its file has a name for. */
export function partsField(
  session: Session,
  context: ControlContext,
  /** Its parts, or the file that says what they are. */
  from: string | readonly string[],
  said: string,
  set: (said: string | null) => void,
  pick: (shown: string | null, label: string, choose: (id: string | null) => void) => HTMLElement,
): HTMLElement {
  const list = h('div', { class: 'parts' });
  const worn = partsOf(said);
  const change = (name: string, id: string | null): void => {
    const next = new Map(worn);
    if (id === null) next.delete(name);
    else next.set(name, id);
    set(sayParts(next));
  };
  const draw = (names: readonly string[]): void => {
    /* One that was dressed and is not in this file is still shown, or nobody could undress it. */
    const all = [...names, ...[...worn.keys()].filter((name) => !names.includes(name))];
    fill(
      list,
      all.length === 0
        ? h('p', { class: 'empty' }, from === '' ? 'Choose a file first.' : 'Reading its parts…')
        : all.map((name) =>
            h(
              'div',
              { class: `part${names.includes(name) ? '' : ' is-lost'}` },
              h('span', { title: name }, name),
              pick(worn.get(name) ?? null, name, (id) => change(name, id)),
            ),
          ),
    );
  };
  draw(typeof from === 'string' ? [] : from);
  if (typeof from === 'string' && from !== '') void context.partNames?.(from).then(draw);
  return list;
}
