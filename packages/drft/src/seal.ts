/**
 * Sealed files: a `.drft` whose blocks nobody reads without a key, and any other file the same way. Added in 1.31, and never
 * done unless somebody asks for it.
 *
 * **AES-256-GCM of the platform's own Web Crypto**, and no cipher written here. Every file has a key of its own, made for it and
 * used for nothing else, and that key lies in the file wrapped by the game's (`sealKeys.ts`). So a game's key can be changed
 * without sealing anything again, and each chapter may have one.
 *
 * **Block by block**, so that a sealed file streams as an open one does. The names and lengths of its blocks stay readable, and
 * each is tied to its place, its name and how many there are: one that was moved, left out or taken from another file does
 * not open. A block's number in the file is its nonce, which with a key used for one file only is never used twice.
 *
 * **Pack first, then seal**: what is sealed looks like noise, and noise does not pack.
 *
 * Sealing makes another file and leaves the one it was given. A key that is lost is every file under it lost.
 */
import {
  CHUNK_ENTRY_BYTES,
  CHUNK_REQUIRED,
  CHUNK_SEAL,
  CHUNK_SEALED,
  DRFT_MAGIC,
  DrftError,
  HEADER_BYTES,
  align,
} from './drftFormat.ts';
import { SealedError } from './sealed.ts';
import { cipher, type KeySource } from './sealKeys.ts';

/** The key a file is sealed with, and what of it stays readable: whose it is, and under which terms. */
export interface SealWith {
  /** The game's key, from `gameKey`. */
  readonly key: CryptoKey;
  /** What it is called, which is all a file says of it. */
  readonly id: string;
  /** Whose it is and under what terms: both stay readable, for when a copy turns up somewhere. */
  readonly owner?: string;
  readonly licence?: string;
}

/** What a sealed file says before it is opened. */
interface Seal {
  readonly key: string;
  readonly wrapped: string;
  readonly nonce: string;
  readonly owner?: string;
  readonly licence?: string;
}

const TAG = 16;
const NONCE = 12;
const FILE_MAGIC = 0x53465244; // DRFS
const FILE_HEAD = 20;
/** How much of a file that is not a `.drft` is sealed at a time. */
const BLOCK = 256 * 1024;

const text = (value: string): Uint8Array<ArrayBuffer> =>
  new TextEncoder().encode(value) as Uint8Array<ArrayBuffer>;
const base64 = (bytes: Uint8Array): string => btoa(String.fromCharCode(...bytes));
const bytesOf = (value: string): Uint8Array<ArrayBuffer> =>
  Uint8Array.from(atob(value), (one) => one.charCodeAt(0));

const words = (...list: readonly number[]): Uint8Array<ArrayBuffer> => {
  const out = new Uint8Array(list.length * 4);
  const view = new DataView(out.buffer);
  list.forEach((word, i) => view.setUint32(i * 4, word, true));
  return out;
};
/** What a block is sealed with: its number is its nonce, and everything about its place goes in with it. */
const at = (index: number, about: Uint8Array<ArrayBuffer>): AesGcmParams => {
  const iv = new Uint8Array(NONCE);
  new DataView(iv.buffer).setUint32(0, index, true);
  return { name: 'AES-GCM', iv, additionalData: about };
};

/** A key for one file, and what the file says about it. */
async function fresh(seal: SealWith): Promise<{ readonly own: CryptoKey; readonly says: Seal }> {
  const subtle = cipher();
  const own = await subtle.generateKey({ name: 'AES-GCM', length: 256 }, true, [
    'encrypt',
    'decrypt',
  ]);
  return { own, says: await wrapped(own, seal) };
}

/** What a file says of itself, which goes into the wrapping: changed afterwards, the key no longer comes out. */
const said = ({
  key,
  owner,
  licence,
}: Pick<Seal, 'key' | 'owner' | 'licence'>): Uint8Array<ArrayBuffer> =>
  text(JSON.stringify([key, owner ?? null, licence ?? null]));

