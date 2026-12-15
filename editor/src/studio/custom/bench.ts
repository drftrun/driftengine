/**
 * The window over a project that is a program of its own and not a game made of files.
 *
 * Its files stay where they are and it runs as it always did. The studio has the folder, a compiler that knows the engine and
 * the project's own packages, and, where the game was started for it, a way to see and turn what the game is drawn with.
 */
import type { CodeProblem } from '@driftengine/game';
import type { LiveGroup, LiveSaid } from '@driftengine/mcp';
import { agentPanel } from '../agent/panel.ts';
import type { AgentPanel } from '../agent/panel.ts';
import { keysSaid, openPalette } from '../commands.ts';
import type { Command } from '../commands.ts';
import { version } from '../../../package.json';
import { Compiler } from '../code/compiler.ts';
import { applyText } from '../code/text.ts';
import type { Library } from '../store/library.ts';
import { copyEntry, giveMenu } from '../ui/context.ts';
import { fill, h, soon } from '../ui/dom.ts';
import type { Child } from '../ui/dom.ts';
import { icon, mark } from '../ui/icons.ts';
import type { IconName } from '../ui/icons.ts';
import { askName, confirmFirst, openMenu, tell, under } from '../ui/popover.ts';
import type { MenuEntry } from '../ui/popover.ts';
import { makeTabs, sash } from '../ui/tabs.ts';
import type { Tabs } from '../ui/tabs.ts';
import { Eye } from '../viewport/eye.ts';
import { switchTheme } from '../workbench.ts';
import { workOnProgram } from './agent.ts';
import { openDocument } from './document.ts';
import type { Document } from './document.ts';
import { Files, WORDS } from './files.ts';
import { fitness } from './fit.ts';
import { fitPanel } from './fitPanel.ts';
import type { FitPanel } from './fitPanel.ts';
import { livePanel, ratesMenu } from './live.ts';
import type { LivePanel } from './live.ts';
import { COMMAND, Running, announced, isLocal, mayReach } from './running.ts';

/** A folder that was opened before, as this browser remembers it. */
export interface KnownProgram {
  readonly id: string;
  readonly name: string;
  readonly folder: FileSystemDirectoryHandle;
  readonly opened: number;
  /** Where its game ran last. */
  readonly url?: string;
}

const KNOWN = 'programs';
export const knownPrograms = async (library: Library): Promise<readonly KnownProgram[]> =>
  (await library.recall<readonly KnownProgram[]>(KNOWN)) ?? [];
export async function rememberProgram(library: Library, one: KnownProgram): Promise<void> {
  const others = (await knownPrograms(library)).filter((each) => each.id !== one.id);
  await library.keep(KNOWN, [one, ...others].slice(0, 20));
}
export async function forgetProgram(library: Library, id: string): Promise<void> {
  await library.keep(
    KNOWN,
    (await knownPrograms(library)).filter((one) => one.id !== id),
  );
}

const SOURCE = /\.[cm]?[jt]sx?$/;
/** What the compiler is given: the code, and the data that code imports. */
const READ = /\.([cm]?[jt]sx?|json)$/;
/** A file of data larger than this is an asset, whatever it is written in. */
const MOST_DATA = 300_000;
/** What else says how a project is built, and is no code. */
const ABOUT = ['index.html', '.mcp.json'] as const;
const faceOf = (path: string): IconName =>
  SOURCE.test(path)
    ? 'braces'
    : /\.(png|jpe?g|webp|gif|avif|svg|ico)$/i.test(path)
      ? 'image'
      : /\.(mp3|ogg|opus|wav|m4a|flac)$/i.test(path)
        ? 'sound'
        : /\.(glb|gltf|fbx|obj|drft|stl|usdz)$/i.test(path)
          ? 'shape'
          : path.endsWith('.drs')
            ? 'script'
            : 'file';

export interface ProgramParts {
  readonly home: () => void;
  readonly bar: Child;
}

