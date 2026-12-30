/**
 * A surface somebody photographed and gave away, fetched from where it is with its licence: Poly Haven and ambientCG, both CC0.
 *
 * What was fetched, from whom and under what terms goes into one file beside the pictures, `sources.json`, which a game's credits are made
 * from. Nothing of the project is told to either: what is asked for is a name.
 */
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { readZip } from '@driftengine/assets';
import { writeWhole } from '../cache.ts';
import { Refusal } from '../task.ts';

export interface Source {
  readonly what: string;
  readonly files: readonly string[];
  readonly from: string;
  readonly by: string;
  readonly licence: string;
  readonly address: string;
}
export interface FetchedTexture {
  readonly name: string;
  readonly files: Readonly<Record<string, string>>;
  readonly source: Source;
}
type Get = (url: string) => Promise<Response>;
const get: Get = (url) => fetch(url, { headers: { 'user-agent': 'driftengine-cli' } });

const sure = async (ask: Get, url: string): Promise<Response> => {
  let answer: Response;
  try {
    answer = await ask(url);
  } catch (error) {
    throw new Refusal(`${new URL(url).host} was not reached: ${(error as Error).message}`);
  }
  if (!answer.ok) throw new Refusal(`${new URL(url).host} answered ${answer.status}`);
  return answer;
};

export async function fetchTexture(
  asked: string,
  {
    from,
    size,
    out,
  }: { readonly from: 'polyhaven' | 'ambientcg'; readonly size: number; readonly out: string },
  root: string,
  ask: Get = get,
): Promise<FetchedTexture> {
  const got =
    from === 'polyhaven' ? await polyHaven(asked, size, ask) : await ambientCg(asked, size, ask);
  const files: Record<string, string> = {};
  for (const [what, { name, bytes }] of Object.entries(got.maps)) {
    const file = path.join(out, `${got.id}-${what}${path.extname(name)}`);
    writeWhole(path.resolve(root, file), bytes);
    files[what] = file;
  }
  const source: Source = {
    what: got.title,
    files: Object.values(files).map((one) => path.basename(one)),
    from: got.site,
    by: got.by,
    licence: 'CC0 1.0',
    address: got.address,
  };
  noted(path.resolve(root, out, 'sources.json'), source);
  return { name: got.id, files, source };
}

/** One more in the list of what came from elsewhere; fetched again, it takes its own place. */
export function noted(file: string, source: Source): void {
  const before = existsSync(file) ? (JSON.parse(readFileSync(file, 'utf8')) as Source[]) : [];
  writeWhole(
    file,
    `${JSON.stringify(
      [...before.filter(({ address }) => address !== source.address), source].sort((a, b) =>
        a.address.localeCompare(b.address),
      ),
      null,
      2,
    )}\n`,
  );
}

interface Got {
  readonly id: string;
  readonly title: string;
  readonly by: string;
  readonly site: string;
  readonly address: string;
  readonly maps: Readonly<Record<string, { readonly name: string; readonly bytes: Uint8Array }>>;
}
const words = (text: string): string[] =>
  text
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter(Boolean);
/** The one whose name and tags have most of the words asked for; of those alike the one most people took. */
function best<T>(
  all: readonly T[],
  asked: string,
  about: (one: T) => {
    readonly name: string;
    readonly tags: readonly string[];
    readonly taken: number;
  },
): T[] {
  const wanted = words(asked);
  return all
    .map((one) => {
      const { name, tags, taken } = about(one);
      const own = new Set([...words(name), ...tags.flatMap(words)]);
      return {
        one,
        hits:
          wanted.filter((word) => own.has(word)).length +
          (words(name).join('_') === wanted.join('_') ? 10 : 0),
        taken,
      };
    })
    .filter(({ hits }) => hits > 0)
    .sort((a, b) => b.hits - a.hits || b.taken - a.taken)
    .map(({ one }) => one);
}
const nothing = (asked: string, site: string): never => {
  throw new Refusal(`${site} has nothing by "${asked}"`, {
    fix: 'Fewer words, in English: "mossy brick"',
  });
};

