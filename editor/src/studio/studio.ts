/**
 * The studio, put on a page: its first page, and the project that is open.
 *
 * Whoever hosts it may give it more: the hub adds who is signed in and what publishing means. Without that it is whole,
 * and nothing it does needs a server.
 */
import { createProject } from '@driftengine/game';
import { version } from '../../package.json';
import { listenForKeys } from './commands.ts';
import type { Command } from './commands.ts';
import { openDeliver } from './deliver/panel.ts';
import { openIdeas } from './agent/ideasWindow.ts';
import { agentPanel } from './agent/panel.ts';
import { workOnGame } from './agent/run.ts';
import type { ToolHost } from './agent/tools.ts';
import { askMotion } from './animating/animatorClient.ts';
import { Home } from './home.ts';
import { openProjects } from './projects.ts';
import { Session } from './session.ts';
import { Library } from './store/library.ts';
import type { StoredProject } from './store/library.ts';
import { keepPromptsOn } from './agent/ideas.ts';
import type { PromptShelf } from './agent/ideas.ts';
import { ProgramBench } from './custom/bench.ts';
import type { KnownProgram } from './custom/bench.ts';
import { FolderLink, mayUse } from './store/folder.ts';
import type { FolderAccess } from './store/folder.ts';
import type { HeroMaker } from './opening.ts';
import { listenForMenus } from './ui/context.ts';
import type { Child } from './ui/dom.ts';
import { fill, h } from './ui/dom.ts';
import { serviceOf } from './making/services.ts';
import { confirmFirst, tell } from './ui/popover.ts';
import type { MenuEntry } from './ui/popover.ts';
import type { Tab } from './ui/tabs.ts';
import { Workbench } from './workbench.ts';
import { takeWanted } from './modelling/wanted.ts';

export interface StudioHost {
  /** What the editor is called on its pages. `DriftEngine Editor` unless a host names it otherwise. */
  readonly brand?: string;
  /** The top of the first page, in place of the editor's own. */
  readonly hero?: HeroMaker;
  /**
   * The folder the editor's own command was started on (`driftengine-editor <folder>`): the game in it opens at once,
   * and one begun with nothing in the folder is kept there.
   */
  readonly folder?: FolderAccess;
  /** For the end of the bar, with the open project or on the first page. */
  readonly bar?: (session: Session | null) => Child;
  readonly commands?: (session: Session) => readonly Command[];
  /** More of the project's own menu. */
  readonly entries?: (session: Session) => readonly MenuEntry[];
  /** A project was opened, so that whoever keeps it elsewhere can follow it. Answers what to do when it closes. */
  readonly opened?: (session: Session, hands: ToolHost) => (() => void) | undefined;
  /** More projects for the first page, from somewhere other than this browser. */
  readonly shelf?: (library: Library, open: (project: StoredProject) => void) => Child;
  /** Give an agent somewhere else a way into this tab. Absent where nothing can pass it on. */
  readonly connect?: (hands: ToolHost) => void;
  /** Where the prompts somebody keeps are kept. In this browser unless given. */
  readonly prompts?: PromptShelf;
  /** Publish the open project. Absent where there is nowhere to publish to. */
  readonly publish?: (session: Session) => void;
  /**
   * Told that something was done, for whoever counts such things, and never what was written or made: `start` from a
   * starter by its id, `ask` the agent for a game, `try` one, `deliver` one by the kind of thing it became.
   */
  /** Other addresses of ours, whose button is as good as the one here. */
  readonly trusted?: readonly string[];
  readonly noted?: (what: 'start' | 'ask' | 'try' | 'deliver', which?: string) => void;
}

export interface Studio {
  readonly session: Session | null;
  readonly workbench: Workbench | null;
  open(project: StoredProject): Promise<void>;
  home(): Promise<void>;
}

/** The part of the page's address that says which project is open, so a reload opens it again. */
/** A page with nothing on it yet, and what it is waiting for. */
const waitingFor = (words: string): HTMLElement =>
  h(
    'div',
    { class: 'opening', role: 'status' },
    h('span', { class: 'busy' }),
    h('span', null, words),
  );

