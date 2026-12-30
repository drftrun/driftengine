/** Reading a `.drft` while it is still arriving, chunk by chunk. */

import { readLimits, withLimits } from './drftLimits.ts';
import type { DrftLimits } from './drftLimits.ts';
import { readRests, readSolid } from './drftTouch.ts';
import type { BodySolid, ClipRest } from './animationData.ts';
import { readMorphArcs, readMorphTurns } from './drftMorph.ts';
import type { DrftMorphArcs, DrftMorphTurns } from './drftMorph.ts';
import type { DrftMorphNames } from './drftSkin.ts';
import type { MeshData } from './meshData.ts';
import {
  CHUNK_ENTRY_BYTES,
  CHUNK_HEAD,
  CHUNK_LODM,
  CHUNK_SPLT,
  CHUNK_MATL,
  CHUNK_MESH,
  CHUNK_REQUIRED,
  CHUNK_TEXS,
  DRFT_MAGIC,
  DRFT_VERSION_MAJOR,
  DrftError,
  HEADER_BYTES,
  KNOWN_CHUNKS,
  fourCCName,
  CHUNK_ANIM,
  CHUNK_NODE,
  CHUNK_PROP,
  CHUNK_INST,
  CHUNK_REGN,
  CHUNK_LVOL,
  CHUNK_DATA,
  CHUNK_LMAP,
  CHUNK_LMBD,
  CHUNK_LPRB,
  CHUNK_SEAL,
  CHUNK_SHDE,
  CHUNK_SHDW,
  CHUNK_LITE,
  CHUNK_SDFV,
  CHUNK_COLL,
  CHUNK_NAVM,
  CHUNK_ENTS,
  CHUNK_MSHQ,
  CHUNK_KITS,
  CHUNK_MSHC,
  isMeshChunk,
  CHUNK_SKIN,
  CHUNK_LIMT,
  CHUNK_RSTS,
  CHUNK_SOLD,
  CHUNK_MORP,
  CHUNK_MARC,
  CHUNK_MNAM,
  CHUNK_MNRM,
} from './drftFormat.ts';
import type { DrftChunk, DrftHead, DrftMaterial, DrftSplatBlock } from './drftFormat.ts';
import {
  readHead,
  readMaterials,
  readMesh,
  readShadowMesh,
  readSplatBlock,
  readTexture,
} from './drftRead.ts';
import type { DrftTexture } from './drftRead.ts';
import type { AnimationClip, DrftSkin } from './animationData.ts';
import type { DrftNode } from './drftSkin.ts';
import type { DrftMorph } from './drftSkin.ts';
import {
  readClip,
  readMorph,
  readMorphNames,
  readNodeProps,
  readNodes,
  readSkin,
  withProps,
} from './drftSkin.ts';
import { readInstances } from './drftInstances.ts';
import type { DrftInstanceGroup } from './drftInstances.ts';
import { readLights } from './drftLights.ts';
import { readSdfv } from './sdfv.ts';
import type { DrftSdfvEntry } from './sdfv.ts';
import type { DrftLight } from './drftLights.ts';
import { isPacked, unpackChunk } from './drftPacked.ts';
import { decodeQuantisedMesh } from './drftQuantised.ts';
import { readColliders } from './drftColliders.ts';
import { expandAssembly } from './assemble.ts';
import type { PieceLookup } from './assemble.ts';
import { checkCopies, readAssembly, readKit } from './drftAssembly.ts';
import type { DrftAssembly } from './drftAssembly.ts';
import { RegionLedger, readRegion } from './drftRegions.ts';
import { readLightVolume } from './drftLightVolume.ts';
import type { DrftLightVolume } from './drftLightVolume.ts';
import type { DrftRegion } from './drftRegions.ts';
import { readData } from './drftData.ts';
import type { DrftData } from './drftData.ts';
import { readShades, withShades } from './drftShade.ts';
import { readLightBinds } from './drftLightBinds.ts';
import type { DrftLightBind } from './drftLightBinds.ts';
import { readLightPage } from './drftLightPage.ts';
import type { DrftLightPage } from './drftLightPage.ts';
import { readLightSamples } from './drftLightSamples.ts';
import type { DrftLightSamples } from './drftLightSamples.ts';
import type { DrftShadowMesh } from './drftWrite.ts';
import { SealedError } from './sealed.ts';
import { type NavPolyMesh, readNavm } from './navm.ts';
import { type EntsScene, readEnts } from './ents.ts';