async function wrapped(own: CryptoKey, { key, id, owner, licence }: SealWith): Promise<Seal> {
  const subtle = cipher();
  const nonce = globalThis.crypto.getRandomValues(new Uint8Array(NONCE)); // platform: browser default — a nonce has to be random and never the engine's own sequence
  const raw = await subtle.exportKey('raw', own);
  const hidden = await subtle.encrypt(
    { name: 'AES-GCM', iv: nonce, additionalData: said({ key: id, owner, licence }) },
    key,
    raw,
  );
  return {
    key: id,
    wrapped: base64(new Uint8Array(hidden)),
    nonce: base64(nonce),
    ...(owner === undefined ? {} : { owner }),
    ...(licence === undefined ? {} : { licence }),
  };
}

/** The file's own key, by the game's. */
async function unwrapped(says: Seal, keys: KeySource, extractable = false): Promise<CryptoKey> {
  const subtle = cipher();
  const key = await keys(says.key);
  if (key === null) throw new SealedError('no key', says);
  let raw: ArrayBuffer;
  try {
    raw = await subtle.decrypt(
      { name: 'AES-GCM', iv: bytesOf(says.nonce), additionalData: said(says) },
      key,
      bytesOf(says.wrapped),
    );
  } catch {
    throw new SealedError('wrong key', says);
  }
  return subtle.importKey('raw', raw, 'AES-GCM', extractable, ['encrypt', 'decrypt']);
}

function sealIn(bytes: Uint8Array): Seal {
  try {
    const read = JSON.parse(new TextDecoder().decode(bytes).replace(/\0+$/, '')) as Partial<Seal>;
    if (
      typeof read.key === 'string' &&
      typeof read.wrapped === 'string' &&
      typeof read.nonce === 'string'
    )
      return read as Seal;
  } catch {
    /* Said below: what is there is no seal, whichever way. */
  }
  throw new DrftError('a sealed file says nothing of its key');
}
const sealBytes = (says: Seal): Uint8Array<ArrayBuffer> => {
  const json = text(JSON.stringify(says));
  const out = new Uint8Array(align(json.length));
  out.set(json);
  return out;
};

interface Entry {
  readonly code: number;
  readonly offset: number;
  readonly byteLength: number;
  readonly flags: number;
  readonly index: number;
}
function tableOf(view: DataView): Entry[] {
  const count = view.getUint32(12, true);
  return Array.from({ length: count }, (_, i) => {
    const entry = HEADER_BYTES + i * CHUNK_ENTRY_BYTES;
    return {
      code: view.getUint32(entry, true),
      offset: view.getUint32(entry + 4, true),
      byteLength: view.getUint32(entry + 8, true),
      flags: view.getUint16(entry + 12, true),
      index: view.getUint16(entry + 14, true),
    };
  });
}

/** A file laid out for `entries`, which come back with where each now lies: the header of `from`, and a table. */
function laidOut(
  from: ArrayBufferLike,
  entries: readonly Omit<Entry, 'offset'>[],
): { bytes: Uint8Array<ArrayBuffer>; entries: Entry[] } {
  let cursor = align(HEADER_BYTES + entries.length * CHUNK_ENTRY_BYTES);
  const placed = entries.map((entry) => {
    const offset = cursor;
    cursor = align(cursor + entry.byteLength);
    return { ...entry, offset };
  });
  const bytes = new Uint8Array(cursor);
  bytes.set(new Uint8Array(from, 0, HEADER_BYTES));
  const view = new DataView(bytes.buffer);
  view.setUint32(12, placed.length, true);
  view.setUint32(16, cursor, true);
  placed.forEach(({ code, offset, byteLength, flags, index }, i) => {
    const entry = HEADER_BYTES + i * CHUNK_ENTRY_BYTES;
    view.setUint32(entry, code, true);
    view.setUint32(entry + 4, offset, true);
    view.setUint32(entry + 8, byteLength, true);
    view.setUint16(entry + 12, flags, true);
    view.setUint16(entry + 14, index, true);
  });
  return { bytes, entries: placed };
}

