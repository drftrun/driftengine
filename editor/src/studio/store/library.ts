/**
 * Every project of this browser: its document, and its assets apart from it.
 *
 * The document is written whole at each save, since it is kilobytes, and an asset once, since it may be megabytes.
 */
import type { ProjectData } from '@driftengine/game';

export interface StoredProject {
  readonly id: string;
  name: string;
  updated: number;
  data: ProjectData;
  /** A small picture of it, for the shelf. */
  cover: Blob | null;
  /** The folder on this computer it is kept in step with. */
  folder?: FileSystemDirectoryHandle | null;
  /** What a store is told about it, by store. */
  texts?: Readonly<Record<string, Readonly<Record<string, string>>>>;
  /** Pictures taken while it was played, newest last. */
  shots?: readonly Blob[];
  /** The game it is on the hub, once it has been there. */
  online?: { readonly id: string; readonly slug: string; readonly version?: string } | null;
  /** The copy of it on somebody's account: which one, and what it was when the two were last the same. */
  /** The copy on an account: which, how far it had got, and what was in it, to tell whether this one has gone on. */
  cloud?: { readonly id: string; readonly revision: number; readonly said?: string } | null;
}

const request = <T>(asked: IDBRequest<T>): Promise<T> =>
  new Promise((resolve, reject) => {
    asked.onsuccess = () => resolve(asked.result);
    asked.onerror = () => reject(asked.error ?? new Error('the browser refused'));
  });

export class Library {
  private constructor(private readonly db: IDBDatabase) {}

  static async open(name = 'driftengine-studio'): Promise<Library> {
    const asked = indexedDB.open(name, 1);
    asked.onupgradeneeded = () => {
      asked.result.createObjectStore('projects', { keyPath: 'id' });
      asked.result.createObjectStore('assets');
      asked.result.createObjectStore('kept');
    };
    return new Library(await request(asked));
  }

  private store(
    name: 'projects' | 'assets' | 'kept',
    mode: IDBTransactionMode = 'readonly',
  ): IDBObjectStore {
    return this.db.transaction(name, mode).objectStore(name);
  }

  /** The newest first. */
  async list(): Promise<StoredProject[]> {
    const all = (await request(this.store('projects').getAll())) as StoredProject[];
    return all.sort((a, b) => b.updated - a.updated);
  }

  async get(id: string): Promise<StoredProject | null> {
    const found = (await request(this.store('projects').get(id))) as StoredProject | undefined;
    /* One kept before a part of the format existed has that part empty. */
    return found === undefined
      ? null
      : { ...found, data: { ...found.data, moves: found.data.moves ?? {} } };
  }

  async save(project: StoredProject): Promise<void> {
    await request(this.store('projects', 'readwrite').put(project));
  }

  async create(
    data: ProjectData,
    assets: ReadonlyMap<string, Blob> = new Map(),
  ): Promise<StoredProject> {
    const made: StoredProject = {
      id: crypto.randomUUID(),
      name: data.game.name,
      updated: Date.now(),
      data,
      cover: null,
    };
    for (const [path, blob] of assets) await this.putAsset(made.id, path, blob);
    await this.save(made);
    return made;
  }

  async remove(id: string): Promise<void> {
    await request(this.store('assets', 'readwrite').delete(this.range(id)));
    await request(this.store('projects', 'readwrite').delete(id));
  }

  private range(id: string): IDBKeyRange {
    return IDBKeyRange.bound([id, ''], [id, '￿']);
  }

  async putAsset(id: string, path: string, blob: Blob): Promise<void> {
    await request(this.store('assets', 'readwrite').put(blob, [id, path]));
  }

  async dropAsset(id: string, path: string): Promise<void> {
    await request(this.store('assets', 'readwrite').delete([id, path]));
  }

  async assets(id: string): Promise<Map<string, Blob>> {
    const store = this.store('assets');
    const [keys, values] = await Promise.all([
      request(store.getAllKeys(this.range(id))),
      request(store.getAll(this.range(id))),
    ]);
    return new Map(keys.map((key, i) => [(key as [string, string])[1], values[i] as Blob]));
  }

  async duplicate(id: string, name: string): Promise<StoredProject | null> {
    const from = await this.get(id);
    if (from === null) return null;
    const data = structuredClone(from.data);
    data.game.name = name;
    return this.create(data, await this.assets(id));
  }

  /** Small things the studio remembers: how its panels stand, which agent it talks to. */
  async recall<T>(key: string): Promise<T | null> {
    return ((await request(this.store('kept').get(key))) as T | undefined) ?? null;
  }

  async keep(key: string, value: unknown): Promise<void> {
    await request(this.store('kept', 'readwrite').put(value, key));
  }
}