/**
 * What the file says is coming, known from the first few kilobytes.
 *
 * **The chunk table is a manifest and always was**: a fixed 32-byte header, then
 * `chunkCount x 16` bytes naming every chunk's kind, offset and length. For a 187-mesh car
 * that is about 3 KB, so a reader holding the first three kilobytes of a 74 MB file knows
 * exactly what the rest of it contains and how big each piece is. That is what lets a loading
 * bar say "142 of 187 parts" rather than counting bytes and hoping.
 */
export interface DrftManifest {
  readonly totalBytes: number;
  readonly meshCount: number;
  readonly textureCount: number;
  /** Bytes of geometry, of images, and of everything else, from the table alone. */
  readonly meshBytes: number;
  readonly textureBytes: number;
  /**
   * How many coarse levels of detail this file carries, which is normally one or none.
   *
   * Worth reporting rather than leaving to be discovered, because it is the difference between
   * a load that opens on an outline and one that opens on an empty room, and a caller composing
   * words for a progress readout wants to know that before the first stage rather than after it.
   */
  readonly lodCount: number;
  /**
   * How many `SPLT` blocks this file carries, and how many bytes they are between them.
   *
   * **Blocks, not splats**, because the number a progress readout wants is how many refinements
   * are still coming — the splat count is in every block's own header and a caller has it from
   * the first one. Zero for a file with no capture, which is most of them.
   */
  readonly splatBlockCount: number;
  readonly splatBytes: number;
}

/**
 * Called as each kind of thing finishes arriving. Every one is optional.
 *
 * A consumer that wants the whole asset at once should use `readDrft`; these exist so a scene
 * can put a coarse thing on screen and improve it, which is the point of streaming at all.
 */
