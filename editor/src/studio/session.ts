/**
 * The project that is open: its document, its files, what is selected, and everybody who wants to know.
 *
 * Every panel reads from here and changes through `change`, so a press in the scene tree, a drag in the viewport and
 * an agent's tool are one kind of thing: a change with a name, that can be taken back.
 */
import {
  GameDocument,
  applyEdits,
  shaped,
  compileScripts,
  flowWatch,
  watchedScript,
  componentKind,
  entitiesAt,
  idFrom,
  isScripted,
  mainOf,
  referencesIn,
  touches,
  kindsOfShaders,
  shaderKinds,
  useOwnKinds,
  validate,
} from '@driftengine/game';
import { siblingsOf } from '@driftengine/game/player';
import type {
  CodeBundle,
  CompiledShaders,
  Change,
  CodeProblem,
  CompiledScripts,
  Edit,
  EditPath,
  EntityData,
  FieldValue,
  Place,
  Problem,
  ProjectData,
} from '@driftengine/game';
import type { AssetSource, LogLine } from '@driftengine/game/player';
import type { Library, StoredProject } from './store/library.ts';
import { compiler } from './code/compiler.ts';
import type { CodeAsks } from './code/compiler.ts';
import { applyText } from './code/text.ts';
import { NO_CODE, componentsUsed, runCode } from './code/now.ts';
import { ShaderMaker } from './shading/make.ts';
import type { CodeNow } from './code/now.ts';
import { FolderLink, handleAccess } from './store/folder.ts';
import type { FolderAccess, FolderRead } from './store/folder.ts';

export interface SessionEvents {
  change: readonly EditPath[];
  select: readonly string[];
  /** Another scene or prefab is being worked on. */
  place: Place;
  scripts: CompiledScripts;
  /** The game's own code was made again, or may run now, or something more is known to be wrong with it. */
  code: CodeNow;
  /** The game's shaders were made again. */
  shaders: CompiledShaders;
  problems: readonly Problem[];
  assets: undefined;
  /** A file was put over another of the same name. */
  replaced: string;
  saved: 'saving' | 'saved' | 'failed';
  log: LogLine | null;
  play: 'playing' | 'paused' | 'stopped';
  /** It may not be changed for now, or may be again. */
  locked: boolean;
}

const NO_SHADERS: CompiledShaders = { shaders: [], problems: [] };
const NO_SCRIPTS: CompiledScripts = { scripts: [], diagnostics: [], components: [] };

export class Session {
  readonly doc: GameDocument;
  readonly assets: Map<string, Blob>;
  /** Files put over ones of the same name since the last save, which a folder has the old ones of. */
  private readonly replaced = new Set<string>();
  place: Place;
  selection: readonly string[] = [];
  scripts: CompiledScripts = NO_SCRIPTS;
  code: CodeNow = NO_CODE;
  shaders: CompiledShaders = NO_SHADERS;
  problems: readonly Problem[] = [];
  readonly logs: LogLine[] = [];
  folder: FolderLink | null = null;
  playing: SessionEvents['play'] = 'stopped';
  /** The timeline that is recording, and the moment its keys go to. */
  recording: { readonly timeline: string; readonly at: number } | null = null;
  private readonly listeners = new Map<keyof SessionEvents, Set<(value: never) => void>>();
  private saver: ReturnType<typeof setTimeout> | undefined;
  private compiler: ReturnType<typeof setTimeout> | undefined;
  private checker: ReturnType<typeof setTimeout> | undefined;
  private compiling = 0;
  private closed = false;

  constructor(
    readonly library: Library,
    readonly stored: StoredProject,
    assets: Map<string, Blob>,
    readonly coder: CodeAsks = compiler,
  ) {
    this.assets = assets;
    this.doc = new GameDocument(stored.data);
    this.place = [
      'scenes',
      stored.data.scenes[stored.data.game.start] === undefined
        ? (Object.keys(stored.data.scenes)[0] ?? 'main')
        : stored.data.game.start,
    ];
    this.doc.listen((paths) => this.changed(paths));
    this.compileSoon(0);
    if (this.hasCode) this.codeSoon(0);
    else this.tellKinds();
    if (Object.keys(stored.data.shaders).length > 0) this.shadeSoon(0);
    this.checkSoon(0);
  }

