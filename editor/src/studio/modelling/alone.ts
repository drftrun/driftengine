/**
 * The workshop with no game round it: `driftengine-editor hall.glb` opens that file, and what is kept is written beside it.
 *
 * The file is followed while it is open. Exported again out of another program, it is read again and every step gone through once more,
 * so whoever draws in one window sees what the game will have in the other.
 */
import type { Model, Told } from '@driftengine/cli/model';
import type { Served } from '../store/served.ts';
import { storedPng } from '../deliver/png.ts';
import { saveFile } from '../panels/fileMenus.ts';
import { chooseFiles } from '../panels/files.ts';
import { fill, h } from '../ui/dom.ts';
import { icon, mark } from '../ui/icons.ts';
import { tell } from '../ui/popover.ts';
import { switchTheme } from '../workbench.ts';
import { ModelBench } from './bench.ts';
import { drftOf, pngOf, shrunk, stepsOut, texelsOf } from './open.ts';
import { ModelStage } from './stage.ts';

const at = (path: string): string => `/local/file?path=${encodeURIComponent(path)}`;

export async function openModelAlone(
  place: HTMLElement,
  { token, name: folder }: Served,
  file: string,
): Promise<void> {
  const stem = file.replace(/\.[^.]+$/, '');
  const listed = async (): Promise<
    readonly { readonly path: string; readonly size: number; readonly mtime: number }[]
  > =>
    (await fetch('/local/files')).json() as Promise<
      readonly { path: string; size: number; mtime: number }[]
    >;
  const stampOf = async (): Promise<string> => {
    const one = (await listed()).find(({ path }) => path === file);
    return one === undefined ? 'gone' : `${one.size} ${one.mtime}`;
  };
  const bytesOf = async (path: string): Promise<ArrayBuffer> => {
    const answer = await fetch(at(path));
    if (!answer.ok) throw new Error(`${path} is not in ${folder}`);
    return await answer.arrayBuffer();
  };
  const read = async (named = file): Promise<Model> => {
    const { readDrft, sourceOf } = await import('@driftengine/drft');
    const bytes = await bytesOf(named);
    if (/\.drft$/i.test(named)) return sourceOf(readDrft(bytes));
    const { convertModel } = await import('@driftengine/game/player');
    const beside: Record<string, ArrayBuffer> = {};
    if (/\.(gltf|obj)$/i.test(named))
      for (const { path } of await listed())
        if (/\.(bin|mtl|png|jpe?g|webp|ktx2)$/i.test(path))
          beside[path.split('/').at(-1) ?? path] = await bytesOf(path);
    return sourceOf(readDrft(await convertModel({ name: named, bytes, beside })));
  };
  const put = async (path: string, bytes: Uint8Array<ArrayBuffer>): Promise<void> => {
    const answer = await fetch(at(path), {
      method: 'PUT',
      headers: { 'x-drift-token': token },
      body: bytes,
    });
    if (!answer.ok) throw new Error(`${path} could not be written: ${answer.status}`);
  };
  const chosen = new Map<string, Uint8Array>();
  let stage: ModelStage | null = null;
  let stamp = await stampOf();
  const bench = new ModelBench(
    await read(),
    stem,
    {
      note: (line) => tell(line.replace(/^./, (one) => one.toUpperCase())),
      read: async (path) => chosen.get(path) ?? new Uint8Array(await bytesOf(path)),
      open: (named) => read(named),
      texels: texelsOf,
      shrink: shrunk,
      png: pngOf,
      light: async (model, plan) =>
        (await import('./lighting.ts')).lit(model, plan, (line) => tell(line)),
      parts: () => [],
      file: async (what) => {
        const [one] = await chooseFiles(
          what === 'font' ? '.ttf,.otf' : '.png,.jpg,.jpeg,.webp',
          false,
        );
        if (one === undefined) return null;
        chosen.set(one.name, new Uint8Array(await one.arrayBuffer()));
        return one.name;
      },
      keep: async (model) => {
        await put(`${stem}.drft`, await drftOf(model));
        if (file === `${stem}.drft`) stamp = await stampOf();
        tell(`Written to ${stem}.drft`, 'good');
      },
      give: async (model, as) => {
        if (as === 'drft') return saveFile(new Blob([await drftOf(model)]), `${stem}.drft`);
        const [{ readDrft, writeDrft }, { drftToGlb }] = await Promise.all([
          import('@driftengine/drft'),
          import('@driftengine/assets'),
        ]);
        saveFile(
          new Blob([drftToGlb(readDrft(writeDrft(model)), { encodePng: storedPng }).glb.slice()]),
          `${stem}.glb`,
        );
      },
      ...stepsOut(stem, () => file),
    },
    () => (stage ??= new ModelStage((text) => tell(text, 'bad'))),
  );
  document.title = `${file} - DriftEngine Editor`;
  fill(
    place,
    h(
      'div',
      { class: 'model-alone' },
      h(
        'header',
        { class: 'bar' },
        h('div', null, mark(22), h('b', null, file), h('span', { class: 'empty' }, `in ${folder}`)),
        null,
        h(
          'div',
          { class: 'model-alone-end' },
          h(
            'button',
            {
              class: 'tool',
              title: 'Light or dark',
              attrs: { 'aria-label': 'Light or dark', type: 'button' },
              on: { click: switchTheme },
            },
            icon('sun'),
          ),
        ),
      ),
      bench.element,
    ),
  );
  addEventListener('beforeunload', (event) => {
    if (bench.isChanged) event.preventDefault();
  });
  const follow = async (): Promise<void> => {
    const now = await stampOf().catch(() => stamp);
    if (now === stamp || now === 'gone') return;
    stamp = now;
    await bench.renew(await read());
  };
  setInterval(
    () =>
      void follow().catch((error: unknown) =>
        tell(error instanceof Error ? error.message : String(error), 'bad'),
      ),
    1500,
  );
}

export type { Told };