export interface DrftStreamHandlers {
  /** The table has arrived, so what is coming is now known. Fires once, before anything else. */
  readonly onManifest?: (manifest: DrftManifest) => void;
  readonly onHead?: (head: DrftHead) => void;
  /**
   * A coarse whole-model level, with its level ordinal: 0 is the coarsest.
   *
   * Fires before any part on a file the baker laid out, which is the whole point of it — a
   * complete object on screen while the parts are still arriving. A caller that draws it must
   * stop drawing it in the same frame it starts drawing the model, or the two are both there.
   */
  readonly onLod?: (mesh: MeshData, level: number) => void;
  /**
   * One mesh, in the order the file lays them out, with its ordinal in that order. A kit piece is
   * not one — it goes to `onPiece` — and an assembly is one only where `onAssembly` is absent, in
   * which case it arrives here expanded.
   */
  readonly onMesh?: (mesh: MeshData, ordinal: number) => void;
  /**
   * The ordinals of the kit's pieces, once, when `KITS` lands — ahead of the geometry, so a
   * consumer knows which meshes are drawn only as copies before any of them arrives.
   */
  readonly onKit?: (pieces: readonly number[]) => void;
  /** One kit piece, as it lands. The stream keeps it for the assemblies that copy it. */
  readonly onPiece?: (mesh: MeshData, ordinal: number) => void;
  /**
   * One assembly as the file carried it, with a lookup for its pieces, which have all arrived. A
   * consumer that pages its world keeps it this small and expands it (`expandAssembly`) when it is
   * needed; without this handler the stream expands it and calls `onMesh`.
   */
  readonly onAssembly?: (assembly: DrftAssembly, ordinal: number, piece: PieceLookup) => void;
  /**
   * One block of a Gaussian splat capture, with its ordinal.
   *
   * **Every block is a sparse version of the whole capture, so the first one is already worth
   * drawing** — that is what the writer's coarse-first ordering buys and it is the reason splats
   * are in this container rather than in a file of their own. A consumer allocates from
   * `block.totalCount` on the first call and appends after that; the drawn count rises and
   * nothing is re-allocated or re-sorted.
   */
  readonly onSplats?: (block: DrftSplatBlock, ordinal: number) => void;
  /**
   * The asset's hierarchy, once, when its `NODE` chunk lands.
   *
   * Handed over whole rather than a node at a time: a hierarchy is one chunk and a partial one is
   * not useful — a child whose parent has not arrived cannot be placed.
   */
  readonly onNodes?: (nodes: readonly DrftNode[]) => void;
  /**
   * The asset's instance groups, once, when `INST` lands — ahead of the meshes, where the writer
   * puts it, so a consumer knows a mesh is drawn many times before that mesh arrives.
   */
  readonly onInstances?: (groups: readonly DrftInstanceGroup[]) => void;
  /**
   * One region of a streamed world, when its `REGN` lands — ahead of the meshes it introduces, so
   * a consumer knows a mesh is a region's level or prop before it arrives. See `drftRegions.ts`.
   */
  readonly onRegion?: (region: DrftRegion) => void;
  /** A world's summed lights, once, when `LVOL` lands. See `drftLightVolume.ts`. */
  readonly onLightVolume?: (volume: DrftLightVolume) => void;
  /** Which mesh wears which page of baked light: ahead of every mesh. */
  readonly onLightBinds?: (binds: readonly DrftLightBind[]) => void;
  /** A page of baked light: ahead of the first mesh that wears it. */
  readonly onLightPage?: (page: DrftLightPage, ordinal: number) => void;
  readonly onLightSamples?: (samples: DrftLightSamples) => void;
  /** A mesh that casts a shadow and is not drawn. */
  readonly onShadow?: (shadow: DrftShadowMesh, ordinal: number) => void;
  /** A block of the game's own. */
  readonly onData?: (block: DrftData) => void;
  /** The lights the scene was authored with, once, when `LITE` lands. See `drftLights.ts`. */
  readonly onLights?: (lights: readonly DrftLight[]) => void;
  /**
   * The distance fields indirect light is traced against, once, when `SDFV` lands. Each names the
   * mesh it belongs to, or `SDFV_WHOLE_FILE` for one over all of the file's static geometry.
   */
  readonly onFields?: (fields: readonly DrftSdfvEntry[]) => void;
  /** One mesh's morph deltas, naming the mesh ordinal they belong to. */
  readonly onMorph?: (morph: DrftMorph) => void;
  /** What one mesh's morph targets are called, where the file says. */
  readonly onMorphNames?: (names: DrftMorphNames) => void;
  /** Which of one mesh's targets go round something, and how far one mesh's targets turn it: `withMorphParts` puts both to it. */
  readonly onMorphArcs?: (arcs: DrftMorphArcs) => void;
  readonly onMorphTurns?: (turns: DrftMorphTurns) => void;
  /** One skin, as its `SKIN` chunk lands. Several arrive for an asset with several. */
  readonly onSkin?: (skin: DrftSkin, ordinal: number) => void;
  /**
   * One clip, as its `ANIM` chunk lands.
   *
   * Per chunk rather than collected, for the reason `onSplats` is: a consumer that can start a
   * character on the first clip should not wait for the last. The writer puts all three ahead of
   * the geometry so this is usually possible.
   */
  readonly onClip?: (clip: AnimationClip, ordinal: number) => void;
  /**
   * The convex hulls the asset collides as, once, when `COLL` lands. See `drftColliders.ts`.
   *
   * These three — collision, the navigation mesh and the entities — were `readDrft`'s alone, so a
   * scene that streamed its geometry had to fetch the file again, whole, to learn where it could
   * walk and what stood in it.
   */
  readonly onColliders?: (hulls: readonly Float32Array[]) => void;
  /** The navigation mesh, once, when `NAVM` lands. See `navm.ts`. */
  readonly onNavigation?: (navigation: NavPolyMesh) => void;
  /** The serialised entities, once, when `ENTS` lands. See `ents.ts`. */
  readonly onEntities?: (entities: EntsScene) => void;
  readonly onMaterials?: (materials: readonly DrftMaterial[]) => void;
  readonly onTexture?: (texture: DrftTexture, ordinal: number) => void;
}

/**
 * An incremental `.drft` reader: feed it bytes, it reports each chunk as that chunk completes.
 *
 * **Its own entry point rather than a flag on `readDrft`**, which is what docs/FORMAT.md §4.6
 * asks for and the reason is the strictness. `readDrft` requires a `HEAD` and at least one
 * `MESH` and refuses anything partial, which is right for a file on disk and wrong for a
 * stream. The rules do not relax here, they *move*: a chunk is validated when its last byte
 * lands, the table's own rules apply the moment the table is readable, and the whole-asset
 * rules apply at `end`. A malformed file still throws, naming the chunk.
 *
 * **Zero-copy survives, and that is not obvious.** The header carries `totalBytes`, so this
 * allocates one buffer of the final size the moment it knows that number and writes arriving
 * bytes into it. Every completed chunk is then viewed in place, exactly as a whole-file read
 * views it. Accumulating chunks into their own buffers instead would cost a copy per chunk and
 * give up the one property this format exists for.
 *
 * Sequential, because that is the property worth designing for: with the payloads laid out in
 * priority order by the baker, a *plain* fetch refines the model as bytes arrive, with no range
 * requests and no server support beyond serving a file. Range requests would be an
 * optimisation on top, and would need an offset per push rather than a different reader.
 */