async function polyHaven(asked: string, size: number, ask: Get): Promise<Got> {
  const all = (await (
    await sure(ask, 'https://api.polyhaven.com/assets?type=textures')
  ).json()) as Record<
    string,
    {
      readonly name: string;
      readonly tags?: readonly string[];
      readonly categories?: readonly string[];
      readonly download_count?: number;
      readonly authors?: Readonly<Record<string, string>>;
    }
  >;
  const [id, about] =
    best(Object.entries(all), asked, ([key, one]) => ({
      name: key,
      tags: [one.name, ...(one.tags ?? []), ...(one.categories ?? [])],
      taken: one.download_count ?? 0,
    }))[0] ?? nothing(asked, 'Poly Haven');
  const files = (await (await sure(ask, `https://api.polyhaven.com/files/${id}`)).json()) as Record<
    string,
    Record<string, Record<string, { readonly url: string }>>
  >;
  const step = `${Math.max(1, Math.min(8, Math.round(size / 1024)))}k`;
  const maps: Record<string, { name: string; bytes: Uint8Array }> = {};
  for (const [what, keys] of Object.entries({
    colour: ['Diffuse', 'diff', 'col'],
    normal: ['nor_gl'],
    orm: ['arm'],
    height: ['Displacement', 'disp'],
  })) {
    const found = keys.map((key) => files[key]).find((one) => one !== undefined);
    const url =
      (found?.[step] ?? found?.['1k'])?.['jpg']?.url ??
      (found?.[step] ?? found?.['1k'])?.['png']?.url;
    if (url !== undefined)
      maps[what] = { name: url, bytes: new Uint8Array(await (await sure(ask, url)).arrayBuffer()) };
  }
  if (maps['colour'] === undefined)
    throw new Refusal(`"${id}" has no picture of its colour at ${step}`);
  return {
    id,
    title: about.name,
    by: Object.keys(about.authors ?? {}).join(', ') || 'Poly Haven',
    site: 'Poly Haven',
    address: `https://polyhaven.com/a/${id}`,
    maps,
  };
}

async function ambientCg(asked: string, size: number, ask: Get): Promise<Got> {
  const { foundAssets } = (await (
    await sure(
      ask,
      `https://ambientcg.com/api/v2/full_json?type=Material&sort=Popular&limit=60&include=downloadData,tagData&q=${encodeURIComponent(words(asked).join(' '))}`,
    )
  ).json()) as {
    readonly foundAssets: readonly {
      readonly assetId: string;
      readonly tags?: readonly string[];
      readonly downloadFolders?: Record<
        string,
        {
          readonly downloadFiletypeCategories?: Record<
            string,
            {
              readonly downloads: readonly {
                readonly attribute: string;
                readonly downloadLink: string;
              }[];
            }
          >;
        }
      >;
    }[];
  };
  const one = foundAssets[0] ?? nothing(asked, 'ambientCG');
  const downloads = Object.values(one.downloadFolders ?? {}).flatMap(
    ({ downloadFiletypeCategories = {} }) =>
      Object.values(downloadFiletypeCategories).flatMap(({ downloads: list }) => list),
  );
  const step = `${Math.max(1, Math.min(8, Math.round(size / 1024)))}K-JPG`;
  const link = (
    downloads.find(({ attribute }) => attribute === step) ??
    downloads.find(({ attribute }) => attribute === '1K-JPG')
  )?.downloadLink;
  if (link === undefined) throw new Refusal(`"${one.assetId}" is not there at ${step}`);
  const { inflateRawSync } = await import('node:zlib');
  const entries = await readZip(
    await (await sure(ask, link)).arrayBuffer(),
    (bytes: Uint8Array) => new Uint8Array(inflateRawSync(bytes)),
  );
  const maps: Record<string, { name: string; bytes: Uint8Array }> = {};
  for (const [what, end] of Object.entries({
    colour: '_Color',
    normal: '_NormalGL',
    roughness: '_Roughness',
    occlusion: '_AmbientOcclusion',
    metal: '_Metalness',
    height: '_Displacement',
  })) {
    const entry = entries.find(({ name }) => name.replace(/\.[^.]+$/, '').endsWith(end));
    if (entry !== undefined) maps[what] = { name: entry.name, bytes: entry.bytes };
  }
  return {
    id: one.assetId,
    title: one.assetId,
    by: 'ambientCG',
    site: 'ambientCG',
    address: `https://ambientcg.com/a/${one.assetId}`,
    maps,
  };
}
