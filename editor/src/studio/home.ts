/** Where the studio opens: what somebody is making, and ways to begin. */
import { fromFiles } from '@driftengine/game';
import type { ProjectData } from '@driftengine/game';
import type { Command } from './commands.ts';
import type { Library, StoredProject } from './store/library.ts';
import { FolderLink, canOpenFolders, pickFolder } from './store/folder.ts';
import { readZip } from './store/zip.ts';
import { Hero } from './stage/hero.ts';
import { TEMPLATES } from './templates/index.ts';
import { fill, h } from './ui/dom.ts';
import type { Child } from './ui/dom.ts';
import { icon } from './ui/icons.ts';
import { askName, confirmFirst, openMenu, tell } from './ui/popover.ts';
import { mark, switchTheme } from './workbench.ts';

export interface HomeCalls {
  readonly open: (project: StoredProject, folder?: FileSystemDirectoryHandle) => void;
  /** Begin a game from a sentence. Absent where no agent can be reached. */
  readonly describe: (words: string) => void;
  /** What else belongs on this page: who is signed in, what is on the hub. */
  readonly bar: Child;
  /** Projects kept somewhere else. */
  readonly shelf: Child;
  readonly ideas: (choose: (words: string) => void) => void;
  /** A sentence that came along from another page. */
  readonly said?: string;
}

/** A project out of an archive somebody made here or anywhere else. */
export async function projectFromZip(
  file: Blob,
): Promise<{ project: ProjectData; assets: Map<string, Blob>; problems: string[] }> {
  const files = await readZip(file);
  const texts = new Map<string, string>();
  const decoder = new TextDecoder();
  const assets = new Map<string, Blob>();
  for (const [path, bytes] of files) {
    if (path.startsWith('assets/') && path !== 'assets/credits.json')
      assets.set(path, new Blob([bytes]));
    else if (/\.(json|drs)$/.test(path)) texts.set(path, decoder.decode(bytes));
  }
  if (!texts.has('game.json'))
    throw new Error('There is no game.json in this ZIP, so it is not a project of the studio.');
  const { project, problems } = fromFiles(
    [...texts.keys(), ...assets.keys()],
    (path) => texts.get(path),
    (path) => files.get(path)?.length ?? 0,
  );
  return { project, assets, problems: problems.map((one) => `${one.path} ${one.message}`) };
}