export class DrftStream {
  private readonly handlers: DrftStreamHandlers;
  /** The final buffer, once `totalBytes` is known. Written into at the arrival offset. */
  private buffer: ArrayBuffer | null = null;
  private bytes: Uint8Array | null = null;
  /** The header and table, before the real buffer exists. At most a few arrivals. */
  private prelude: Uint8Array[] = [];
  private preludeBytes = 0;
  private received = 0;
  private chunks: DrftChunk[] = [];
  /** What the regions so far claim, so a second claim on a mesh is refused as `readDrft` refuses it. */
  private readonly regions = new RegionLedger();
  /** How many table entries have been reported complete, in table order. */
  private settled = 0;
  private meshOrdinal = 0;
  private textureOrdinal = 0;
  /** The kit's pieces once `KITS` lands, and each piece as it arrives. */
  private kit: Set<number> | null = null;
  private readonly pieces = new Map<number, MeshData>();
  private readonly pieceAt: PieceLookup = (o) => {
    const piece = this.pieces.get(o);
    if (piece === undefined) throw new DrftError(`kit piece ${o} has not arrived`);
    return piece;
  };
  private head: DrftHead | null = null;
  private meshCount = 0;
  private materialCount = 0;
  private shades: ReturnType<typeof readShades> | null = null;
  private textureCount = 0;
  private splatBlockCount = 0;
  private manifestSent = false;
  private versionMajor = 0;
  private versionMinor = 0;
  /** What is written on the nodes, held until the nodes land. */
  private nodeProps: ReturnType<typeof readNodeProps> | null = null;
  /** What was said of a skin that has not landed yet, by its ordinal. */
  private readonly limits = new Map<number, DrftLimits>();
  private readonly solids = new Map<number, BodySolid>();
  private readonly rests = new Map<number, readonly ClipRest[]>();
  private ended = false;

  constructor(handlers: DrftStreamHandlers = {}) {
    this.handlers = handlers;
  }

  /** Bytes arrived so far, and how many the file says there are. Zero until the header lands. */
  get progress(): { readonly received: number; readonly total: number } {
    return { received: this.received, total: this.buffer?.byteLength ?? 0 };
  }

  /**
   * Hand over the next bytes of the file, in order.
   *
   * Reports whatever those bytes completed before returning, so a caller that draws between
   * pushes sees every intermediate state.
   */
  push(part: Uint8Array): void {
    if (this.ended) throw new DrftError('bytes pushed after the stream ended');

    if (this.bytes === null) {
      /*
       * Before the buffer exists there is nowhere to write, so the first arrivals are held as
       * they came and joined once.
       *
       * **Held as slices rather than as bytes**, which is not a micro-optimisation: the first
       * thing a fetch hands over is tens of kilobytes, and pushing that a byte at a time into a
       * plain array is a five-figure loop before a single pixel of the model exists. It was
       * measurable as a hitch at the very start of a load, which is the worst place to have one
       * because nothing is on screen yet to explain it.
       */
      this.prelude.push(part);
      this.preludeBytes += part.length;
      if (this.preludeBytes < HEADER_BYTES) return;
      this.openBuffer();
      if (this.bytes === null) return;
    } else {
      const target = this.bytes;
      if (this.received + part.length > target.length) {
        throw new DrftError(
          `the file said it was ${target.length} bytes and more than that has arrived`,
        );
      }
      target.set(part, this.received);
      this.received += part.length;
    }

    this.readTable();
    this.settleChunks();
  }

  /**
   * No more bytes. Applies the rules that are about the asset as a whole rather than about one
   * chunk, which is where `readDrft`'s refusals live.
   */
  end(): void {
    if (this.ended) return;
    this.ended = true;
    if (this.buffer === null) {
      throw new DrftError(`a file is at least ${HEADER_BYTES} bytes, got ${this.preludeBytes}`);
    }
    if (this.received < this.buffer.byteLength) {
      throw new DrftError(
        `the file said it was ${this.buffer.byteLength} bytes and ${this.received} arrived`,
      );
    }
    if (this.head === null) throw new DrftError('no HEAD chunk — every asset must describe itself');
    /* Geometry *or* a capture, since 1.5 — the same rule `readDrft` and `writeDrft` apply, kept
       in step here because a stream that refused what a whole-file read accepts would fail only
       for the consumer that had chosen to show a load. */
    if (this.meshCount === 0 && this.splatBlockCount === 0) {
      throw new DrftError(
        'no MESH and no SPLT chunk — an asset with neither geometry nor a capture',
      );
    }
    /*
     * The pairing check `readDrft` makes, and for the same reason: materials pair with meshes
     * by ordinal, so a count mismatch means every surface describes a different mesh. That is
     * silent, and it draws as a scene whose materials have been shuffled.
     */
    if (this.materialCount > 0 && this.materialCount !== this.meshCount) {
      throw new DrftError(
        `MATL carries ${this.materialCount} materials for ${this.meshCount} meshes; ` +
          `they pair by ordinal`,
      );
    }
  }

