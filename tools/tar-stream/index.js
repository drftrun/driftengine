/**
 * `extract` as `@kmamal/gpu` and `@kmamal/sdl` call it when they install: given no file, a stream to pipe
 * an archive into, which says `finish` when the last of it is on the disk.
 *
 * node-tar 8 takes the archive as `input` and answers with a promise, and every version before it has
 * published holes in how it unpacks. The root's `overrides` give these two this. It reaches this checkout
 * and no consumer's; what would end it is a release of both bindings that does without node-tar, which
 * their 1.0 is to be.
 */
import path from 'node:path';
import { PassThrough, Writable } from 'node:stream';
import { extract as unpack } from 'tar';

export function extract({ C, cwd = C }) {
  const archive = new PassThrough();
  const unpacked = unpack({ cwd: path.resolve(cwd), input: archive });
  /* Heard at once, so that an archive refused halfway is the pipe's error and not a process's. */
  unpacked.catch((error) => archive.destroy(error));
  return new Writable({
    write(chunk, _encoding, taken) {
      if (archive.write(chunk)) taken();
      else archive.once('drain', taken);
    },
    final(finished) {
      archive.end();
      unpacked.then(() => finished(), finished);
    },
  });
}
