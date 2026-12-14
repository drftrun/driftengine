/**
 * ZIP files, written and read in the browser with its own compressor.
 *
 * Small on purpose: no encryption, no archives past four gigabytes, and every name in UTF-8. It writes what every
 * unpacker, store and host reads.
 */

const TABLE = new Uint32Array(256).map((_, n) => {
  let c = n;
  for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c;
});

export function crc32(bytes: Uint8Array): number {
  let c = 0xffffffff;
  for (const byte of bytes) c = (TABLE[(c ^ byte) & 255] as number) ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

async function through(
  bytes: Uint8Array<ArrayBuffer>,
  stream: CompressionStream | DecompressionStream,
): Promise<Uint8Array<ArrayBuffer>> {
  return new Uint8Array(
    await new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer(),
  );
}

/** Already packed, so packing it again costs time and saves nothing. */
const PACKED = /\.(png|jpe?g|webp|gif|avif|mp3|ogg|opus|m4a|woff2?|zip|glb|drft)$/i;

export async function writeZip(
  files: ReadonlyMap<string, Blob | Uint8Array<ArrayBuffer> | string>,
): Promise<Blob> {
  const parts: BlobPart[] = [];
  const central: Uint8Array<ArrayBuffer>[] = [];
  const encoder = new TextEncoder();
  let offset = 0;
  /* The first of January 1980, the earliest a ZIP can say: the same files are then the same bytes. */
  const [time, date] = [0, 33];
  for (const [path, content] of files) {
    const bytes =
      typeof content === 'string'
        ? encoder.encode(content)
        : content instanceof Blob
          ? new Uint8Array(await content.arrayBuffer())
          : content;
    const name = encoder.encode(path);
    const deflated =
      PACKED.test(path) || bytes.length < 64
        ? null
        : await through(bytes, new CompressionStream('deflate-raw'));
    const body = deflated !== null && deflated.length < bytes.length ? deflated : bytes;
    const method = body === bytes ? 0 : 8;
    const crc = crc32(bytes);
    const local = new DataView(new ArrayBuffer(30));
    local.setUint32(0, 0x04034b50, true);
    local.setUint16(4, 20, true);
    local.setUint16(6, 0x0800, true);
    local.setUint16(8, method, true);
    local.setUint16(10, time, true);
    local.setUint16(12, date, true);
    local.setUint32(14, crc, true);
    local.setUint32(18, body.length, true);
    local.setUint32(22, bytes.length, true);
    local.setUint16(26, name.length, true);
    parts.push(local.buffer, name, body);

    const entry = new DataView(new ArrayBuffer(46));
    entry.setUint32(0, 0x02014b50, true);
    entry.setUint16(4, 20, true);
    entry.setUint16(6, 20, true);
    entry.setUint16(8, 0x0800, true);
    entry.setUint16(10, method, true);
    entry.setUint16(12, time, true);
    entry.setUint16(14, date, true);
    entry.setUint32(16, crc, true);
    entry.setUint32(20, body.length, true);
    entry.setUint32(24, bytes.length, true);
    entry.setUint16(28, name.length, true);
    entry.setUint32(42, offset, true);
    central.push(new Uint8Array(entry.buffer), name);
    offset += 30 + name.length + body.length;
  }
  const size = central.reduce((sum, one) => sum + one.length, 0);
  const end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true);
  end.setUint16(8, files.size, true);
  end.setUint16(10, files.size, true);
  end.setUint32(12, size, true);
  end.setUint32(16, offset, true);
  return new Blob([...parts, ...central, end.buffer], { type: 'application/zip' });
}

/** Past this, unpacked, an archive is refused: one of these can be a few kilobytes that unpack to a full disk. */
const MOST = 600 * 1024 * 1024;

/** The files of an archive, by path, without its folders. A single folder around everything is taken off. */
export async function readZip(blob: Blob): Promise<Map<string, Uint8Array<ArrayBuffer>>> {
  const bytes = new Uint8Array(await blob.arrayBuffer());
  const view = new DataView(bytes.buffer);
  let end = bytes.length - 22;
  while (end >= 0 && view.getUint32(end, true) !== 0x06054b50) end -= 1;
  if (end < 0) throw new Error('This is not a ZIP file.');
  const count = view.getUint16(end + 10, true);
  let at = view.getUint32(end + 16, true);
  const files = new Map<string, Uint8Array<ArrayBuffer>>();
  let total = 0;
  for (let i = 0; i < count; i += 1) {
    if (view.getUint32(at, true) !== 0x02014b50) throw new Error('This ZIP file is damaged.');
    const method = view.getUint16(at + 10, true);
    const packed = view.getUint32(at + 20, true);
    const size = view.getUint32(at + 24, true);
    const [names, extra, note] = [
      view.getUint16(at + 28, true),
      view.getUint16(at + 30, true),
      view.getUint16(at + 32, true),
    ];
    const local = view.getUint32(at + 42, true);
    const path = new TextDecoder()
      .decode(bytes.subarray(at + 46, at + 46 + names))
      .replaceAll('\\', '/');
    at += 46 + names + extra + note;
    if (path.endsWith('/') || path.startsWith('__MACOSX/') || path.endsWith('.DS_Store')) continue;
    if (path.startsWith('/') || path.split('/').includes('..'))
      throw new Error('This ZIP file names a place outside itself.');
    total += size;
    if (total > MOST) throw new Error('This ZIP file unpacks to more than 600 MB.');
    const start = local + 30 + view.getUint16(local + 26, true) + view.getUint16(local + 28, true);
    const body = bytes.slice(start, start + packed);
    if (method !== 0 && method !== 8)
      throw new Error(`${path} is packed in a way browsers do not read.`);
    files.set(
      path,
      method === 0 ? body : await through(body, new DecompressionStream('deflate-raw')),
    );
  }
  const tops = new Set([...files.keys()].map((path) => path.split('/')[0] as string));
  const [top] = tops;
  if (tops.size !== 1 || top === undefined || files.has(top)) return files;
  return new Map([...files].map(([path, content]) => [path.slice(top.length + 1), content]));
}
