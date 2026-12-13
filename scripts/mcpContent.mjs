/**
 * The manual and the examples, copied into `@driftengine/mcp` as it is built, so that the server answers
 * from the pages of the version it is of and needs no network to do it.
 *
 * Copied and not committed: `packages/mcp/content` is a build's output like `dist`, and inside this
 * repository the server reads the pages themselves. Pictures stay behind, which is most of the bytes: a
 * model is given text.
 */
import { cpSync, rmSync, statSync } from 'node:fs';
import path from 'node:path';

const PAGE = /\.md$/;
const PROGRAM = /\.(?:ts|drs|html)$/;

/** Write `packages/mcp/content` from the repository at `root`. */
export function writeMcpContent(root) {
  const content = path.join(root, 'packages', 'mcp', 'content');
  rmSync(content, { recursive: true, force: true });
  const only = (wanted) => (from) =>
    statSync(from).isDirectory()
      ? !['node_modules', 'dist'].includes(path.basename(from))
      : wanted.test(from);
  cpSync(path.join(root, 'docs', 'manual'), path.join(content, 'manual'), {
    recursive: true,
    filter: only(PAGE),
  });
  cpSync(path.join(root, 'examples'), path.join(content, 'examples'), {
    recursive: true,
    filter: only(PROGRAM),
  });
  return content;
}
