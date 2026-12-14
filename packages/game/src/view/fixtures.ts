/**
 * What lamps are told by files: a lamp maker's measurement of where its light goes, and pictures a spot throws.
 *
 * The renderer keeps all of one kind together, in rows a light names by number, so one that is new is put on with every
 * other of its kind again. Until a file has been read its lamp shines plainly.
 */
import { readIesProfile } from '@driftengine/assets';
import type { PhotometricProfile, RendererApi } from '@driftengine/core';
import type { AssetSource } from './images.ts';

class Shelf<T> {
  private readonly rows: T[] = [];
  private readonly rowOf = new Map<string, number>();

  constructor(
    private readonly read: (blob: Blob) => Promise<T>,
    private readonly put: (all: readonly T[]) => void,
    private readonly source: AssetSource,
    private readonly report: (message: string) => void,
  ) {}

  /** The row of a file, or -1 until it has been read, and where there is none. */
  row(path: string | null): number {
    if (path === null || path === '') return -1;
    const known = this.rowOf.get(path);
    if (known !== undefined) return known;
    this.rowOf.set(path, -1);
    void this.load(path);
    return -1;
  }

  renew(path: string): void {
    if (this.rowOf.has(path)) void this.load(path);
  }

  private async load(path: string): Promise<void> {
    try {
      const blob = await this.source.read(path);
      if (blob === null) throw new Error('it is not in the project');
      const made = await this.read(blob);
      const held = this.rowOf.get(path) ?? -1;
      const row = held >= 0 ? held : this.rows.length;
      this.rows[row] = made;
      this.put(this.rows);
      this.rowOf.set(path, row);
    } catch (error) {
      this.report(
        `${path} cannot be used by a lamp: ${error instanceof Error ? error.message : String(error)}.`,
      );
    }
  }
}

export class Fixtures {
  private readonly profiles: Shelf<PhotometricProfile>;
  private readonly pictures: Shelf<ImageBitmap>;

  constructor(renderer: RendererApi, source: AssetSource, report: (message: string) => void) {
    this.profiles = new Shelf(
      async (blob) => readIesProfile(await blob.text()),
      (all) => renderer.setIesProfiles(all),
      source,
      report,
    );
    this.pictures = new Shelf(
      (blob) => createImageBitmap(blob),
      (all) => renderer.setSpotCookies(all),
      source,
      report,
    );
  }

  profile(path: string | null): number {
    return this.profiles.row(path);
  }

  picture(path: string | null): number {
    return this.pictures.row(path);
  }

  renew(path: string): void {
    this.profiles.renew(path);
    this.pictures.renew(path);
  }
}
