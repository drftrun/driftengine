/**
 * Automatic quality from the first start to the hundredth: a first guess from the device, the highest level it holds from there (`LevelGovernor`), what a player chose instead, and all of it remembered.
 *
 * **What was too much once is not tried again**, on that card. Without a memory of it every start climbs to the level it fell from yesterday, and the first minute of every evening is the one that stutters. Kept with the card's name:
 * on another, or once the game has another set of levels, it begins from a guess again.
 *
 * What it gives up is a card that got faster, by a driver or by a game that draws less now: a player who chooses the level by hand is believed, and `forget` begins again, which a game does when it has a new version worth it.
 */
import type { KeyValueStore } from '../core/storage.ts';
import { describeDevice } from '../host/device.ts';
import type { Device } from '../host/device.ts';
import { isWeakGpuFamily } from './gpuCapability.ts';
import { LevelGovernor } from './levelGovernor.ts';
import type { LevelLimits } from './levelGovernor.ts';

/** Where to begin on a device nothing is known of yet: the lightest on a weak card, a third of the way on what is held in a hand, two thirds on a computer. The governor goes on from there. */
export function firstLevel(
  levels: number,
  rendererName: string,
  { kind }: Device = describeDevice(),
): number {
  if (isWeakGpuFamily(rendererName)) return 0;
  return Math.floor(((levels - 1) * (kind === 'computer' ? 2 : 1)) / 3);
}

/** Which levels there are, what holds the pace and where it is remembered. */
export interface AutoLevelOptions {
  /** How many levels there are, from 0, the lightest. */
  readonly levels: number;
  readonly store: KeyValueStore;
  /** What the renderer calls the card: `renderer.rendererName`. */
  readonly rendererName: string;
  /** Draw at a level from the next frame. Not called for the first: build with `level`. */
  apply(level: number): void;
  readonly key?: string;
  readonly limits?: Partial<LevelLimits>;
  /** Where to begin, for a game that knows better than `firstLevel`. */
  readonly first?: number;
}
interface Kept {
  readonly card: string;
  readonly levels: number;
  readonly level: number;
  readonly highest: number;
  readonly choice: number | 'auto';
}

/** Which level of quality to draw with, from the first start on, remembered for this card. */
export class AutoLevel {
  private governor: LevelGovernor;
  private chosen: number | 'auto';
  private readonly key: string;

  constructor(private readonly options: AutoLevelOptions) {
    const {
      levels,
      store,
      rendererName,
      key = 'driftengine.level',
      first = firstLevel(levels, rendererName),
    } = options;
    this.key = key;
    const kept = readKept(store.read(key));
    const isSame = kept !== null && kept.levels === levels && kept.card === rendererName;
    /* A choice is a player's and goes with them to another card; what the last card held does not. */
    this.chosen = kept !== null && kept.levels === levels ? kept.choice : 'auto';
    this.governor = this.govern(isSame ? kept.level : first, isSame ? kept.highest : levels - 1);
  }

  private govern(start: number, highest: number): LevelGovernor {
    const { levels, limits } = this.options;
    return new LevelGovernor(
      { levels, start, highest, apply: (level) => this.options.apply(level) },
      limits,
    );
  }

  /** The level to draw at now. */
  get level(): number {
    return this.chosen === 'auto' ? this.governor.level : this.chosen;
  }
  /** What the player asked for: a level, or that the machine decides. */
  get choice(): number | 'auto' {
    return this.chosen;
  }

  choose(choice: number | 'auto'): void {
    const before = this.level;
    this.chosen =
      choice === 'auto'
        ? choice
        : Math.max(0, Math.min(this.options.levels - 1, Math.round(choice)));
    this.keep();
    if (this.level !== before) this.options.apply(this.level);
  }

  /** One frame, as `LevelGovernor.observe`: does nothing while a level is chosen. Answers the new level when it moved. */
  observe(dtSec: number, gpuMs: number | null, isHidden = false): number | null {
    if (this.chosen !== 'auto') return null;
    const moved = this.governor.observe(dtSec, gpuMs, isHidden);
    if (moved !== null) this.keep();
    return moved;
  }

  /** Begin from a guess again, with everything worth a try. */
  forget(): void {
    const { levels, rendererName, first = firstLevel(levels, rendererName) } = this.options;
    const before = this.level;
    this.governor = this.govern(first, levels - 1);
    this.keep();
    if (this.level !== before) this.options.apply(this.level);
  }

  private keep(): void {
    const { levels, store, rendererName: card } = this.options;
    const { level, highest } = this.governor;
    const kept: Kept = { card, levels, level, highest, choice: this.chosen };
    store.write(this.key, JSON.stringify(kept));
  }
}

function readKept(text: string | null): Kept | null {
  try {
    const read = JSON.parse(text ?? 'null') as Kept | null;
    const isLevel = (value: unknown): value is number =>
      typeof value === 'number' && value >= 0 && read !== null && value < read.levels;
    return read !== null &&
      isLevel(read.level) &&
      isLevel(read.highest) &&
      (read.choice === 'auto' || isLevel(read.choice))
      ? read
      : null;
  } catch {
    return null;
  }
}
