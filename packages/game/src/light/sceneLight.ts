/**
 * The light of a scene, baked: pages of it, and for every still thing which place on which page is its own.
 *
 * It is a `.drft` beside the scene and named by it (`world.bakedLight`). In it is every mesh that was lit, once, with where on a page its corners lie, and for each time it stands somewhere the place that is that copy's.
 *
 * **A thing wears its light only for as long as it is what was lit.** Beside each copy is where it stood and what it looked like. Whatever was moved, painted or taken away since is lit live like everything else, and the rest goes on wearing
 * its own. So an old bake is never wrong light in a wrong place, and an editor counts what is older and says so.
 */
import {
  type DrftData,
  type DrftLightPage,
  type DrftLightSamples,
  type MeshData,
  dataNamed,
  readDrft,
  writeDrft,
} from '@driftengine/drft';

/** One mesh with light on it, and everywhere it stands. */
export interface LitPiece {
  /** What it is of: `shape`, or a model's file and which of its surfaces, as `assets/hut.glb|wood`. */
  readonly of: string;
  /** In the colours it is drawn in, with `lightmapUvs`. */
  readonly mesh: MeshData;
  readonly page: number;
  /** By copy: whose it is, sixteen numbers of where it stood, and four of where on the page its light is. */
  readonly things: readonly string[];
  readonly stood: Float32Array;
  readonly regions: Float32Array;
  /** By copy: what it looked like, for `sameLook`. */
  readonly looks: readonly string[];
}

/** The baked light of one scene, and what it was made from, by which it is known what has changed since. */
export interface SceneLight {
  readonly pages: readonly DrftLightPage[];
  readonly pieces: readonly LitPiece[];
  /** What each lamp was when its light was baked, by its thing. */
  readonly lamps: Readonly<Record<string, string>>;
  /** What the sun and the sky were. */
  readonly sky: string;
  /** The light at places in the air, for whoever walks there. */
  readonly air: DrftLightSamples | null;
  /** What it was asked for and what it came to, to be shown. */
  readonly made: {
    readonly density: number;
    readonly rays: number;
    readonly texels: number;
    readonly seconds: number;
  };
}

const NAME = 'scene light';
type Said = Pick<SceneLight, 'lamps' | 'sky' | 'made'> & {
  readonly pieces: readonly Pick<LitPiece, 'of' | 'things' | 'looks'>[];
};

/** A scene’s light as the file a game keeps it in. */
export function packSceneLight({ pages, pieces, lamps, sky, air, made }: SceneLight): Uint8Array {
  const said: Said = {
    lamps,
    sky,
    made,
    pieces: pieces.map(({ of, things, looks }) => ({ of, things, looks })),
  };
  const stood = new Float32Array(pieces.reduce((sum, one) => sum + one.stood.length, 0));
  let at = 0;
  for (const piece of pieces) {
    stood.set(piece.stood, at);
    at += piece.stood.length;
  }
  const data: DrftData[] = [
    { name: NAME, values: JSON.stringify(said) },
    ...(stood.length === 0 ? [] : [{ name: 'stood', values: stood, width: 16 }]),
  ];
  return new Uint8Array(
    writeDrft({
      meshes: pieces.map(({ mesh }) => mesh),
      lightPages: pages,
      lightBinds: pieces.map(({ page, regions }, mesh) => ({
        mesh,
        page,
        region: [1, 1, 0, 0],
        copies: regions,
        places: new Float32Array(0),
      })),
      ...(air === null ? {} : { lightSamples: air }),
      data,
    }),
  );
}

/** The light in a file, or null where the file is something else. */
export function readSceneLight(bytes: ArrayBuffer): SceneLight | null {
  const asset = readDrft(bytes);
  if (!asset.data.some(({ name }) => name === NAME)) return null;
  const { pieces, ...said } = JSON.parse(dataNamed(asset.data, NAME) as string) as Said;
  const stood =
    pieces.length === 0 ? new Float32Array(0) : (dataNamed(asset.data, 'stood') as Float32Array);
  let at = 0;
  return {
    ...said,
    pages: asset.lightPages,
    air: asset.lightSamples,
    pieces: pieces.map((piece, i) => {
      const from = at;
      at += piece.things.length * 16;
      const bind = asset.lightBinds.find(({ mesh }) => mesh === i);
      return {
        ...piece,
        mesh: asset.meshes[i] as MeshData,
        page: bind?.page ?? 0,
        regions: bind?.copies ?? new Float32Array(0),
        stood: stood.subarray(from, at),
      };
    }),
  };
}

/** Whether something stands where it stood, to a millimetre and a hair of a turn. */
export function stillThere(
  stood: ArrayLike<number>,
  at: number,
  now: ArrayLike<number>,
  from = 0,
): boolean {
  for (let i = 0; i < 16; i += 1)
    if (Math.abs((stood[at + i] as number) - (now[from + i] as number)) > 1e-3) return false;
  return true;
}