export class ProgramBench {
  readonly element: HTMLElement;
  private readonly files: Files;
  private readonly coder: Compiler;
  private readonly running = new Running();
  private readonly live: LivePanel;
  private readonly fit: FitPanel;
  /** It was said once that there is something to mend, which is enough. */
  private told = false;
  private readonly agent: AgentPanel;
  private readonly middle: Tabs;
  private readonly side: Tabs;
  private readonly bottom: Tabs;
  private readonly open = new Map<string, Document>();
  private readonly opening = new Map<string, Promise<void>>();
  /** The text of every file of code, for the compiler and for a search. */
  private sources: Record<string, string> = {};
  private readonly stamps = new Map<string, string>();
  private problems: readonly CodeProblem[] = [];
  private checked: Promise<void> = Promise.resolve();
  private readonly logs: Extract<LiveSaid, { say: 'log' }>[] = [];
  private readonly unfolded = new Set<string>(['src']);
  private readonly tree = h('div', { class: 'tree', role: 'tree', tabindex: 0 });
  private readonly consoleLines = h('div', { class: 'log', role: 'log', tabindex: 0 });
  private readonly problemLines = h('div', { class: 'log' });
  private readonly foundLines = h('div', { class: 'log' });
  private timer: ReturnType<typeof setInterval> | undefined;
  private url: string;

  private constructor(
    private readonly library: Library,
    private readonly known: KnownProgram,
    files: Files,
    coder: Compiler,
    parts: ProgramParts,
  ) {
    this.files = files;
    this.coder = coder;
    this.url = known.url ?? '';
    this.live = livePanel(this.running, { keep: (group) => this.keepGroup(group) });
    this.agent = agentPanel(library, {
      work: workOnProgram({
        id: known.id,
        name: known.name,
        files,
        coder,
        text: (path) => this.textOf(path),
        save: (written) => this.write(written),
        remove: (path) => this.remove(path),
        check: () => this.checkAll(),
        picture: () => this.running.picture(),
        logs: this.logs,
      }),
    });
    this.fit = fitPanel({
      text: (path) => this.textOf(path),
      write: (files) => this.write(files),
      remove: (path) => this.remove(path),
      ask: (task) => {
        this.side.show('agent');
        this.agent.ask(task);
      },
      count: (n) => {
        this.bottom.count('fit', n);
        if (n > 0 && !this.told) {
          this.told = true;
          tell(
            `${n === 1 ? 'One thing' : `${n} things`} would make this project easier to work with here.`,
            'plain',
            { label: 'See', act: () => this.bottom.show('fit') },
          );
        }
      },
    });
    this.middle = makeTabs('Open files', [
      { id: 'game', label: 'The game', icon: 'game', body: this.stage() },
    ]);
    this.side = makeTabs('Details', [
      { id: 'live', label: 'Live', icon: 'gauge', body: this.live.element },
      { id: 'agent', label: 'Agent', icon: 'agent', body: this.agent.element },
    ]);
    const find = h('input', {
      class: 'find',
      attrs: { type: 'search', placeholder: 'Find in the code', 'aria-label': 'Find in the code' },
    });
    find.addEventListener('change', () => this.search(find.value));
    this.bottom = makeTabs('More', [
      {
        id: 'console',
        label: 'Console',
        icon: 'terminal',
        body: this.consoleLines,
        tools: h(
          'div',
          { class: 'tools' },
          h(
            'button',
            {
              class: 'button is-small',
              on: {
                click: () => {
                  this.logs.length = 0;
                  fill(this.consoleLines);
                  this.bottom.count('console', 0);
                },
              },
            },
            'Clear',
          ),
        ),
      },
      { id: 'problems', label: 'Problems', icon: 'warning', body: this.problemLines },
      { id: 'fit', label: 'Check-up', icon: 'wand', body: this.fit.element },
      {
        id: 'search',
        label: 'Search',
        icon: 'search',
        body: this.foundLines,
        tools: h('div', { class: 'tools' }, find),
        opened: () => find.focus(),
      },
    ]);
    const name = h('span', null, known.name);
    const project: HTMLButtonElement = h(
      'button',
      {
        class: 'project-name',
        title: 'The project',
        on: { click: () => openMenu(under(project), this.projectMenu(parts)) },
      },
      name,
      icon('down', 14),
    );
    const bar = h(
      'header',
      { class: 'bar' },
      h(
        'div',
        null,
        h(
          'button',
          { class: 'mark-button', title: 'All projects', on: { click: parts.home } },
          mark(),
        ),
        project,
        h(
          'span',
          { class: 'saved', title: 'Files are written where they are' },
          `In ${files.root.name}`,
        ),
      ),
      h('div', null, this.timeButtons()),
      h('div', null, parts.bar),
    );
    const treeFind = h('input', {
      class: 'find',
      attrs: { type: 'search', placeholder: 'Find a file', 'aria-label': 'Find a file' },
      on: { input: () => ((this.wanted = treeFind.value.trim().toLowerCase()), this.drawTree()) },
    });
    const left = h(
      'aside',
      { class: 'side is-left', attrs: { 'aria-label': 'Files' } },
      h('div', { class: 'side-find' }, treeFind),
      this.tree,
    );
    giveMenu(left, () => [
      { label: 'New file…', icon: 'add', act: () => void this.newFile('') },
      { label: 'Look at the folder again', icon: 'refresh', act: () => void this.follow() },
    ]);
    const low = h(
      'section',
      { class: 'bottom', attrs: { 'aria-label': 'Console and more' } },
      this.bottom.element,
      this.bottom.body,
    );
    const middle = h('main', { class: 'middle' }, this.middle.element, this.middle.body, low);
    const right = h(
      'aside',
      { class: 'side is-right', attrs: { 'aria-label': 'Details' } },
      this.side.element,
      this.side.body,
    );
    const work = h('div', { class: 'work' }, left, middle, right);
    left.append(sash('left', work, 180, 460, 260, () => undefined));
    right.append(sash('right', work, 270, 560, 340, () => undefined));
    low.append(sash('bottom', middle, 90, 560, 180, () => undefined));
    this.element = h('div', { class: 'studio is-program' }, bar, work);
    this.running.on('log', (line) => this.log(line));
    this.running.on('picked', ({ key }) => this.live.choose(key));
    this.running.on('hello', ({ backend, gpu }) => {
      this.said.textContent = `${backend === 'webgpu' ? 'WebGPU' : 'WebGL2'}${gpu === '' ? '' : `, ${gpu}`}`;
    });
    this.running.on('frame', (frame) => {
      this.cost.textContent = `${Math.round(frame.perSecond)} a second, ${frame.making.toFixed(1)} ms`;
      if (frame.rate !== this.rate) this.setRate(this.rate);
    });
  }

