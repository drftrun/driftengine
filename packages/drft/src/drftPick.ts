/**
 * Single pages of light and single pictures out of a container that was read before, without the rest of it.
 *
 * A phone takes back what it was given and a level is not to be loaded twice for one page of it. So its table is read, and then those chunks alone: by asking
 * the server for that stretch of the file where it answers with one, and where it does not, by letting everything before it go by as it comes and leaving when
 * the last is there. **No more is ever in memory than what is wanted**, which a phone that has just run out of it needs.
 *
 * What it gives up is a file that has changed since: one of another length is refused, and one of the same length is taken for the same. What would make it wrong is a chunk that needs another
 * to be read, and neither of these does.
 */
import { readTexture } from './drftRead.ts';
import type { DrftTexture } from './drftRead.ts';
import {
  CHUNK_ENTRY_BYTES,
  CHUNK_LMAP,
  CHUNK_TEXS,
  DRFT_MAGIC,
  DrftError,
  HEADER_BYTES,
} from './drftFormat.ts';
import type { DrftChunk } from './drftFormat.ts';
import { readLightPage } from './drftLightPage.ts';
import type { DrftLightPage } from './drftLightPage.ts';

/** What is wanted of a container, by the ordinals a loader was told them with. */
export interface DrftWanted {
  readonly lightPages?: readonly number[];
  readonly textures?: readonly number[];
}

/** What was found of it. */
export interface DrftPicked {
  readonly lightPages: ReadonlyMap<number, DrftLightPage>;
  readonly textures: ReadonlyMap<number, DrftTexture>;
}

/** The file, or the stretch of it from one byte to another, the last one included. Whoever answers with all of it is taken at that. */
export type DrftAsked = (from: number, to: number) => Promise<Response>;

/** A header and the table of some four thousand chunks. */
const FIRST = 1 << 16;

/** `length` is how long the file was when it was read before. */
export async function pickDrft(
  ask: DrftAsked,
  { lightPages = [], textures = [] }: DrftWanted,
  length?: number,
): Promise<DrftPicked> {
  const file = await opens(ask);
  try {
    const header = new DataView((await file.take(0, HEADER_BYTES)).buffer);
    if (header.getUint32(0, true) !== DRFT_MAGIC) throw new DrftError('it is no drft file');
    const [count, total] = [header.getUint32(12, true), header.getUint32(16, true)];
    if (length !== undefined && length !== total)
      throw new DrftError(`the file is another one now: ${total} bytes, and it had ${length}`);
    const table = new DataView((await file.take(HEADER_BYTES, count * CHUNK_ENTRY_BYTES)).buffer);
    const chunks = Array.from({ length: count }, (_, i): DrftChunk => {
      const at = i * CHUNK_ENTRY_BYTES;
      return {
        code: table.getUint32(at, true),
        offset: table.getUint32(at + 4, true),
        byteLength: table.getUint32(at + 8, true),
        flags: table.getUint16(at + 12, true),
        index: table.getUint16(at + 14, true),
      };
    }).sort((a, b) => a.offset - b.offset);
    const out = {
      lightPages: new Map<number, DrftLightPage>(),
      textures: new Map<number, DrftTexture>(),
    };
    let texture = 0;
    for (const chunk of chunks) {
      const { code, index, offset, byteLength } = chunk;
      /* A page is numbered by the file and a picture by when it comes, as `DrftStream` tells them. */
      const ordinal = code === CHUNK_TEXS ? texture++ : index;
      const isPage = code === CHUNK_LMAP && lightPages.includes(ordinal);
      if (!isPage && !(code === CHUNK_TEXS && textures.includes(ordinal))) continue;
      if (offset + byteLength > total)
        throw new DrftError(`a chunk at ${offset} runs past the end of the file`);
      const { buffer } = await file.take(offset, byteLength);
      if (isPage) out.lightPages.set(ordinal, readLightPage(buffer, 0, byteLength));
      else out.textures.set(ordinal, readTexture(buffer, { ...chunk, offset: 0 }));
    }
    return out;
  } finally {
    file.leave();
  }
}

interface Taken {
  /** A stretch of the file in memory of its own. No earlier than the one before it. */
  take(offset: number, length: number): Promise<Uint8Array<ArrayBuffer>>;
  leave(): void;
}

async function opens(ask: DrftAsked): Promise<Taken> {
  const first = await answered(ask, 0, FIRST - 1);
  if (first.status !== 206) return goesBy(first);
  const head = new Uint8Array(await first.arrayBuffer());
  return {
    async take(offset, length) {
      if (offset + length <= head.length) return head.slice(offset, offset + length);
      if (length === 0) return new Uint8Array(0);
      const some = await answered(ask, offset, offset + length - 1);
      /* One that answered with a stretch before and with all of it now. */
      if (some.status !== 206) {
        const file = goesBy(some);
        return file.take(offset, length).finally(() => file.leave());
      }
      const bytes = new Uint8Array(await some.arrayBuffer());
      if (bytes.length !== length)
        throw new DrftError(`${length} bytes were asked for and ${bytes.length} came`);
      return bytes;
    },
    leave: () => undefined,
  };
}

async function answered(ask: DrftAsked, from: number, to: number): Promise<Response> {
  const response = await ask(from, to);
  if (!response.ok) throw new DrftError(`the server answered ${response.status}`);
  return response;
}

/** A file that comes from its beginning, of which only what is taken is kept. */
function goesBy(response: Response): Taken {
  const reader = response.body?.getReader();
  if (reader === undefined) throw new DrftError('the answer has nothing in it');
  let part = new Uint8Array(0);
  /** Where in the file `part` begins. */
  let at = 0;
  return {
    async take(offset, length) {
      const out = new Uint8Array(length);
      let has = 0;
      while (has < length) {
        const from = Math.max(0, offset + has - at);
        if (from < part.length) {
          const some = part.subarray(from, Math.min(part.length, from + length - has));
          out.set(some, has);
          has += some.length;
          continue;
        }
        const next = await reader.read();
        if (next.done) throw new DrftError(`the file ended after ${at + part.length} bytes`);
        at += part.length;
        part = next.value;
      }
      return out;
    },
    leave: () => void reader.cancel().catch(() => undefined),
  };
}
