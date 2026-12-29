/**
 * Which lean programs are made without being asked for, and which draws in place of which, for both backends.
 *
 * **A compile holds a picture.** The browser prepares a shader in the process that draws, whichever thread it is compiled on after that: of twenty made one after another behind a game, on a desktop card, each held one for 38 to 69 ms. So what is
 * made by itself is what most surfaces of a scene share (`unasked`): the exact one of a plain surface, and one for everything else where its frame has fewer lamps. The exact ones of the rest are made where a game asks for them, while a menu is up:
 * `ready({ leanShaders: 'all' })`. What that gives up is their shorter time on the card in a game that never asks.
 *
 * **On an Intel card a surface begins with a broad one instead** (`firstOfEach`), since the whole one is slow enough there to be worth a held picture.
 *
 * **A lean program is the whole one cut, so one that is cut less draws the same picture.** What a game waits for before it begins is therefore one a surface: with every part that surface was drawn with, for every lamp the game has shown, and in a
 * colour. A wall that is drawn plain here, with a hole there and wet in a third place needs one and not three.
 *
 * What it gives up is some of the card's time in the first seconds, where a plain wall is drawn by the program that can cut holes as well. **Glass is kept apart for that**: it is the longest part there is, and a wall that shares its surface with a pane would
 * begin with all of it. What would make it wrong is another part as long as that.
 */
import {
  lampsFor,
  leanDraw,
  OFFSET_MAPS,
  PART,
  type FrameLamps,
  type LeanDraw,
} from './switches.ts';

/** Every part there is, but the one bit that says how a mesh is made and not what is drawn of it. */
const ANYTHING = OFFSET_MAPS - 1;
export const isPlain = (parts: number): boolean => (parts & ANYTHING) === 0;

/**
 * What is made for a draw without a game asking, on WebGPU: its own where it is plain and opaque, one with every part and without the lamps where its frame has fewer than there can be, and none for the rest, which the whole program draws. On WebGL2, where a
 * driver may finish each in the middle of a frame, it is the first of those alone.
 */
export function unasked(lean: LeanDraw, isBlended: boolean): LeanDraw | null {
  if (isPlain(lean.parts) && !isBlended) return lean;
  return lean.lamps === 'all' ? null : leanDraw(lean.parts | ANYTHING, lean.lamps);
}

/** A draw as it is, and as it will be under the other lamps a game has named. */
export function underEach(lean: LeanDraw, named: ReadonlySet<FrameLamps>): LeanDraw[] {
  const others = [...named].filter((lamps) => lamps !== lean.lamps);
  return [lean, ...others.map((lamps) => leanDraw(lean.parts, lamps, lean.untinted))];
}

/**
 * Something prepared and never drawn, as it will be: under each lamp the game has shown or named, and as it was described where there is none of either. What a
 * drawn one is made for is what it was drawn under, and this one was drawn under nothing.
 */
export function underShown(
  lean: LeanDraw,
  shown: ReadonlySet<FrameLamps>,
  named: ReadonlySet<FrameLamps>,
): LeanDraw[] {
  const lamps = new Set([...shown, ...named]);
  if (lamps.size === 0) return [lean];
  return [...lamps].map((each) => leanDraw(lean.parts, each, lean.untinted));
}

const APART = OFFSET_MAPS | PART.SURFACE_GLASS;
const WIDTH: Readonly<Record<FrameLamps, number>> = { none: 0, bare: 1, all: 2 };

/** Whether what is made for `wide` draws what a draw of `lean` needs. Maps on a mesh with no coordinates are handed to the stage and not cut from it, so those are never one another. */
export function drawsFor(wide: LeanDraw, lean: LeanDraw): boolean {
  return (
    (wide.parts & lean.parts) === lean.parts &&
    ((wide.parts ^ lean.parts) & OFFSET_MAPS) === 0 &&
    WIDTH[wide.lamps] >= WIDTH[lean.lamps] &&
    (!wide.untinted || lean.untinted)
  );
}

/** The one each surface begins with, of all it was drawn as: `surfaceOf` says which surface a thing is. The most lamps any of them met counts too, where nobody said what the game has shown. */
export function firstOfEach<Met extends { readonly lean: LeanDraw }>(
  met: Iterable<Met>,
  surfaceOf: (one: Met) => string,
  shown: ReadonlySet<FrameLamps>,
): { readonly one: Met; readonly lean: LeanDraw }[] {
  const surfaces = new Map<string, { one: Met; parts: number }>();
  let lamps = lampsFor(shown, 'none');
  for (const one of met) {
    const { parts } = one.lean;
    lamps = lampsFor(new Set([lamps]), one.lean.lamps);
    const surface = `${surfaceOf(one)}|${parts & APART}`;
    const held = surfaces.get(surface);
    if (held === undefined) surfaces.set(surface, { one, parts });
    else held.parts |= parts;
  }
  return [...surfaces.values()].map(({ one, parts }) => ({ one, lean: leanDraw(parts, lamps) }));
}

interface Held<Made> {
  readonly key: string;
  readonly lean: LeanDraw;
  readonly made: Made;
}

/** The lean programs that have landed, by name, and by the surface they are of. */
export class LandedLeans<Made> {
  private readonly byKey = new Map<string, Made>();
  private readonly bySurface = new Map<string, Held<Made>[]>();

  has(key: string): boolean {
    return this.byKey.has(key);
  }

  get(key: string): Made | undefined {
    return this.byKey.get(key);
  }

  values(): IterableIterator<Made> {
    return this.byKey.values();
  }

  set(key: string, surface: string, lean: LeanDraw, made: Made): void {
    this.delete(key);
    this.byKey.set(key, made);
    const held = this.bySurface.get(surface) ?? [];
    held.push({ key, lean, made });
    /* The least of them first, which is the one a draw with none of its own is given. */
    held.sort((a, b) => cost(a.lean) - cost(b.lean));
    this.bySurface.set(surface, held);
  }

  /** One of this surface that draws what `lean` needs and more, or none. Asked by every draw that waits for its own, so it makes nothing. */
  standIn(surface: string, lean: LeanDraw): Made | undefined {
    const held = this.bySurface.get(surface);
    if (held === undefined) return undefined;
    for (let k = 0; k < held.length; k++) {
      const one = held[k];
      if (one !== undefined && drawsFor(one.lean, lean)) return one.made;
    }
    return undefined;
  }

  delete(key: string): void {
    if (!this.byKey.delete(key)) return;
    for (const [surface, held] of this.bySurface) {
      const left = held.filter((one) => one.key !== key);
      if (left.length === held.length) continue;
      if (left.length === 0) this.bySurface.delete(surface);
      else this.bySurface.set(surface, left);
      return;
    }
  }

  keys(): IterableIterator<string> {
    return this.byKey.keys();
  }

  clear(): void {
    this.byKey.clear();
    this.bySurface.clear();
  }
}

/** What one is longer by than another: lamps and their shadows most, then each part. */
function cost({ parts, lamps, untinted }: LeanDraw): number {
  let count = untinted ? 0 : 1;
  for (let left = parts; left !== 0; left &= left - 1) count += 2;
  return count + ((parts & PART.SURFACE_GLASS) === 0 ? 0 : 50) + WIDTH[lamps] * 25;
}
