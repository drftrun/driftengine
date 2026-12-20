/**
 * Rules, without code: when something happens, if everything holds, do these.
 *
 * A rule is read as its sentence and opened to be changed, so a list of ten is ten lines of plain words. Every choice
 * in it is a field of the same table the game runs by.
 */
import { DOS, IFS, WHENS, defaultsOf, doKind, ifKind, sayRule, whenKind } from '@driftengine/game';
import type { Field, FieldValue, Rule, RuleStep, StepKind } from '@driftengine/game';
import type { Session } from '../session.ts';
import { giveMenu } from '../ui/context.ts';
import { h } from '../ui/dom.ts';
import { icon } from '../ui/icons.ts';
import { openMenu, under } from '../ui/popover.ts';
import type { MenuEntry } from '../ui/popover.ts';
import { row } from '../ui/controls.ts';
import { controlFor } from './fieldControl.ts';
import type { ControlContext } from './fieldControl.ts';

export interface RuleList {
  /** The entity they are on, or null for the scene's own. */
  readonly owner: string | null;
  readonly rules: readonly Rule[];
  readonly path: readonly (string | number)[];
}

const opened = new Set<string>();

const menuOf = (kinds: readonly StepKind[], choose: (kind: StepKind) => void): MenuEntry[] => {
  const groups = [...new Set(kinds.map((kind) => kind.group))];
  return groups.flatMap((group): MenuEntry[] => [
    { heading: group },
    ...kinds
      .filter((kind) => kind.group === group)
      .map((kind): MenuEntry => ({ label: kind.label, hint: kind.help, act: () => choose(kind) })),
  ]);
};

/** What a step starts as, where nothing on its own can be `this`: the scene's rules have no thing to be on. */
function fresh(kind: StepKind, owner: string | null): RuleStep {
  const made: RuleStep = { type: kind.type };
  if (owner === null)
    for (const field of kind.fields)
      if (field.kind === 'entity' && field.default === 'self')
        made[field.name] = field.many === true ? '#player' : null;
  return made;
}

/** What edits the steps of a rule, and the steps of whatever else is made of them. */
function stepEditor(session: Session, context: ControlContext, owner: string | null) {
  const inRule: ControlContext = { ...context, inRule: true };
  const change = (
    label: string,
    edits: Parameters<Session['change']>[0]['edits'],
    merge?: string,
  ): void => void session.change({ label, edits, merge });

  const stepRows = (
    step: RuleStep,
    kind: StepKind | undefined,
    path: readonly (string | number)[],
  ): HTMLElement[] => {
    if (kind === undefined)
      return [h('p', { class: 'empty is-bad' }, `This version does not know “${step.type}”.`)];
    const defaults = defaultsOf(kind);
    const shown = (field: Field): boolean =>
      field.when === undefined ||
      field.when.is.includes(step[field.when.field] ?? defaults[field.when.field] ?? null);
    return kind.fields.filter(shown).map((field) =>
      row(
        field,
        controlFor(field, step[field.name] ?? field.default, inRule, (value: FieldValue, live) => {
          change(
            'Change a rule',
            [{ set: [...path, field.name], to: value }],
            [...path, field.name].join('/'),
          );
          if (!live) session.doc.seal();
        }),
        field.kind === 'longtext' || field.kind === 'vector',
      ),
    );
  };

  const stepCard = (
    word: string,
    step: RuleStep,
    kinds: readonly StepKind[],
    kind: StepKind | undefined,
    path: readonly (string | number)[],
    remove: (() => void) | null,
    up: (() => void) | null,
  ): HTMLElement => {
    const pick: HTMLButtonElement = h(
      'button',
      {
        class: 'step-pick',
        title: kind?.help,
        on: {
          click: () =>
            openMenu(
              under(pick),
              menuOf(kinds, (next) =>
                change('Change a rule', [{ set: path, to: fresh(next, owner) }]),
              ),
              true,
            ),
        },
      },
      h('span', { class: 'step-word' }, word),
      h('span', { class: 'step-kind' }, kind?.label ?? step.type),
      icon('down', 13),
    );
    const rows = stepRows(step, kind, path);
    return h(
      'div',
      { class: 'step' },
      h(
        'div',
        { class: 'step-head' },
        pick,
        up === null
          ? null
          : h('button', { class: 'tool', title: 'Earlier', on: { click: up } }, icon('up', 13)),
        remove === null
          ? null
          : h(
              'button',
              { class: 'tool', title: 'Remove', on: { click: remove } },
              icon('close', 13),
            ),
      ),
      rows.length === 0 ? null : h('div', { class: 'rows' }, rows),
    );
  };

  return { change, stepCard };
}