const isDrft = (view: DataView): boolean =>
  view.byteLength >= HEADER_BYTES && view.getUint32(0, true) === DRFT_MAGIC;

/** Whether a file is sealed, from its first bytes: a `.drft` or any other. */
export function isSealed(bytes: ArrayBufferLike): boolean {
  const view = new DataView(bytes);
  if (view.byteLength >= 4 && view.getUint32(0, true) === FILE_MAGIC) return true;
  return (
    isDrft(view) &&
    view.byteLength >= HEADER_BYTES + 4 &&
    view.getUint32(12, true) > 0 &&
    view.getUint32(HEADER_BYTES, true) === CHUNK_SEAL
  );
}

/** A `.drft` with every block of it sealed. The file given is left as it is. */
export async function sealDrft(file: ArrayBuffer, seal: SealWith): Promise<ArrayBuffer> {
  const view = new DataView(file);
  if (!isDrft(view)) throw new DrftError('not a drft file, so seal it with sealFile');
  if (isSealed(file)) throw new DrftError('this file is sealed already');
  const { own, says } = await fresh(seal);
  const table = tableOf(view);
  const head = sealBytes(says);
  const { bytes, entries } = laidOut(file, [
    { code: CHUNK_SEAL, byteLength: head.length, flags: CHUNK_REQUIRED, index: 0 },
    ...table.map((entry) => ({
      ...entry,
      byteLength: entry.byteLength + TAG,
      flags: entry.flags | CHUNK_SEALED,
    })),
  ]);
  bytes.set(head, (entries[0] as Entry).offset);
  await Promise.all(
    table.map(async ({ offset, byteLength }, i) => {
      const to = entries[i + 1] as Entry;
      const hidden = await cipher().encrypt(
        at(i + 1, placeOf(to, i + 1, entries.length)),
        own,
        new Uint8Array(file, offset, byteLength),
      );
      bytes.set(new Uint8Array(hidden), to.offset);
    }),
  );
  return bytes.buffer;
}

/** What a block is tied to: where it stands among how many, what it is and how long. */
const placeOf = (
  { code, byteLength, index }: Entry,
  place: number,
  count: number,
): Uint8Array<ArrayBuffer> => words(DRFT_MAGIC, place, count, code, byteLength, index);

/** A `.drft` opened, or the same file where it is not sealed. Throws a `SealedError` that says which of the ways it did not open. */
export async function openDrft(file: ArrayBuffer, keys: KeySource): Promise<ArrayBuffer> {
  if (!isSealed(file)) return file;
  const opening = new Unsealer(keys);
  const parts = await opening.push(new Uint8Array(file));
  if (parts === null || !opening.isDone)
    throw new DrftError('a sealed file ends before its blocks do');
  return parts.slice().buffer;
}

/**
 * A sealed `.drft` opened as it arrives: give it the bytes in order and it answers those of the open file that are now there,
 * for `DrftStream`. A file that is not sealed passes through.
 */
export class Unsealer {
  private held = new Uint8Array(0);
  private received = 0;
  private plan: {
    readonly entries: readonly Entry[];
    readonly plain: { bytes: Uint8Array; entries: Entry[] };
    readonly own: CryptoKey;
  } | null = null;
  private isOpen = false;
  /** The block that is waited for, by its place in the sealed file, and how much of the open file was handed on. */
  private next = 1;
  private given = 0;
  private readonly keys: KeySource;
  constructor(keys: KeySource) {
    this.keys = keys;
  }

  /** Whether everything there is was handed on. */
  get isDone(): boolean {
    return this.isOpen || (this.plan !== null && this.next >= this.plan.entries.length);
  }

