/**
 * How everything the game can be told to do is played to be watched, and what was found of it. One responsibility: which runs there are and what they come to, without a page.
 */
import { unevenPictures } from '@driftengine/animation';
import type { ShownRate } from '@driftengine/animation';

/** One run: what is done, at which rate, and what was done before it since the game began. */
export interface Way {
  readonly act: string;
  /** Acts done one after another before this one, on the same people. Where there are none it is begun from the beginning of the game. */
  readonly before: readonly string[];
  readonly rate: ShownRate;
  /** From which of so many moments of a stride it is begun. */
  readonly moment: number;
  readonly moments: number;
}
export interface Fault {
  readonly kind: string;
  readonly joint: string;
  readonly much: number;
  readonly seconds: number;
  readonly says: string;
}
/** One fault of somebody in one act, where it is worst over all the runs of it. */
export interface Found extends Fault {
  readonly who: string;
  readonly way: Way;
  /** In how many runs it was. */
  readonly times: number;
}

/**
 * Even ones, and some as uneven as on a real screen, where what is counted in steps falls between two pictures. **The first four are a machine that does not keep up**: a spring that comes to rest at sixty pictures a second goes past where
 * it is going at eleven, and past it the other way in the next, and somebody who was looked at on a good machine alone trembled by a hand's breadth on a player's.
 */
export const RATES: readonly ShownRate[] = [
  { hz: 8, isUneven: false },
  { hz: 11, isUneven: true },
  { hz: 15, isUneven: false },
  { hz: 20, isUneven: false },
  { hz: 30, isUneven: false },
  { hz: 45, isUneven: true },
  { hz: 57, isUneven: true },
  { hz: 60, isUneven: false },
  { hz: 144, isUneven: false },
];
/** So many pictures of what they did before are seen first: how a movement begins is the picture that most often leaps, and nothing is asked of the first two. */
export const LEAD = 3;

/** An act by itself: at every rate, and from several moments of a stride at one of them. */
export function aloneWays(act: string, moments: number, only?: ShownRate): Way[] {
  return (only === undefined ? RATES : [only]).flatMap((rate) =>
    Array.from({ length: rate.hz === 60 || only !== undefined ? moments : 1 }, (_, moment) => ({
      act,
      before: [],
      rate,
      moment,
      moments,
    })),
  );
}

/**
 * All of them one after another without beginning anew, as they are told and the other way round. **What somebody did before changes how the next one comes out**: a foot that is still on its
 * way, a spring that has a speed, a side an elbow was on; and none of it is there in an act that is begun from the beginning.
 */
export function rowsOf(acts: readonly string[], only?: ShownRate): Way[][] {
  if (acts.length < 2) return [];
  const rate = only ?? { hz: 60, isUneven: false };
  return [acts, [...acts].reverse()].map((order) =>
    order.map((act, i) => ({ act, before: order.slice(0, i), rate, moment: 0, moments: 1 })),
  );
}

/** Take what one run found of somebody up into all that was found. */
export function takeUp(found: Found[], way: Way, who: string, faults: readonly Fault[]): void {
  for (const fault of faults) {
    const at = found.findIndex(
      (one) =>
        one.way.act === way.act &&
        one.who === who &&
        one.kind === fault.kind &&
        one.joint === fault.joint,
    );
    const was = found[at];
    if (was === undefined) found.push({ ...fault, who, way, times: 1 });
    /* What is there without anything before it is shown that way: it is come to in a second and not in a minute. */ else if (
      fault.much > was.much &&
      (way.before.length === 0 || was.way.before.length > 0)
    )
      found[at] = { ...fault, who, way, times: was.times + 1 };
    else found[at] = { ...was, times: was.times + 1 };
  }
}

export function tellFound({ who, says, way: { act, before, rate }, times }: Found): string {
  const after = before.length === 0 ? '' : ` after ${before.join(', ')}`;
  const more = times > 1 ? `, and in ${times - 1} more run${times === 2 ? '' : 's'}` : '';
  return `${act}${after}, ${who}: ${says}. At ${rate.hz} pictures a second${rate.isUneven ? ' of uneven length' : ''}${more}`;
}

/** Which picture of an act a second falls on, that second counted from the first picture of the lead: 1 is the first in which it is done. */
export function pictureAt({ hz, isUneven }: ShownRate, seconds: number): number {
  const into = seconds - (LEAD - 1) / hz;
  if (!isUneven) return Math.max(1, Math.round(into * hz));
  const next = unevenPictures(hz);
  let picture = 0;
  for (let at = 0; at < into - 1e-4; at += next()) picture += 1;
  return Math.max(1, picture);
}
