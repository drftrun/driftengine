/** What is selected, setting by setting, drawn from the same tables that run it. */
import {
  COMPONENTS,
  addComponent,
  applies,
  componentKind,
  removeComponent,
  setEntity,
  setField,
  touches,
} from '@driftengine/game';
import type {
  ComponentData,
  EntityData,
  Field,
  FieldValue,
  ScriptComponent,
  Triple,
} from '@driftengine/game';
import type { Session } from '../session.ts';
import { fill, h, soon } from '../ui/dom.ts';
import { icon } from '../ui/icons.ts';
import { openMenu, under } from '../ui/popover.ts';
import type { MenuEntry } from '../ui/popover.ts';
import {
  numberField,
  pickField,
  row,
  textField,
  toggleField,
  vectorField,
} from '../ui/controls.ts';
import { controlFor, tagsIn } from './fieldControl.ts';
import type { ControlContext } from './fieldControl.ts';
import { COMPONENT_ICONS, faceOf } from './kinds.ts';
import { rulesOf } from './rules.ts';

const WIDE = new Set<Field['kind']>(['longtext', 'points', 'vector']);

/** A component's fields as rows. Those at their usual value are quiet, and one that was changed can be put back. */
export function rowsFor(
  fields: readonly Field[],
  data: Readonly<ComponentData>,
  context: ControlContext,
  set: (name: string, value: FieldValue | undefined, live: boolean) => void,
): HTMLElement[] {
  return fields.map((field) => {
    const held = data[field.name];
    const changed = held !== undefined && JSON.stringify(held) !== JSON.stringify(field.default);
    return row(
      field,
      controlFor(field, held ?? field.default, context, (value, live) =>
        set(field.name, value, live),
      ),
      WIDE.has(field.kind),
      changed,
      () => set(field.name, undefined, false),
    );
  });
}

