/**
 * ZIP files, written and read in the browser with its own compressor.
 *
 * A file at a time and never a whole archive in memory, so how large a project may be is for the computer it is on to say.
 * Past four gigabytes, or past sixty-five thousand files, it is the larger form of the same format (ZIP64), which every
 * unpacker of this century reads. No encryption, and every name in UTF-8.
 */

const TABLE = new Uint32Array(256).map((_, n) => {
  let c = n;
  for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c;
});

const START = 0xffffffff;

function crcOn(c: number, bytes: Uint8Array): number {
  let on = c;
  for (const byte of bytes) on = (TABLE[(on ^ byte) & 255] as number) ^ (on >>> 8);
  return on;
}

export const crc32 = (bytes: Uint8Array): number => (crcOn(START, bytes) ^ START) >>> 0;

async function crcOf(blob: Blob): Promise<number> {
  let c = START;
  const reader = blob.stream().getReader();
  for (let next = await reader.read(); !next.done; next = await reader.read())
    c = crcOn(c, next.value);
  return (c ^ START) >>> 0;
}

/** Already packed, so packing it again costs time and saves nothing. */
const PACKED = /\.(png|jpe?g|webp|gif|avif|mp3|ogg|opus|m4a|woff2?|zip|glb|drft)$/i;

/** The most a field of the smaller form can say. One that says this means that the larger form says it. */
const FULL = 0xffffffff;
const MANY = 0xffff;

/** A record of numbers, each with how many bytes it takes. */
function record(...fields: readonly (readonly [bytes: 2 | 4 | 8, value: number])[]): ArrayBuffer {
  const view = new DataView(new ArrayBuffer(fields.reduce((sum, [bytes]) => sum + bytes, 0)));
  let at = 0;
  for (const [bytes, value] of fields) {
    if (bytes === 2) view.setUint16(at, value, true);
    else if (bytes === 4) view.setUint32(at, value, true);
    else view.setBigUint64(at, BigInt(value), true);
    at += bytes;
  }
  return view.buffer as ArrayBuffer;
}

/** `most` is the size past which the larger form is used: the format's own, but for a test that has no four gigabytes. */
export async function writeZip(
  files: ReadonlyMap<string, Blob | Uint8Array<ArrayBuffer> | string>,
  most = FULL,
): Promise<Blob> {
  const parts: BlobPart[] = [];
  const central: BlobPart[] = [];
  const encoder = new TextEncoder();
  let offset = 0;
  let listed = 0;
  /* The first of January 1980, the earliest a ZIP can say: the same files are then the same bytes. */
  const [time, date] = [0, 33];
  for (const [path, content] of files) {
    const whole = content instanceof Blob ? content : new Blob([content]);
    const name = encoder.encode(path);
    const deflated =
      PACKED.test(path) || whole.size < 64
        ? null
        : await new Response(
            whole.stream().pipeThrough(new CompressionStream('deflate-raw')),
          ).blob();
    const body = deflated !== null && deflated.size < whole.size ? deflated : whole;
    const method = body === whole ? 0 : 8;
    const crc = await crcOf(whole);
    const large = whole.size >= most || body.size >= most;
    const far = offset >= most;
    const sizes = large
      ? record([2, 1], [2, 16], [8, whole.size], [8, body.size])
      : new ArrayBuffer(0);
    const needs = large || far ? 45 : 20;
    const local = record(
      [4, 0x04034b50],
      [2, needs],
      [2, 0x0800],
      [2, method],
      [2, time],
      [2, date],
      [4, crc],
      [4, large ? FULL : body.size],
      [4, large ? FULL : whole.size],
      [2, name.length],
      [2, sizes.byteLength],
    );
    parts.push(local, name, sizes, body);

    const extra =
      large || far
        ? record(
            [2, 1],
            [2, (large ? 16 : 0) + (far ? 8 : 0)],
            ...(large
              ? ([
                  [8, whole.size],
                  [8, body.size],
                ] as const)
              : []),
            ...(far ? ([[8, offset]] as const) : []),
          )
        : new ArrayBuffer(0);
    const entry = record(
      [4, 0x02014b50],
      [2, needs],
      [2, needs],
      [2, 0x0800],
      [2, method],
      [2, time],
      [2, date],
      [4, crc],
      [4, large ? FULL : body.size],
      [4, large ? FULL : whole.size],
      [2, name.length],
      [2, extra.byteLength],
      [2, 0],
      [2, 0],
      [2, 0],
      [4, 0],
      [4, far ? FULL : offset],
    );
    central.push(entry, name, extra);
    listed += entry.byteLength + name.length + extra.byteLength;
    offset += local.byteLength + name.length + sizes.byteLength + body.size;
  }
  const wide = offset >= most || listed >= most || files.size >= Math.min(MANY, most);
  const end = wide
    ? [
        record(
          [4, 0x06064b50],
          [8, 44],
          [2, 45],
          [2, 45],
          [4, 0],
          [4, 0],
          [8, files.size],
          [8, files.size],
          [8, listed],
          [8, offset],
        ),
        record([4, 0x07064b50], [4, 0], [8, offset + listed], [4, 1]),
      ]
    : [];
  const last = record(
    [4, 0x06054b50],
    [2, 0],
    [2, 0],
    [2, wide ? MANY : files.size],
    [2, wide ? MANY : files.size],
    [4, wide ? FULL : listed],
    [4, wide ? FULL : offset],
    [2, 0],
  );
  return new Blob([...parts, ...central, ...end, last], { type: 'application/zip' });
}

