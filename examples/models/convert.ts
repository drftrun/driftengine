/**
 * A model file in, a `.drft` container out, off the main thread.
 *
 * Reading a source format is not free: a large model takes seconds to parse and weld, which on the
 * page's own thread is a freeze. So the page posts the file's bytes here and gets back one buffer,
 * a container `DrftLoader` streams exactly as it would stream a baked file from a server. The
 * baker does the same steps offline, and for anything shipped it is the better answer: a baked
 * file needs none of this work at load.
 */
import { writeDrft } from '@driftengine/drft';
import type { DrftMaterial, DrftTextureSource } from '@driftengine/drft';
import {
  DEFAULT_COARSE_CELLS,
  assetCandidates,
  basenameOf,
  browserInflate,
  browserInflateRaw,
  buildCoarseLevel,
  dropDefaultAttributes,
  extensionOf,
  identifyTexture,
  isOutlineWorthWriting,
  orientMeshes,
  placeholderTexture,
  prepareFbxInflate,
  prepareZipInflate,
  readModel,
  weldMesh,
} from '@driftengine/assets';

/**
 * What the page sends: a file's name and bytes, and where to find files the model names beside
 * it, an `.obj`'s `.mtl` or a `.gltf`'s pictures: a folder to fetch from, or the other files that
 * were dropped with it. What comes back: a container, or why not.
 */
export interface ConvertRequest {
  readonly name: string;
  readonly bytes: ArrayBuffer;
  readonly folder?: string;
  readonly dropped?: Readonly<Record<string, ArrayBuffer>>;
}
export type ConvertReply =
  | { readonly ok: true; readonly drft: ArrayBuffer; readonly meshes: number; readonly ms: number }
  | { readonly ok: false; readonly reason: string };

// #region convert
async function convert({ name, bytes, folder, dropped }: ConvertRequest): Promise<ConvertReply> {
  const started = performance.now();
  const file = new Uint8Array(bytes);
  /* A file the model names, by the places it could be: the engine says what to look for. */
  const beside = async (named: string): Promise<Uint8Array | null> => {
    for (const candidate of assetCandidates(named)) {
      const own = dropped?.[basenameOf(candidate)];
      if (own !== undefined) return new Uint8Array(own);
      if (folder === undefined) continue;
      const found = await fetch(new URL(candidate, folder));
      if (found.ok) return new Uint8Array(await found.arrayBuffer());
    }
    return null;
  };
  /* The two zipped or deflated formats need their decompressor ready before the parse. */
  const ext = extensionOf(name);
  const inflate = ext === '.fbx' ? await prepareFbxInflate(bytes, browserInflate) : undefined;
  const inflateRaw = ext === '.3mf' ? await prepareZipInflate(bytes, browserInflateRaw) : undefined;
  const imported = await readModel({
    name,
    bytes: file,
    beside,
    ...(inflate === undefined ? {} : { inflate }),
    ...(inflateRaw === undefined ? {} : { inflateRaw }),
  });

  /* Y up, one vertex per distinct corner, and no attribute every vertex holds the same value of. */
  const up = imported.declaredUp;
  const oriented = up === undefined ? imported.meshes : orientMeshes(imported.meshes, up);
  const meshes = oriented.map((mesh) => dropDefaultAttributes(weldMesh(mesh)));

  /* The pictures the model carries or names, by what their own bytes say they are, a compressed one
     as blocks. One that cannot be found is a white texel in its place, so that the surfaces that
     wear it draw untextured and every other keeps its own. */
  const warnings: string[] = [];
  const textures: DrftTextureSource[] = [];
  for (const { name: picture, bytes: carried } of imported.textures ?? []) {
    const image = carried ?? (await beside(picture));
    textures.push(
      image === null ? placeholderTexture(picture) : identifyTexture(picture, image, warnings),
    );
  }

  /* A coarse outline of the whole model, drawn while the rest arrives, where one is worth it. */
  const outline = buildCoarseLevel(meshes, { cells: DEFAULT_COARSE_CELLS });
  const drft = writeDrft({
    meshes,
    ...(outline !== null && isOutlineWorthWriting(outline, meshes) ? { lods: [outline] } : {}),
    ...(imported.materials === undefined
      ? {}
      : { materials: imported.materials as DrftMaterial[] }),
    ...(textures.length === 0 ? {} : { textures }),
  });
  return { ok: true, drft, meshes: meshes.length, ms: performance.now() - started };
}
// #endregion

self.onmessage = (event: MessageEvent<ConvertRequest>): void => {
  convert(event.data).then(
    (reply) => {
      if (reply.ok) self.postMessage(reply, { transfer: [reply.drft] });
    },
    (error: unknown) => {
      self.postMessage({
        ok: false,
        reason: error instanceof Error ? error.message : String(error),
      });
    },
  );
};