const ago = (then: number): string => {
  const minutes = Math.round((Date.now() - then) / 60_000);
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} h ago`;
  const days = Math.round(hours / 24);
  return days < 30
    ? `${days} ${days === 1 ? 'day' : 'days'} ago`
    : new Date(then).toLocaleDateString();
};

export class Home {
  readonly element: HTMLElement;
  private readonly shelf = h('div', { class: 'shelf' });
  private readonly urls: string[] = [];
  private readonly hero: Hero;

  constructor(
    private readonly library: Library,
    private readonly calls: HomeCalls,
  ) {
    this.hero = new Hero({
      bar: h(
        'header',
        { class: 'home-bar' },
        h(
          'a',
          { class: 'home-mark', attrs: { href: './' } },
          mark(24),
          h('b', null, 'DriftEngine Studio'),
        ),
        h(
          'div',
          null,
          h(
            'button',
            { class: 'tool', title: 'Light or dark', on: { click: switchTheme } },
            icon('sun'),
          ),
          this.calls.bar,
        ),
      ),
      describe: this.calls.describe,
      ideas: this.calls.ideas,
      said: this.calls.said,
      open: (id) => {
        const one = TEMPLATES.find((each) => each.id === id);
        if (one !== undefined) void this.begin(one.make());
      },
    });
    this.element = h(
      'div',
      { class: 'home' },
      this.hero.element,
      h(
        'main',
        null,
        this.shelf,
        this.calls.shelf,
        h(
          'section',
          { attrs: { 'aria-labelledby': 'start-from' } },
          h(
            'div',
            { class: 'section-head' },
            h('h2', { id: 'start-from' }, 'Start from a game that works'),
            h('div', null, this.openButtons()),
          ),
          h(
            'div',
            { class: 'templates' },
            TEMPLATES.map((one) =>
              h(
                'button',
                {
                  class: 'template',
                  data: { template: one.id },
                  on: { click: () => void this.begin(one.make()) },
                },
                h(
                  'span',
                  { class: 'template-picture' },
                  one.id === 'empty'
                    ? icon('add', 30)
                    : h('img', {
                        attrs: {
                          src: `./templates/${one.id}.webp`,
                          alt: '',
                          loading: 'lazy',
                          width: 480,
                          height: 270,
                        },
                      }),
                ),
                h('b', null, one.name),
                h('small', null, one.genre),
                h('span', null, one.about),
              ),
            ),
          ),
        ),
      ),
    );
    void this.draw();
  }

  private openButtons(): Child {
    const zip = h('input', { attrs: { type: 'file', accept: '.zip' }, hidden: true });
    zip.addEventListener('change', () => {
      const file = zip.files?.[0];
      zip.value = '';
      if (file !== undefined) void this.openZip(file);
    });
    return [
      zip,
      h(
        'button',
        { class: 'button is-small', on: { click: () => zip.click() } },
        icon('upload', 14),
        'Open a ZIP',
      ),
      canOpenFolders()
        ? h(
            'button',
            { class: 'button is-small', on: { click: () => void this.openFolder() } },
            icon('folderOpen', 14),
            'Open a folder',
          )
        : null,
    ];
  }

  async openZip(file: Blob): Promise<void> {
    try {
      const { project, assets, problems } = await projectFromZip(file);
      if (problems.length > 0) tell(problems.slice(0, 3).join('. '), 'bad');
      this.calls.open(await this.library.create(project, assets));
    } catch (error) {
      tell(error instanceof Error ? error.message : String(error), 'bad');
    }
  }

  private async openFolder(): Promise<void> {
    const folder = await pickFolder();
    if (folder === null) return;
    const link = new FolderLink(folder);
    if (!(await link.hasGame())) {
      tell(
        'There is no game.json in that folder. Start a project here, and choose Work in a folder from its menu.',
        'bad',
      );
      return;
    }
    const read = await link.read();
    const known = (await this.library.list()).find(
      (one) => one.folder?.name === folder.name && one.data.game.id === read.project.game.id,
    );
    const stored = known ?? (await this.library.create(read.project, read.assets));
    this.calls.open(stored, folder);
  }

  async begin(project: ProjectData): Promise<void> {
    this.calls.open(await this.library.create(project));
  }

  private async draw(): Promise<void> {
    const projects = await this.library.list();
    for (const url of this.urls.splice(0)) URL.revokeObjectURL(url);
    if (projects.length === 0) return fill(this.shelf);
    const picture = (one: StoredProject): Node => {
      if (one.cover === null) return icon('game', 30);
      const url = URL.createObjectURL(one.cover);
      this.urls.push(url);
      return h('img', { attrs: { src: url, alt: '' } });
    };
    const menu = (one: StoredProject, x: number, y: number): void =>
      void openMenu({ x, y }, [
        { label: 'Open', icon: 'folderOpen', act: () => this.calls.open(one) },
        {
          label: 'Rename…',
          icon: 'text',
          act: () =>
            void askName('Rename the project', 'Name', one.name, 'Rename').then(async (name) => {
              if (name === null) return;
              await this.library.save({
                ...one,
                name,
                data: { ...one.data, game: { ...one.data.game, name } },
              });
              await this.draw();
            }),
        },
        {
          label: 'Duplicate',
          icon: 'copy',
          act: () => void this.library.duplicate(one.id, `${one.name} 2`).then(() => this.draw()),
        },
        'line',
        {
          label: 'Delete…',
          icon: 'delete',
          danger: true,
          act: () =>
            void confirmFirst(
              `Delete ${one.name}?`,
              'It is only in this browser, so this cannot be taken back. Download it first if you may want it again.',
              'Delete',
            ).then(async (yes) => {
              if (!yes) return;
              await this.library.remove(one.id);
              await this.draw();
            }),
        },
      ]);
    fill(
      this.shelf,
      h('h2', null, 'Your projects'),
      h(
        'div',
        { class: 'projects' },
        projects.map((one) =>
          h(
            'div',
            { class: 'project' },
            h(
              'button',
              {
                class: 'project-open',
                on: {
                  click: () => this.calls.open(one),
                  contextmenu: (event) => (
                    event.preventDefault(),
                    menu(one, event.clientX, event.clientY)
                  ),
                },
              },
              h('span', { class: 'template-picture' }, picture(one)),
              h('b', null, one.name),
              h(
                'small',
                null,
                one.folder === null || one.folder === undefined
                  ? ago(one.updated)
                  : `${ago(one.updated)}, in ${one.folder.name}`,
              ),
            ),
            h(
              'button',
              {
                class: 'tool project-more',
                title: 'More',
                on: { click: (event) => menu(one, event.clientX, event.clientY) },
              },
              icon('more', 15),
            ),
          ),
        ),
      ),
    );
  }

  commands(): Command[] {
    return [];
  }

  dispose(): void {
    this.hero.dispose();
    for (const url of this.urls) URL.revokeObjectURL(url);
  }
}
