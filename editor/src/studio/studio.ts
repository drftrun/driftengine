/**
 * The studio, put on a page: its first page, and the project that is open.
 *
 * Whoever hosts it may give it more: the hub adds who is signed in and what publishing means. Without that it is whole,
 * and nothing it does needs a server.
 */
import { createProject } from '@driftengine/game';
import { version } from '../../package.json';
import type { Command } from './commands.ts';
import { openDeliver } from './deliver/panel.ts';
import { openIdeas } from './agent/ideasWindow.ts';
import { agentPanel } from './agent/panel.ts';
import type { ToolHost } from './agent/tools.ts';
import { Home } from './home.ts';
import { Session } from './session.ts';
import { Library } from './store/library.ts';
import type { StoredProject } from './store/library.ts';
import { keepPromptsOn } from './agent/ideas.ts';
import type { PromptShelf } from './agent/ideas.ts';
import { mayUse } from './store/folder.ts';
import type { Child } from './ui/dom.ts';
import { fill, h } from './ui/dom.ts';
import { serviceOf } from './making/services.ts';
import { confirmFirst, tell } from './ui/popover.ts';
import type { MenuEntry } from './ui/popover.ts';
import type { Tab } from './ui/tabs.ts';
import { Workbench } from './workbench.ts';

export interface StudioHost {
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
}

export interface Studio {
  readonly session: Session | null;
  readonly workbench: Workbench | null;
  open(project: StoredProject): Promise<void>;
  home(): Promise<void>;
}

/** The part of the page's address that says which project is open, so a reload opens it again. */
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
  let said = saidIn(location);
  if (said !== undefined) history.replaceState(null, '', location.pathname);
  const library = await Library.open();
  if (host.prompts !== undefined) keepPromptsOn(host.prompts);
  let home: Home | null = null;
  let bench: Workbench | null = null;
  let closing: (() => void) | undefined;
  let turn = 0;

  const leave = async (): Promise<void> => {
    home?.dispose();
    home = null;
    const old = bench;
    bench = null;
    closing?.();
    closing = undefined;
    await old?.close();
  };

  const showHome = async (): Promise<void> => {
    turn += 1;
    await leave();
    if (location.hash !== '') history.pushState(null, '', location.pathname + location.search);
    document.title = 'DriftEngine Studio';
    home = new Home(library, {
      open: (project, folder) => void open(project, folder),
      describe: (words) => void open(null, undefined, words),
      ideas: (choose) => void openIdeas(library, choose),
      ...(said === undefined ? {} : { said }),
      bar: host.bar?.(null) ?? null,
      shelf: host.shelf?.(library, (project) => void open(project)) ?? null,
    });
    said = undefined;
    fill(root, home.element);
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
    fill(
      root,
      h('div', { class: 'opening', role: 'status' }, h('span', null, `Opening ${stored.name}`)),
    );
    if (asked() !== stored.id) history.pushState(null, '', `#project=${stored.id}`);
    document.title = `${stored.name} - DriftEngine Studio`;
    const session = new Session(library, stored, await library.assets(stored.id));
    const hands: ToolHost = {
      session,
      turn: '',
      look: (view) => made.viewport.look(view),
      facts: (path) => made.viewport.view.models.facts(path),
      make: async (wish) => {
        const who = (await made.shop.whoFor(wish.making)).find((one) => one.key !== null);
        if (who === undefined || who.key === null)
          throw new Error(
            'The person has no account with a service that makes this. They can add one under Files, Add, Make with words. Go on without it, and tell them.',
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
    const agent = agentPanel(session, {
      host: hands,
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
        home: () => void showHome(),
        entries: () => host.entries?.(session) ?? [],
        bar: host.bar?.(session) ?? null,
      },
      await Workbench.keptWindow(session),
    );
    if (mine !== turn) return;
    bench = made;
    closing = host.opened?.(session, hands);
    fill(root, made.element);
    try {
      await made.start();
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

  const arrive = async (): Promise<void> => {
    const id = asked();
    const project = id === null ? null : await library.get(id);
    if (project === null) await showHome();
    else if (bench?.session.stored.id !== id) await open(project);
  };
  window.addEventListener('popstate', () => void arrive());
  window.addEventListener('beforeunload', () => void bench?.session.save());
  await arrive();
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