  /** Read the folder, and have the window ready. The compiler reads what it needs after that. */
  static async open(
    library: Library,
    known: KnownProgram,
    packages: readonly string[],
    parts: ProgramParts,
  ): Promise<ProgramBench> {
    const files = new Files(known.folder);
    await files.scan();
    const config = await files.text('tsconfig.json');
    const coder = new Compiler({ config, declared: await files.declarations(packages) });
    const bench = new ProgramBench(library, known, files, coder, parts);
    bench.drawTree();
    void bench.readSources().then(() => bench.look());
    bench.timer = setInterval(() => void bench.follow(), 2500);
    void bench.run();
    return bench;
  }

  // ---------------------------------------------------------------- the folder

  private wanted = '';

  private readonly drawTree = soon(() => {
    const paths = [...this.files.paths];
    if (this.wanted !== '') {
      const found = paths.filter((path) => path.toLowerCase().includes(this.wanted));
      fill(
        this.tree,
        found.slice(0, 500).map((path) => this.fileRow(path, path, 0)),
        found.length > 500 ? h('p', { class: 'empty' }, `And ${found.length - 500} more.`) : null,
      );
      return;
    }
    const rows: Child[] = [];
    const walk = (prefix: string, depth: number): void => {
      const folders = new Set<string>();
      const inside: string[] = [];
      for (const path of paths) {
        if (!path.startsWith(prefix)) continue;
        const rest = path.slice(prefix.length);
        const slash = rest.indexOf('/');
        if (slash < 0) inside.push(path);
        else folders.add(rest.slice(0, slash));
      }
      for (const name of folders) {
        const folder = prefix + name;
        const shown = this.unfolded.has(folder);
        rows.push(
          giveMenu(
            h(
              'div',
              {
                class: 'tree-row',
                role: 'treeitem',
                tabindex: -1,
                style: `--depth:${depth}`,
                attrs: { 'aria-expanded': String(shown) },
                on: {
                  click: () => {
                    if (shown) this.unfolded.delete(folder);
                    else this.unfolded.add(folder);
                    this.drawTree();
                  },
                },
              },
              h('span', { class: 'twist' }, icon(shown ? 'down' : 'right', 13)),
              icon(shown ? 'folderOpen' : 'folder', 14),
              h('span', { class: 'tree-name' }, name),
            ),
            () => [
              { label: 'New file here…', icon: 'add', act: () => void this.newFile(`${folder}/`) },
            ],
          ),
        );
        if (shown) walk(`${folder}/`, depth + 1);
      }
      /* A folder of ten thousand pictures is a list nobody reads: find does it better. */
      for (const path of inside.slice(0, 400))
        rows.push(this.fileRow(path, path.slice(prefix.length), depth));
      if (inside.length > 400)
        rows.push(h('p', { class: 'empty' }, `And ${inside.length - 400} more. Find one above.`));
    };
    walk('', 0);
    fill(this.tree, rows);
  }, this.tree);

