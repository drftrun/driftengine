/**
 * The person file's bytes, for the page. Apart from what reads them (`file.ts`), which a worker does as well: a worker that
 * could ask for them would have a bundler write them down twice, and every worker unpack its own.
 *
 * **They are code and not a file beside it**, because a game made here runs in a page, a native window and a single file sent
 * to a friend, and only an import reaches its data in all three. What that costs is a third more bytes in the module, which
 * the gzip of whoever serves it takes away again. Nothing loads them until somebody in the game is real.
 */
let unpacked: Promise<Uint8Array<ArrayBuffer>> | null = null;

/** Unpacked once, for everybody. */
export function personBytes(): Promise<Uint8Array<ArrayBuffer>> {
  unpacked ??= import('./data.ts').then(async ({ PERSON }) => {
    const text = atob(PERSON.data.replaceAll('_', '/'));
    const packed = new Uint8Array(text.length);
    for (let i = 0; i < text.length; i += 1) packed[i] = text.charCodeAt(i);
    const stream = new Blob([packed]).stream().pipeThrough(new DecompressionStream('gzip'));
    return new Uint8Array(await new Response(stream).arrayBuffer());
  });
  return unpacked;
}

/** What has to be said of where they come from, for a file that somebody made of them is saved in. */
export const personNotice = (): Promise<string> =>
  import('./data.ts').then(({ PERSON }) => PERSON.notice);