  get project(): ProjectData {
    return this.doc.project;
  }

  /** The entities of the scene or the prefab being worked on. */
  get entities(): Readonly<Record<string, EntityData>> {
    return entitiesAt(this.project, this.place);
  }

  get source(): AssetSource {
    return { read: (path) => Promise.resolve(this.assets.get(path) ?? null) };
  }

  siblings = (path: string): string[] => siblingsOf(this.project, path);

  on<K extends keyof SessionEvents>(
    name: K,
    listener: (value: SessionEvents[K]) => void,
  ): () => void {
    let all = this.listeners.get(name);
    if (all === undefined) this.listeners.set(name, (all = new Set()));
    all.add(listener as (value: never) => void);
    return () => all.delete(listener as (value: never) => void);
  }

  emit<K extends keyof SessionEvents>(name: K, value: SessionEvents[K]): void {
    for (const listener of [...(this.listeners.get(name) ?? [])])
      (listener as (value: SessionEvents[K]) => void)(value);
  }

  // ---------------------------------------------------------------- changes

  private isLocked = false;
  /**
   * Whether it is only to be looked at. Whoever locks it is who refuses the changes, with their own words for why; this is
   * for what would let somebody write something that is then not taken.
   */
  get locked(): boolean {
    return this.isLocked;
  }
  set locked(locked: boolean) {
    if (locked === this.isLocked) return;
    this.isLocked = locked;
    this.emit('locked', locked);
  }

  /** Files somebody else may have written are being taken in. */
  private taking = false;

  change(change: Change): boolean {
    const { hasCode } = this;
    const done = this.doc.apply(
      this.recording === null ? change : this.recorded(change, this.recording),
    );
    /* The first code of a project that had none was written here, so whoever did has nothing to be asked. */
    if (done && !hasCode && this.hasCode && !this.taking) this.stored.trusted = true;
    return done;
  }

  /** While a timeline records, what would change a thing in the file becomes a key of it at the playhead instead. */
  private recorded(change: Change, where: NonNullable<Session['recording']>): Change {
    const timeline = this.project.timelines[where.timeline];
    if (timeline === undefined) return change;
    const tracks = timeline.tracks.map((track) => ({ ...track, keys: [...track.keys] }));
    let took = false;
    const rest = change.edits.filter((edit) => {
      if (!('set' in edit)) return true;
      const [kind, id, part, thing, name, type, field] = edit.set as readonly string[];
      if (kind !== this.place[0] || id !== this.place[1]) return true;
      let target = thing ?? '';
      let property: string | null = null;
      if (
        part === 'entities' &&
        edit.set.length === 5 &&
        ['position', 'rotation', 'scale'].includes(name ?? '')
      )
        property = name as string;
      else if (part === 'entities' && name === 'components' && field !== undefined)
        property = `${type}.${field}`;
      else if (part === 'world' && thing !== undefined) [target, property] = ['', `world.${thing}`];
      if (property === null) return true;
      let track = tracks.find((one) => one.target === target && one.property === property);
      if (track === undefined) tracks.push((track = { target, property, keys: [] }));
      track.keys = [
        ...track.keys.filter((key) => Math.abs(key.at - where.at) > 0.004),
        { at: where.at, value: edit.to as FieldValue, ease: 'both' as const },
      ].sort((a, b) => a.at - b.at);
      took = true;
      return false;
    });
    if (!took) return change;
    return {
      ...change,
      edits: [...rest, { set: ['timelines', where.timeline, 'tracks'], to: tracks }],
    };
  }

  /** The same for somebody who may be wrong about what a project is: refused, in words, where it would not be one. */
  changeSafely(change: Change): string | null {
    let next: ProjectData;
    try {
      next = applyEdits(this.project, change.edits).project;
    } catch (error) {
      return error instanceof Error ? error.message : String(error);
    }
    const made = shaped(next);
    if ('why' in made) return made.why;
    this.doc.apply(change);
    return null;
  }