const asked = (): string | null => /^#project=([0-9a-f-]{36})$/.exec(location.hash)?.[1] ?? null;

/**
 * What somebody wrote on another page before they came here: behind the `#`, where it is nobody's but this browser's, or
 * in the address where that page had no script. Read once, and then out of the address, which is kept and sent along.
 */
export function saidIn(address: {
  readonly hash: string;
  readonly search: string;
}): string | undefined {
  for (const part of [address.hash.slice(1), address.search]) {
    const said = new URLSearchParams(part).get('say')?.trim();
    if (said !== undefined && said !== '') return said.slice(0, 600);
  }
  return undefined;
}

/** Where a page of ours leaves what somebody wrote as they press its button. */
export const PRESSED = 'drift:pressed';

/**
 * Whether a sentence that came with the address was sent off by whoever is here, on a page of ours.
 *
 * Anybody can write a link that says a game, and building one spends somebody's own credit: what came from elsewhere is put
 * in the box and waits for a press. A page of this address leaves the same words in the tab, which no link can do, and not
 * even one in a comment here. One of another address of ours is known by where the browser says it comes from.
 */
function wasPressed(said: string, trusted: readonly string[]): boolean {
  try {
    const left = sessionStorage.getItem(PRESSED);
    sessionStorage.removeItem(PRESSED);
    if (left !== null && left.trim().slice(0, 600) === said) return true;
  } catch {
    /* A tab that may keep nothing waits for the press. */
  }
  return document.referrer !== '' && trusted.includes(new URL(document.referrer).origin);
}

/** Whether a project is the one a served folder keeps: the folder's own game, or any project while it has none. */
async function foldersOwn(folder: FolderAccess, stored: StoredProject): Promise<boolean> {
  const link = new FolderLink(folder);
  if (!(await link.hasGame())) return true;
  return (await link.read()).project.game.id === stored.data.game.id;
}

/** What a game is called before anybody named it: the first words of what was asked for. */
function nameFrom(words: string): string {
  const first =
    words
      .trim()
      .split(/[.,;:!?\n]/)[0]
      ?.split(/\s+/)
      .slice(0, 5)
      .join(' ') ?? '';
  return first === '' ? 'My game' : first.slice(0, 40);
}