  /** Everything the header and the table say, once they have arrived. */
  private openBuffer(): void {
    const prelude = new Uint8Array(this.preludeBytes);
    let at = 0;
    for (const part of this.prelude) {
      prelude.set(part, at);
      at += part.length;
    }
    const view = new DataView(prelude.buffer, prelude.byteOffset, prelude.byteLength);
    if (view.getUint32(0, true) !== DRFT_MAGIC) {
      throw new DrftError('not a drft file — the magic does not match');
    }
    this.versionMajor = view.getUint16(4, true);
    this.versionMinor = view.getUint16(6, true);
    const minReaderMajor = view.getUint16(8, true);
    if (minReaderMajor > DRFT_VERSION_MAJOR) {
      throw new DrftError(
        `this file needs a reader of version ${minReaderMajor} or newer and this one is ` +
          `${DRFT_VERSION_MAJOR}. Its own version is ${this.versionMajor}.${this.versionMinor}.`,
      );
    }
    const chunkCount = view.getUint32(12, true);
    const totalBytes = view.getUint32(16, true);
    const tableEnd = HEADER_BYTES + chunkCount * CHUNK_ENTRY_BYTES;
    if (tableEnd > totalBytes) {
      throw new DrftError(`a table of ${chunkCount} chunks runs past the end of the file`);
    }

    this.buffer = new ArrayBuffer(totalBytes);
    this.bytes = new Uint8Array(this.buffer);
    this.bytes.set(prelude.subarray(0, Math.min(prelude.length, totalBytes)));
    this.received = Math.min(prelude.length, totalBytes);
    this.prelude = [];
    this.preludeBytes = 0;
  }

  /** Parse the table once all of it has arrived, and announce what is coming. */
  private readTable(): void {
    if (this.manifestSent || this.buffer === null) return;
    const view = new DataView(this.buffer);
    const chunkCount = view.getUint32(12, true);
    const tableEnd = HEADER_BYTES + chunkCount * CHUNK_ENTRY_BYTES;
    if (this.received < tableEnd) return;

    let meshBytes = 0;
    let textureBytes = 0;
    let splatBytes = 0;
    for (let i = 0; i < chunkCount; i++) {
      const entry = HEADER_BYTES + i * CHUNK_ENTRY_BYTES;
      const chunk: DrftChunk = {
        code: view.getUint32(entry, true),
        offset: view.getUint32(entry + 4, true),
        byteLength: view.getUint32(entry + 8, true),
        flags: view.getUint16(entry + 12, true),
        index: view.getUint16(entry + 14, true),
      };
      if (chunk.offset + chunk.byteLength > this.buffer.byteLength) {
        throw new DrftError(
          `chunk ${i} (${fourCCName(chunk.code)}) spans ${chunk.offset}..` +
            `${chunk.offset + chunk.byteLength} past the end of a ${this.buffer.byteLength} ` +
            `byte file`,
        );
      }
      if (chunk.offset % 4 !== 0) {
        throw new DrftError(`chunk ${i} (${fourCCName(chunk.code)}) is not 4-byte aligned`);
      }
      if (!KNOWN_CHUNKS.has(chunk.code) && (chunk.flags & CHUNK_REQUIRED) !== 0) {
        throw new DrftError(
          `this file requires chunk "${fourCCName(chunk.code)}", which this reader does not ` +
            `understand. It was written by version ${this.versionMajor}.${this.versionMinor}.`,
        );
      }
      /*
       * A level of detail counts as geometry for the weighting, because that is what it is:
       * the bar is weighted by what the file is made of, and a few hundred kilobytes of
       * outline is part of the geometry a viewer is waiting for. It is deliberately *not*
       * counted in `meshCount`, which is the number of parts — an outline is not a part, and
       * a readout saying "1 of 188 parts" would be counting the model twice.
       */
      if (isMeshChunk(chunk.code) || chunk.code === CHUNK_LODM) {
        meshBytes += chunk.byteLength;
      }
      if (chunk.code === CHUNK_TEXS) textureBytes += chunk.byteLength;
      /* Its own weight rather than geometry's: a capture is not made of parts, so folding it into
         `meshBytes` would make a "parts" readout weigh something that is not one. */
      if (chunk.code === CHUNK_SPLT) splatBytes += chunk.byteLength;
      this.chunks.push(chunk);
    }

    /*
     * Sorted by where the payload sits rather than by table order, because completion is
     * decided by arriving bytes and the two orders are allowed to differ: the table is a
     * manifest and the payload order is a bake-time priority decision. Sorting here means the
     * settle loop can stop at the first chunk that is not yet complete.
     */
    this.chunks.sort((a, b) => a.offset - b.offset);

    this.manifestSent = true;
    this.handlers.onManifest?.({
      totalBytes: this.buffer.byteLength,
      meshCount: this.chunks.filter((c) => isMeshChunk(c.code)).length,
      textureCount: this.chunks.filter((c) => c.code === CHUNK_TEXS).length,
      lodCount: this.chunks.filter((c) => c.code === CHUNK_LODM).length,
      splatBlockCount: this.chunks.filter((c) => c.code === CHUNK_SPLT).length,
      meshBytes,
      textureBytes,
      splatBytes,
    });
  }

