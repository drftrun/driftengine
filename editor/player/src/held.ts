/**
 * The files of a game, all of them here before it begins and handed over as it asks.
 *
 * They are Blobs, which a browser keeps on its disk where it can. **Where it cannot, it lets a page have very little of
 * them**: Chrome on a phone, in a tab off the record, a hundredth of the phone's memory for all there are, and what a page
 * lets go of is not given back until the browser next tidies up. A game of more than that failed as it loaded, with
 * nothing but "Failed to fetch". So the page asks before it holds any, since a game makes Blobs too, its own code first of
 * all. Where there is no room they are files in the page's own folder, which count for none of it and are read the same
 * way, and where there is no such folder they are bytes, and a Blob for as long as somebody reads one. One that is
 * refused all the same, in a browser that promised, moves the rest there as well.
 *
 * **A line that goes quiet says nothing of it.** A phone that goes from wifi to a mast has a connection that is neither closed
 * nor of any use, and all the files that came over it stood still for ever. So a file is read piece by piece, and given up on
 * where nothing came for a while, however long the whole of it takes. That is a line that dropped, and it is asked for again.
 *
 * **From where it stopped**, where the host says which file it is and hands out the rest of one. Six files at once over a line
 * that dies after thirty megabytes are six halves each time, and a game that began them again would never be here.
 */

import { Line, begunBy, goesOn, joined, piecesOf, restOf } from './line.ts';
import type { Begun, Rest } from './line.ts';

/** Keeps something under a name and answers it as a file. */
export type Place = (name: string, what: Blob | ArrayBuffer) => Promise<Blob>;

export interface Around {
  /** `signal` is given up on with it: whoever asks for a file gives it to the browser, which lets go of that line. */
  readonly get: (path: string, signal: AbortSignal, rest?: Rest) => Promise<Response>;
  /** Those bytes as one Blob, and an error where this browser will not have it. */
  readonly pack: (parts: BlobPart[], type: string) => Promise<Blob>;
  /** The page's own folder, or null where this browser has none. */
  readonly place: () => Promise<Place | null>;
  /** Whether there is room for Blobs of so many bytes. It takes none of it. */
  readonly room: (size: number) => Promise<boolean>;
  readonly wait: (ms: number) => Promise<void>;
}

const MB = 1024 * 1024;
/** Every browser has room for this much. */
const LITTLE = 16 * MB;
/** For what a game makes of its own. */
const SPARE = 16 * MB;

/** Before a file that did not arrive is asked for again, each time, in milliseconds. */
const WAITS = [400, 1500, 4000];

/** So much of a file is put away at a time as it comes, or a page holds all of six large ones at once. */
const PART = 2 * MB;

type Kept = Blob | { readonly bytes: ArrayBuffer; readonly type: string };

export class Held {
  private readonly files = new Map<string, Kept>();
  /** Whether they may be Blobs. Everything waits for the answer, since asking later would be too late. */
  private room: Promise<boolean> = Promise.resolve(true);
  /** Set where they may not, and from the first refusal on. What was held before is moved while it is waited for. */
  private moved: Promise<Place | null> | null = null;
  private readonly begun = new Map<string, Begun>();
  private names = 0;

  constructor(private readonly around: Around) {}

  /** Say how many bytes are coming, before any of them. */
  expect(size: number): void {
    if (size <= LITTLE) return;
    this.room = this.around.room(size + SPARE).catch(() => true);
  }

  /**
   * Have one here. One there is none of is none, and one that never arrives is an error that says which. `came` hears how many
   * bytes of it are here, piece by piece, and 0 where it begins again.
   */
  async load(path: string, came: (bytes: number) => void = () => undefined): Promise<void> {
    for (let tries = 0; ;) {
      let wrong = `${path} did not load. The connection may have dropped.`;
      const line = new Line();
      const before = this.begun.get(path);
      const had = before?.size ?? 0;
      try {
        const answer = await line.within(this.around.get(path, line.signal, restOf(before)));
        if (answer.status === 404) return;
        if (answer.ok) {
          const isRest = before !== undefined && goesOn(answer, had);
          if (!isRest) this.begun.delete(path);
          const begun = isRest ? before : begunBy(answer);
          this.begun.set(path, begun);
          if (await this.keep(path, line, answer, begun, came)) return;
          /* Refused, and there is room for it now another way. */
          came(0);
          continue;
        }
        wrong = `${path} did not load (${answer.status}).`;
        /* There is no rest of it: what is here is all of it or of something else. */
        if (answer.status === 416) this.begun.delete(path);
      } catch {
        /* Asked for again below. */
      } finally {
        line.end();
      }
      const begun = this.begun.get(path);
      if (begun !== undefined && restOf(begun) === undefined) this.begun.delete(path);
      const has = this.begun.get(path)?.size ?? 0;
      came(has);
      /* A line that brought some of it is as good as a new one. */
      if (has > had) tries = 0;
      const wait = WAITS[tries];
      if (wait === undefined) throw new Error(wrong);
      tries += 1;
      await this.around.wait(wait);
    }
  }

  async read(path: string): Promise<Blob | null> {
    const kept = this.files.get(path);
    if (kept === undefined) return null;
    return kept instanceof Blob ? kept : new Blob([kept.bytes], { type: kept.type });
  }

