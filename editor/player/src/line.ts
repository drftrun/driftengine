/**
 * One file on its way over a line that may go quiet: read piece by piece, given up on where nothing comes, and gone on with from
 * where it stopped. One responsibility: that line, and what is here of the file.
 */
/** What asks for the rest of a file, and for all of it where it is another one by now. */
export type Rest = { readonly range: string; readonly 'if-range': string };

/** Nothing came for so long, in milliseconds: the line is taken to be gone. A slow one brings something in that time. */
const QUIET = 20_000;

/** A file that is on its way: what the browser has of it already, what this page still holds, and which file it was. */
export interface Begun {
  readonly away: Blob[];
  here: Uint8Array<ArrayBuffer>[];
  held: number;
  size: number;
  /** What the host called it, where that is the same file to the last byte and no other. */
  readonly mark: string;
}

/** One file on its way: given up on once nothing was heard of it for a while. */
export class Line {
  private readonly ends = new AbortController();
  private readonly gone: Promise<never>;
  private timer: ReturnType<typeof setTimeout> | undefined;
  constructor() {
    this.gone = new Promise((_, fails) =>
      this.signal.addEventListener('abort', () => fails(new Error('nothing came any more'))),
    );
    /* Most of them end with nobody waiting for this. */
    this.gone.catch(() => undefined);
    this.heard();
  }
  get signal(): AbortSignal {
    return this.ends.signal;
  }
  /** Something came: it has as long again. */
  heard(): void {
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.ends.abort(), QUIET);
  }
  /** What is waited for, or an error where the line is given up on before. */
  within<T>(what: Promise<T>): Promise<T> {
    return Promise.race([what, this.gone]);
  }
  end(): void {
    clearTimeout(this.timer);
  }
}

/** How the rest of a file is asked for, or nothing where none of it is here or nobody said which file it was. */
export const restOf = (begun: Begun | undefined): Rest | undefined =>
  begun === undefined || begun.size === 0 || begun.mark === ''
    ? undefined
    : { range: `bytes=${begun.size}-`, 'if-range': begun.mark };

/** Whether an answer is the rest of a file from there on, and not all of it. */
export const goesOn = (answer: Response, from: number): boolean =>
  answer.status === 206 &&
  from > 0 &&
  (answer.headers.get('content-range') ?? '').startsWith(`bytes ${from}-`);

/** A weak mark is another file that looks the same, and one that was made smaller for the way counts other bytes. */
export function begunBy(answer: Response): Begun {
  if (answer.status === 206) throw new Error('a part of a file that nobody asked for');
  const mark = answer.headers.get('etag') ?? '';
  const isSure = mark.startsWith('"') && answer.headers.get('content-encoding') === null;
  return { away: [], here: [], held: 0, size: 0, mark: isSure ? mark : '' };
}

/** What an answer holds, as it comes. */
export async function* piecesOf(
  answer: Response,
  line: Line,
): AsyncGenerator<Uint8Array<ArrayBuffer>> {
  if (answer.body === null) {
    const all = new Uint8Array(await line.within(answer.arrayBuffer()));
    if (all.byteLength > 0) yield all;
    return;
  }
  const reader = answer.body.getReader();
  for (;;) {
    const { done, value } = await line.within(reader.read());
    if (done) return;
    line.heard();
    yield value;
  }
}

/** All of it in one piece, without a Blob: this is for a page that may have none. */
export async function joined(
  away: readonly Blob[],
  here: readonly Uint8Array[],
  size: number,
): Promise<ArrayBuffer> {
  const all = new Uint8Array(size);
  let at = 0;
  for (const one of away) {
    all.set(new Uint8Array(await one.arrayBuffer()), at);
    at += one.size;
  }
  for (const one of here) {
    all.set(one, at);
    at += one.byteLength;
  }
  return all.buffer;
}

/** As one Blob, which a browser that has no room for it says only once somebody reads it. Its last byte is enough. */
export async function packed(parts: BlobPart[], type: string): Promise<Blob> {
  const blob = new Blob(parts, { type });
  if (blob.size > 0) await blob.slice(blob.size - 1).arrayBuffer();
  return blob;
}
