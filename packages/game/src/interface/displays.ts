/** Screens that stand on things in the world: where each is, how near, and what a line from the eye meets on it. */
import { setUiPlane } from '@driftengine/ui2d/interface';
import type { GlyphAtlas } from '@driftengine/ui2d/interface';
import type { Camera } from '@driftengine/core';
import { themeOf } from '../project/screenTable.ts';
import type { Play } from '../runtime/play.ts';
import type { Thing } from '../runtime/thing.ts';
import { inReach } from '../runtime/screens.ts';
import type { Files } from './files.ts';
import { Made } from './made.ts';
import type { Room } from './made.ts';
import { paintMade } from './paint.ts';
import type { Painting } from './paint.ts';
import { makePart } from './parts.ts';
import { Pointing } from './pointing.ts';
import type { Pressed } from './pointing.ts';

interface Standing {
  readonly made: Made;
  readonly pointing: Pointing;
  readonly thing: Thing;
  readonly screen: string;
  /** Where its corner is, and a pixel along x and down y, in metres. */
  readonly plane: Float32Array;
  /** Squared, for which is drawn first. */
  far: number;
}

/** A line through the world, from the eye. */
export interface Ray {
  readonly origin: ArrayLike<number>;
  readonly direction: ArrayLike<number>;
  /** How far along it the first solid thing is, in metres. */
  readonly until: number;
}

/** So far off what it stands on, toward whoever looks: two faces in one plane flicker. */
const LIFT = 0.004;

const room: Room = {
  width: 0,
  height: 0,
  /* Letters as they are for a screen at twice its size: one is looked at from near or from far, and this is for near. */
  density: 2,
  safe: { left: 0, top: 0, right: 0, bottom: 0 },
};

export class Displays {
  private readonly all = new Map<Thing, Standing>();
  private readonly order: Standing[] = [];
  private pressed: Pressed = () => undefined;

  constructor(private readonly files: Files) {}

  get any(): boolean {
    return this.order.length > 0;
  }

  forget(): void {
    this.all.clear();
    this.order.length = 0;
  }

  update(
    play: Play,
    shown: boolean,
    camera: Camera,
    alpha: number,
    dt: number,
    atlas: GlyphAtlas,
  ): void {
    const { order } = this;
    order.length = 0;
    const things = play.having('display');
    if (things.length === 0 || !shown) return;
    const eye = camera.position;
    for (let i = 0; i < things.length; i += 1) {
      const thing = things[i] as Thing;
      if (!thing.shown) continue;
      const a = thing.before;
      const b = thing.drawn;
      const x = (a[12] as number) + ((b[12] as number) - (a[12] as number)) * alpha;
      const y = (a[13] as number) + ((b[13] as number) - (a[13] as number)) * alpha;
      const z = (a[14] as number) + ((b[14] as number) - (a[14] as number)) * alpha;
      const dx = (eye[0] as number) - x;
      const dy = (eye[1] as number) - y;
      const dz = (eye[2] as number) - z;
      const far = dx * dx + dy * dy + dz * dz;
      if (far > thing.number('display', 'range') ** 2) continue;
      const one = this.standing(play, thing);
      if (one === null) continue;
      one.far = far;
      one.made.update(play, dt);
      one.made.lay(atlas, this.files.arrived, room);
      const { rect } = one.made.root.ui;
      if (rect.w <= 0) continue;
      const size = thing.number('display', 'width') / rect.w;
      const p = one.plane;
      if (thing.on('display', 'faces')) {
        /* Square to the way the camera looks, and upright as the picture is. */
        const { view } = camera;
        for (let k = 0; k < 3; k += 1) {
          p[3 + k] = (view[k * 4] as number) * size;
          p[6 + k] = -(view[k * 4 + 1] as number) * size;
        }
      } else {
        const wide = 1 / (Math.hypot(b[0] as number, b[1] as number, b[2] as number) || 1);
        const tall = 1 / (Math.hypot(b[4] as number, b[5] as number, b[6] as number) || 1);
        for (let k = 0; k < 3; k += 1) {
          p[3 + k] = (b[k] as number) * wide * size;
          p[6 + k] = -(b[4 + k] as number) * tall * size;
        }
        /* From behind there is nothing: it has one side, as a sign has. */
        const nx = (p[7] as number) * (p[5] as number) - (p[8] as number) * (p[4] as number);
        const ny = (p[8] as number) * (p[3] as number) - (p[6] as number) * (p[5] as number);
        const nz = (p[6] as number) * (p[4] as number) - (p[7] as number) * (p[3] as number);
        if (nx * dx + ny * dy + nz * dz <= 0) continue;
      }
      const near = LIFT / Math.sqrt(Math.max(1e-6, far));
      p[0] = x + dx * near - ((p[3] as number) * rect.w + (p[6] as number) * rect.h) / 2;
      p[1] = y + dy * near - ((p[4] as number) * rect.w + (p[7] as number) * rect.h) / 2;
      p[2] = z + dz * near - ((p[5] as number) * rect.w + (p[8] as number) * rect.h) / 2;
      order.push(one);
    }
    /* The farthest first, since each is seen through at its edges. */
    if (order.length > 1) order.sort(farther);
    if (this.all.size > things.length + 8)
      for (const thing of this.all.keys()) if (thing.gone) this.all.delete(thing);
  }

