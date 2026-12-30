/**
 * What was just brought in, beside the thing itself: how large it is, whether its skeleton was understood, what clips it
 * has, and what it can be used as.
 *
 * It is not a window in the way of the scene. The model is already standing there, where it was dropped, and each thing
 * said here is seen happening to it. Whoever knows what they want closes it, or leaves it and goes on.
 */
import {
  BEHAVIOUR,
  NotLetIn,
  addComponent,
  behaviourFrom,
  lettingIn,
  removeComponent,
  setField,
} from '@driftengine/game';
import type { Behaviour, ComponentData, Edit, EntityData } from '@driftengine/game';
import type { AboutModel } from '@driftengine/game/player';
import type { Session } from '../session.ts';
import { makeDrft } from './fileMenus.ts';
import { numberField } from '../ui/controls.ts';
import { fill, h } from '../ui/dom.ts';
import type { Child } from '../ui/dom.ts';
import { icon } from '../ui/icons.ts';
import type { IconName } from '../ui/icons.ts';
import { openDialog, openMenu, tell, under } from '../ui/popover.ts';

/** More than this and a telephone will not keep up with one of them, let alone six. */
const HEAVY = 120_000;

const many = (n: number, one: string, more = `${one}s`): string =>
  `${n.toLocaleString('en')} ${n === 1 ? one : more}`;

/** What a thing carries once it is used as something: a walker, a fighter, scenery. */
const USES: readonly {
  readonly label: string;
  readonly icon: IconName;
  readonly hint: string;
  readonly people: boolean;
  readonly with: Readonly<Record<string, ComponentData>>;
  readonly tags?: readonly string[];
}[] = [
  {
    label: 'Scenery',
    icon: 'model',
    hint: 'Solid, and stands where it is',
    people: false,
    with: { body: { shape: 'mesh' } },
  },
  { label: 'Somebody there', icon: 'person', hint: 'Stands and breathes', people: true, with: {} },
  {
    label: 'The player',
    icon: 'person',
    hint: 'Walks, runs and jumps with the keys',
    people: true,
    with: { character: {} },
    tags: ['player'],
  },
  {
    label: 'An enemy',
    icon: 'brain',
    hint: 'Follows the player, and hurts',
    people: true,
    with: { mind: {}, health: { amount: 2, hurtBy: 'shot' } },
    tags: ['enemy', 'danger'],
  },
  {
    label: 'A fighter',
    icon: 'zap',
    hint: 'Every move there is, with no clips of its own',
    people: true,
    with: { fighter: { control: 'computer' } },
  },
];

/** From how large on a file as it was made is worth a word. */
const WORTH_SAYING = 1e6;

const TAKEN = ['body', 'character', 'mind', 'fighter', 'health'] as const;

export interface BroughtCalls {
  readonly focus: (id: string) => void;
  /** Give the model a skeleton, where it has none. */
  readonly rig: (id: string, path: string) => void;
  /** Opens a script of the game. */
  readonly open: (path: string) => void;
}

/** What a model of ours does by a script in its file, or null where it has none. */
async function behaviourIn(session: Session, path: string): Promise<Behaviour | null> {
  const file = /\.drft$/i.test(path) ? session.assets.get(path) : undefined;
  if (file === undefined) return null;
  const { readDrft } = await import('@driftengine/drft');
  try {
    return behaviourFrom(
      readDrft(await file.arrayBuffer()).data.find((one) => one.name === BEHAVIOUR)?.values,
    );
  } catch {
    /* What is wrong with a file is said by whoever shows it. */
    return null;
  }
}

/** That a file brings a script, what is in it to be read, and the button that makes it the game's. */
function behaviourRow(
  does: Behaviour,
  isIn: boolean,
  letIn: () => void,
  open: (path: string) => void,
  session: Session,
): Child {
  const names = Object.keys(does.wears);
  const paths = Object.keys(does.scripts);
  const said =
    names.length === 0
      ? paths.map((one) => one.replace('scripts/', '')).join(', ')
      : names.join(', ');
  const read = (): void =>
    void openDialog(
      'What its script says',
      paths.map((path) => [
        h('h3', null, path),
        h('pre', { class: 'brought-script' }, does.scripts[path]),
      ]),
      { wide: true },
    );
  const own = session.scripts.components.find((one) => names.includes(one.name))?.path;
  return h(
    'div',
    { class: 'brought-does' },
    h(
      'p',
      null,
      icon('script', 14),
      isIn
        ? `Its script is in the game: ${said}.`
        : `It brings a script: ${said}. It does nothing until you let it in.`,
    ),
    h(
      'div',
      { class: 'brought-uses' },
      isIn
        ? h(
            'button',
            { class: 'button is-small', on: { click: () => own !== undefined && open(own) } },
            icon('script', 13),
            'Open it',
          )
        : [
            h(
              'button',
              { class: 'button is-small is-main', on: { click: letIn } },
              icon('check', 13),
              'Let it in',
            ),
            h(
              'button',
              { class: 'button is-small', on: { click: read } },
              icon('text', 13),
              'Read it',
            ),
          ],
    ),
  );
}