  /** Report every chunk whose last byte has now landed, in file order. */
  private settleChunks(): void {
    if (!this.manifestSent || this.buffer === null) return;
    while (this.settled < this.chunks.length) {
      const chunk = this.chunks[this.settled];
      if (chunk === undefined) break;
      if (chunk.offset + chunk.byteLength > this.received) break;
      this.settled++;

      if (!KNOWN_CHUNKS.has(chunk.code)) continue;
      this.settle(this.buffer, chunk);
    }
  }

  /** Report one chunk that has landed, as the one it stands for where it was packed. */
  private settle(file: ArrayBuffer, landed: DrftChunk): void {
    const { buffer, chunk } = isPacked(landed.code)
      ? unpackChunk(file, landed)
      : { buffer: file, chunk: landed };
    if (chunk.code === CHUNK_HEAD) {
      this.head = readHead(buffer, chunk);
      this.handlers.onHead?.(this.head);
    } else if (chunk.code === CHUNK_MESH || chunk.code === CHUNK_MSHQ) {
      const mesh =
        chunk.code === CHUNK_MESH
          ? readMesh(buffer, chunk)
          : decodeQuantisedMesh(buffer, chunk.offset, chunk.byteLength);
      this.meshCount++;
      const ordinal = this.meshOrdinal++;
      if (this.kit?.has(ordinal) === true) {
        this.pieces.set(ordinal, mesh);
        this.handlers.onPiece?.(mesh, ordinal);
      } else {
        this.handlers.onMesh?.(mesh, ordinal);
      }
    } else if (chunk.code === CHUNK_MSHC) {
      const assembly = readAssembly(buffer, chunk.offset, chunk.byteLength);
      this.meshCount++;
      const ordinal = this.meshOrdinal++;
      if (this.kit?.has(ordinal) === true) {
        throw new DrftError(`mesh ${ordinal} is a kit piece and an assembly`);
      }
      checkCopies(assembly, ordinal, this.kit ?? new Set(), (o) => this.pieces.get(o));
      if (this.handlers.onAssembly !== undefined) {
        this.handlers.onAssembly(assembly, ordinal, this.pieceAt);
      } else {
        this.handlers.onMesh?.(expandAssembly(assembly, this.pieceAt), ordinal);
      }
    } else if (chunk.code === CHUNK_KITS) {
      const meshes = this.chunks.filter((c) => isMeshChunk(c.code)).length;
      const kit = readKit(buffer, chunk.offset, chunk.byteLength, meshes);
      /* A piece already handed over as a mesh has been drawn; the writer puts the kit first. */
      const early = kit.find((o) => o < this.meshOrdinal);
      if (early !== undefined) {
        throw new DrftError(`KITS arrives after mesh ${early}, one of its pieces`);
      }
      this.kit = new Set(kit);
      this.handlers.onKit?.(kit);
    } else if (chunk.code === CHUNK_SPLT) {
      /* The ordinal the file gave it, so blocks append in the writer's order however they
           arrived — which for a sequential fetch is the same order, and for a range-fetching
           caller need not be. */
      this.splatBlockCount++;
      this.handlers.onSplats?.(readSplatBlock(buffer, chunk), chunk.index);
    } else if (chunk.code === CHUNK_MNAM) {
      this.handlers.onMorphNames?.(readMorphNames(buffer, chunk.offset, chunk.byteLength));
    } else if (chunk.code === CHUNK_MARC) {
      this.handlers.onMorphArcs?.(readMorphArcs(buffer, chunk.offset, chunk.byteLength));
    } else if (chunk.code === CHUNK_MNRM) {
      this.handlers.onMorphTurns?.(readMorphTurns(buffer, chunk.offset, chunk.byteLength));
    } else if (chunk.code === CHUNK_MORP) {
      /*
       * Reported as its own event rather than folded into the mesh, because a `MORP` chunk can
       * land before or after the `MESH` it names — the writer puts it after, a range-fetching
       * caller need not — and a stream cannot rewrite a mesh it has already handed over.
       */
      this.handlers.onMorph?.(readMorph(buffer, chunk.offset, chunk.byteLength));
    } else if (chunk.code === CHUNK_NODE) {
      const nodes = readNodes(buffer, chunk.offset, chunk.byteLength);
      this.handlers.onNodes?.(this.nodeProps === null ? nodes : withProps(nodes, this.nodeProps));
    } else if (chunk.code === CHUNK_PROP) {
      this.nodeProps = readNodeProps(buffer, chunk.offset, chunk.byteLength);
    } else if (chunk.code === CHUNK_INST) {
      const meshes = this.chunks.filter((c) => isMeshChunk(c.code)).length;
      this.handlers.onInstances?.(readInstances(buffer, chunk.offset, chunk.byteLength, meshes));
    } else if (chunk.code === CHUNK_REGN) {
      const meshes = this.chunks.filter((c) => isMeshChunk(c.code)).length;
      const region = readRegion(buffer, chunk.offset, chunk.byteLength, meshes);
      this.regions.admit(region);
      this.handlers.onRegion?.(region);
    } else if (chunk.code === CHUNK_LMBD) {
      this.handlers.onLightBinds?.(readLightBinds(buffer, chunk.offset, chunk.byteLength));
    } else if (chunk.code === CHUNK_LMAP) {
      this.handlers.onLightPage?.(
        readLightPage(buffer, chunk.offset, chunk.byteLength),
        chunk.index,
      );
    } else if (chunk.code === CHUNK_LPRB) {
      this.handlers.onLightSamples?.(readLightSamples(buffer, chunk.offset, chunk.byteLength));
    } else if (chunk.code === CHUNK_SHDE) {
      this.shades = readShades(buffer, chunk.offset, chunk.byteLength);
    } else if (chunk.code === CHUNK_SHDW) {
      this.handlers.onShadow?.(readShadowMesh(buffer, chunk), chunk.index);
    } else if (chunk.code === CHUNK_DATA) {
      this.handlers.onData?.(readData(buffer, chunk.offset, chunk.byteLength));
    } else if (chunk.code === CHUNK_SEAL) {
      throw new SealedError('no key');
    } else if (chunk.code === CHUNK_LVOL) {
      this.handlers.onLightVolume?.(readLightVolume(buffer, chunk.offset, chunk.byteLength));
    } else if (chunk.code === CHUNK_COLL) {
      this.handlers.onColliders?.(readColliders(buffer, chunk.offset, chunk.byteLength));
    } else if (chunk.code === CHUNK_NAVM) {
      this.handlers.onNavigation?.(readNavm(buffer, chunk.offset, chunk.byteLength));
    } else if (chunk.code === CHUNK_ENTS) {
      this.handlers.onEntities?.(readEnts(buffer, chunk.offset, chunk.byteLength));
    } else if (chunk.code === CHUNK_LITE) {
      this.handlers.onLights?.(readLights(buffer, chunk.offset, chunk.byteLength));
    } else if (chunk.code === CHUNK_SDFV) {
      this.handlers.onFields?.(readSdfv(buffer, chunk.offset, chunk.byteLength).entries);
    } else if (chunk.code === CHUNK_LIMT) {
      const limits = readLimits(buffer, chunk.offset, chunk.byteLength);
      this.limits.set(limits.skin, limits);
    } else if (chunk.code === CHUNK_SOLD) {
      const { skin, solid } = readSolid(buffer, chunk.offset, chunk.byteLength);
      this.solids.set(skin, solid);
    } else if (chunk.code === CHUNK_RSTS) {
      const { clip, rests } = readRests(buffer, chunk.offset, chunk.byteLength);
      this.rests.set(clip, rests);
    } else if (chunk.code === CHUNK_SKIN) {
      const skin = readSkin(buffer, chunk.offset, chunk.byteLength);
      const solid = this.solids.get(chunk.index);
      const held = withLimits(skin, this.limits.get(chunk.index));
      this.handlers.onSkin?.(solid === undefined ? held : { ...held, solid }, chunk.index);
    } else if (chunk.code === CHUNK_ANIM) {
      const clip = readClip(buffer, chunk.offset, chunk.byteLength);
      const rests = this.rests.get(chunk.index);
      this.handlers.onClip?.(rests === undefined ? clip : { ...clip, rests }, chunk.index);
    } else if (chunk.code === CHUNK_LODM) {
      /* The level the file gave it, not the order it happened to arrive in. */
      this.handlers.onLod?.(readMesh(buffer, chunk), chunk.index);
    } else if (chunk.code === CHUNK_MATL) {
      const materials = withShades(readMaterials(buffer, chunk), this.shades);
      this.materialCount = materials.length;
      this.handlers.onMaterials?.(materials);
    } else if (chunk.code === CHUNK_TEXS) {
      const texture = readTexture(buffer, chunk);
      this.textureCount++;
      this.handlers.onTexture?.(texture, this.textureOrdinal++);
    }
  }
}