  private standing(play: Play, thing: Thing): Standing | null {
    const known = this.all.get(thing);
    const id = thing.text('display', 'screen');
    if (known?.screen === id) return known;
    const screen = play.project.screens[id];
    if (screen === undefined) return null;
    const theme = themeOf(play.project, screen);
    const made = new Made(
      id,
      screen,
      makePart(screen.root, [], { theme, files: this.files }, false),
      thing,
    );
    const one: Standing = {
      made,
      pointing: new Pointing(made, (...said) => this.pressed(...said)),
      thing,
      screen: id,
      plane: new Float32Array(9),
      far: 0,
    };
    this.all.set(thing, one);
    return one;
  }

  paint(to: Painting): void {
    for (let i = 0; i < this.order.length; i += 1) {
      const { made, plane: p } = this.order[i] as Standing;
      setUiPlane(
        to.batch,
        p[0] as number,
        p[1] as number,
        p[2] as number,
        p[3] as number,
        p[4] as number,
        p[5] as number,
        p[6] as number,
        p[7] as number,
        p[8] as number,
      );
      to.density = 1e3;
      paintMade(made, to, 1);
    }
  }

  on(id: string): Made | null {
    return this.order.find((one) => one.thing.id === id)?.made ?? null;
  }

  private under: Standing | null = null;

  /** Point at whichever the line meets first. Answers whether something there can be pressed, from where whoever plays is. */
  point(play: Play, ray: Ray | null, down: boolean, pressed: Pressed): boolean {
    this.pressed = pressed;
    let nearest = Infinity;
    let found: Standing | null = null;
    let [fx, fy] = [0, 0];
    for (const one of ray === null ? [] : this.order) {
      const hit = meets(ray as Ray, one);
      if (hit === null || hit[2] >= nearest) continue;
      [fx, fy, nearest] = hit;
      found = one;
    }
    if (this.under !== null && this.under !== found) this.under.pointing.leave();
    this.under = found;
    if (found === null || !inReach(play, found.thing, play.me) || !found.pointing.over(fx, fy)) {
      found?.pointing.leave();
      return false;
    }
    found.pointing.point(fx, fy, down);
    return true;
  }
}

const farther = (a: Standing, b: Standing): number => b.far - a.far;

/** Where a line meets one, in its own pixels, and how far along: null where it misses, or something solid is before it. */
function meets(ray: Ray, one: Standing): [number, number, number] | null {
  const p = one.plane;
  const o = ray.origin;
  const d = ray.direction;
  const at = (i: number): number => p[i] as number;
  const n = [
    at(4) * at(8) - at(5) * at(7),
    at(5) * at(6) - at(3) * at(8),
    at(3) * at(7) - at(4) * at(6),
  ] as const;
  const along = (d[0] as number) * n[0] + (d[1] as number) * n[1] + (d[2] as number) * n[2];
  if (Math.abs(along) < 1e-12) return null;
  const from = [
    at(0) - (o[0] as number),
    at(1) - (o[1] as number),
    at(2) - (o[2] as number),
  ] as const;
  const t = (from[0] * n[0] + from[1] * n[1] + from[2] * n[2]) / along;
  if (t <= 0 || t > ray.until + 0.05) return null;
  const q = [0, 1, 2].map((i) => (d[i] as number) * t - (from[i] as number));
  const onto = (k: number): number => {
    const [ax, ay, az] = [at(k), at(k + 1), at(k + 2)];
    return (
      ((q[0] as number) * ax + (q[1] as number) * ay + (q[2] as number) * az) /
      (ax * ax + ay * ay + az * az)
    );
  };
  const [x, y] = [onto(3), onto(6)];
  const { rect } = one.made.root.ui;
  return x < 0 || y < 0 || x > rect.w || y > rect.h ? null : [x, y, t];
}