  async push(bytes: Uint8Array): Promise<Uint8Array | null> {
    if (this.isOpen) return bytes;
    this.take(bytes);
    if (this.plan === null && !(await this.begin())) return this.isOpen ? this.arrived : null;
    const { entries, plain, own } = this.plan as NonNullable<Unsealer['plan']>;
    const from = this.next;
    while (this.next < entries.length) {
      const { offset, byteLength } = entries[this.next] as Entry;
      if (offset + byteLength > this.received) break;
      this.next += 1;
    }
    await Promise.all(
      entries.slice(from, this.next).map(async (entry, i) => {
        const place = from + i;
        const hidden = this.held.slice(entry.offset, entry.offset + entry.byteLength);
        let open: ArrayBuffer;
        try {
          open = await cipher().decrypt(
            at(place, placeOf(entry, place, entries.length)),
            own,
            hidden,
          );
        } catch {
          throw new SealedError('changed');
        }
        plain.bytes.set(new Uint8Array(open), (plain.entries[place - 1] as Entry).offset);
      }),
    );
    const until =
      this.next >= entries.length
        ? plain.bytes.length
        : (plain.entries[this.next - 1] as Entry).offset;
    const out = plain.bytes.subarray(this.given, until);
    this.given = until;
    return out.length === 0 ? null : out;
  }

  /** What has arrived, as it stands. */
  private get arrived(): Uint8Array {
    return this.held.subarray(0, this.received);
  }

  /** Room for the whole file from the moment its header says how long it is, so that nothing is moved twice. */
  private take(bytes: Uint8Array): void {
    const wanted = this.received + bytes.length;
    if (wanted > this.held.length) {
      const known =
        this.received >= HEADER_BYTES ? new DataView(this.held.buffer).getUint32(16, true) : 0;
      const larger = new Uint8Array(Math.max(wanted, Math.min(known, 2 ** 31), HEADER_BYTES * 8));
      larger.set(this.arrived);
      this.held = larger;
    }
    this.held.set(bytes, this.received);
    this.received = wanted;
  }

  /** Read the table and the seal once they are there; answers whether they were. */
  private async begin(): Promise<boolean> {
    const held = this.arrived;
    if (held.length < HEADER_BYTES + CHUNK_ENTRY_BYTES) return false;
    if (!isSealed(this.held.buffer)) {
      this.isOpen = true;
      return false;
    }
    const view = new DataView(this.held.buffer);
    if (held.length < HEADER_BYTES + view.getUint32(12, true) * CHUNK_ENTRY_BYTES) return false;
    const entries = tableOf(view);
    const first = entries[0] as Entry;
    if (held.length < first.offset + first.byteLength) return false;
    const own = await unwrapped(
      sealIn(held.subarray(first.offset, first.offset + first.byteLength)),
      this.keys,
    );
    if (
      entries
        .slice(1)
        .some(({ flags, byteLength }) => (flags & CHUNK_SEALED) === 0 || byteLength < TAG)
    )
      throw new SealedError('changed');
    const plain = laidOut(
      this.held.buffer,
      entries.slice(1).map((entry) => ({
        ...entry,
        byteLength: entry.byteLength - TAG,
        flags: entry.flags & ~CHUNK_SEALED,
      })),
    );
    this.plan = { entries, plain, own };
    return true;
  }
}

/** A sealed file that arrives over the network, opened as it does, for whatever reads a `Response`. One that is not sealed passes. */
export function opened(response: Response, keys: KeySource): Response {
  if (response.body === null) return response;
  const opening = new Unsealer(keys);
  const body = response.body.pipeThrough(
    new TransformStream<Uint8Array, Uint8Array>({
      async transform(part, to) {
        const open = await opening.push(part);
        /* A copy: what is answered is a view over the file as it is put together. */
        if (open !== null) to.enqueue(open.slice());
      },
      flush() {
        if (!opening.isDone) throw new DrftError('a sealed file ends before its blocks do');
      },
    }),
  );
  /* How long the open file is nobody knows yet, and the sealed one's length would be a lie. */
  const headers = new Headers(response.headers);
  headers.delete('content-length');
  return new Response(body, { status: response.status, statusText: response.statusText, headers });
}