/**
 * How long a stream may work before it gives way for a task, in milliseconds. The loader's own
 * frame budget is six, and this is the same share of a 60 Hz frame for the same reason.
 */
export const DEFAULT_STREAM_SLICE_MS = 6;

/**
 * When a stream stops to let something else run, and how.
 *
 * **Why a stream has to stop at all.** Once a body's bytes are buffered, every `read` resolves as a
 * microtask, so a loop that pushes what it reads decodes chunk after chunk inside one task and no
 * frame can draw until the file is done. From a local server a five-file courtyard ran in
 * stretches of 0.6 to 1.1 s and drew 117 frames in five seconds. From a slow network the reads
 * wait, the loop yields there by itself, and this costs nothing.
 *
 * Both functions are capabilities, for the reason `FetchLike` is: a host with its own clock or its
 * own scheduler supplies them. What it gives up is throughput when nothing else wants the thread —
 * a task per slice, which a browser may clamp to four milliseconds once timers nest. What would
 * make it wrong is a single chunk longer than the slice, which a slice cannot divide.
 */
export interface DrftStreamPacing {
  /** Work this long, then give way. `DEFAULT_STREAM_SLICE_MS` when absent. */
  readonly sliceMs?: number;
  /** A monotonic clock in milliseconds. `performance.now` when absent. */
  readonly now?: () => number;
  /** Resolve after other tasks have had a turn. A zero-delay timer when absent. */
  readonly giveWay?: () => Promise<void>;
}

