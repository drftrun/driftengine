/**
 * Places captured as Gaussian splats: a photographed room, a street, a statue, read from what a capture tool writes and
 * drawn among the meshes, placed, turned and sized by the thing that holds it.
 *
 * Splats are see-through and drawn back to front, so each capture keeps an order, sorted off the frame in a worker and
 * handed over when the eye has moved enough to need a new one. A capture is drawn after the opaque world, which hides what
 * is behind a wall and not what stands before it. What it gives up is light: a capture shows the light it was taken in,
 * and the scene's sun and lamps do not fall on it.
 */
import {
  SplatSorter,
  browserWebpDecoder,
  createSplatPass,
  createSplatViewLocal,
  readSplat,
  readSplatPly,
  readSplatSog,
  resolveSplatView,
  unbundleSog,
} from '@driftengine/splats';
import type { SplatData, SplatPass, SplatViewLocal } from '@driftengine/splats';
import type { Camera, PassHandle, RendererApi } from '@driftengine/core';
import type { Play } from '../runtime/play.ts';
import type { AssetSource } from './images.ts';

interface Capture {
  readonly pass: SplatPass;
  readonly handle: PassHandle;
  readonly sorter: SplatSorter;
  uploaded: number;
}

export class Captures {
  /** Each capture by its file, shared by every thing that shows it: null while it is read or where it cannot be. */
  private readonly files = new Map<string, Capture | null>();
  private readonly local: SplatViewLocal = createSplatViewLocal();

  constructor(
    private readonly renderer: RendererApi,
    private readonly source: AssetSource,
    private readonly report: (message: string) => void,
  ) {}

  /** After the opaque world: each capture a thing holds, placed by the thing. */
  draw(play: Play, eye: Camera, width: number, height: number): void {
    for (const thing of play.having('capture')) {
      if (!thing.shown) continue;
      const capture = this.captureOf(thing.text('capture', 'file'));
      if (capture === null) continue;
      const { pass, sorter } = capture;
      const model = thing.node.worldMatrix;
      pass.setModel(model);
      pass.setView({
        view: eye.view,
        projection: eye.projection,
        widthPx: width,
        heightPx: height,
      });
      if (!pass.visible) continue;
      /* The eye in the capture's own space: the sorter asks for a new order when it has moved. */
      resolveSplatView(eye.view, model, this.local);
      sorter.frame(this.local);
      const order = sorter.order;
      if (order !== null && sorter.version !== capture.uploaded) {
        pass.setOrder(order, sorter.drawCount);
        capture.uploaded = sorter.version;
      }
      this.renderer.drawPass(capture.handle);
    }
  }

  private captureOf(path: string): Capture | null {
    if (path === '') return null;
    const known = this.files.get(path);
    if (known !== undefined) return known;
    this.files.set(path, null);
    void this.read(path);
    return null;
  }

  private async read(path: string): Promise<void> {
    try {
      const blob = await this.source.read(path);
      if (blob === null) throw new Error('it is not in the project');
      const bytes = await blob.arrayBuffer();
      const data: SplatData = /\.ply$/i.test(path)
        ? readSplatPly(bytes)
        : /\.sog$/i.test(path)
          ? await readSplatSog(await unbundleSog(bytes), browserWebpDecoder())
          : readSplat(bytes);
      const pass = createSplatPass(data, path);
      this.files.set(path, {
        pass,
        handle: this.renderer.registerPass(pass),
        sorter: new SplatSorter({ splats: data }),
        uploaded: -1,
      });
    } catch (error) {
      this.report(
        `${path} cannot be shown: ${error instanceof Error ? error.message : String(error)}.`,
      );
    }
  }

  /** A file put over another of the same name: it is read again. */
  renew(path: string): void {
    this.release(path);
  }

  private release(path: string): void {
    const capture = this.files.get(path);
    this.files.delete(path);
    if (capture === null || capture === undefined) return;
    /* Its sorter's worker is not let go: the engine's sorter has no way to end it. A file put over another keeps one
       worker more for as long as the view lasts, which is rare enough to leave. */
    this.renderer.unregisterPass(capture.handle);
  }

  dispose(): void {
    for (const path of [...this.files.keys()]) this.release(path);
  }
}