  undo(): void {
    this.doc.undo();
  }

  redo(): void {
    this.doc.redo();
  }

  private changed(paths: readonly EditPath[]): void {
    const kept = this.selection.filter((id) => this.entities[id] !== undefined);
    if (this.project[this.place[0]][this.place[1]] === undefined)
      this.open(['scenes', Object.keys(this.project.scenes)[0] ?? 'main']);
    else if (kept.length !== this.selection.length) this.select(kept);
    this.emit('change', paths);
    if (touches(paths, 'scripts')) this.compileSoon(250);
    if (touches(paths, 'code')) this.codeSoon(250);
    if (touches(paths, 'shaders')) this.shadeSoon(250);
    this.checkSoon(300);
    this.saveSoon();
  }

  // ---------------------------------------------------------------- selection

  select(ids: readonly string[], add = false): void {
    const next = add
      ? ids.every((id) => this.selection.includes(id))
        ? this.selection.filter((id) => !ids.includes(id))
        : [...new Set([...this.selection, ...ids])]
      : [...ids];
    if (next.length === this.selection.length && next.every((id, i) => id === this.selection[i]))
      return;
    this.selection = next;
    this.emit('select', next);
  }

  open(place: Place): void {
    if (place[0] === this.place[0] && place[1] === this.place[1]) return;
    this.place = place;
    this.selection = [];
    this.emit('place', place);
    this.emit('select', []);
  }

  // ---------------------------------------------------------------- files

  /** A name for a file that no other has, as near to the one asked for as a file can be called. */
  private freePath(name: string, but?: string): string {
    const clean =
      name
        .normalize('NFC')
        .replace(/[^\p{L}\p{N}._ -]+/gu, '-')
        .replace(/^[. ]+/, '') || 'file';
    const dot = clean.lastIndexOf('.');
    const [stem, ending] = dot > 0 ? [clean.slice(0, dot), clean.slice(dot)] : [clean, ''];
    let path = `assets/${clean}`;
    for (let n = 2; path !== but && this.project.assets[path] !== undefined; n += 1)
      path = `assets/${stem}-${n}${ending}`;
    return path;
  }

  /** Put a file in the project, under a name nothing else has. Answers the name. */
  async addAsset(
    name: string,
    blob: Blob,
    kind: ProjectData['assets'][string]['kind'],
  ): Promise<string> {
    const path = this.freePath(name);
    /* Kept before it is in the project: where there is no room for it, the project is as it was. */
    await this.library.putAsset(this.stored.id, path, blob);
    this.assets.set(path, blob);
    this.change({
      label: `Add ${path.replace('assets/', '')}`,
      edits: [{ set: ['assets', path], to: { kind, size: blob.size } }],
    });
    this.emit('assets', undefined);
    return path;
  }

  /** Take a file out. Its bytes stay until the project is closed, so taking it out can be taken back. */
  removeAsset(path: string): void {
    this.change({
      label: `Remove ${path.replace('assets/', '')}`,
      edits: [{ remove: ['assets', path] }],
    });
    this.emit('assets', undefined);
  }

  /** Call a file something else, everywhere it is named. Answers the name it was given. */
  async renameAsset(path: string, name: string): Promise<string> {
    const blob = this.assets.get(path);
    const about = this.project.assets[path];
    if (about === undefined) return path;
    const next = this.freePath(name, path);
    if (next === path) return path;
    if (blob !== undefined) {
      this.assets.set(next, blob);
      await this.library.putAsset(this.stored.id, next, blob);
    }
    this.change({
      label: `Rename ${path.replace('assets/', '')}`,
      edits: [
        { set: ['assets', next], to: about },
        ...referencesIn(this.project)
          .filter((one) => one.kind === 'asset' && one.value === path)
          .map((one) => ({ set: one.path, to: next })),
        { remove: ['assets', path] },
      ],
    });
    this.emit('assets', undefined);
    return next;
  }