export function inspector(
  session: Session,
  context: ControlContext,
  openScript: (path: string, line?: number) => void,
): HTMLElement {
  const body = h('div', { class: 'inspector' });
  const folded = new Set<string>();

  const setAll = (make: (id: string) => Parameters<Session['change']>[0]): void => {
    const changes = session.selection.map(make);
    const [first] = changes;
    if (first === undefined) return;
    session.change({
      label: first.label,
      merge: first.merge === undefined ? undefined : `${first.merge}×${changes.length}`,
      edits: changes.flatMap((one) => one.edits),
    });
  };

  const card = (
    id: string,
    name: string,
    label: string,
    face: Parameters<typeof icon>[0],
    help: string,
    rows: readonly HTMLElement[],
    more: readonly MenuEntry[],
    remove?: () => void,
  ): HTMLElement => {
    const open = !folded.has(name);
    const menu: HTMLButtonElement = h(
      'button',
      {
        class: 'tool',
        title: 'More',
        on: {
          click: () =>
            openMenu(under(menu), [
              ...more,
              ...(remove === undefined
                ? []
                : [
                    {
                      label: `Remove ${label.toLowerCase()}`,
                      icon: 'delete',
                      danger: true,
                      act: remove,
                    } satisfies MenuEntry,
                  ]),
            ]),
        },
      },
      icon('more', 14),
    );
    return h(
      'section',
      { class: 'card', data: { component: name, entity: id } },
      h(
        'header',
        null,
        h(
          'button',
          {
            class: 'card-fold',
            title: help,
            attrs: { 'aria-expanded': String(open) },
            on: {
              click: () => {
                if (open) folded.add(name);
                else folded.delete(name);
                draw();
              },
            },
          },
          icon(open ? 'down' : 'right', 13),
          icon(face, 15),
          h('h3', null, label),
        ),
        remove === undefined && more.length === 0 ? null : menu,
      ),
      open
        ? h(
            'div',
            { class: 'rows' },
            rows.length === 0 ? h('p', { class: 'empty' }, 'Nothing to set.') : rows,
          )
        : null,
    );
  };

  const scriptRows = (made: ScriptComponent, data: Readonly<ComponentData>): HTMLElement[] =>
    made.fields.map((field) => {
      const value = data[field.name] ?? field.default;
      const set = (next: FieldValue): void =>
        setAll((one) =>
          setField(session.place, one, made.name, field.name, next, `Change ${field.name}`),
        );
      const label = field.name.replace(/([a-z])([A-Z])/g, '$1 $2');
      const said = {
        label: label[0]?.toUpperCase() + label.slice(1).toLowerCase(),
        help: `${field.name}: ${field.type}, in ${made.path}`,
      };
      const control = field.type.endsWith('Entity')
        ? pickField(
            typeof value === 'string' ? (session.entities[value]?.name ?? value) : null,
            said.label,
            'Choose a thing',
            () =>
              Object.entries(session.entities).map(([key, one]): MenuEntry => ({
                label: one.name,
                act: () => set(key),
              })),
            () => set(null),
          )
        : field.type === 'bool'
          ? toggleField(value === true, said.label, set)
          : field.type === 'string' || field.type === 'String'
            ? textField(String(value ?? ''), said.label, set)
            : numberField(
                Number(value ?? 0),
                { label: said.label, whole: /^[iu]\d/.test(field.type) },
                set,
              );
      return row(said, control);
    });

  const addMenu = (id: string, one: EntityData): MenuEntry[] => {
    const entries: MenuEntry[] = [];
    const has = (type: string): boolean => one.components?.[type] !== undefined;
    for (const group of ['Look', 'Physics', 'Play', 'Light and sound', 'World'] as const) {
      const kinds = COMPONENTS.filter(
        (kind) => kind.group === group && kind.type !== 'prefab' && !has(kind.type),
      );
      if (kinds.length === 0) continue;
      entries.push(
        { heading: group },
        ...kinds.map((kind): MenuEntry => ({
          label: kind.label,
          icon: COMPONENT_ICONS[kind.type] ?? 'plain',
          hint: kind.help,
          act: () => setAll((other) => addComponent(session.place, other, kind.type)),
        })),
      );
    }
    const scripted = session.scripts.components.filter((made) => !has(made.name));
    if (scripted.length > 0)
      entries.push(
        { heading: 'From scripts' },
        ...scripted.map((made): MenuEntry => ({
          label: made.name,
          icon: 'script',
          hint: made.path,
          act: () => setAll(() => addComponent(session.place, id, made.name)),
        })),
      );
    return entries;
  };

  const head = (id: string, one: EntityData, many: number): HTMLElement => {
    if (many > 1)
      return h(
        'header',
        { class: 'object-head' },
        h('span', { class: 'object-face' }, icon('layers', 18)),
        h('strong', null, `${many} things`),
        h('p', { class: 'empty' }, 'What is changed here is changed on all of them.'),
      );
    const tags = one.tags ?? [];
    const setTags = (next: readonly string[]): void =>
      void session.change(
        setEntity(
          session.place,
          id,
          'tags',
          next.length === 0 ? undefined : [...new Set(next)],
          'Change tags',
        ),
      );
    const add = h('input', {
      class: 'tag-add',
      attrs: {
        placeholder: tags.length === 0 ? 'Add a tag' : '+',
        list: 'all-tags',
        'aria-label': 'Add a tag',
        maxlength: 24,
      },
    });
    const put = (): void => {
      const tag = add.value
        .trim()
        .toLowerCase()
        .replace(/[^\p{L}\p{N}-]+/gu, '-');
      if (tag !== '') setTags([...tags, tag]);
    };
    add.addEventListener('change', put);
    return h(
      'header',
      { class: 'object-head' },
      h('span', { class: 'object-face' }, icon(faceOf(one), 18)),
      textField(
        one.name,
        'Name',
        (name, live) =>
          !live &&
          name.trim() !== '' &&
          session.change(setEntity(session.place, id, 'name', name.trim(), `Rename ${one.name}`)),
      ),
      h(
        'div',
        { class: 'tags' },
        tags.map((tag) =>
          h(
            'span',
            { class: 'tag' },
            tag,
            h(
              'button',
              {
                class: 'tool',
                title: `Remove ${tag}`,
                on: { click: () => setTags(tags.filter((other) => other !== tag)) },
              },
              icon('close', 11),
            ),
          ),
        ),
        add,
        h(
          'datalist',
          { id: 'all-tags' },
          tagsIn(session).map((tag) => h('option', { attrs: { value: tag } })),
        ),
      ),
    );
  };

  const draw = (): void => {
    const [id] = session.selection.slice(-1);
    const one = id === undefined ? undefined : session.entities[id];
    if (id === undefined || one === undefined) {
      fill(
        body,
        h(
          'div',
          { class: 'blank' },
          h('p', null, 'Nothing is selected.'),
          h(
            'p',
            { class: 'empty' },
            'Pick something in the view or in the list to see what it is made of.',
          ),
        ),
      );
      return;
    }
    const many = session.selection.length;
    const at = body.scrollTop;
    const keep = focusIn(body);
    const place = (
      name: 'position' | 'rotation' | 'scale',
      label: string,
      usual: Triple,
      step: number,
      help: string,
    ): HTMLElement =>
      row(
        { label, help },
        vectorField(one[name] ?? usual, { label, step }, (value, live) => {
          setAll((other) =>
            setEntity(
              session.place,
              other,
              name,
              value,
              `${label} of ${session.entities[other]?.name}`,
              `${other}/${name}`,
            ),
          );
          if (!live) session.doc.seal();
        }),
        true,
      );
    const components = Object.entries(one.components ?? {}).filter(([type]) =>
      session.selection.every((other) => session.entities[other]?.components?.[type] !== undefined),
    );
    fill(
      body,
      head(id, one, many),
      h(
        'section',
        { class: 'card is-place' },
        h(
          'div',
          { class: 'rows' },
          place('position', 'Place', [0, 0, 0], 0.1, 'Where it stands, in metres.'),
          place('rotation', 'Turn', [0, 0, 0], 1, 'In degrees.'),
          place('scale', 'Scale', [1, 1, 1], 0.05, 'Times its own size.'),
        ),
      ),
      components.map(([type, data]) => {
        const kind = componentKind(type);
        const remove = (): void => setAll((other) => removeComponent(session.place, other, type));
        if (kind !== undefined) {
          const fields = kind.fields.filter((field) => applies(field, kind, data));
          return card(
            id,
            type,
            kind.label,
            COMPONENT_ICONS[type] ?? 'plain',
            kind.help,
            rowsFor(fields, data, context, (name, value, live) => {
              setAll((other) =>
                value === undefined
                  ? {
                      label: `Reset ${kind.label}`,
                      edits: [
                        { remove: [...session.place, 'entities', other, 'components', type, name] },
                      ],
                    }
                  : setField(
                      session.place,
                      other,
                      type,
                      name,
                      value,
                      `${kind.label}: ${kind.fields.find((field) => field.name === name)?.label ?? name}`,
                    ),
              );
              if (!live) session.doc.seal();
            }),
            [
              {
                label: 'Back to the usual',
                icon: 'undo',
                disabled: Object.keys(data).length === 0,
                act: () =>
                  setAll((other) => ({
                    label: `Reset ${kind.label}`,
                    edits: [
                      {
                        set: [...session.place, 'entities', other, 'components', type],
                        to: type === 'prefab' ? data : {},
                      },
                    ],
                  })),
              },
            ],
            remove,
          );
        }
        const made = session.scripts.components.find((scripted) => scripted.name === type);
        if (made === undefined)
          return card(
            id,
            type,
            type,
            'warning',
            'No script declares this.',
            [h('p', { class: 'empty is-bad' }, `No script declares a component called ${type}.`)],
            [],
            remove,
          );
        return card(
          id,
          type,
          type,
          'script',
          made.path,
          scriptRows(made, data),
          [{ label: 'Open the script', icon: 'script', act: () => openScript(made.path) }],
          remove,
        );
      }),
      h(
        'div',
        { class: 'add-row' },
        addButton(() => addMenu(id, one)),
      ),
      many > 1
        ? null
        : rulesOf(session, context, {
            owner: id,
            rules: one.rules ?? [],
            path: [...session.place, 'entities', id, 'rules'],
          }),
    );
    body.scrollTop = at;
    keep();
  };

  const redraw = soon(draw, body);
  session.on('select', draw);
  session.on('place', draw);
  session.on('scripts', redraw);
  session.on('change', (paths) => {
    /* A drag in the view moves a thing sixty times a second, and a panel that answers each is a panel that lags. */
    if (
      touches(paths, ...session.place) ||
      touches(paths, 'assets') ||
      touches(paths, 'prefabs') ||
      touches(paths, 'timelines') ||
      touches(paths, 'game')
    )
      redraw();
  });
  draw();
  return body;
}

export function addButton(
  entries: () => readonly MenuEntry[],
  label = 'Add a component',
): HTMLElement {
  const button: HTMLButtonElement = h(
    'button',
    { class: 'button', on: { click: () => openMenu(under(button), entries(), true) } },
    icon('add', 14),
    label,
  );
  return button;
}

/** Keep the caret where it was while a panel is drawn again under it. */
export function focusIn(root: HTMLElement): () => void {
  const active = document.activeElement;
  if (!(active instanceof HTMLElement) || !root.contains(active)) return () => undefined;
  const label = active.getAttribute('aria-label');
  const card = active.closest<HTMLElement>('[data-component]')?.dataset['component'];
  const at =
    active instanceof HTMLInputElement && active.type === 'text'
      ? ([active.selectionStart, active.selectionEnd] as const)
      : null;
  return () => {
    if (label === null) return;
    const scope =
      card === undefined
        ? root
        : (root.querySelector(`[data-component="${CSS.escape(card)}"]`) ?? root);
    const found = scope.querySelector<HTMLElement>(`[aria-label="${CSS.escape(label)}"]`);
    found?.focus({ preventScroll: true });
    if (at !== null && found instanceof HTMLInputElement && found.type === 'text')
      found.setSelectionRange(...at);
  };
}
