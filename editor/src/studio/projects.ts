/** The projects there are, and every way to open or begin one: the first page has them, and so has a window over any project. */
import { fromFiles } from '@driftengine/game';
import type { ProjectData } from '@driftengine/game';
import { forgetProgram, knownPrograms, rememberProgram } from './custom/bench.ts';
import type { KnownProgram } from './custom/bench.ts';
import { programIn } from './custom/files.ts';
import type { Library, StoredProject } from './store/library.ts';
import { FolderLink, canOpenFolders, handleAccess, mayUse, pickFolder } from './store/folder.ts';
import { readZip } from './store/zip.ts';
import { createProject } from '@driftengine/game';
import { wantModel } from './modelling/wanted.ts';
import { EMPTIES } from './templates/empties.ts';
import { TEMPLATES } from './templates/index.ts';
import type { Template } from './templates/index.ts';
import { giveMenu } from './ui/context.ts';
import { fill, h } from './ui/dom.ts';
import type { Child } from './ui/dom.ts';
import { icon } from './ui/icons.ts';
import { askName, confirmFirst, openDialog, openMenu, tell, under } from './ui/popover.ts';
import type { MenuEntry, MenuItem } from './ui/popover.ts';

/** What is done with a project once it is chosen. */
export interface ProjectCalls {
  readonly open: (project: StoredProject, folder?: FileSystemDirectoryHandle) => void;
  /** Open a folder that is a program of its own, with the packages it asks for. */
  readonly program: (known: KnownProgram, packages: readonly string[]) => void;
  /** A game was begun from a starter, by its id. */
  readonly begun?: (id: string) => void;
  /** The one that is open already, where one is. */
  readonly current?: string;
}