  /** The same for a script, which things follow by what is in it and not by its name. */
  renameScript(path: string, name: string): string {
    const text = this.project.scripts[path];
    if (text === undefined) return path;
    const taken = Object.fromEntries(
      Object.keys(this.project.scripts)
        .filter((one) => one !== path)
        .map((one) => [one.slice(8, -4), true]),
    );
    const next = `scripts/${idFrom(name, taken)}.drs`;
    if (next === path) return path;
    this.change({
      label: `Rename ${path.replace('scripts/', '')}`,
      edits: [
        { set: ['scripts', next], to: text },
        { remove: ['scripts', path] },
        /* Where its nodes were put goes with it. */
        ...(this.project.drawings?.[path] === undefined
          ? []
          : [
              { set: ['drawings', next], to: this.project.drawings[path] },
              { remove: ['drawings', path] },
            ]),
      ],
    });
    return next;
  }

  /** The same for a file of the code, and the imports of it follow. */
  async renameCode(path: string, to: string): Promise<string> {
    const { code } = this.project;
    const text = code[path];
    if (text === undefined || to === path || code[to] !== undefined) return path;
    await this.coder.update(code);
    const edits = new Map<string, string>(Object.entries({ [to]: text }));
    for (const { path: file, edits: made } of await this.coder.moved(path, to)) {
      const at = file === path ? to : file;
      edits.set(at, applyText(edits.get(at) ?? code[file] ?? '', made));
    }
    this.change({
      label: `Rename ${path.replace('code/', '')}`,
      edits: [
        ...[...edits].map(([at, words]): Edit => ({ set: ['code', at], to: words })),
        { remove: ['code', path] },
      ],
    });
    return to;
  }

  private livingAssets(): Map<string, Blob> {
    return new Map([...this.assets].filter(([path]) => this.project.assets[path] !== undefined));
  }

  /** Another version of the whole project, from a folder somebody else wrote in or an agent's archive. */
  async adopt(
    data: ProjectData,
    assets: ReadonlyMap<string, Blob>,
    label = 'Change in the folder',
  ): Promise<void> {
    const made = shaped(data);
    if ('why' in made) {
      this.log({ level: 'error', text: `The files were not taken: ${made.why}`, thing: null });
      return;
    }
    for (const [path, blob] of assets) {
      await this.take(path, blob);
    }
    this.taking = true;
    try {
      this.adoptProject(made.project, label);
    } finally {
      this.taking = false;
    }
    this.emit('assets', undefined);
  }

  /** Put a file where it is named, over whatever was there. */
  async putFile(path: string, blob: Blob): Promise<void> {
    this.replaced.add(path);
    await this.take(path, blob);
    this.emit('assets', undefined);
  }

  private async take(path: string, blob: Blob): Promise<void> {
    const known = this.assets.has(path);
    this.assets.set(path, blob);
    await this.library.putAsset(this.stored.id, path, blob);
    if (known) this.emit('replaced', path);
  }

  /** Make the project this one, as the changes between the two and not as another project. */
  adoptProject(data: ProjectData, label: string, merge?: string): void {
    const same = (a: unknown, b: unknown): boolean => JSON.stringify(a) === JSON.stringify(b);
    const edits: Edit[] = [];
    for (const part of [
      'game',
      'scenes',
      'prefabs',
      'timelines',
      'moves',
      'screens',
      'materials',
      'animations',
      'scripts',
      'code',
      'shaders',
      'assets',
    ] as const) {
      const [from, to] = [this.project[part], data[part]] as unknown as [
        Record<string, unknown>,
        Record<string, unknown>,
      ];
      if (part === 'game') {
        if (!same(from, to)) edits.push({ set: ['game'], to });
        continue;
      }
      for (const key of Object.keys(to))
        if (!same(from[key], to[key])) edits.push({ set: [part, key], to: to[key] });
      for (const key of Object.keys(from))
        if (to[key] === undefined) edits.push({ remove: [part, key] });
    }
    if (edits.length > 0) this.change({ label, edits, merge });
  }

  // ---------------------------------------------------------------- scripts and problems