  private fileRow(path: string, name: string, depth: number): HTMLElement {
    const bad = this.problems.some((one) => one.path === path && one.severity === 'error');
    return giveMenu(
      h(
        'div',
        {
          class: `tree-row${this.middle.current === path ? ' is-on' : ''}${bad ? ' is-bad' : ''}`,
          role: 'treeitem',
          tabindex: -1,
          title: path,
          style: `--depth:${depth}`,
          on: { click: () => void this.show(path) },
        },
        h('span', { class: 'twist' }),
        icon(faceOf(path), 14),
        h('span', { class: 'tree-name' }, name),
      ),
      () => [
        { label: 'Open', icon: faceOf(path), act: () => void this.show(path) },
        copyEntry('Copy its path', () => path),
        {
          label: 'Put another in its place…',
          icon: 'upload',
          hint: 'A picture, a sound, a model',
          act: () => this.replace(path),
        },
        'line',
        {
          label: 'Delete…',
          icon: 'delete',
          danger: true,
          act: () =>
            void confirmFirst(
              `Delete ${path}?`,
              'It goes from the folder on your computer, and cannot be brought back from here.',
              'Delete',
            ).then((yes) => (yes ? this.remove(path) : undefined)),
        },
      ],
    );
  }

  private replace(path: string): void {
    const input = h('input', { attrs: { type: 'file' } });
    input.addEventListener('change', () => {
      const [file] = input.files ?? [];
      if (file === undefined) return;
      const ending = (name: string): string => name.slice(name.lastIndexOf('.')).toLowerCase();
      if (ending(file.name) !== ending(path)) {
        tell(`${path} is a ${ending(path)}, and so has to be what goes in its place.`, 'bad');
        return;
      }
      void this.files
        .write(path, file)
        .then(() => this.open.get(path)?.follow())
        .then(() => tell(`${path} is the new one now.`, 'good'));
    });
    input.click();
  }

  private async newFile(folder: string): Promise<void> {
    const said = await askName('New file', 'Where, and what it is called', `${folder}new.ts`);
    if (said === null) return;
    if (this.files.has(said)) return this.show(said);
    await this.write(new Map([[said, '']])).catch((error: unknown) =>
      tell(error instanceof Error ? error.message : String(error), 'bad'),
    );
    for (let at = said.lastIndexOf('/'); at > 0; at = said.lastIndexOf('/', at - 1))
      this.unfolded.add(said.slice(0, at));
    await this.show(said);
  }

  /** What was written elsewhere since: by somebody's own editor, by a tool, by the project itself. */
  private following = false;
  private async follow(): Promise<void> {
    if (this.following || document.hidden) return;
    this.following = true;
    try {
      if (await this.files.scan()) this.drawTree();
      const newer = await this.readSources();
      for (const one of this.open.values()) await one.follow();
      if (newer) this.look();
    } finally {
      this.following = false;
    }
  }

  /** Read every file of code that is new or newer. Answers whether one was. */
  private async readSources(): Promise<boolean> {
    let newer = false;
    const now: Record<string, string> = {};
    for (const path of this.files.paths) {
      if (!READ.test(path) || path.startsWith('public/')) continue;
      const file = await this.files.file(path);
      if (file === null || file.size > (SOURCE.test(path) ? 1_500_000 : MOST_DATA)) continue;
      const stamp = `${file.size} ${file.lastModified}`;
      const held = this.sources[path];
      if (held !== undefined && this.stamps.get(path) === stamp) now[path] = held;
      else {
        now[path] = await file.text();
        this.stamps.set(path, stamp);
        newer = true;
      }
    }
    newer ||= Object.keys(this.sources).length !== Object.keys(now).length;
    this.sources = now;
    return newer;
  }

  private textOf(path: string): Promise<string | null> {
    const open = this.open.get(path)?.text;
    return open !== undefined && open !== null ? Promise.resolve(open) : this.files.text(path);
  }

  private async write(written: ReadonlyMap<string, string>): Promise<void> {
    for (const [path, text] of written) {
      const file = await this.files.write(path, text);
      if (READ.test(path) && !path.startsWith('public/')) {
        this.sources[path] = text;
        this.stamps.set(path, `${file.size} ${file.lastModified}`);
      }
    }
    this.drawTree();
    for (const path of written.keys()) await this.open.get(path)?.follow();
    this.look();
  }

