/**
 * Whether a `.kn5` is locked: its pictures and vertices encrypted by whoever made it, in a block after the model.
 *
 * **A locked file reads as a sound one, and that is why it is asked for.** The tool that locks it leaves a well formed model in front of the block, with
 * a picture of one pixel in place of each and vertices that are spoiled, so a walk of it ends where a walk should and what comes out is a tangle. The
 * one car this was seen on has 295 meshes and 87 pictures, and the reader handed over all of them without a word.
 *
 * Nothing of the block is read but its mark, and no attempt is made to open it: the lock is its maker's to take off.
 *
 * What it gives up: it knows the one mark that has been met, in any version of it. Another tool's block is not known for a lock, and is told of as
 * bytes that follow the model. What would make it wrong is a mark that is not within the last few bytes.
 */

/** A lock that was found on a file. */
export interface Kn5Lock {
  /** The mark it was known by, with its version. */
  readonly mark: string;
  /** Where the block begins, in bytes from the start of the file. */
  readonly at: number;
  /** How long it is, from there to the end of the file. */
  readonly bytes: number;
}

const MARK = /KN5ENC_v\d+/;
/**
 * How much of the end of a file is looked at. The block ends with its mark, where it begins and a one, 42 bytes in all, and a name nearer than this to
 * the end of a file that is not locked cannot be: the last node has 69 bytes after its name, and a mesh with one corner in it 93.
 */
const TAIL = 64;
/** What stands after the mark: where the block begins, and a one. */
const AFTER = 8;

/** The lock on a file, or null where there is none. */
export function lockOf(file: Uint8Array): Kn5Lock | null {
  const tail = file.subarray(Math.max(0, file.length - TAIL));
  const found = MARK.exec(new TextDecoder('latin1').decode(tail));
  if (found === null) return null;
  const view = new DataView(file.buffer, file.byteOffset, file.byteLength);
  const stated = view.getUint32(file.length - AFTER, true);
  /* An offset that is not in the file is of no use to whoever is told it, so then it is where the mark is. */
  const at = stated < file.length ? stated : file.length - tail.length + found.index;
  return { mark: found[0], at, bytes: file.length - at };
}