  /** What is there to be put on a thing beside our own: what the code makes, and each shader. */
  private tellKinds(): void {
    useOwnKinds([
      ...(this.code.game?.components ?? []),
      ...shaderKinds(this.shaders.shaders),
      /* One that is not right yet keeps its name and its fields, so that nothing that wears it is a mistake meanwhile. */
      ...kindsOfShaders(this.project.shaders).filter(
        (one) => !this.shaders.shaders.some((each) => each.type === one.type),
      ),
    ]);
  }

  private readonly maker = new ShaderMaker();
  private shading = 0;
  private shaderWaits: ReturnType<typeof setTimeout> | undefined;

  private shadeSoon(wait: number): void {
    clearTimeout(this.shaderWaits);
    this.shaderWaits = setTimeout(() => void this.shade(), wait);
  }

  /** Make the game's shaders again, those that changed. One that is wrong goes on as it last was right. */
  async shade(): Promise<CompiledShaders> {
    clearTimeout(this.shaderWaits);
    const turn = (this.shading += 1);
    try {
      const made = await this.maker.make(this.project.shaders);
      if (turn !== this.shading || this.closed) return this.shaders;
      this.shaders = made;
      this.tellKinds();
      this.emit('shaders', made);
      this.checkSoon(0);
    } catch (error) {
      this.log({
        level: 'error',
        text: `The shaders: ${error instanceof Error ? error.message : String(error)}`,
        thing: null,
      });
    }
    return this.shaders;
  }

  /** The scripts that are open as nodes, which are watched when the game is played. */
  private readonly drawnNow = new Set<string>();
  /** Of the game that is played, each script that is watched: as it was then, and under which number each of its nodes is seen. See `flow/watch.ts`. */
  watching: ReadonlyMap<
    string,
    { readonly source: string; readonly numbers: ReadonlyMap<string, number> }
  > = new Map();
  watches(path: string, on: boolean): void {
    if (on) this.drawnNow.add(path);
    else this.drawnNow.delete(path);
  }

  /** The scripts for the game that is about to be played, those that are open as nodes with the words in them they are watched by. */
  async compilePlayed(): Promise<CompiledScripts> {
    const plain = await this.compile();
    this.watching = new Map();
    const open = [...this.drawnNow].filter(
      (path) =>
        this.project.scripts[path] !== undefined &&
        !plain.diagnostics.some((one) => one.path === path && one.severity === 'error'),
    );
    if (open.length === 0) return plain;
    const [{ parse }, { engineRegistry }] = await Promise.all([
      import('driftscript/compiler'),
      import('@driftengine/script'),
    ]);
    const options = {
      parse: (source: string) => parse(source, 'script.drs'),
      calls: engineRegistry().all(),
    };
    /* With what everything is, and where that does not compile with the steps alone. */
    for (const steps of [false, true]) {
      const watching = new Map<string, { source: string; numbers: ReadonlyMap<string, number> }>();
      const sources = { ...this.project.scripts };
      let first = 0;
      for (const path of open) {
        const source = sources[path] as string;
        const watched = watchedScript(source, options, first, steps);
        first = watched.next;
        sources[path] = watched.source;
        watching.set(path, { source, numbers: watched.numbers });
      }
      const made = await compileScripts(sources);
      if (made.diagnostics.some((one) => one.severity === 'error' && open.includes(one.path)))
        continue;
      flowWatch.clear();
      this.watching = watching;
      return { ...made, diagnostics: plain.diagnostics };
    }
    return plain;
  }

  private compileSoon(wait: number): void {
    clearTimeout(this.compiler);
    this.compiler = setTimeout(() => void this.compile(), wait);
  }

  async compile(): Promise<CompiledScripts> {
    const turn = (this.compiling += 1);
    const made = await compileScripts(this.project.scripts);
    if (turn !== this.compiling || this.closed) return this.scripts;
    this.scripts = made;
    this.emit('scripts', made);
    this.checkSoon(0);
    return made;
  }

  // ---------------------------------------------------------------- the game's own code

