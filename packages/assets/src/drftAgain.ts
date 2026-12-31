/**
 * Pages of light and pictures of a loaded container, read out of its file once more because the card lost them.
 *
 * A card that loses one loses others in the same moment and they are found one after another, so whatever is asked for while the file is being read is read in one go
 * after that. Nothing of the file is kept for this.
 */
import { pickDrft } from '@driftengine/drft';
import type { DrftAsked, DrftLightPage, DrftTexture } from '@driftengine/drft';

interface Waiting {
  readonly what: 'lightPages' | 'textures';
  readonly ordinal: number;
  readonly done: (found: DrftLightPage | DrftTexture) => void;
  readonly failed: (why: unknown) => void;
}

export class DrftAgain {
  private waiting: Waiting[] = [];
  private isReading = false;

  /** `length` is how long the file was, once that is known. */
  constructor(
    private readonly ask: DrftAsked,
    private readonly length: () => number,
  ) {}

  page(ordinal: number): Promise<DrftLightPage> {
    return this.wants('lightPages', ordinal) as Promise<DrftLightPage>;
  }
  picture(ordinal: number): Promise<DrftTexture> {
    return this.wants('textures', ordinal) as Promise<DrftTexture>;
  }

  private wants(what: Waiting['what'], ordinal: number): Promise<DrftLightPage | DrftTexture> {
    return new Promise((done, failed) => {
      this.waiting.push({ what, ordinal, done, failed });
      if (!this.isReading) void this.reads();
    });
  }

  private async reads(): Promise<void> {
    this.isReading = true;
    while (this.waiting.length > 0) {
      const now = this.waiting.splice(0);
      const of = (what: Waiting['what']): number[] =>
        now.filter((one) => one.what === what).map(({ ordinal }) => ordinal);
      const length = this.length();
      try {
        const found = await pickDrft(
          this.ask,
          { lightPages: of('lightPages'), textures: of('textures') },
          length > 0 ? length : undefined,
        );
        for (const { what, ordinal, done, failed } of now) {
          const one = found[what].get(ordinal);
          if (one === undefined) failed(new Error('it is not in the file any more'));
          else done(one);
        }
      } catch (error) {
        for (const { failed } of now) failed(error);
      }
    }
    this.isReading = false;
  }
}
