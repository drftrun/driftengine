/**
 * Whether what somebody holds points where the game says it does. One responsibility: how far a barrel is off, as a shot leaves it and while it is held on something.
 *
 * **The rules of a game shoot along a line of their own, from an eye to a cross on the screen, and the gun is only drawn.** So a shot hits whom it was meant for with the gun beside a leg, and nobody who looks at the rules sees it, nor
 * anybody who looks at a still picture of a gun. It is told when a shot goes, since a gun may be anywhere until then; and where it is held on something that stands still and has come to rest itself, it is off for good.
 *
 * What it gives up is a gun that is on its way to somebody: nothing is said of that. What would make it wrong is a weapon that is thrown, or lobs: say no `at` for one, or where it is really sent.
 */

/** One thing that is aimed: places are in the world. */
export interface Aimed {
  readonly name: string;
  /** The end of its barrel, and which way that points. */
  readonly from: ArrayLike<number>;
  readonly way: ArrayLike<number>;
  /** What it is aimed at now, or null where it is at nothing. */
  readonly at: ArrayLike<number> | null;
  /** How many shots went out of it so far. */
  readonly shots?: number;
}

/** Slower than this, in degrees a second, a barrel and what it is held on are both at rest. */
const RESTS = 6;

interface Known {
  shots: number;
  readonly way: Float64Array;
  readonly to: Float64Array;
  isKnown: boolean;
}

export class AimWatch {
  private readonly known = new Map<string, Known>();

  forget(): void {
    this.known.clear();
  }

  /** One picture more of it. `strays` is how far off a shot went in it, and `points` how far off it is held, in degrees; nought where nothing of either was. */
  see(aimed: Aimed, dtSec: number, out: { strays: number; points: number }): void {
    out.strays = out.points = 0;
    let known = this.known.get(aimed.name);
    if (known === undefined) {
      known = {
        shots: aimed.shots ?? 0,
        way: new Float64Array(3),
        to: new Float64Array(3),
        isKnown: false,
      };
      this.known.set(aimed.name, known);
    }
    const shots = aimed.shots ?? 0;
    const isShot = shots > known.shots;
    known.shots = shots;
    const { from, way, at } = aimed;
    if (at === null) {
      known.isKnown = false;
      return;
    }
    for (let c = 0; c < 3; c += 1) TO[c] = (at[c] as number) - (from[c] as number);
    const off = between(way, TO);
    if (isShot) out.strays = off;
    /* At rest since the picture before, the both of them. */
    if (known.isKnown && dtSec > 0) {
      const goes = Math.max(between(way, known.way), between(TO, known.to)) / dtSec;
      if (goes < RESTS) out.points = off;
    }
    for (let c = 0; c < 3; c += 1) {
      known.way[c] = way[c] as number;
      known.to[c] = TO[c] as number;
    }
    known.isKnown = true;
  }
}
const TO = new Float64Array(3);

/** How far one way is from another, in degrees. Nought for one that is no way. */
function between(a: ArrayLike<number>, b: ArrayLike<number>): number {
  const [ax, ay, az] = [a[0] as number, a[1] as number, a[2] as number];
  const [bx, by, bz] = [b[0] as number, b[1] as number, b[2] as number];
  const [x, y, z] = [ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx];
  return (
    (Math.atan2(Math.sqrt(x * x + y * y + z * z), ax * bx + ay * by + az * bz) * 180) / Math.PI
  );
}