const monotonicNow = (): number => performance.now();
/* A timer rather than a microtask: a microtask would rejoin the task it is trying to leave. */
const nextTask = (): Promise<void> =>
  new Promise<void>((resolve) => {
    setTimeout(resolve, 0);
  });

/**
 * Read a `.drft` from a fetch response as it arrives.
 *
 * The whole point of the sequential design in one function: a plain `fetch` of a plain file,
 * and the model improves as the bytes land. A response with no body — an error page, a
 * cache miss served as a redirect — throws rather than resolving to an empty asset.
 */
export async function streamDrft(
  response: Response,
  handlers: DrftStreamHandlers = {},
  pacing: DrftStreamPacing = {},
): Promise<void> {
  if (!response.ok) {
    throw new DrftError(`fetching the asset returned ${response.status} ${response.statusText}`);
  }
  const body = response.body;
  if (body === null) throw new DrftError('the response carried no body to stream');

  const sliceMs = pacing.sliceMs ?? DEFAULT_STREAM_SLICE_MS;
  const now = pacing.now ?? monotonicNow;
  const giveWay = pacing.giveWay ?? nextTask;
  const stream = new DrftStream(handlers);
  const reader = body.getReader();
  let sliceStarted = now();
  for (;;) {
    const next = await reader.read();
    if (next.done) break;
    if (next.value !== undefined) stream.push(next.value);
    if (now() - sliceStarted >= sliceMs) {
      await giveWay();
      sliceStarted = now();
    }
  }
  stream.end();
}
