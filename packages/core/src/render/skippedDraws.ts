/**
 * Names the meshes that were missing from a frame because their pipeline had not compiled (`RenderQuality.pipelineCompile` `'skip'`).
 *
 * A mesh drawn as it is made is there a few frames later and nobody saw it was not. **One that was there all along and is drawn late is a
 * hole**: the teeth behind lips that were shut had no pipeline the first time a mouth opened, and for a few frames one saw through the head.
 * It is a draw that was left out as it was asked to be, so no device says anything, and it is over before anybody can look. So it is said
 * here, by name, with what would have had it ready.
 *
 * What it gives up is a mesh made and first drawn within the second it was made in, since a world that arrives while one plays is all of
 * those. And it is said of a mesh once, and stops after a while: it is a word to whoever builds the game and not a log. That while was four
 * times and six names, which a game used up behind its loading screen, where nobody sees a hole, and then heard nothing of the ones in play.
 */

/** How many frames a mesh has to have been there undrawn, or drawn otherwise, for its absence to be a hole. */
export const THERE_FOR_FRAMES = 60;
/** How many times it speaks, and how many it names each time. */
const TIMES = 24;
const NAMED = 24;

interface Known {
  readonly label: string | undefined;
  readonly made: number;
  told: boolean;
}

export class SkippedDraws {
  private readonly known = new WeakMap<object, Known>();
  private readonly missing = new Set<string>();
  private frame = 0;
  private times = 0;
  private since = 0;
  private wasMissing = false;

  constructor(private readonly say: (words: string) => void = (words) => console.warn(words)) {}

  /** A mesh or a batch was made, and what it is called. */
  made(mesh: object, label: string | undefined): void {
    this.known.set(mesh, { label, made: this.frame, told: false });
  }

  /** And one made of another, which is called what that is. */
  madeOf(made: object, of: object | undefined): void {
    this.made(made, of === undefined ? undefined : this.known.get(of)?.label);
  }

  /** What a mesh or a batch was called as it was made. */
  labelOf(mesh: object): string | undefined {
    return this.known.get(mesh)?.label;
  }

  /** One was left out of this frame. */
  leftOut(mesh: object): void {
    if (this.times === TIMES) return;
    const one = this.known.get(mesh);
    if (one === undefined || this.frame - one.made < THERE_FOR_FRAMES) return;
    this.wasMissing = true;
    if (one.told) return;
    one.told = true;
    if (this.missing.size === 0) this.since = this.frame;
    this.missing.add(one.label ?? 'one with no label (MeshOptions.label)');
  }

  /** The frame is over. Says who was missing once all of them are there, and for how long. */
  endFrame(): void {
    this.frame += 1;
    const isOver = !this.wasMissing;
    this.wasMissing = false;
    if (this.missing.size === 0 || !isOver) return;
    const names = [...this.missing];
    const more = names.length > NAMED ? ` and ${names.length - NAMED} more` : '';
    const frames = this.frame - 1 - this.since;
    this.missing.clear();
    this.times += 1;
    this.say(
      `[driftengine] not drawn for ${frames} frame${frames === 1 ? '' : 's'} while their pipelines compiled, though they were made long before: ` +
        `${names.slice(0, NAMED).join(', ')}${more}. prepareMesh(mesh, material) while a scene loads has them ready ` +
        `(pipelineCompile: 'skip').${this.times === TIMES ? ' No more of this is said.' : ''}`,
    );
  }
}