  private async remove(path: string): Promise<void> {
    await this.files.remove(path);
    delete this.sources[path];
    this.close(path);
    this.drawTree();
    this.look();
  }

  /** The values of a group in the JSON file they came from, with everything else of it left as it is. */
  private async keepGroup({ name, file, values }: LiveGroup): Promise<void> {
    if (file === null) {
      /* Written in the code, it is written back there, and every word round it stays. */
      await this.coder.update(this.sources);
      const found = await this.coder.keeping(name, values);
      if (found === null)
        throw new Error(`No file of the project has tunable('${name}', …) in it.`);
      if (found.edits.length > 0)
        await this.write(
          new Map([[found.path, applyText(this.sources[found.path] ?? '', found.edits)]]),
        );
      return;
    }
    const text = await this.files.text(file);
    if (text === null) throw new Error(`There is no ${file} in the project.`);
    const read = JSON.parse(text) as Record<string, unknown>;
    for (const [name, value] of Object.entries(values)) if (name in read) read[name] = value;
    const indent = /\n( +|\t)"/.exec(text)?.[1] ?? '  ';
    await this.write(
      new Map([[file, `${JSON.stringify(read, null, indent)}${text.endsWith('\n') ? '\n' : ''}`]]),
    );
  }

  // ---------------------------------------------------------------- what is open

  private show(path: string, at?: number | { readonly from: number }): Promise<void> {
    const now = this.opening.get(path) ?? this.bring(path);
    this.opening.set(path, now);
    return now
      .finally(() => this.opening.delete(path))
      .then(() => {
        if (!this.open.has(path)) return;
        this.middle.show(path);
        this.drawTree();
        if (at !== undefined) this.open.get(path)?.goTo(at);
      });
  }

  private async bring(path: string): Promise<void> {
    if (this.open.has(path)) return;
    try {
      const made = await openDocument(path, {
        files: this.files,
        coder: this.coder,
        text: (one) => this.textOf(one),
        current: (one, text) => this.coder.update({ ...this.sources, [one]: text }),
        problems: (one) => this.problems.filter((each) => each.path === one),
        open: (one, at) => void this.show(one, at),
        save: (written) => this.write(written),
        changed: (one, yes) => this.middle.count(one, yes ? 1 : 0),
      });
      this.open.set(path, made);
      giveMenu(made.element, () => made.menu());
      this.middle.set([
        ...this.middle.tabs,
        {
          id: path,
          label: path.slice(path.lastIndexOf('/') + 1),
          icon: faceOf(path),
          body: made.element,
          close: () => void this.askToClose(path),
        },
      ]);
    } catch (error) {
      tell(error instanceof Error ? error.message : String(error), 'bad');
    }
  }

  private async askToClose(path: string): Promise<void> {
    if (this.open.get(path)?.unsaved === true) {
      const go = await confirmFirst(
        `Close ${path} without saving?`,
        'What you changed in it is nowhere else.',
        'Close it',
      );
      if (!go) return;
    }
    this.close(path);
  }

  private close(path: string): void {
    const held = this.open.get(path);
    if (held === undefined) return;
    this.open.delete(path);
    held.dispose();
    this.middle.count(path, 0);
    this.middle.set(this.middle.tabs.filter((one) => one.id !== path));
  }

  /** Whether something would be lost if the window closed. */
  get unsaved(): boolean {
    return [...this.open.values()].some((one) => one.unsaved);
  }

  // ---------------------------------------------------------------- what is wrong

  private looking = 0;

  /** Have the compiler read all of it again, and show what it finds. */
  private look(): void {
    const mine = (this.looking += 1);
    this.checked = (async () => {
      await this.coder.update(this.sources);
      const loose = await this.coder.loose();
      const texts = { ...this.sources };
      for (const path of ABOUT) {
        const text = await this.files.text(path);
        if (text !== null) texts[path] = text;
      }
      if (mine !== this.looking) return;
      this.fit.show(fitness({ texts, loose, engine: version }));
      const found = await this.coder.problems();
      if (mine !== this.looking) return;
      this.problems = found;
      const errors = found.filter((one) => one.severity === 'error').length;
      this.bottom.count('problems', found.length, errors > 0);
      fill(
        this.problemLines,
        found.length === 0
          ? h('p', { class: 'empty is-lead' }, 'The compiler finds nothing wrong.')
          : found.slice(0, 500).map((one) =>
              h(
                'button',
                {
                  class: `log-line is-${one.severity}`,
                  on: { click: () => void this.show(one.path, one.line) },
                },
                icon(one.severity === 'error' ? 'error' : 'warning', 13),
                h('span', null, `${one.path}:${one.line} ${one.message}`),
              ),
            ),
      );
      for (const one of this.open.values()) one.mark();
      this.drawTree();
    })().catch((error: unknown) =>
      this.log({
        say: 'log',
        level: 'error',
        text: `The compiler: ${error instanceof Error ? error.message : String(error)}`,
      }),
    );
  }

