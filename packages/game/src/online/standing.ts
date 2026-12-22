/**
 * Somebody at the first screen of a game for several is counted as there, for as long as it is open and can be seen: two who
 * have it open at the same moment see that they are not alone before either looks for a match.
 *
 * Whoever has gone to another tab is not counted. What that costs is that somebody who waits there for company, looking at
 * something else meanwhile, is not seen by whoever comes. A tab forgotten since yesterday would be, and nobody would answer.
 */
import { attend } from '@driftengine/network';
import type { Crowd, OnlinePlace } from '@driftengine/network';

export class Standing {
  private open = false;
  private there: AbortController | null = null;

  constructor(
    private readonly place: OnlinePlace,
    /** How many there are, whenever that changes, or null while it is not known. */
    private readonly heard: (crowd: Crowd | null) => void,
    /** Whether the page can be seen. */
    private readonly seen: () => boolean,
  ) {}

  /** The screen has opened, or gone. */
  at(open: boolean): void {
    this.open = open;
    this.look();
  }

  /** Whether the page can be seen may have changed. */
  look(): void {
    const there = this.open && this.seen();
    if (there === (this.there !== null)) return;
    this.there?.abort();
    this.there = there ? new AbortController() : null;
    if (this.there !== null) attend(this.place, { heard: this.heard, signal: this.there.signal });
  }
}
