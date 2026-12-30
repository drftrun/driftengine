/**
 * A folder on this computer that the editor's own command serves (`driftengine-editor <folder>`), reached through the
 * page's own address: what lets every browser work on a game in a folder, where only Chrome and Edge open one themselves.
 *
 * A file is fetched when its size or time changed since it was last seen, and kept otherwise, so following the folder is
 * one small listing a second. A write carries the token the command made for this run, which no other page can read.
 */
import { isGameFile } from './folder.ts';
import type { FolderAccess } from './folder.ts';

/** The folder the page was served with: what it is called, and the token its writes carry. */
export interface Served {
  readonly name: string;
  readonly token: string;
  /** The one model the command was started on, and then there is no game. */
  readonly model?: string;
}

interface Listed {
  readonly path: string;
  readonly size: number;
  readonly mtime: number;
}

/** The folder this page was served with, or null where no command serves one. */
export async function servedFolder(ask: typeof fetch = fetch): Promise<Served | null> {
  try {
    const answer = await ask('/local/hello');
    if (!answer.ok) return null;
    const said = (await answer.json()) as Partial<Served>;
    return typeof said.name === 'string' && typeof said.token === 'string'
      ? {
          name: said.name,
          token: said.token,
          ...(typeof said.model === 'string' ? { model: said.model } : {}),
        }
      : null;
  } catch {
    return null;
  }
}

const at = (path: string): string => `/local/file?path=${encodeURIComponent(path)}`;

export function servedAccess(served: Served, ask: typeof fetch = fetch): FolderAccess {
  const kept = new Map<string, { readonly stamp: string; readonly file: File }>();
  const sure = async (answer: Promise<Response>, what: string): Promise<Response> => {
    const got = await answer;
    if (!got.ok) throw new Error(`The folder would not ${what}: ${got.status}`);
    return got;
  };
  const keep = (path: string, content: Blob | string, mtime: number): File => {
    const file = new File([content], path.split('/').at(-1) ?? path, { lastModified: mtime });
    kept.set(path, { stamp: `${file.size} ${mtime}`, file });
    return file;
  };
  return {
    name: served.name,
    async files() {
      const listed = (await (await sure(ask('/local/files'), 'be listed')).json()) as Listed[];
      const files = new Map<string, File>();
      for (const { path, size, mtime } of listed) {
        if (!isGameFile(path)) continue;
        const known = kept.get(path);
        files.set(
          path,
          known !== undefined && known.stamp === `${size} ${mtime}`
            ? known.file
            : keep(path, await (await sure(ask(at(path)), `give ${path}`)).blob(), mtime),
        );
      }
      for (const path of kept.keys()) if (!files.has(path)) kept.delete(path);
      return files;
    },
    async put(path, content) {
      const answer = await sure(
        ask(at(path), { method: 'PUT', headers: { 'x-drift-token': served.token }, body: content }),
        `take ${path}`,
      );
      const { mtime } = (await answer.json()) as { size: number; mtime: number };
      return `${keep(path, content, mtime).size} ${mtime}`;
    },
    async drop(path) {
      await sure(
        ask(at(path), { method: 'DELETE', headers: { 'x-drift-token': served.token } }),
        `let go of ${path}`,
      );
      kept.delete(path);
    },
  };
}