/** A list of steps that belong to no rule, such as what comes of a press on a button: each a card, and one more. */
export function stepsOf(
  session: Session,
  context: ControlContext,
  about: {
    /** `if` are asked and `do` are done. */
    readonly part: 'if' | 'do';
    readonly steps: readonly RuleStep[];
    readonly path: readonly (string | number)[];
    /** Which of them cannot be asked here. */
    readonly but?: readonly string[];
    readonly label: string;
    readonly add: string;
  },
): HTMLElement {
  const { change, stepCard } = stepEditor(session, context, null);
  const { part, steps, path, label } = about;
  const asks = part === 'if';
  const kinds = (asks ? IFS : DOS).filter((kind) => about.but?.includes(kind.type) !== true);
  const words = asks ? ['If', 'and'] : ['Do', 'then'];
  const add: HTMLButtonElement = h(
    'button',
    {
      class: 'button is-small',
      on: {
        click: () =>
          openMenu(
            under(add),
            menuOf(kinds, (kind) =>
              change(label, [
                steps.length === 0
                  ? { set: path, to: [fresh(kind, null)] }
                  : { insert: [...path, steps.length], to: fresh(kind, null) },
              ]),
            ),
            true,
          ),
      },
    },
    icon('add', 13),
    about.add,
  );
  return h(
    'div',
    { class: 'rule-body is-bare' },
    steps.map((step, k) =>
      stepCard(
        (k === 0 ? words[0] : words[1]) as string,
        step,
        kinds,
        (asks ? ifKind : doKind)(step.type),
        [...path, k],
        () => change(label, [steps.length === 1 ? { remove: path } : { remove: [...path, k] }]),
        k === 0 || asks
          ? null
          : () => change(label, [{ remove: [...path, k] }, { insert: [...path, k - 1], to: step }]),
      ),
    ),
    h('div', { class: 'rule-add' }, add),
  );
}