  get hasCode(): boolean {
    return mainOf(this.project.code) !== null;
  }

  private coding = 0;
  private coderWaits: ReturnType<typeof setTimeout> | undefined;
  /** What is wrong with the code beyond its grammar, which takes longer to find. */
  private kinds: readonly CodeProblem[] = [];

  private codeSoon(wait: number): void {
    clearTimeout(this.coderWaits);
    this.coderWaits = setTimeout(() => void this.compileCode(), wait);
  }

  /** Let the game's code run in this browser, from now on and for this project. */
  async trust(): Promise<void> {
    this.stored.trusted = true;
    this.saveSoon();
    await this.compileCode();
  }

  /**
   * The game's code as its players are sent it, where it is published: without its maker's comments, and with no map. Null
   * where there is none, or where it does not compile; `compileCode` says why.
   */
  async codeForPlayers(): Promise<CodeBundle | null> {
    if (!this.hasCode) return null;
    await this.coder.update(this.project.code);
    const { bundle, problems } = await this.coder.bundleForPlayers();
    return problems.length > 0 ? null : bundle;
  }

  /** Make the game's code again and run it. `all` waits until everything wrong with it is known. */
  async compileCode(all = false): Promise<CodeNow> {
    clearTimeout(this.coderWaits);
    this.coding += 1;
    const turn = this.coding;
    const late = (): boolean => turn !== this.coding || this.closed;
    if (!this.hasCode) {
      if (this.code !== NO_CODE) this.setCode(NO_CODE, []);
      return this.code;
    }
    try {
      await this.coder.update(this.project.code);
      const { bundle, problems } = await this.coder.bundle();
      if (late()) return this.code;
      let now: CodeNow;
      if (bundle === null) now = { ...this.code, problems };
      else if (this.stored.trusted !== true)
        now = { bundle, game: null, problems: [], waiting: true };
      else if (this.code.game !== null && bundle.code === this.code.bundle?.code)
        now = { ...this.code, problems: [] };
      else now = await runCode(bundle, this.code);
      if (late()) return this.code;
      this.setCode(now, problems.length > 0 ? [] : this.kinds);
      const checked = this.coder.problems().then((found) => {
        if (!late()) this.setCode(this.code, found);
      });
      if (all) await checked;
      else void checked.catch(() => undefined);
    } catch (error) {
      if (!late())
        this.log({
          level: 'error',
          text: error instanceof Error ? error.message : String(error),
          thing: null,
        });
    }
    return this.code;
  }

  private setCode(now: CodeNow, kinds: readonly CodeProblem[]): void {
    const same = now === this.code;
    this.code = now;
    this.kinds = kinds;
    if (!same) this.tellKinds();
    this.emit('code', now);
    this.checkSoon(0);
  }

  /** Everything wrong with the code, each once: a mistake of grammar is found by both that look. */
  get codeProblems(): readonly CodeProblem[] {
    const known = new Set(this.kinds.map((one) => `${one.path}:${one.line}:${one.code}`));
    return [
      ...this.code.problems.filter((one) => !known.has(`${one.path}:${one.line}:${one.code}`)),
      ...this.kinds,
    ];
  }

  // ---------------------------------------------------------------- what is wrong

  private checkSoon(wait: number): void {
    clearTimeout(this.checker);
    this.checker = setTimeout(() => this.checkNow(), wait);
  }