  private async checkAll(): Promise<string> {
    await this.checked;
    const { problems } = this;
    return problems.length === 0
      ? 'The compiler finds nothing wrong.'
      : `${problems.length} problems:\n${problems
          .slice(0, 60)
          .map(
            (one) =>
              `${one.path}:${one.line}:${one.column} ${one.severity} ${one.code} ${one.message}`,
          )
          .join('\n')}`;
  }

  private search(words: string): void {
    const asked = words.trim().toLowerCase();
    if (asked === '') return fill(this.foundLines);
    const found: HTMLElement[] = [];
    for (const [path, text] of Object.entries(this.sources)) {
      if (found.length >= 400) break;
      text.split('\n').forEach((line, i) => {
        if (found.length >= 400 || !line.toLowerCase().includes(asked)) return;
        found.push(
          h(
            'button',
            { class: 'log-line', on: { click: () => void this.show(path, i + 1) } },
            icon('right', 12),
            h('span', null, h('b', null, `${path}:${i + 1}`), ` ${line.trim().slice(0, 300)}`),
          ),
        );
      });
    }
    fill(
      this.foundLines,
      found.length === 0
        ? h('p', { class: 'empty is-lead' }, 'No line of the code has that.')
        : found,
    );
  }

  private log(line: Extract<LiveSaid, { say: 'log' }>): void {
    this.logs.push(line);
    if (this.logs.length > 1000) this.logs.shift();
    const near =
      this.consoleLines.scrollHeight -
        this.consoleLines.scrollTop -
        this.consoleLines.clientHeight <
      30;
    this.consoleLines.append(
      giveMenu(
        h(
          'div',
          { class: `log-line is-${line.level}` },
          icon(line.level === 'info' ? 'right' : line.level === 'error' ? 'error' : 'warning', 12),
          h('span', null, line.text),
        ),
        () => [copyEntry('Copy this line', () => line.text)],
        true,
      ),
    );
    while (this.consoleLines.childElementCount > 1000)
      this.consoleLines.firstElementChild?.remove();
    if (near) this.consoleLines.scrollTop = this.consoleLines.scrollHeight;
    if (line.level === 'error')
      this.bottom.count('console', this.logs.filter((one) => one.level === 'error').length, true);
  }

  // ---------------------------------------------------------------- the running game

  private readonly address = h('input', {
    class: 'field',
    attrs: {
      type: 'url',
      placeholder: 'http://localhost:5173/',
      'aria-label': 'Where the game runs',
      spellcheck: 'false',
    },
  });
  private readonly said = h('small', { class: 'empty' });
  private readonly cost = h('small', { class: 'empty' });
  private readonly notRunning = h('div', { class: 'run-none' });
  private readonly cover = h('div', { class: 'run-cover', hidden: true });
  private readonly eye = new Eye();
  private looksFree = false;
  private rate = 1;

  private stage(): HTMLElement {
    const go = (): void => {
      const said = this.address.value.trim();
      const url = /^https?:/.test(said) ? said : `http://${said}`;
      if (!isLocal(url)) {
        tell('A project runs on this computer: http://localhost and a port.', 'bad');
        return;
      }
      this.start(url);
    };
    this.address.addEventListener('keydown', (event) => event.key === 'Enter' && go());
    const takeEye = h('button', {
      class: 'button is-small',
      title:
        'Look from anywhere, and leave the game’s camera where the game has it. What the game itself leaves out of its picture is not there from here either',
    });
    const drawEye = (): void =>
      fill(takeEye, icon('eye', 14), this.looksFree ? 'Give the camera back' : 'Take the camera');
    takeEye.addEventListener('click', () => {
      this.setFree(!this.looksFree);
      drawEye();
    });
    drawEye();
    const pick = h(
      'button',
      {
        class: 'button is-small',
        title: 'Then press on something in the game, and it is found under What is drawn',
        on: { click: () => this.pickNext() },
      },
      icon('select', 14),
      'What is that?',
    );
    this.listenToCover();
    return h(
      'div',
      { class: 'run' },
      h(
        'div',
        { class: 'run-bar' },
        this.address,
        h('button', { class: 'button is-small', on: { click: go } }, 'Open'),
        h(
          'button',
          {
            class: 'tool',
            title: 'Load it again',
            on: { click: () => (this.url === '' ? go() : this.start(this.url)) },
          },
          icon('refresh', 14),
        ),
        takeEye,
        pick,
        h('span', { class: 'run-said' }, this.cost, this.said),
      ),
      h('div', { class: 'run-view' }, this.running.element, this.cover, this.notRunning),
    );
  }