  /** False where the browser would not have it as a Blob, the first time it would not. A line that drops is an error. */
  private async keep(
    path: string,
    line: Line,
    answer: Response,
    begun: Begun,
    came: (bytes: number) => void,
  ): Promise<boolean> {
    if (!(await this.room)) this.moved ??= this.moveAll();
    const type = answer.headers.get('content-type') ?? '';
    /* The wait for that was not the line's. */
    line.heard();
    for await (const piece of piecesOf(answer, line)) {
      begun.here.push(piece);
      begun.size += piece.byteLength;
      begun.held += piece.byteLength;
      came(begun.size);
      if (begun.held < PART || this.moved !== null) continue;
      begun.away.push(new Blob(begun.here));
      begun.here = [];
      begun.held = 0;
    }
    /* All of it is here, and nothing of it is waited for any more. */
    this.begun.delete(path);
    const { away, here, size } = begun;
    if (this.moved === null) {
      const blob = await this.around.pack([...away, ...here], type).catch(() => null);
      if (blob !== null && this.moved === null) {
        this.files.set(path, blob);
        return true;
      }
      if (blob === null) {
        this.moved ??= this.moveAll();
        await this.moved;
        return false;
      }
      this.files.set(path, await this.elsewhere(await this.moved, blob, blob.type));
      return true;
    }
    const bytes = await joined(away, here, size);
    this.files.set(path, await this.elsewhere(await this.moved, bytes, type));
    return true;
  }

  /** What is held already leaves the room it takes: a game makes Blobs of its own, and would find none. */
  private async moveAll(): Promise<Place | null> {
    const place = await this.around.place().catch(() => null);
    for (const [path, kept] of [...this.files])
      if (kept instanceof Blob) this.files.set(path, await this.elsewhere(place, kept, kept.type));
    return place;
  }

  private async elsewhere(
    place: Place | null,
    what: Blob | ArrayBuffer,
    type: string,
  ): Promise<Kept> {
    if (place !== null) {
      try {
        const file = await place(String(this.names++), what);
        return file.type === type ? file : file.slice(0, file.size, type);
      } catch {
        /* The folder is full, or was taken away: as where there is none. */
      }
    }
    return { bytes: what instanceof Blob ? await what.arrayBuffer() : what, type };
  }
}

/** Said by a worker, which ends as soon as it has: a page that tried it itself would not have the room back. */
const ASKING = `onmessage = async ({ data }) => {
  try {
    const all = new Blob([new Uint8Array(data)]);
    await all.slice(data - 1).arrayBuffer();
    postMessage(true);
  } catch {
    postMessage(false);
  }
};`;

/** Whether this browser lets a page have Blobs of so many bytes. A tenth of a second, and half of one for a large game. */
export function roomForBlobs(size: number): Promise<boolean> {
  return new Promise((resolve, reject) => {
    const address = URL.createObjectURL(new Blob([ASKING], { type: 'text/javascript' }));
    const worker = new Worker(address);
    const done = (): void => {
      worker.terminate();
      URL.revokeObjectURL(address);
    };
    worker.onmessage = ({ data }: MessageEvent<boolean>) => {
      done();
      resolve(data);
    };
    worker.onerror = () => {
      done();
      reject(new Error('the worker could not ask'));
    };
    worker.postMessage(size);
  });
}

const FOLDER = 'driftgame-files';
const DAYS_2 = 2 * 86_400_000;
const locks = (): LockManager | undefined => (navigator as { readonly locks?: LockManager }).locks;

/** A folder of this page's own among those of its address, which nobody but its address can read. */
export async function ownFolder(): Promise<Place | null> {
  const all = await folders(true);
  if (all === null) return null;
  const name = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  /* For as long as this page is open, so that another knows whose is still read. */
  void locks()?.request(`${FOLDER}/${name}`, () => new Promise(() => undefined));
  const mine = await all.getDirectoryHandle(name, { create: true });
  return async (file, what) => {
    const handle = await mine.getFileHandle(file, { create: true });
    const writing = await handle.createWritable();
    await writing.write(what);
    await writing.close();
    return handle.getFile();
  };
}

async function folders(create: boolean): Promise<FileSystemDirectoryHandle | null> {
  const { storage } = navigator as { readonly storage?: StorageManager };
  if (storage?.getDirectory === undefined || !('createWritable' in FileSystemFileHandle.prototype))
    return null;
  return (await storage.getDirectory()).getDirectoryHandle(FOLDER, { create });
}

/**
 * Take away what pages of this address wrote, which none of them can do as it closes: at once where a browser says which
 * are still open, and after two days where it does not.
 */
export async function sweepFolders(): Promise<void> {
  /* Nearly every browser never made one. */
  const all = await folders(false).catch(() => null);
  if (all === null) return;
  const names: string[] = [];
  for await (const name of all.keys()) names.push(name);
  const open = locks();
  for (const name of names) {
    const remove = (): Promise<void> => all.removeEntry(name, { recursive: true });
    if (open !== undefined)
      await open.request(`${FOLDER}/${name}`, { ifAvailable: true }, (lock) =>
        lock === null ? undefined : remove(),
      );
    else if (!(Date.now() - Number(name.split('-')[0]) < DAYS_2)) await remove();
  }
}