/** A project out of an archive somebody made here or anywhere else. */
export async function projectFromZip(
  file: Blob,
): Promise<{ project: ProjectData; assets: Map<string, Blob>; problems: string[] }> {
  const files = await readZip(file);
  const texts = new Map<string, string>();
  const assets = new Map<string, Blob>();
  for (const [path, held] of files) {
    if (path.startsWith('assets/') && path !== 'assets/credits.json') assets.set(path, held);
    else if (/\.(json|drs)$/.test(path) || /^(code|shaders)\//.test(path))
      texts.set(path, await held.text());
  }
  if (!texts.has('game.json'))
    throw new Error('There is no game.json in this ZIP, so it is not a project of the studio.');
  const { project, problems } = fromFiles(
    [...texts.keys(), ...assets.keys()],
    (path) => texts.get(path),
    (path) => files.get(path)?.size ?? 0,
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

export class Projects {
  /** Those in this browser, and the folders that were opened. */
  readonly element = h('div', { class: 'shelf' });
  private readonly urls: string[] = [];

  constructor(
    private readonly library: Library,
    private readonly calls: ProjectCalls,
  ) {
    void this.draw();
  }

  readonly zip = h('input', { attrs: { type: 'file', accept: '.zip' }, hidden: true });

  buttons(): Child {
    const { zip } = this;
    zip.addEventListener('change', () => {
      const file = zip.files?.[0];
      zip.value = '';
      if (file !== undefined) void this.openZip(file);
    });
    return [
      zip,
      h(
        'button',
        {
          class: 'button is-small',
          attrs: { 'aria-haspopup': 'menu' },
          on: { click: (event) => openMenu(under(event.currentTarget as Element), this.empties()) },
        },
        icon('add', 14),
        'Empty project',
      ),
      h(
        'button',
        {
          class: 'button is-small',
          title: 'Shapes, cuts and surfaces, or a model you bring, changed and kept as .drft',
          on: { click: () => (wantModel(), void this.begin(createProject('Models'))) },
        },
        icon('model', 14),
        'A model',
      ),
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

  async openFolder(): Promise<void> {
    const folder = await pickFolder();
    if (folder === null) return;
    const link = new FolderLink(handleAccess(folder));
    if (!(await link.hasGame())) {
      const program = await programIn(folder);
      if (program !== null) return this.openProgram(folder, program.packages);
      tell(
        'There is no game.json in that folder, and no package.json that asks for DriftEngine. Start a project here, and choose Work in a folder from its menu.',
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

  /** A folder that is a program of its own, opened where it is. The same folder is the same one the next time. */
  private async openProgram(
    folder: FileSystemDirectoryHandle,
    packages: readonly string[],
  ): Promise<void> {
    let known: KnownProgram | undefined;
    for (const one of await knownPrograms(this.library))
      if (await one.folder.isSameEntry(folder)) known = one;
    const now: KnownProgram = {
      ...(known ?? { id: crypto.randomUUID(), name: folder.name }),
      folder,
      opened: Date.now(),
    };
    await rememberProgram(this.library, now);
    this.calls.program(now, packages);
  }

  private async openKnown(one: KnownProgram): Promise<void> {
    if (!(await mayUse(one.folder, true))) return;
    const program = await programIn(one.folder);
    if (program === null) {
      tell(`There is no project of DriftEngine in ${one.folder.name} any more.`, 'bad');
      return;
    }
    await this.openProgram(one.folder, program.packages);
  }

  private programs(all: readonly KnownProgram[]): Child {
    if (all.length === 0) return null;
    const menu = (one: KnownProgram): MenuEntry[] => [
      { label: 'Open', icon: 'folderOpen', act: () => void this.openKnown(one) },
      {
        label: 'Take it off this list',
        icon: 'close',
        hint: 'The folder stays as it is',
        act: () => void forgetProgram(this.library, one.id).then(() => this.draw()),
      },
    ];
    return [
      h('h2', null, 'Folders on this computer'),
      h(
        'div',
        { class: 'programs' },
        all.map((one) =>
          giveMenu(
            h(
              'button',
              { class: 'program', on: { click: () => void this.openKnown(one) } },
              icon('folder', 18),
              h('b', null, one.name),
              h('small', null, ago(one.opened)),
            ),
            () => menu(one),
          ),
        ),
      ),
    ];
  }

  /** Begin with one of the ways to begin empty, by its name, or offer all of them where it names none. */
  offerEmpty(which: string, from: Element | null): void {
    const one = EMPTIES.find((each) => each.id === which);
    if (one !== undefined) {
      this.calls.begun?.(`empty-${one.id}`);
      void this.begin(one.make());
      return;
    }
    if (from !== null) openMenu(under(from), this.empties());
  }

  empties(): MenuItem[] {
    return EMPTIES.map((one) => ({
      label: one.name,
      hint: one.about,
      icon: one.icon,
      act: () => {
        this.calls.begun?.(`empty-${one.id}`);
        void this.begin(one.make());
      },
    }));
  }

  start(one: Template): Promise<void> {
    this.calls.begun?.(one.id);
    return this.begin(one.make());
  }

  async begin(project: ProjectData): Promise<void> {
    this.calls.open(await this.library.create(project, new Map(), true));
  }

  async draw(): Promise<void> {
    const [projects, programs] = await Promise.all([
      this.library.list(),
      knownPrograms(this.library),
    ]);
    for (const url of this.urls.splice(0)) URL.revokeObjectURL(url);
    if (projects.length === 0) return fill(this.element, this.programs(programs));
    const picture = (one: StoredProject): Node => {
      if (one.cover === null) return icon('game', 30);
      const url = URL.createObjectURL(one.cover);
      this.urls.push(url);
      return h('img', { attrs: { src: url, alt: '' } });
    };
    const menu = (one: StoredProject): MenuEntry[] => [
      { label: 'Open', icon: 'folderOpen', act: () => this.calls.open(one) },
      {
        label: 'Rename…',
        icon: 'text',
        disabled: one.id === this.calls.current,
        hint: one.id === this.calls.current ? 'It is open: press its name at the top' : undefined,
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
        disabled: one.id === this.calls.current,
        hint: one.id === this.calls.current ? 'It is open. Open another one first' : undefined,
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
    ];
    fill(
      this.element,
      h('h2', null, 'Your projects'),
      h(
        'div',
        { class: 'projects' },
        projects.map((one) =>
          giveMenu(
            h(
              'div',
              { class: `project${one.id === this.calls.current ? ' is-open' : ''}` },
              h(
                'button',
                {
                  class: 'project-open',
                  on: { click: () => this.calls.open(one) },
                },
                h('span', { class: 'template-picture' }, picture(one)),
                h('b', null, one.name),
                h(
                  'small',
                  null,
                  one.id === this.calls.current
                    ? 'Open now'
                    : one.folder === null || one.folder === undefined
                      ? ago(one.updated)
                      : `${ago(one.updated)}, in ${one.folder.name}`,
                ),
              ),
              h(
                'button',
                {
                  class: 'tool project-more',
                  title: 'More',
                  on: {
                    click: (event) => openMenu(under(event.currentTarget as Element), menu(one)),
                  },
                },
                icon('more', 15),
              ),
            ),
            () => menu(one),
          ),
        ),
      ),
      this.programs(programs),
    );
  }

  /** The games that work, to begin from one of them. */
  starters(): HTMLElement {
    return h(
      'div',
      { class: 'templates' },
      /* The empty one is no game that works: it has a button of its own, at the top and here. */
      TEMPLATES.filter((one) => one.id !== 'empty').map((one) =>
        h(
          'button',
          {
            class: 'template',
            data: { template: one.id },
            on: { click: () => void this.start(one) },
          },
          h(
            'span',
            { class: 'template-picture' },
            h('img', {
              attrs: {
                src: `./templates/${one.id}.webp`,
                alt: '',
                loading: 'lazy',
                width: 480,
                height: 270,
              },
            }),
            h(
              'span',
              { class: 'marks-over' },
              one.online === undefined
                ? null
                : h('i', { class: 'mark-over' }, icon('people', 13), 'Online'),
              h('i', { class: 'mark-over' }, icon('sparkles', 13), 'Made by AI'),
            ),
          ),
          h('b', null, one.name),
          h('small', null, one.genre),
          h('span', null, one.about),
        ),
      ),
    );
  }

  dispose(): void {
    for (const url of this.urls) URL.revokeObjectURL(url);
  }
}

/**
 * Every project in a window over the one that is open, which stays as it is until another is chosen. `shelf` is what is kept
 * somewhere else.
 */
export function openProjects(library: Library, calls: ProjectCalls, shelf: Child): void {
  const leave =
    <A extends unknown[]>(act: (...given: A) => void) =>
    (...given: A): void => {
      open.close();
      act(...given);
    };
  const projects = new Projects(library, {
    ...calls,
    open: leave(calls.open),
    program: leave(calls.program),
  });
  const find = h('input', {
    class: 'find',
    attrs: {
      type: 'search',
      placeholder: 'Find a project or a game to start from',
      'aria-label': 'Find a project',
    },
    on: { input: () => sift() },
  });
  const starters = h(
    'section',
    { class: 'shelf' },
    h('h2', null, 'Start from a game that works'),
    projects.starters(),
  );
  const none = h('p', { class: 'empty', hidden: true });
  const all = h('div', { class: 'all-projects' }, projects.element, shelf, starters);
  /** What is called like what was written stays, and whatever has nothing left goes with its heading. */
  const sift = (): void => {
    const asked = find.value.trim().toLowerCase();
    let left = 0;
    for (const group of all.querySelectorAll<HTMLElement>('.projects, .programs, .templates')) {
      let here = 0;
      for (const one of group.children as HTMLCollectionOf<HTMLElement>) {
        one.hidden = !(one.textContent ?? '').toLowerCase().includes(asked);
        if (!one.hidden) here += 1;
      }
      left += here;
      group.hidden = here === 0;
      const head = group.previousElementSibling;
      if (head instanceof HTMLElement) head.hidden = here === 0;
    }
    none.hidden = left > 0;
    none.textContent = `Nothing is called “${find.value.trim()}”.`;
  };
  /* Some of them arrive later than the window, from another computer. */
  const arriving = new MutationObserver(sift);
  arriving.observe(all, { childList: true, subtree: true });
  find.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter') return;
    event.preventDefault();
    const first = [...all.querySelectorAll<HTMLElement>('.project-open, .program, .template')].find(
      (one) => one.offsetParent !== null,
    );
    first?.click();
  });
  const open = openDialog(
    'Projects',
    [h('div', { class: 'projects-head' }, find, h('div', null, projects.buttons())), none, all],
    {
      wide: true,
      closed: () => {
        arriving.disconnect();
        projects.dispose();
      },
    },
  );
  open.element.classList.add('is-projects');
  find.focus();
}