export function broughtIn(
  session: Session,
  id: string,
  path: string,
  about: AboutModel,
  sized: string | null,
  calls: BroughtCalls,
): HTMLElement {
  const name = path.replace('assets/', '');
  const element = h('section', { class: 'brought', attrs: { 'aria-label': `About ${name}` } });
  let playing = '';
  const stop = session.on('change', () => {
    const file = session.entities[id]?.components?.['model']?.['file'];
    if (file !== path) close();
    else draw();
  });
  /* What it does is in its file, in words, and is asked about before any of it is the game's. */
  let does: Behaviour | null = null;
  void behaviourIn(session, path).then((found) => {
    does = found;
    if (found !== null && element.isConnected) draw();
  });
  const letIn = (): void => {
    if (does === null) return;
    try {
      session.change({
        label: `Let the script of ${name} in`,
        edits: [
          ...lettingIn(
            session.project,
            session.place as readonly string[],
            id,
            name.replace(/\.[^.]+$/, ''),
            does,
            session.scripts.components,
          ),
        ],
      });
    } catch (error) {
      if (!(error instanceof NotLetIn)) throw error;
      tell(error.message, 'bad');
    }
  };
  /** Which of its scripts are the game's already. */
  const isIn = (): boolean =>
    does !== null &&
    Object.keys(does.wears).every(
      (one) =>
        entity()?.components?.[one] !== undefined &&
        session.scripts.components.some((other) => other.name === one),
    );
  /* Whether it is the game's is known once it is compiled. */
  const heard = session.on('scripts', () => does !== null && draw());
  const close = (): void => {
    heard();
    stop?.();
    element.remove();
  };
  const entity = (): EntityData | undefined => session.entities[id];
  const set = (field: string, value: string | number | null, label: string): void =>
    void session.change(setField(session.place, id, 'model', field, value, label));

  const useAs = (use: (typeof USES)[number]): void => {
    const one = entity();
    if (one === undefined) return;
    const edits: Edit[] = [];
    for (const type of TAKEN)
      if (one.components?.[type] !== undefined)
        edits.push(...removeComponent(session.place, id, type).edits);
    for (const [type, data] of Object.entries(use.with))
      edits.push(...addComponent(session.place, id, type, data).edits);
    const tags = new Set([
      ...(one.tags ?? []).filter((tag) => !['player', 'enemy', 'danger'].includes(tag)),
      ...(use.tags ?? []),
    ]);
    edits.push({ set: [...session.place, 'entities', id, 'tags'], to: [...tags] });
    session.change({ label: `Use ${one.name} as ${use.label.toLowerCase()}`, edits });
  };

  /** Put this model on somebody who is already in the scene, in place of what they look like now. */
  const standIn = (other: string): void => {
    const [mine, theirs] = [entity(), session.entities[other]];
    if (mine === undefined || theirs === undefined) return;
    const edits: Edit[] = [];
    for (const type of ['shape', 'person', 'model', 'car'])
      if (theirs.components?.[type] !== undefined)
        edits.push({ remove: [...session.place, 'entities', other, 'components', type] });
    edits.push({
      set: [...session.place, 'entities', other, 'components', 'model'],
      to: { ...mine.components?.['model'] },
    });
    edits.push({ remove: [...session.place, 'entities', id] });
    session.change({ label: `${theirs.name} looks like ${mine.name}`, edits });
    session.select([other]);
    calls.focus(other);
  };

  const draw = (): void => {
    const one = entity();
    if (one === undefined) return;
    const model = one.components?.['model'] ?? {};
    const { human, clips, joints, triangles } = about;
    const others = Object.entries(session.entities).filter(
      ([key, each]) =>
        key !== id &&
        ['person', 'character', 'fighter', 'mind'].some(
          (type) => each.components?.[type] !== undefined,
        ),
    );
    const said: (readonly [IconName, string, string?])[] = [];
    if (!about.visible)
      said.push(['animation', 'It has no mesh: it is motions for somebody else to do.']);
    else
      said.push([
        'model',
        [
          many(triangles, 'triangle'),
          many(about.parts, 'part'),
          about.pictures > 0 ? many(about.pictures, 'picture') : '',
        ]
          .filter((part) => part !== '')
          .join(', '),
      ]);
    if (triangles > HEAVY)
      said.push([
        'warning',
        `That is a lot for one thing. A telephone is happier under ${many(HEAVY, 'triangle')}: your modelling program can make a lighter copy.`,
        'is-warning',
      ]);
    if (sized !== null) said.push(['warning', sized]);
    /* Any format works. What one weighs is what everybody who plays waits for. */
    const file = session.assets.get(path);
    const isRaw = file !== undefined && file.size > WORTH_SAYING && !/\.drft$/i.test(path);
    if (isRaw)
      said.push([
        'boxes',
        `It is ${(file.size / 1e6).toFixed(1)} MB as it was made. As a .drft it is smaller and sooner there.`,
      ]);
    if (human === true)
      said.push([
        'check',
        `Its skeleton is a person’s, ${many(joints, 'joint')}. It can do everything the people made here can, and they can do its clips.`,
        'is-good',
      ]);
    else if (human !== null)
      said.push([
        'warning',
        `It has a skeleton of ${many(joints, 'joint')} that is not read as a person’s: ${human.slice(0, 4).join(', ')} ${human.length > 4 ? `and ${human.length - 4} more ` : ''}were not found by name. It plays its own clips.`,
      ]);

    fill(
      element,
      h(
        'header',
        null,
        h('strong', null, name),
        h('button', { class: 'tool', title: 'Close', on: { click: close } }, icon('close', 14)),
      ),
      said.map(([face, text, tone]) => h('p', { class: tone ?? '' }, icon(face, 14), text)),
      does === null ? null : behaviourRow(does, isIn(), letIn, calls.open, session),
      about.visible
        ? h(
            'label',
            { class: 'brought-size' },
            'Height',
            numberField(
              Number(model['height'] ?? 0) || Number(about.tall.toPrecision(3)),
              { label: 'Height', min: 0.01, max: 1000, step: 0.05, unit: 'm' },
              (value) => set('height', value, `Size ${one.name}`),
            ),
          )
        : null,
      clips.length === 0
        ? null
        : h(
            'div',
            { class: 'brought-clips' },
            h('span', { class: 'empty' }, clips.length === 1 ? 'Its clip' : 'Its clips'),
            clips.slice(0, 24).map((clip) =>
              h(
                'button',
                {
                  class: `chip${playing === clip ? ' is-on' : ''}`,
                  title: 'Play it here',
                  on: {
                    click: () => {
                      playing = playing === clip ? '' : clip;
                      set(
                        'animation',
                        playing,
                        playing === '' ? 'Let it move by itself' : `Play ${clip}`,
                      );
                    },
                  },
                },
                icon(playing === clip ? 'pause' : 'play', 11),
                clip.replace(/^.*\|/, ''),
              ),
            ),
            clips.length > 24
              ? h('span', { class: 'empty' }, `and ${clips.length - 24} more`)
              : null,
          ),
      !about.visible
        ? null
        : h(
            'div',
            { class: 'brought-uses' },
            human === null
              ? h(
                  'button',
                  {
                    class: 'button is-small',
                    title: 'A person’s skeleton laid in it, to move to its joints and bind',
                    on: { click: () => (element.remove(), calls.rig(id, path)) },
                  },
                  icon('body', 13),
                  'Give it a skeleton…',
                )
              : null,
            isRaw
              ? h(
                  'button',
                  {
                    class: 'button is-small',
                    title:
                      'The same model in the engine’s own file. One step back has the other again',
                    on: { click: () => (close(), void makeDrft(session, path)) },
                  },
                  icon('boxes', 13),
                  'Make it a .drft',
                )
              : null,
            USES.filter((use) => !use.people || human === true).map((use) =>
              h(
                'button',
                { class: 'button is-small', title: use.hint, on: { click: () => useAs(use) } },
                icon(use.icon, 13),
                use.label,
              ),
            ),
            human === true && others.length > 0
              ? h(
                  'button',
                  {
                    class: 'button is-small',
                    title: 'Somebody in the scene looks like this from now on',
                    on: {
                      click: (event) =>
                        openMenu(
                          under(event.currentTarget as HTMLElement),
                          others.map(([key, each]) => ({
                            label: each.name,
                            act: () => standIn(key),
                          })),
                        ),
                    },
                  },
                  'In place of…',
                  icon('down', 12),
                )
              : null,
          ),
      !about.visible && others.length > 0
        ? h(
            'div',
            { class: 'brought-uses' },
            others.slice(0, 8).map(([key, each]) =>
              h(
                'button',
                {
                  class: 'button is-small',
                  title:
                    'Their own clips come first, then these, and then the motions everybody has',
                  on: {
                    click: () => {
                      const type =
                        each.components?.['person'] !== undefined
                          ? 'person'
                          : each.components?.['model'] !== undefined
                            ? 'model'
                            : null;
                      if (type === null) return;
                      session.change({
                        label: `${each.name} learns ${name}`,
                        edits: [
                          ...setField(session.place, key, type, 'clips', path, '').edits,
                          { remove: [...session.place, 'entities', id] },
                        ],
                      });
                      session.select([key]);
                      close();
                    },
                  },
                },
                icon('person', 13),
                `Give them to ${each.name}`,
              ),
            ),
          )
        : null,
    );
  };
  draw();
  return element;
}