  checkNow(): void {
    clearTimeout(this.checker);
    const named = new Set(this.scripts.components.map((one) => one.name));
    const written: Problem[] = this.scripts.diagnostics.map((one) => ({
      severity: one.severity,
      message: `${one.path.replace('scripts/', '')}:${one.line} ${one.message}`,
      path: ['scripts', one.path, one.line],
    }));
    written.push(
      ...this.codeProblems.map((one): Problem => ({
        severity: one.severity,
        message: `${one.path.replace('code/', '')}:${one.line} ${one.message}`,
        path: ['code', one.path, one.line],
      })),
    );
    written.push(
      ...this.shaders.problems.map((one): Problem => ({
        severity: 'error',
        message: `${one.path.replace('shaders/', '')}:${one.line} ${one.message}${one.by === undefined ? '' : one.by === 'webgpu' ? ' (WebGPU)' : ' (WebGL2)'}`,
        path: ['shaders', one.path, one.line],
      })),
    );
    /* What its own code adds is known once that has run, and until then it is no mistake to use it. */
    if (this.hasCode && this.code.game === null)
      for (const type of componentsUsed(this.project))
        if (componentKind(type) === undefined && !isScripted(type)) named.add(type);
    /* What is wrong in a shader's words is found here by its line, and by the check as well. */
    this.problems = [
      ...written,
      ...validate(this.project, named).filter(
        (one) =>
          one.path[0] !== 'shaders' ||
          !this.shaders.problems.some((each) => each.path === one.path[1]),
      ),
    ];
    this.emit('problems', this.problems);
  }

  log(line: LogLine): void {
    this.logs.push(line);
    if (this.logs.length > 500) this.logs.shift();
    this.emit('log', line);
  }

  clearLog(): void {
    this.logs.length = 0;
    this.emit('log', null);
  }

  setPlaying(state: SessionEvents['play']): void {
    if (state === this.playing) return;
    this.playing = state;
    this.emit('play', state);
  }

  // ---------------------------------------------------------------- saving

  private saveSoon(): void {
    this.emit('saved', 'saving');
    clearTimeout(this.saver);
    this.saver = setTimeout(() => void this.save(), 600);
  }

  /** Write it where it is kept. Answers whether it was: what went wrong is in the console and at the top. */
  async save(): Promise<boolean> {
    clearTimeout(this.saver);
    this.stored.data = this.project;
    this.stored.name = this.project.game.name;
    this.stored.updated = Date.now();
    const replaced = new Set(this.replaced);
    this.replaced.clear();
    try {
      await this.library.save(this.stored);
      const left = await this.folder?.write(this.project, this.livingAssets(), replaced);
      for (const path of left ?? [])
        this.log({
          level: 'warning',
          text: `${path} was changed here and not written: what is in the folder cannot be read. Mend it there first.`,
          thing: null,
        });
      this.emit('saved', 'saved');
      return true;
    } catch (error) {
      for (const path of replaced) this.replaced.add(path);
      this.emit('saved', 'failed');
      this.log({
        level: 'error',
        text: `The project could not be saved: ${error instanceof Error ? error.message : String(error)}`,
        thing: null,
      });
      return false;
    }
  }

  /**
   * Keep the project in step with a folder from now on. A folder this browser opened is kept with the project, to be
   * followed again next time; one the editor's command serves is the command's, and is linked again when it starts.
   */
  async link(folder: FileSystemDirectoryHandle | FolderAccess, mine: boolean): Promise<void> {
    this.folder?.stop();
    const served = 'files' in folder;
    const link = new FolderLink(served ? folder : handleAccess(folder));
    const take = async (read: FolderRead): Promise<void> => {
      for (const one of read.problems)
        this.log({ level: 'error', text: `${one.path} ${one.message}`, thing: null });
      await this.adopt(read.project, read.assets);
      link.settle(this.project, read.taken);
    };
    if (await link.hasGame()) {
      const read = await link.read(this.project);
      if (mine) link.overwrite();
      else await take(read);
    }
    this.folder = link;
    if (!served) this.stored.folder = folder;
    await this.save();
    link.watch(
      () => this.project,
      take,
      (message) => {
        this.folder = null;
        this.log({
          level: 'error',
          text: `The folder is no longer followed: ${message}`,
          thing: null,
        });
        this.emit('saved', 'failed');
      },
    );
  }

  unlink(): void {
    this.folder?.stop();
    this.folder = null;
    this.stored.folder = null;
    void this.save();
  }

  async close(): Promise<void> {
    await this.save();
    this.folder?.stop();
    this.closed = true;
    const living = this.project.assets;
    for (const path of this.assets.keys())
      if (living[path] === undefined) await this.library.dropAsset(this.stored.id, path);
    this.listeners.clear();
  }
}
