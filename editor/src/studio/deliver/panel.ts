/** Getting a finished game to the people who will play it: a web build, a project, applications and stores. */
import type { Session } from '../session.ts';
import { writeZip } from '../store/zip.ts';
import { fill, h } from '../ui/dom.ts';
import type { Child } from '../ui/dom.ts';
import { icon } from '../ui/icons.ts';
import type { IconName } from '../ui/icons.ts';
import { openDialog, tell } from '../ui/popover.ts';
import { saveFile } from '../panels/fileMenus.ts';
import { sizeSaid } from '../panels/files.ts';
import { iconOf, keyArt, picture } from './art.ts';
import { buildProject } from './project.ts';
import { STORES } from './stores.ts';
import type { Store, StoreText } from './stores.ts';
import { buildWeb } from './web.ts';
import type { Files, Shot } from './web.ts';

export interface DeliverCalls {
  readonly shot: Shot;
  readonly engine: string;
  readonly problems: () => void;
  /** Put it on the hub. Absent where there is none. */
  readonly publish?: (() => void) | undefined;
  /** Something was handed over, by the part of this window it is in: `web`, `project`, a store. */
  readonly made?: (part: string) => void;
}

const link = (href: string, label: string): HTMLElement =>
  h('a', { attrs: { href, target: '_blank', rel: 'noopener' } }, label, icon('external', 12));

