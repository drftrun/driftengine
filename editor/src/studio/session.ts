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
  entitiesAt,
  touches,
  validate,
} from '@driftengine/game';
import { siblingsOf } from '@driftengine/game/player';
import type {
  Change,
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
import { FolderLink } from './store/folder.ts';
import type { FolderRead } from './store/folder.ts';

export interface SessionEvents {
  change: readonly EditPath[];
  select: readonly string[];
  /** Another scene or prefab is being worked on. */
  place: Place;
  scripts: CompiledScripts;
  problems: readonly Problem[];
  assets: undefined;
  /** A file was put over another of the same name. */
  replaced: string;
  saved: 'saving' | 'saved' | 'failed';
  log: LogLine | null;
  play: 'playing' | 'paused' | 'stopped';
}

const NO_SCRIPTS: CompiledScripts = { scripts: [], diagnostics: [], components: [] };

export class Session {
  readonly doc: GameDocument;
  readonly assets: Map<string, Blob>;
  /** Files put over ones of the same name since the last save, which a folder has the old ones of. */
  private readonly replaced = new Set<string>();
  place: Place;
  selection: readonly string[] = [];
  scripts: CompiledScripts = NO_SCRIPTS;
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

  change(change: Change): boolean {
    return this.doc.apply(this.recording === null ? change : this.recorded(change, this.recording));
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

  /** Put a file in the project, under a name nothing else has. Answers the name. */
  async addAsset(
    name: string,
    blob: Blob,
    kind: ProjectData['assets'][string]['kind'],
  ): Promise<string> {
    const clean =
      name
        .normalize('NFC')
        .replace(/[^\p{L}\p{N}._ -]+/gu, '-')
        .replace(/^[. ]+/, '') || 'file';
    const dot = clean.lastIndexOf('.');
    const [stem, ending] = dot > 0 ? [clean.slice(0, dot), clean.slice(dot)] : [clean, ''];
    let path = `assets/${clean}`;
    for (let n = 2; this.project.assets[path] !== undefined; n += 1)
      path = `assets/${stem}-${n}${ending}`;
    this.assets.set(path, blob);
    await this.library.putAsset(this.stored.id, path, blob);
    this.change({
      label: `Add ${clean}`,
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
    this.adoptProject(made.project, label);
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
      'scripts',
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
    this.problems = [...written, ...validate(this.project, named)];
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

  async save(): Promise<void> {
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
    } catch (error) {
      for (const path of replaced) this.replaced.add(path);
      this.emit('saved', 'failed');
      this.log({
        level: 'error',
        text: `The project could not be saved: ${error instanceof Error ? error.message : String(error)}`,
        thing: null,
      });
    }
  }

  /** Keep the project in step with a folder from now on. */
  async link(folder: FileSystemDirectoryHandle, mine: boolean): Promise<void> {
    this.folder?.stop();
    const link = new FolderLink(folder);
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
    this.stored.folder = folder;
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