/** Any file sealed: a picture, a sound, a table of texts. */
export async function sealFile(bytes: Uint8Array, seal: SealWith): Promise<Uint8Array> {
  const { own, says } = await fresh(seal);
  const head = sealBytes(says);
  const count = Math.max(1, Math.ceil(bytes.length / BLOCK));
  const start = FILE_HEAD + head.length;
  const out = new Uint8Array(start + bytes.length + count * TAG);
  out.set(words(FILE_MAGIC, head.length, bytes.length, BLOCK, count));
  out.set(head, FILE_HEAD);
  await Promise.all(
    Array.from({ length: count }, async (_, i) => {
      const part = bytes.slice(i * BLOCK, (i + 1) * BLOCK);
      const hidden = await cipher().encrypt(
        at(i, words(FILE_MAGIC, i, count, bytes.length)),
        own,
        part,
      );
      out.set(new Uint8Array(hidden), start + i * (BLOCK + TAG));
    }),
  );
  return out;
}

/** A file `sealFile` sealed, opened, or the same bytes where they are not sealed. */
export async function openFile(bytes: Uint8Array, keys: KeySource): Promise<Uint8Array> {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (bytes.length < FILE_HEAD || view.getUint32(0, true) !== FILE_MAGIC) return bytes;
  const [long, length, block, count] = [4, 8, 12, 16].map((i) => view.getUint32(i, true)) as [
    number,
    number,
    number,
    number,
  ];
  const start = FILE_HEAD + long;
  if (
    block !== BLOCK ||
    count !== Math.max(1, Math.ceil(length / BLOCK)) ||
    start + length + count * TAG !== bytes.length
  )
    throw new SealedError('changed');
  const own = await unwrapped(sealIn(bytes.subarray(FILE_HEAD, start)), keys);
  const out = new Uint8Array(length);
  await Promise.all(
    Array.from({ length: count }, async (_, i) => {
      const from = start + i * (BLOCK + TAG);
      const hidden = bytes.slice(from, Math.min(from + BLOCK + TAG, bytes.length));
      let open: ArrayBuffer;
      try {
        open = await cipher().decrypt(at(i, words(FILE_MAGIC, i, count, length)), own, hidden);
      } catch {
        throw new SealedError('changed');
      }
      out.set(new Uint8Array(open), i * BLOCK);
    }),
  );
  return out;
}

/** The same sealed file under another key of the game's, with nothing in it sealed again. For either kind. */
export async function resealed(
  file: Uint8Array,
  keys: KeySource,
  seal: SealWith,
): Promise<Uint8Array> {
  const buffer = file.slice().buffer;
  if (!isSealed(buffer)) throw new DrftError('this file is not sealed');
  const view = new DataView(buffer);
  const isFile = view.getUint32(0, true) === FILE_MAGIC;
  const first = isFile
    ? { offset: FILE_HEAD, byteLength: view.getUint32(4, true) }
    : (tableOf(view)[0] as Entry);
  const was = sealIn(new Uint8Array(buffer, first.offset, first.byteLength));
  const own = await unwrapped(was, keys, true);
  const head = sealBytes(await wrapped(own, { ...was, ...seal }));
  if (isFile) {
    const rest = new Uint8Array(buffer, first.offset + first.byteLength);
    const out = new Uint8Array(FILE_HEAD + head.length + rest.length);
    out.set(new Uint8Array(buffer, 0, FILE_HEAD));
    new DataView(out.buffer).setUint32(4, head.length, true);
    out.set(head, FILE_HEAD);
    out.set(rest, FILE_HEAD + head.length);
    return out;
  }
  const table = tableOf(view);
  const { bytes, entries } = laidOut(buffer, [
    { ...first, byteLength: head.length } as Entry,
    ...table.slice(1),
  ]);
  bytes.set(head, (entries[0] as Entry).offset);
  table
    .slice(1)
    .forEach(({ offset, byteLength }, i) =>
      bytes.set(new Uint8Array(buffer, offset, byteLength), (entries[i + 1] as Entry).offset),
    );
  return bytes;
}