export async function openStudio(root: HTMLElement, host: StudioHost = {}): Promise<Studio> {
  const brand = host.brand ?? 'DriftEngine Editor';
  let said = saidIn(location);
  /* Another page's link for who wants no game of ours to begin with. */
  const opened = new URLSearchParams(location.hash.slice(1));
  let empty = opened.get('empty') ?? new URLSearchParams(location.search).get('empty');
  const starters = opened.has('starters');
  /* Said and pressed on a page of ours: it is built, and not asked for a second time. */
  const pressed = said !== undefined && wasPressed(said, host.trusted ?? []);
  if (said !== undefined || empty !== null || starters)
    history.replaceState(null, '', location.pathname);
  const library = await Library.open();
  if (host.prompts !== undefined) keepPromptsOn(host.prompts);
  let home: Home | null = null;
  let bench: Workbench | null = null;
  let program: ProgramBench | null = null;
  let closing: (() => void) | undefined;
  let turn = 0;

  listenForKeys(
    () => bench?.commands() ?? program?.commands() ?? home?.commands() ?? [],
    () => bench !== null && bench.session.playing !== 'stopped',
  );
  listenForMenus(() => bench?.anywhere() ?? program?.anywhere() ?? home?.anywhere() ?? []);

  const leave = async (): Promise<void> => {
    home?.dispose();
    home = null;
    const old = bench;
    bench = null;
    program?.dispose();
    program = null;
    closing?.();
    closing = undefined;
    await old?.close();
  };

  const showHome = async (): Promise<void> => {
    turn += 1;
    await leave();
    if (location.hash !== '') history.pushState(null, '', location.pathname + location.search);
    document.title = brand;
    home = new Home(library, {
      open: (project, folder) => void open(project, folder),
      program: (known, packages) => void openProgram(known, packages),
      describe: (words) => {
        host.noted?.('ask');
        void open(null, undefined, words);
      },
      begun: (id) => host.noted?.('start', id),
      ideas: (choose) => void openIdeas(library, choose),
      ...(said === undefined ? {} : { said }),
      brand,
      ...(host.hero === undefined ? {} : { hero: host.hero }),
      bar: host.bar?.(null) ?? null,
      shelf: host.shelf?.(library, (project) => void open(project)) ?? null,
    });
    said = undefined;
    fill(root, home.element);
    if (empty !== null) home.offerEmpty(empty);
    else if (starters) home.element.querySelector('#start-from')?.scrollIntoView();
    empty = null;
  };

  const open = async (
    project: StoredProject | null,
    folder?: FileSystemDirectoryHandle,
    words?: string,
  ): Promise<void> => {
    const mine = (turn += 1);
    const stored =
      project === null
        ? await library.create(createProject(nameFrom(words ?? '')))
        : ((await library.get(project.id)) ?? project);
    await leave();
    fill(root, waitingFor(`Opening ${stored.name}`));
    if (asked() !== stored.id) history.pushState(null, '', `#project=${stored.id}`);
    document.title = `${stored.name} - ${brand}`;
    const session = new Session(library, stored, await library.assets(stored.id));
    const hands: ToolHost = {
      session,
      turn: '',
      look: (view) => made.viewport.look(view),
      facts: (path) => made.viewport.view.models.facts(path),
      light: {
        bake: (rays, isWhole) => made.light.bake(rays, isWhole),
        age: () => made.light.age(),
        show: (as) => made.viewport.view.baked.show(as),
      },
      animate: askMotion,
      model: async (asked) => (await import('./modelling/open.ts')).workOn(session, asked),
      make: async (wish) => {
        const who = (await made.shop.whoFor(wish.making)).find((one) => one.key !== null);
        if (who === undefined || who.key === null)
          throw new Error(
            'The person has no account with a service that makes this. They can add one under Assets, Add, Make with words. Go on without it, and tell them.',
          );
        const yes = await confirmFirst(
          `Have ${wish.making === 'music' ? 'music' : `a ${wish.making}`} made?`,
          `The agent asks for “${wish.prompt}”. ${serviceOf(who.id).name} makes it and it is paid for from your account there.`,
          'Have it made',
          'is-main',
        );
        if (!yes) throw new Error('The person said no to having this made. Go on without it.');
        return made.shop.ask(wish, who.id, who.key);
      },
    };
    const agent = agentPanel(library, {
      work: workOnGame(hands),
      connect: host.connect === undefined ? undefined : () => host.connect?.(hands),
    });
    const side: Tab[] = [{ id: 'agent', label: 'Agent', icon: 'agent', body: agent.element }];
    const made: Workbench = new Workbench(
      session,
      {
        side,
        deliver: () => {
          const bench = made;
          openDeliver(session, {
            engine: version,
            shot: (width, height) => bench.viewport.picture(width, height, 'image/png'),
            problems: () => bench.bottom.show('problems'),
            made: (kind) => host.noted?.('deliver', kind),
            publish: host.publish === undefined ? undefined : () => host.publish?.(session),
          });
        },
        commands: () => [
          {
            name: 'Ask the agent',
            icon: 'agent',
            keys: 'Mod J',
            act: () => (made.side.show('agent'), agent.element.querySelector('textarea')?.focus()),
          },
          { name: 'Who the agent is', icon: 'user', act: () => agent.openAccounts() },
          ...(host.commands?.(session) ?? []),
        ],
        home: () => allProjects(stored.id),
        entries: () => host.entries?.(session) ?? [],
        bar: host.bar?.(session) ?? null,
      },
      await Workbench.keptWindow(session),
    );
    if (mine !== turn) return;
    bench = made;
    closing = host.opened?.(session, hands);
    session.on('play', (state) => {
      if (state === 'playing') host.noted?.('try');
    });
    fill(root, made.element);
    try {
      await made.start();
      if (takeWanted()) void made.modelWanted();
    } catch (error) {
      fill(
        root,
        h(
          'div',
          { class: 'opening', role: 'alert' },
          h('span', null, 'This browser cannot draw in 3D here.'),
          h('small', null, error instanceof Error ? error.message : String(error)),
        ),
      );
      return;
    }
    if (words !== undefined) {
      made.side.show('agent');
      agent.ask(words);
    }
    /* Started on a folder: its own game is kept in it, and so is one begun while it had none. Never another project. */
    if (host.folder !== undefined && (await foldersOwn(host.folder, stored))) {
      await session.link(host.folder, !(await new FolderLink(host.folder).hasGame()));
      return;
    }
    /* Asking again needs a press in most browsers, so a folder it was in step with waits for one. */
    const wanted = folder ?? stored.folder ?? null;
    if (wanted === null) return;
    if (await mayUse(wanted, false)) await session.link(wanted, false);
    else
      tell(`This project lives in the folder ${wanted.name}.`, 'plain', {
        label: 'Follow it again',
        act: () =>
          void mayUse(wanted, true).then((yes) => (yes ? session.link(wanted, false) : undefined)),
      });
  };

  /** A project that is a program of its own, in the folder it is in. */
  const openProgram = async (known: KnownProgram, packages: readonly string[]): Promise<void> => {
    const mine = (turn += 1);
    await leave();
    fill(root, waitingFor(`Reading ${known.name}`));
    document.title = `${known.name} - ${brand}`;
    try {
      const made = await ProgramBench.open(library, known, packages, {
        home: () => allProjects(known.id),
        bar: null,
      });
      if (mine !== turn) return made.dispose();
      program = made;
      fill(root, made.element);
    } catch (error) {
      tell(error instanceof Error ? error.message : String(error), 'bad');
      await showHome();
    }
  };
  /** Every project in a window over this one, which goes on as it is until another is chosen. */
  const allProjects = (current: string): void => {
    const unless = async (act: () => void): Promise<void> => {
      if (
        program?.unsaved === true &&
        !(await confirmFirst(
          'Leave without saving?',
          'Some of the open files have changes that are nowhere else.',
          'Leave',
        ))
      )
        return;
      act();
    };
    openProjects(
      library,
      {
        current,
        open: (project, folder) =>
          void unless(() => void (project.id === current ? undefined : open(project, folder))),
        program: (known, packages) =>
          void unless(() => void (known.id === current ? undefined : openProgram(known, packages))),
        begun: (id) => host.noted?.('start', id),
      },
      host.shelf?.(library, (project) => void unless(() => void open(project))) ?? null,
    );
  };

  const arrive = async (): Promise<void> => {
    const id = asked();
    /* Started on a folder with a game in it: that game, as the project kept for it here or as a new one. */
    if (id === null && host.folder !== undefined) {
      const link = new FolderLink(host.folder);
      if (await link.hasGame()) {
        const read = await link.read();
        const known = (await library.list()).find(
          (one) => one.data.game.id === read.project.game.id,
        );
        await open(known ?? (await library.create(read.project, read.assets)));
        return;
      }
    }
    const project = id === null ? null : await library.get(id);
    if (project === null) await showHome();
    else if (bench?.session.stored.id !== id) await open(project);
  };
  window.addEventListener('popstate', () => void arrive());
  window.addEventListener('beforeunload', (event) => {
    void bench?.session.save();
    /* The one question that only a browser can ask, and only where something would be lost. */
    if (program?.unsaved === true) event.preventDefault();
  });
  if (pressed && said !== undefined) {
    const words = said;
    said = undefined;
    host.noted?.('ask');
    await open(null, undefined, words);
  } else await arrive();
  const studio: Studio = {
    get session() {
      return bench?.session ?? null;
    },
    get workbench() {
      return bench;
    },
    open: (project) => open(project),
    home: showHome,
  };
  (globalThis as { studio?: Studio }).studio = studio;
  return studio;
}
