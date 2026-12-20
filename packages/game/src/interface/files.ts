/** Pictures and fonts of the game, as a screen draws with them: each read once, and there when it is. */
import type { UiStore } from '@driftengine/ui2d/interface';
import type { AssetSource } from '../view/images.ts';
import { decodable } from '../view/images.ts';

/** A picture in a slot of the store. `slot` is -1 until it is read, and where it cannot be. */
export interface Drawn {
  slot: number;
  width: number;
  height: number;
}

export class Files {
  private readonly pictures = new Map<string, Drawn>();
  /** The family each font file is under, or '' while it is read. */
  private readonly families = new Map<string, string>();
  /** Goes up as each arrives: what is laid out by their sizes is laid out again. */
  arrived = 0;
  private gone = false;
  private readonly reading = new Set<Promise<void>>();

  constructor(
    private readonly store: UiStore,
    private readonly source: AssetSource,
    private readonly report: (message: string) => void,
  ) {}

  private begin(reading: Promise<void>): void {
    this.reading.add(reading);
    void reading.finally(() => this.reading.delete(reading));
  }

  /** All that was asked for so far has been read, for whoever draws one picture and not the next. */
  async ready(): Promise<void> {
    await Promise.all(this.reading);
  }

  picture(path: string): Drawn {
    const known = this.pictures.get(path);
    if (known !== undefined) return known;
    const made: Drawn = { slot: -1, width: 0, height: 0 };
    this.pictures.set(path, made);
    this.begin(this.read(path, made));
    return made;
  }

  private async read(path: string, into: Drawn): Promise<void> {
    try {
      const blob = await this.source.read(path);
      if (blob === null) throw new Error('it is not in the project');
      const bitmap = await createImageBitmap(await decodable(path, blob), {
        premultiplyAlpha: 'none',
      });
      if (this.gone) return;
      const old = into.slot;
      into.slot = this.store.addPicture(bitmap);
      [into.width, into.height] = [bitmap.width, bitmap.height];
      if (old >= 0) this.store.removePicture(old);
      this.arrived += 1;
    } catch (error) {
      this.report(
        `${path} cannot be shown: ${error instanceof Error ? error.message : String(error)}.`,
      );
    }
  }

  /** A file was put over the one of that name. The old one is seen until the new one is there. */
  renew(path: string): void {
    const known = this.pictures.get(path);
    if (known !== undefined) this.begin(this.read(path, known));
    this.families.delete(path);
  }

  /** The family of a font of the game, or null until it has been read, or where there is no page to give it to. */
  family(path: string): string | null {
    const known = this.families.get(path);
    if (known !== undefined) return known === '' ? null : known;
    this.families.set(path, '');
    // platform: feature probe — a host with no fonts of its own draws the pixel font whatever is asked for
    if (typeof FontFace !== 'undefined' && typeof document !== 'undefined')
      this.begin(this.font(path));
    return null;
  }

  private async font(path: string): Promise<void> {
    try {
      const blob = await this.source.read(path);
      if (blob === null) throw new Error('it is not in the project');
      const family = `game-screen-font-${path.replace(/[^\w]+/g, '-')}`;
      const ready = await new FontFace(family, await blob.arrayBuffer()).load();
      if (this.gone) return;
      // platform: browser default — a font a page has loaded is the page's to paint with
      document.fonts.add(ready);
      this.families.set(path, `"${family}", system-ui, sans-serif`);
      this.arrived += 1;
    } catch (error) {
      this.report(
        `${path} cannot be used: ${error instanceof Error ? error.message : String(error)}.`,
      );
    }
  }

  dispose(): void {
    this.gone = true;
    for (const one of this.pictures.values()) if (one.slot >= 0) this.store.removePicture(one.slot);
    this.pictures.clear();
  }
}