  /**
   * Find the game where it was, or where the command says it is, and show how to start it where it is nowhere. `asked` is
   * that somebody pressed for it: a browser that wants to know whether a page may reach this computer is let ask only then.
   */
  private async run(asked = false): Promise<void> {
    const may = await mayReach();
    if (may === 'granted' || (may === 'prompt' && asked)) {
      const here = await announced(may === 'prompt' ? 60_000 : 900);
      const mine =
        here.find((one) => one.name === this.files.root.name) ??
        (here.length === 1 ? here[0] : undefined);
      if (mine !== undefined) return this.start(mine.url);
      if (asked && this.url !== '') return this.start(this.url);
    }
    this.address.value = this.url;
    const again = h(
      'button',
      {
        class: 'button is-main',
        on: {
          click: () =>
            void (COMMAND === null && this.url !== '' ? this.start(this.url) : this.run()),
        },
      },
      'It runs now',
    );
    fill(
      this.notRunning,
      h('h2', null, 'Start the game'),
      ...(COMMAND === null
        ? [
            h(
              'p',
              null,
              'In a terminal, in the folder of the project, by its own command. Then say its address above, or press here where it is the one you used last.',
            ),
            again,
          ]
        : [
            h(
              'p',
              null,
              'In a terminal, in the folder of the project. It runs as it always does, and the studio can see into it:',
            ),
            h(
              'button',
              {
                class: 'live-command',
                title: 'Copy it',
                on: {
                  click: () =>
                    void navigator.clipboard
                      .writeText(COMMAND ?? '')
                      .then(() => tell('Copied.', 'good')),
                },
              },
              COMMAND,
            ),
            again,
            h(
              'p',
              { class: 'empty' },
              'Or start it with its own command and say its address above. It is shown all the same, and its light and what it draws cannot be turned from here.',
            ),
          ]),
    );
    if (may !== 'granted')
      this.notRunning.append(
        h(
          'p',
          { class: 'empty' },
          may === 'prompt'
            ? 'Your browser will ask whether this page may reach apps on this device. That is your game: allow it.'
            : 'Your browser keeps this page from reaching this computer, where the game runs. Allow it in the settings of this site, beside the address, and load the page again.',
        ),
      );
    this.notRunning.hidden = false;
  }

  private start(url: string): void {
    this.url = url;
    this.address.value = url;
    this.notRunning.hidden = true;
    this.said.textContent = '';
    this.cost.textContent = '';
    this.running.open(url);
    void rememberProgram(this.library, { ...this.known, url, opened: Date.now() });
  }

  private setFree(free: boolean): void {
    this.looksFree = free;
    this.cover.hidden = !free;
    const from = this.live.eye;
    if (!free) return this.running.ask({ ask: 'eye', eye: null });
    if (from !== null) {
      this.eye.yaw = from.yaw;
      this.eye.pitch = from.pitch;
      this.eye.fov = from.fovYDeg;
      const far = Math.max(0.5, Math.min(60, from.ahead ?? 5));
      this.eye.distance = far;
      const { forward } = this.eye;
      from.position.forEach((n, k) => (this.eye.focus[k] = n + (forward[k] as number) * far));
    }
    this.sendEye();
  }

  private sendEye(): void {
    const { eye } = this;
    this.running.ask({
      ask: 'eye',
      eye: { position: eye.position, yaw: eye.yaw, pitch: eye.pitch, roll: 0, fovYDeg: eye.fov },
    });
  }

  private picking = false;
  private pickNext(): void {
    this.picking = true;
    this.cover.hidden = false;
    this.cover.classList.add('is-picking');
    this.side.show('live');
  }