export function openDeliver(session: Session, calls: DeliverCalls): void {
  const nav = h('nav', { class: 'settings-nav' });
  const body = h('div', { class: 'settings-body deliver' });
  let part = 'web';
  const { game } = session.project;
  const stem = `${game.id}-${game.version}`;

  /** A press that takes a while, says what it is doing, and ends with a file. */
  const making = (
    label: string,
    face: IconName,
    main: boolean,
    make: (
      say: (words: string) => void,
    ) => Promise<{ readonly blob: Blob; readonly name: string; readonly done: string }>,
  ): HTMLElement => {
    const said = h('span', { class: 'empty', role: 'status' });
    const button = h('button', { class: `button${main ? ' is-main' : ''}` }, icon(face, 15), label);
    button.addEventListener('click', () => {
      button.disabled = true;
      said.classList.remove('is-bad');
      make((words) => (said.textContent = `${words}…`))
        .then(({ blob, name, done }) => {
          saveFile(blob, name);
          calls.made?.(part);
          said.textContent = done;
        })
        .catch((error: unknown) => {
          said.classList.add('is-bad');
          said.textContent = error instanceof Error ? error.message : String(error);
        })
        .finally(() => (button.disabled = false));
    });
    return h('div', { class: 'making' }, button, said);
  };

  const web = (say: (words: string) => void): Promise<Files> => buildWeb(session, calls.shot, say);
  const webButton = (main: boolean): HTMLElement =>
    making('Download the web build', 'download', main, async (say) => {
      const files = await web(say);
      say('Making the ZIP');
      const blob = await writeZip(files);
      return {
        blob,
        name: `${stem}-web.zip`,
        done: `${files.size} files, ${sizeSaid(blob.size)}.`,
      };
    });
  const projectButton = (main: boolean): HTMLElement =>
    making('Download the project', 'download', main, async (say) => {
      say('Gathering the files');
      const files = await buildProject(session, calls.shot, { engine: calls.engine });
      const blob = await writeZip(files);
      return {
        blob,
        name: `${game.id}-project.zip`,
        done: `${files.size} files, ${sizeSaid(blob.size)}.`,
      };
    });

  const steps = (list: readonly Child[]): HTMLElement =>
    h(
      'ol',
      { class: 'steps' },
      list.map((one) => h('li', null, one)),
    );

  const webPart = (): Child => [
    h(
      'p',
      { class: 'lead' },
      'One folder that runs in any browser, on any host. It is yours: there is no account in it, and nothing of it reaches us.',
    ),
    webButton(true),
    h('h3', null, 'Put it online'),
    steps([
      [
        'Upload the folder to any web host: ',
        link('https://pages.cloudflare.com', 'Cloudflare Pages'),
        ', ',
        link('https://pages.github.com', 'GitHub Pages'),
        ', ',
        link('https://app.netlify.com/drop', 'Netlify Drop'),
        ', or your own.',
      ],
      [
        'Or upload the ZIP as it is to ',
        link('https://itch.io/game/new', 'itch.io'),
        ' and choose “played in the browser”.',
      ],
      'Opened from a real address it can be installed on a computer or a phone, and then it plays with no network.',
    ]),
  ];

  const projectPart = (): Child => [
    h(
      'p',
      { class: 'lead' },
      'The same files with a way to run, change and build them anywhere: Vite, a check, the packager, and instructions any coding agent reads.',
    ),
    projectButton(true),
    h('h3', null, 'Work on it in your own editor'),
    steps([
      [
        'Unpack it, and run ',
        h('code', null, 'npm install'),
        ' and ',
        h('code', null, 'npm run dev'),
        '.',
      ],
      [
        'Edit the JSON and the scripts in VS Code, or ask an agent in the terminal: ',
        h('code', null, 'AGENTS.md'),
        ' tells it the whole format, and ',
        h('code', null, '.mcp.json'),
        ' gives it tools that run the game and look at it.',
      ],
      'The folder opens here again, from the first page or with Work in a folder.',
    ]),
  ];

  const appsPart = (): Child => [
    h(
      'p',
      { class: 'lead' },
      'Windows, macOS, Linux and Android applications are built from the project, each on a system of its own kind.',
    ),
    projectButton(true),
    h('h3', null, 'With no other computer'),
    steps([
      'Unpack the project and put it in a repository on GitHub.',
      [
        'Open its ',
        h('b', null, 'Actions'),
        ' tab and run ',
        h('b', null, 'Build the game'),
        '. It takes about ten minutes.',
      ],
      'The four builds are at the bottom of that run, to download.',
    ]),
    h('h3', null, 'On this computer'),
    steps([
      [
        h('code', null, 'npm install'),
        ', then ',
        h('code', null, 'npx drift-package doctor'),
        ' says what this one can build and what is missing.',
      ],
      [
        h('code', null, 'npx drift-package bootstrap'),
        ' fetches what is missing, with no password.',
      ],
      [
        h('code', null, 'npm run package'),
        ' leaves the application in ',
        h('code', null, 'out'),
        '.',
      ],
    ]),
    h(
      'p',
      { class: 'empty' },
      'An application that nobody signed shows a warning the first time it is opened on Windows and macOS. A store signs it, or a certificate of your own does.',
    ),
  ];

  const textsOf = (store: Store): Readonly<Record<string, string>> =>
    session.stored.texts?.[store.id] ?? {};
  const usual = (field: StoreText): string =>
    (field.name === 'title' ? game.name : game.description).slice(0, field.most);

  const storePart = (store: Store): Child => {
    const held = { ...textsOf(store) };
    const keep = (): void => {
      session.stored.texts = { ...session.stored.texts, [store.id]: held };
      void session.save();
    };
    const shots = session.stored.shots ?? [];
    const texts = store.texts.map((field) => {
      const count = h('small', null);
      const input =
        field.most > 200
          ? h('textarea', {
              class: 'field',
              attrs: { rows: field.most > 1000 ? 6 : 3, maxlength: field.most },
            })
          : h('input', { class: 'field', attrs: { maxlength: field.most } });
      input.value = held[field.name] ?? usual(field);
      const show = (): void => void (count.textContent = `${input.value.length} of ${field.most}`);
      input.addEventListener('input', () => ((held[field.name] = input.value), show()));
      input.addEventListener('change', keep);
      show();
      return h(
        'label',
        { class: 'stack' },
        h(
          'span',
          { class: 'stack-head' },
          field.label,
          count,
          h(
            'button',
            {
              class: 'tool',
              title: 'Copy',
              on: {
                click: (event) => (
                  event.preventDefault(),
                  void navigator.clipboard
                    .writeText(input.value)
                    .then(() => tell('Copied.', 'good'))
                ),
              },
            },
            icon('copy', 13),
          ),
        ),
        input,
      );
    });
    const kit = making('Download the pictures and the words', 'download', true, async (say) => {
      const files: Files = new Map();
      const art = await keyArt(session, calls.shot);
      for (const image of store.images) {
        say(`Drawing the ${image.name}`);
        const ending = image.type === 'image/jpeg' ? 'jpg' : 'png';
        const name = `${image.name.replaceAll(' ', '-')}-${image.width}x${image.height}`;
        if (image.what === 'shots') {
          let n = 0;
          for (const shot of shots)
            files.set(
              `${name}-${(n += 1)}.png`,
              await picture(await createImageBitmap(shot), image.width, image.height),
            );
        } else if (image.what === 'icon') {
          const square = await iconOf(session, image.width, art, image.type);
          files.set(`${name}.${ending}`, square);
        } else
          files.set(
            `${name}.${ending}`,
            await picture(art, image.width, image.height, {
              title: image.what === 'art' ? undefined : game.name,
              bare: image.what === 'logo',
              type: image.type,
            }),
          );
      }
      for (const field of store.texts)
        files.set(
          `${field.label.toLowerCase().replaceAll(' ', '-')}.txt`,
          held[field.name] ?? usual(field),
        );
      const blob = await writeZip(files);
      return {
        blob,
        name: `${game.id}-${store.id}.zip`,
        done: `${files.size} files.${shots.length === 0 ? ' No screenshots: take some while you play, with the camera beside Stop.' : ''}`,
      };
    });
    const urls = shots.map((shot) => URL.createObjectURL(shot));
    return [
      h('p', { class: 'lead' }, `${store.cost}. `, link(store.help, 'What they ask for')),
      h(
        'div',
        { class: 'shots' },
        urls.map((src, i) =>
          h(
            'figure',
            null,
            h('img', {
              attrs: { src, alt: `Screenshot ${i + 1}` },
              on: { load: () => URL.revokeObjectURL(src) },
            }),
            h(
              'button',
              {
                class: 'tool',
                title: 'Remove this one',
                on: {
                  click: () => (
                    (session.stored.shots = shots.filter((_, k) => k !== i)),
                    void session.save(),
                    draw()
                  ),
                },
              },
              icon('close', 13),
            ),
          ),
        ),
        shots.length < 5
          ? h(
              'p',
              { class: 'empty' },
              `${shots.length === 0 ? 'No screenshots yet' : `${shots.length} of at least 5`}. Press Play, and the camera beside Stop takes one.`,
            )
          : null,
      ),
      ...texts,
      h(
        'p',
        { class: 'empty' },
        'The covers are drawn from the view you have of the scene now, with the name over it. Choose a Cover and an Icon under Game settings to use your own.',
      ),
      kit,
      h('h3', null, `What to do at ${store.name}`),
      steps([
        [link(store.link, 'Open its page for developers'), '.'],
        ...(store.takes === 'web'
          ? []
          : [
              [
                'Make the ',
                h(
                  'button',
                  { class: 'link', on: { click: () => ((part = 'apps'), draw()) } },
                  'applications',
                ),
                ' first.',
              ] as const,
            ]),
        ...store.steps,
      ]),
      store.takes === 'web' ? webButton(false) : null,
    ];
  };

  const PARTS: readonly (readonly [string, string, IconName, () => Child])[] = [
    ['web', 'Web', 'globe', webPart],
    ['project', 'Project', 'code', projectPart],
    ['apps', 'Windows, Mac, Linux, Android', 'monitor', appsPart],
    ...STORES.map((store) => [store.id, store.name, 'shop', () => storePart(store)] as const),
  ];

  const draw = (): void => {
    const errors = session.problems.filter((one) => one.severity === 'error').length;
    fill(
      nav,
      calls.publish === undefined
        ? null
        : h(
            'button',
            {
              class: 'button is-main nav-publish',
              on: { click: () => (open.close(), calls.publish?.()) },
            },
            icon('share', 15),
            'Publish',
          ),
      PARTS.map(([id, label, face]) =>
        h(
          'button',
          {
            class: 'nav-item',
            attrs: { 'aria-current': id === part ? 'page' : undefined },
            on: { click: () => ((part = id), draw()) },
          },
          icon(face, 15),
          label,
        ),
      ),
    );
    fill(
      body,
      errors === 0
        ? null
        : h(
            'p',
            { class: 'empty is-bad' },
            `${errors === 1 ? 'One problem' : `${errors} problems`} in the project. `,
            h(
              'button',
              { class: 'link', on: { click: () => (open.close(), calls.problems()) } },
              'See them',
            ),
          ),
      PARTS.find(([id]) => id === part)?.[3](),
    );
    body.scrollTop = 0;
  };
  const open = openDialog(`Deliver ${game.name}`, h('div', { class: 'settings' }, nav, body), {
    wide: true,
  });
  draw();
}
