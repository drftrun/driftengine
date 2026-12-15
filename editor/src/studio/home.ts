/** Where the studio opens: what somebody is making, and ways to begin. */
import { entryOf } from './commands.ts';
import type { Command } from './commands.ts';
import { Projects } from './projects.ts';
import type { ProjectCalls } from './projects.ts';
import type { Library } from './store/library.ts';
import { canOpenFolders } from './store/folder.ts';
import { Hero } from './stage/hero.ts';
import { TEMPLATES } from './templates/index.ts';
import { h } from './ui/dom.ts';
import type { Child } from './ui/dom.ts';
import { icon, mark } from './ui/icons.ts';
import { openMenu, under } from './ui/popover.ts';
import type { MenuEntry } from './ui/popover.ts';
import { switchTheme } from './workbench.ts';

export interface HomeCalls extends ProjectCalls {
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

export class Home {
  readonly element: HTMLElement;
  private readonly projects: Projects;
  private readonly hero: Hero;

  constructor(
    library: Library,
    private readonly calls: HomeCalls,
  ) {
    this.projects = new Projects(library, calls);
    this.hero = new Hero({
      bar: h(
        'header',
        { class: 'home-bar' },
        h(
          'a',
          { class: 'home-mark', attrs: { href: './' } },
          mark(24),
          h('b', null, 'DriftEngine ', h('span', { class: 'lit-word' }, 'Studio')),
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
        if (one !== undefined) void this.projects.start(one);
      },
      empty: (from) => openMenu(under(from), this.projects.empties()),
    });
    this.element = h(
      'div',
      { class: 'home' },
      this.hero.element,
      h(
        'main',
        null,
        this.projects.element,
        this.calls.shelf,
        h(
          'section',
          { attrs: { 'aria-labelledby': 'start-from' } },
          h(
            'div',
            { class: 'section-head' },
            h('h2', { id: 'start-from' }, 'Start from a game that works'),
            h('div', null, this.projects.buttons()),
          ),
          this.projects.starters(),
        ),
      ),
    );
  }

  /** Begin with one of the ways to begin empty, by its name, or offer all of them where it names none. */
  offerEmpty(which = ''): void {
    this.projects.offerEmpty(which, this.element.querySelector('.hero-empty'));
  }

  commands(): Command[] {
    return [
      ...this.projects.empties().map((one): Command => ({
        name: `New, empty: ${one.label}`,
        icon: one.icon ?? 'add',
        act: one.act,
      })),
      { name: 'Open a ZIP', icon: 'upload', keys: 'Mod O', act: () => this.projects.zip.click() },
      ...(canOpenFolders()
        ? [
            {
              name: 'Open a folder',
              icon: 'folderOpen',
              act: () => void this.projects.openFolder(),
            } satisfies Command,
          ]
        : []),
      { name: 'Light or dark', icon: 'sun', act: () => switchTheme() },
    ];
  }

  /** What the right button offers where nothing nearer has a menu. */
  anywhere(): MenuEntry[] {
    return this.commands().map(entryOf);
  }

  dispose(): void {
    this.hero.dispose();
    this.projects.dispose();
  }
}