  /** A sheet over the game while its camera is ours, since a press on a page of another address is never heard here. */
  private listenToCover(): void {
    const { cover, eye } = this;
    cover.addEventListener('contextmenu', (event) => event.preventDefault());
    cover.addEventListener('pointerdown', (event) => {
      if (this.picking) {
        const box = cover.getBoundingClientRect();
        this.running.ask({
          ask: 'pick',
          x: (event.clientX - box.left) / box.width,
          y: (event.clientY - box.top) / box.height,
        });
        this.picking = false;
        cover.classList.remove('is-picking');
        cover.hidden = !this.looksFree;
        return;
      }
      cover.setPointerCapture(event.pointerId);
      let [x, y] = [event.clientX, event.clientY];
      const move = (next: PointerEvent): void => {
        const [dx, dy] = [next.clientX - x, next.clientY - y];
        [x, y] = [next.clientX, next.clientY];
        if (event.button === 2) eye.look(dx, dy);
        else if (event.button === 1 || event.shiftKey) eye.slide(dx, dy, cover.clientHeight);
        else eye.orbit(dx, dy);
        this.sendEye();
      };
      cover.addEventListener('pointermove', move);
      const end = (): void => cover.removeEventListener('pointermove', move);
      cover.addEventListener('pointerup', end, { once: true });
      cover.addEventListener('pointercancel', end, { once: true });
    });
    cover.addEventListener(
      'wheel',
      (event) => {
        event.preventDefault();
        eye.zoom(event.deltaY);
        this.sendEye();
      },
      { passive: false },
    );
  }

  private timeButtons(): Child {
    const hold = h('button', { class: 'button is-main play' });
    const step = h(
      'button',
      {
        class: 'tool',
        title: 'One frame on',
        on: { click: () => this.running.ask({ ask: 'step', ms: 1000 / 60 }) },
      },
      icon('step'),
    );
    const speed: HTMLButtonElement = h(
      'button',
      {
        class: 'tool',
        title: 'How fast time goes',
        on: { click: () => ratesMenu(speed, this.rate, (rate) => (this.setRate(rate), draw())) },
      },
      icon('clock', 15),
    );
    const draw = (): void => {
      const held = this.rate === 0;
      fill(hold, icon(held ? 'play' : 'pause', 14), held ? 'Let it go on' : 'Hold it still');
      step.hidden = !held;
    };
    hold.addEventListener('click', () => {
      this.setRate(this.rate === 0 ? 1 : 0);
      draw();
    });
    draw();
    return [speed, hold, step];
  }

  private setRate(rate: number): void {
    this.rate = rate;
    this.running.ask({ ask: 'rate', rate });
  }

  // ---------------------------------------------------------------- the whole

  private projectMenu(parts: ProgramParts): MenuEntry[] {
    return [
      { label: 'New file…', icon: 'add', act: () => void this.newFile('src/') },
      { label: 'Look at the folder again', icon: 'refresh', act: () => void this.follow() },
      { label: 'Check-up', icon: 'wand', act: () => this.bottom.show('fit') },
      'line',
      { label: 'Light or dark', icon: 'sun', act: switchTheme },
      { label: 'All projects…', icon: 'folderOpen', act: parts.home },
    ];
  }

  commands(): Command[] {
    return [
      {
        name: 'Find anything',
        icon: 'search',
        keys: 'Mod K',
        also: 'Mod P',
        act: () => openPalette(this.commands()),
        anywhere: true,
      },
      {
        name: 'Save',
        icon: 'check',
        keys: 'Mod S',
        anywhere: true,
        act: () => void this.open.get(this.middle.current)?.save(),
      },
      {
        name: 'Find in the code',
        icon: 'search',
        keys: 'Mod Shift F',
        anywhere: true,
        act: () => this.bottom.show('search'),
      },
      { name: 'The game', icon: 'game', act: () => this.middle.show('game') },
      { name: 'Ask the agent', icon: 'agent', keys: 'Mod J', act: () => this.side.show('agent') },
      { name: 'Light or dark', icon: 'sun', act: switchTheme },
      ...Object.keys(this.sources).map((path): Command => ({
        name: `Open ${path}`,
        icon: faceOf(path),
        act: () => void this.show(path),
      })),
      ...[...this.files.paths]
        .filter((path) => !SOURCE.test(path) && WORDS.test(path))
        .slice(0, 400)
        .map((path): Command => ({
          name: `Open ${path}`,
          icon: faceOf(path),
          act: () => void this.show(path),
        })),
    ];
  }

  anywhere(): MenuEntry[] {
    return [
      {
        label: `Find anything (${keysSaid('Mod K')})`,
        icon: 'search',
        act: () => openPalette(this.commands()),
      },
    ];
  }

  dispose(): void {
    clearInterval(this.timer);
    this.running.dispose();
    this.agent.dispose();
    this.coder.dispose();
    for (const one of this.open.values()) one.dispose();
  }
}