const viewOf = async (blob: Blob, from: number, to: number): Promise<DataView> =>
  new DataView(await blob.slice(Math.max(0, from), to).arrayBuffer());
const wideAt = (view: DataView, at: number): number => Number(view.getBigUint64(at, true));

/** Where the list of the files is, from the end of the archive. */
async function listOf(blob: Blob): Promise<{ count: number; at: number; size: number }> {
  /* A comment may stand after the end, and is never longer than this. */
  const from = Math.max(0, blob.size - 22 - MANY);
  const tail = await viewOf(blob, from, blob.size);
  let end = tail.byteLength - 22;
  while (end >= 0 && tail.getUint32(end, true) !== 0x06054b50) end -= 1;
  if (end < 0) throw new Error('This is not a ZIP file.');
  if (end >= 20 && tail.getUint32(end - 20, true) === 0x07064b50) {
    const at = wideAt(tail, end - 12);
    const wide = await viewOf(blob, at, at + 56);
    if (wide.byteLength < 56 || wide.getUint32(0, true) !== 0x06064b50)
      throw new Error('This ZIP file is damaged.');
    return { count: wideAt(wide, 32), size: wideAt(wide, 40), at: wideAt(wide, 48) };
  }
  return {
    count: tail.getUint16(end + 10, true),
    size: tail.getUint32(end + 12, true),
    at: tail.getUint32(end + 16, true),
  };
}

const said = (bytes: number): string =>
  bytes < 1e9 ? `${Math.ceil(bytes / 1e6)} MB` : `${(bytes / 1e9).toFixed(1)} GB`;

/** An archive can be a few kilobytes that unpack to a full disk, so it is measured against the room there is. */
async function roomFor(bytes: number): Promise<void> {
  const { quota, usage } = (await globalThis.navigator?.storage?.estimate?.()) ?? {};
  if (quota === undefined || usage === undefined || bytes <= quota - usage) return;
  throw new Error(
    `This ZIP file unpacks to ${said(bytes)}, and this browser has room for ${said(quota - usage)} more.`,
  );
}

/** No more than it said it would be, whatever is in it. */
const upTo = (size: number, path: string): TransformStream<Uint8Array, Uint8Array> => {
  let sum = 0;
  return new TransformStream({
    transform(bytes, on) {
      sum += bytes.length;
      if (sum > size) on.error(new Error(`${path} is larger than this ZIP file says.`));
      else on.enqueue(bytes);
    },
  });
};

/** The files of an archive, by path, without its folders. A single folder around everything is taken off. */
export async function readZip(blob: Blob): Promise<Map<string, Blob>> {
  const { count, at: start, size: length } = await listOf(blob);
  const view = await viewOf(blob, start, start + length);
  const found: {
    readonly path: string;
    readonly method: number;
    readonly packed: number;
    readonly size: number;
    readonly local: number;
  }[] = [];
  let at = 0;
  for (let i = 0; i < count; i += 1) {
    if (at + 46 > view.byteLength || view.getUint32(at, true) !== 0x02014b50)
      throw new Error('This ZIP file is damaged.');
    const method = view.getUint16(at + 10, true);
    let packed = view.getUint32(at + 20, true);
    let size = view.getUint32(at + 24, true);
    const [names, extra, note] = [
      view.getUint16(at + 28, true),
      view.getUint16(at + 30, true),
      view.getUint16(at + 32, true),
    ];
    let local = view.getUint32(at + 42, true);
    const path = new TextDecoder()
      .decode(new Uint8Array(view.buffer, view.byteOffset + at + 46, names))
      .replaceAll('\\', '/');
    /* What did not fit in a field is after the name, in this order and only where it did not fit. */
    for (let more = at + 46 + names; more + 4 <= at + 46 + names + extra;) {
      const [kind, wide] = [view.getUint16(more, true), view.getUint16(more + 2, true)];
      if (kind === 1) {
        let field = more + 4;
        const next = (): number => wideAt(view, (field += 8) - 8);
        if (size === FULL) size = next();
        if (packed === FULL) packed = next();
        if (local === FULL) local = next();
      }
      more += 4 + wide;
    }
    at += 46 + names + extra + note;
    if (path.endsWith('/') || path.startsWith('__MACOSX/') || path.endsWith('.DS_Store')) continue;
    if (path.startsWith('/') || path.split('/').includes('..'))
      throw new Error('This ZIP file names a place outside itself.');
    if (method !== 0 && method !== 8)
      throw new Error(`${path} is packed in a way browsers do not read.`);
    found.push({ path, method, packed, size, local });
  }
  await roomFor(found.reduce((sum, one) => sum + one.size, 0));

  const files = new Map<string, Blob>();
  for (const { path, method, packed, size, local } of found) {
    const head = await viewOf(blob, local, local + 30);
    const from = local + 30 + head.getUint16(26, true) + head.getUint16(28, true);
    const body = blob.slice(from, from + packed);
    files.set(
      path,
      method === 0
        ? body
        : await new Response(
            body
              .stream()
              .pipeThrough(new DecompressionStream('deflate-raw'))
              .pipeThrough(upTo(size, path)),
          ).blob(),
    );
  }
  const tops = new Set([...files.keys()].map((path) => path.split('/')[0] as string));
  const [top] = tops;
  if (tops.size !== 1 || top === undefined || files.has(top)) return files;
  return new Map([...files].map(([path, content]) => [path.slice(top.length + 1), content]));
}