export function rulesOf(session: Session, context: ControlContext, list: RuleList): HTMLElement {
  const names = { entities: session.entities };
  const { change, stepCard } = stepEditor(session, context, list.owner);

  const ruleCard = (rule: Rule, i: number): HTMLElement => {
    const path = [...list.path, i];
    const key = path.join('/');
    const open = opened.has(key);
    const entries = (): MenuEntry[] => [
      {
        label: rule.off === true ? 'Turn it on' : 'Turn it off',
        icon: rule.off === true ? 'play' : 'pause',
        act: () =>
          change('Change a rule', [
            rule.off === true ? { remove: [...path, 'off'] } : { set: [...path, 'off'], to: true },
          ]),
      },
      {
        label: 'Only once',
        checked: rule.once === true,
        hint: 'The first time, and never again in the scene',
        act: () =>
          change('Change a rule', [
            rule.once === true
              ? { remove: [...path, 'once'] }
              : { set: [...path, 'once'], to: true },
          ]),
      },
      {
        label: 'Duplicate',
        icon: 'copy',
        act: () =>
          change('Duplicate a rule', [
            { insert: [...list.path, i + 1], to: structuredClone(rule) },
          ]),
      },
      {
        label: 'Earlier',
        icon: 'up',
        disabled: i === 0,
        act: () =>
          change('Move a rule', [{ remove: path }, { insert: [...list.path, i - 1], to: rule }]),
      },
      'line',
      {
        label: 'Delete',
        icon: 'delete',
        danger: true,
        act: () => change('Delete a rule', [{ remove: path }]),
      },
    ];
    const menu: HTMLButtonElement = h(
      'button',
      { class: 'tool', title: 'More', on: { click: () => openMenu(under(menu), entries()) } },
      icon('more', 14),
    );
    const addTo: HTMLButtonElement = h(
      'button',
      {
        class: 'button is-small',
        on: {
          click: () =>
            openMenu(
              under(addTo),
              menuOf(DOS, (kind) =>
                change('Add to a rule', [
                  { insert: [...path, 'do', rule.do.length], to: fresh(kind, list.owner) },
                ]),
              ),
              true,
            ),
        },
      },
      icon('add', 13),
      'Then',
    );
    const addIf: HTMLButtonElement = h(
      'button',
      {
        class: 'button is-small',
        on: {
          click: () =>
            openMenu(
              under(addIf),
              menuOf(IFS, (kind) =>
                change('Add to a rule', [
                  rule.if === undefined
                    ? { set: [...path, 'if'], to: [fresh(kind, list.owner)] }
                    : { insert: [...path, 'if', rule.if.length], to: fresh(kind, list.owner) },
                ]),
              ),
              true,
            ),
        },
      },
      icon('add', 13),
      'Only if',
    );
    const card = h(
      'div',
      { class: `rule${rule.off === true ? ' is-off' : ''}${open ? ' is-open' : ''}` },
      h(
        'div',
        { class: 'rule-head' },
        h(
          'button',
          {
            class: 'rule-say',
            attrs: { 'aria-expanded': String(open) },
            on: {
              click: () => {
                if (open) opened.delete(key);
                else opened.add(key);
                session.emit('select', session.selection);
                session.emit('place', session.place);
              },
            },
          },
          icon(open ? 'down' : 'right', 13),
          h('span', null, sayRule(rule, names)),
          rule.once === true ? h('small', null, 'once') : null,
        ),
        menu,
      ),
      open
        ? h(
            'div',
            { class: 'rule-body' },
            stepCard(
              'When',
              rule.when,
              WHENS,
              whenKind(rule.when.type),
              [...path, 'when'],
              null,
              null,
            ),
            (rule.if ?? []).map((step, k) =>
              stepCard(
                k === 0 ? 'If' : 'and',
                step,
                IFS,
                ifKind(step.type),
                [...path, 'if', k],
                () => change('Change a rule', [{ remove: [...path, 'if', k] }]),
                null,
              ),
            ),
            rule.do.map((step, k) =>
              stepCard(
                k === 0 ? 'Do' : 'then',
                step,
                DOS,
                doKind(step.type),
                [...path, 'do', k],
                () => change('Change a rule', [{ remove: [...path, 'do', k] }]),
                k === 0
                  ? null
                  : () =>
                      change('Change a rule', [
                        { remove: [...path, 'do', k] },
                        { insert: [...path, 'do', k - 1], to: step },
                      ]),
              ),
            ),
            h('div', { class: 'rule-add' }, addTo, addIf),
          )
        : null,
    );
    return giveMenu(card, entries);
  };

  const add: HTMLButtonElement = h(
    'button',
    {
      class: 'button',
      on: {
        click: () =>
          openMenu(
            under(add),
            menuOf(WHENS, (kind) => {
              opened.add([...list.path, list.rules.length].join('/'));
              const made: Rule = { when: fresh(kind, list.owner), do: [] };
              change('Add a rule', [
                list.rules.length === 0
                  ? { set: list.path, to: [made] }
                  : { insert: [...list.path, list.rules.length], to: made },
              ]);
            }),
            true,
          ),
      },
    },
    icon('add', 14),
    'Add a rule',
  );
  return h(
    'section',
    { class: 'card rules', data: { component: 'rules' } },
    h(
      'header',
      null,
      h(
        'div',
        { class: 'card-fold' },
        icon('rules', 15),
        h('h3', null, list.owner === null ? 'Rules of the scene' : 'What happens'),
      ),
    ),
    list.rules.length === 0
      ? h(
          'p',
          { class: 'empty' },
          list.owner === null
            ? 'Rules about the whole scene: what wins it, what loses it, what happens at the start.'
            : 'Nothing yet. A rule says what happens when it is touched, clicked, or anything else.',
        )
      : list.rules.map(ruleCard),
    h('div', { class: 'add-row' }, add),
  );
}
