/**
 * How much of a device's memory a game's pictures may take, and half of that after a start that ended for lack of it.
 *
 * No browser says how much there is, and none says a word when it closes a page that took too much: on a phone the page is simply gone. So what a run holds is noted as it grows, a run that ends in order says so, and the next start
 * reads whether the last one did. **One that was gone in the middle of being looked at, while it held a good part of what it was allowed, is taken for one that was closed for it**, and so is one whose card said it had no more.
 *
 * What it gives up is the difference between that and a battery that ran out, which is counted as the same; five runs that end in order give the half back. What would make it wrong is a browser that tells: then its word is better.
 */
import type { KeyValueStore } from '../core/storage.ts';
import { describeDevice } from './device.ts';
import type { Device } from './device.ts';

const MB = 1024 * 1024;

/**
 * What pictures may take where nothing went wrong yet. Decisions rather than measures: a phone's page is closed somewhere past a gigabyte in all, of which the pictures are one part beside the frame's own targets, the models and the
 * sound; a computer's is not closed at all, and is slow when the card has to fetch from outside.
 */
export function pictureBudgetOf({ kind, memoryGb }: Device): number {
  if (kind === 'computer') return (memoryGb ?? 8) <= 4 ? 320 * MB : 768 * MB;
  if ((memoryGb ?? 4) <= 3) return 96 * MB;
  return kind === 'phone' ? 192 * MB : 256 * MB;
}

interface Kept {
  /** How much of the budget is used: 1, a half, a quarter, an eighth. */
  share: number;
  isOpen: boolean;
  held: number;
  hasRunOut: boolean;
  /** Runs that ended in order since, and how many it takes for more. */
  good: number;
  needs: number;
}
const FRESH: Kept = { share: 1, isOpen: false, held: 0, hasRunOut: false, good: 0, needs: 5 };
const LEAST_SHARE = 0.125;
/** Written again when it holds so much more than was written: storage is slow and a frame is short. */
const NOTED_EVERY = 16 * MB;

/** Where it is remembered from one start to the next, and what the device is. */
export interface MemoryCareOptions {
  readonly store: KeyValueStore;
  readonly key?: string;
  /** What it runs on: this one, where absent. */
  readonly device?: Device;
  /** What pictures may take where nothing went wrong: `pictureBudgetOf` the device where absent. */
  readonly budget?: number;
}

/** How much may be held on this device, and less of it after a run that ended for lack of it. */
export class MemoryCare {
  private readonly store: KeyValueStore;
  private readonly key: string;
  private readonly whole: number;
  private readonly kept: Kept;
  private noted = 0;
  /** Whether the last run is taken for one that ended for lack of memory. */
  readonly hasFailed: boolean;

  constructor({
    store,
    key = 'driftengine.memory',
    device = describeDevice(),
    budget = pictureBudgetOf(device),
  }: MemoryCareOptions) {
    this.store = store;
    this.key = key;
    this.whole = budget;
    const last = readKept(store.read(key));
    this.hasFailed = last.hasRunOut || (last.isOpen && last.held > (budget * last.share) / 3);
    const more = !this.hasFailed && last.good >= last.needs && last.share < 1;
    this.kept = {
      share: this.hasFailed
        ? Math.max(LEAST_SHARE, last.share / 2)
        : more
          ? last.share * 2
          : last.share,
      isOpen: true,
      held: 0,
      hasRunOut: false,
      good: this.hasFailed || more ? 0 : last.good,
      /* One that failed again takes twice as long to be trusted with more. */
      needs: this.hasFailed && last.share < 1 ? Math.min(80, last.needs * 2) : last.needs,
    };
    this.write();
  }

  /** What pictures may take in this run: for `SurfacePictures`. */
  get budget(): number {
    return this.whole * this.kept.share;
  }
  /** 1, or how much of it is left after runs that failed. */
  get share(): number {
    return this.kept.share;
  }

  /** What is held now, from `renderer.heldBytes().total`: as often as you like, it is written down only as it grows. */
  note(held: number): void {
    if (held < this.noted + NOTED_EVERY) return;
    this.noted = this.kept.held = held;
    this.write();
  }
  /** The card said it had no more: `renderer.onOutOfMemory(() => care.ranOut())`. */
  ranOut(): void {
    this.kept.hasRunOut = true;
    this.write();
  }
  /** The page is put away or closed in order. What happens to one nobody looks at is not counted against it. */
  leave(): void {
    if (!this.kept.isOpen) return;
    this.kept.isOpen = false;
    this.kept.good += this.kept.hasRunOut ? 0 : 1;
    this.write();
  }
  /** It is looked at again. */
  comeBack(): void {
    if (this.kept.isOpen) return;
    this.kept.isOpen = true;
    this.kept.good = Math.max(0, this.kept.good - 1);
    this.write();
  }
  /** Begin again as if nothing had been: another card, or a player who says so. */
  forget(): void {
    Object.assign(this.kept, FRESH, { isOpen: this.kept.isOpen });
    this.write();
  }

  /**
   * Listen to a page for when it is put away and looked at again. Answers how to stop.
   *
   * **By its window as well**: one that is closed or a frame that is taken away while it is looked at says `pagehide`, and in some browsers nothing else.
   */
  watch(
    page: Pick<Document, 'addEventListener' | 'removeEventListener' | 'visibilityState'> & {
      readonly defaultView?: Pick<Window, 'addEventListener' | 'removeEventListener'> | null;
    },
  ): () => void {
    const changed = (): void =>
      page.visibilityState === 'hidden' ? this.leave() : this.comeBack();
    const leaves = (): void => this.leave();
    const { defaultView: view } = page;
    page.addEventListener('visibilitychange', changed);
    view?.addEventListener('pagehide', leaves);
    view?.addEventListener('pageshow', changed);
    return () => {
      page.removeEventListener('visibilitychange', changed);
      view?.removeEventListener('pagehide', leaves);
      view?.removeEventListener('pageshow', changed);
    };
  }

  private write(): void {
    this.store.write(this.key, JSON.stringify(this.kept));
  }
}

function readKept(text: string | null): Kept {
  try {
    const read = JSON.parse(text ?? '{}') as Partial<Kept> | null;
    const kept = { ...FRESH, ...read };
    const isWhole =
      Number.isFinite(kept.share) &&
      kept.share >= LEAST_SHARE &&
      kept.share <= 1 &&
      Number.isFinite(kept.held) &&
      Number.isFinite(kept.good) &&
      Number.isFinite(kept.needs);
    return isWhole ? kept : FRESH;
  } catch {
    return FRESH;
  }
}
