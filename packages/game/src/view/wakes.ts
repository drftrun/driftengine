/**
 * What moves in the water marks it: a hull, anything solid that stands in it, and the end of anything held, an oar's blade
 * at each stroke. All of it into one field of ripples (`RippleField`) kept just ahead of the eye, which the water draws.
 *
 * **A thing pushes the water where it moves into it, by how fast.** A thing is a ring of points round where it meets the
 * water, each with the way it faces; a point moving the way it faces raises the water just outside it, and one moving away
 * leaves a hollow. For a hull this is the thin-ship idea Michell gave a wake by: what makes the waves is the hull's breadth
 * changing along it, so a boat under way piles the water at its bow, draws it down along its quarters and leaves a hole at
 * its stern, and the field carries all of it away at the speed of a ripple, which a boat faster than that outruns: the V of a
 * wake comes from the speeds and from nothing here. And it holds for any move, so a boat turned on the spot sweeps the water
 * at both ends, and a crate shoved through it, a buoy bobbing or a body dropped in all mark it the same way.
 *
 * What it gives up: a ring is one height, at the water's level as the waves have it there, so a thing leaning a long way
 * into the water marks it where it would upright; and the foam of a wake is churned at the stern, not worked out.
 */
import { RippleField, createWavePoint, hullBreadth, wavePointAt } from '@driftengine/core';
import type { Camera } from '@driftengine/core';
import { boatSize } from '../runtime/boatShape.ts';
import type { Play } from '../runtime/play.ts';
import { seaGain, seaSeconds, seaWind } from '../runtime/sea.ts';
import type { Thing } from '../runtime/thing.ts';
import { surfaceAt } from '../runtime/water.ts';

/** How high a point of a hull raises the water for each metre a second it moves into it, each sixtieth of a second. */
const DISPLACE = 0.0022;
/** How much foam a boat under way churns behind its stern for each metre a second, and from how fast a point throws spray. */
const STERN_FOAM = 0.012;
const SPRAY_FROM = 1.6;
/** How deep a blade in the water pushes it for each metre a second it moves, and how hard it goes in. */
const BLADE_PUSH = 0.004;
const BLADE_ENTRY = 0.02;
/** Points a side of a hull, and round anything else. */
const SIDE = 9;
const ROUND = 8;

/** Where each point of a thing's waterline was last frame, x then z, and its middle's height; or a blade's end. */
interface Was {
  readonly at: Float64Array;
  under: number;
  seen: boolean;
}

/** A hull's waterline in its own frame: x across, z along, and the way each point faces. Made once, at a unit size. */
const HULL_X = new Float64Array(SIDE * 2 + 2);
const HULL_Z = new Float64Array(SIDE * 2 + 2);
const HULL_NX = new Float64Array(SIDE * 2 + 2);
const HULL_NZ = new Float64Array(SIDE * 2 + 2);
for (let k = 0; k < SIDE; k += 1) {
  const s = -0.92 + (1.86 * k) / (SIDE - 1);
  /* Half a breadth across a half length along it, and how fast that changes: the side's own lean off the keel line. */
  const w = hullBreadth(s);
  const slope = (hullBreadth(s + 0.02) - hullBreadth(s - 0.02)) / 0.04;
  for (const [i, side] of [
    [k, 1],
    [SIDE + k, -1],
  ] as const) {
    HULL_X[i] = side * w;
    HULL_Z[i] = s;
    HULL_NX[i] = side;
    HULL_NZ[i] = -slope;
  }
}
/* The transom: flat across the stern, facing aft. */
for (const [i, side] of [
  [SIDE * 2, 0.5],
  [SIDE * 2 + 1, -0.5],
] as const) {
  HULL_X[i] = side * hullBreadth(-1);
  HULL_Z[i] = -1;
  HULL_NX[i] = 0;
  HULL_NZ[i] = -1;
}

const wind: [number, number] = [0, 0];
const water = createWavePoint();

/**
 * How wide the water is that can be marked, in metres, how many cells that is, and how far ahead of the eye its middle lies.
 * A cell is the same on both. What a phone gives up is a wake carried further off than twenty metres: working out all of it
 * was half of what its processor had for a frame.
 */
const WIDE = { cells: 256, size: 48, ahead: 14 } as const;
const CLOSE = { cells: 128, size: 24, ahead: 9 } as const;

export class Wakes {
  readonly field: RippleField;
  private readonly ahead: number;
  private readonly was = new Map<Thing, Was>();
  private play: Play | null = null;

  constructor(everything = true) {
    const { cells, size, ahead } = everything ? WIDE : CLOSE;
    this.field = new RippleField(cells, size);
    this.ahead = ahead;
  }

  /** Mark the water with what moved through it since the last frame, and run the ripples on. */
  update(play: Play, camera: Camera, frameDt: number): void {
    if (play !== this.play) {
      this.play = play;
      this.was.clear();
    }
    if (play.having('water').length === 0 || frameDt <= 0) return;
    /* A square ahead of the eye, along where it looks, which is the water seen closest. */
    const yaw = camera.yaw;
    this.field.follow(
      (camera.position[0] as number) + Math.sin(yaw) * this.ahead,
      (camera.position[2] as number) - Math.cos(yaw) * this.ahead,
    );
    seaWind(play.world, wind);
    for (const thing of play.having('boat')) if (thing.shown) this.hull(play, thing, frameDt);
    for (const thing of play.having('body')) this.round(play, thing, frameDt);
    for (const thing of play.having('float')) this.round(play, thing, frameDt);
    for (const thing of play.having('character')) this.round(play, thing, frameDt);
    for (const thing of play.having('held')) this.blade(play, thing, frameDt);
    this.field.step(frameDt);
  }

  /** A hull: its waterline, scaled to its size, each point pushing as it moves into the water or away. */
  private hull(play: Play, thing: Thing, frameDt: number): void {
    const m = thing.drawn;
    const sea = surfaceAt(play, m[12] as number, m[14] as number);
    if (sea === null) return;
    const [length, beam] = boatSize(thing);
    /*
     * The water it floats in is going somewhere too, and a hull goes as all of it under it goes, on the whole (`afloat.ts`):
     * what marks the water is a hull going through it, not with it. So it is measured against the water's speed at its middle,
     * bow, stern and sides, together, as riding carries it.
     */
    const seconds = seaSeconds(play, sea.lake);
    const gain = seaGain(play, sea.lake);
    let carriedX = 0;
    let carriedZ = 0;
    for (let k = 0; k < 5; k += 1) {
      const along = k === 1 ? 0.4 : k === 2 ? -0.4 : 0;
      const across = k === 3 ? 0.45 : k === 4 ? -0.45 : 0;
      const wx =
        (m[12] as number) + (m[8] as number) * along * length + (m[0] as number) * across * beam;
      const wz =
        (m[14] as number) + (m[10] as number) * along * length + (m[2] as number) * across * beam;
      wavePointAt(wx, wz, seconds, wind[0], wind[1], gain, water);
      carriedX += water.velX / 5;
      carriedZ += water.velZ / 5;
    }
    const was = this.remember(thing, (SIDE * 2 + 2) * 2 + 2);
    const { at } = was;
    const [halfL, halfB] = [length * 0.48, beam * 0.5 * 0.85];
    for (let i = 0; i < SIDE * 2 + 2; i += 1) {
      const lx = (HULL_X[i] as number) * halfB;
      const lz = (HULL_Z[i] as number) * halfL;
      /* Facing, as a direction on the side across a half-breadth over a half-length. */
      const fx = (HULL_NX[i] as number) * halfL;
      const fz = (HULL_NZ[i] as number) * halfB;
      const x = (m[12] as number) + (m[0] as number) * lx + (m[8] as number) * lz;
      const z = (m[14] as number) + (m[2] as number) * lx + (m[10] as number) * lz;
      let nx = (m[0] as number) * fx + (m[8] as number) * fz;
      let nz = (m[2] as number) * fx + (m[10] as number) * fz;
      const n = Math.sqrt(nx * nx + nz * nz) || 1;
      nx /= n;
      nz /= n;
      if (was.seen) {
        const vx = (x - (at[i * 2] as number)) / frameDt - carriedX;
        const vz = (z - (at[i * 2 + 1] as number)) / frameDt - carriedZ;
        this.mark(x, z, nx, nz, vx * nx + vz * nz, frameDt, 0.3);
      }
      at[i * 2] = x;
      at[i * 2 + 1] = z;
    }
    /* Foam behind a boat under way, churned up where its stern leaves the water. */
    const middle = (SIDE * 2 + 2) * 2;
    const going = was.seen
      ? Math.hypot(
          (m[12] as number) - (at[middle] as number),
          (m[14] as number) - (at[middle + 1] as number),
        ) / frameDt
      : 0;
    if (going > 0.3 && (m[5] as number) > 0.5) {
      const sx = (m[12] as number) - (m[8] as number) * length * 0.5;
      const sz = (m[14] as number) - (m[10] as number) * length * 0.5;
      this.field.churn(sx, sz, beam * 0.5, Math.min(0.6, STERN_FOAM * going * frameDt * 60));
    }
    at[middle] = m[12] as number;
    at[middle + 1] = m[14] as number;
    was.seen = true;
  }

  /** Anything else standing in the water: a ring round it, its size, which pushes as it goes and as it rises or falls. */
  private round(play: Play, thing: Thing, frameDt: number): void {
    if (!thing.shown || thing.parent !== undefined || thing.components.has('boat')) return;
    const m = thing.drawn;
    const [cx, cy, cz] = [m[12] as number, m[13] as number, m[14] as number];
    const known = this.was.get(thing);
    /* Something that has not moved since it was last seen marks nothing: most bodies of a world never move. */
    if (
      known !== undefined &&
      known.seen &&
      known.at[ROUND * 2] === cx &&
      known.at[ROUND * 2 + 1] === cy &&
      known.at[ROUND * 2 + 2] === cz
    )
      return;
    const sea = surfaceAt(play, cx, cz);
    const character = thing.components.has('character');
    const half = character ? null : play.solids.outline(thing)?.half;
    if (sea === null || (!character && half === undefined)) {
      if (known !== undefined) known.seen = false;
      return;
    }
    const [radius, low, high] = character
      ? [thing.number('character', 'radius'), cy, cy + thing.number('character', 'height')]
      : [Math.max(half?.[0] ?? 0, half?.[2] ?? 0), cy - (half?.[1] ?? 0), cy + (half?.[1] ?? 0)];
    wavePointAt(
      cx,
      cz,
      seaSeconds(play, sea.lake),
      wind[0],
      wind[1],
      seaGain(play, sea.lake),
      water,
    );
    const level = sea.y + water.height;
    const was = this.remember(thing, ROUND * 2 + 3);
    const { at } = was;
    const wet = low < level + 0.05 && high > level - 0.05;
    if (wet && was.seen) {
      /* Going down into the water, more than the water goes, raises it all round; coming up out of it draws it in. */
      const sinking = -((cy - (at[ROUND * 2 + 1] as number)) / frameDt - water.velY);
      for (let i = 0; i < ROUND; i += 1) {
        const turn = (i / ROUND) * Math.PI * 2;
        const [nx, nz] = [Math.cos(turn), Math.sin(turn)];
        const x = cx + nx * radius;
        const z = cz + nz * radius;
        const into =
          ((x - (at[i * 2] as number)) / frameDt - water.velX) * nx +
          ((z - (at[i * 2 + 1] as number)) / frameDt - water.velZ) * nz;
        this.mark(x, z, nx, nz, into + sinking * 0.5, frameDt, Math.max(0.25, radius * 0.6));
      }
    }
    for (let i = 0; i < ROUND; i += 1) {
      const turn = (i / ROUND) * Math.PI * 2;
      at[i * 2] = cx + Math.cos(turn) * radius;
      at[i * 2 + 1] = cz + Math.sin(turn) * radius;
    }
    at[ROUND * 2] = cx;
    at[ROUND * 2 + 1] = cy;
    at[ROUND * 2 + 2] = cz;
    was.seen = wet;
  }

  /** A point of something meeting the water, facing (nx, nz), moving into it at `into` metres a second. */
  private mark(
    x: number,
    z: number,
    nx: number,
    nz: number,
    into: number,
    frameDt: number,
    radius: number,
  ): void {
    if (Math.abs(into) < 0.05) return;
    const push = DISPLACE * Math.max(-6, Math.min(6, into)) * frameDt * 60;
    this.field.push(x + nx * radius * 0.6, z + nz * radius * 0.6, radius, -push);
    if (into > SPRAY_FROM)
      this.field.churn(
        x + nx * radius,
        z + nz * radius,
        radius,
        Math.min(0.3, 0.05 * (into - SPRAY_FROM) * frameDt * 60),
      );
  }

  /** The end of anything held, further from the hand: an oar's blade, which pushes as it goes in, along and out. */
  private blade(play: Play, thing: Thing, frameDt: number): void {
    const length = thing.components.has('shape') ? thing.triple('shape', 'size')[1] : 0;
    if (!thing.shown || length <= 0) return;
    const m = thing.drawn;
    /* Its own -y, as a held thing hangs from its top. */
    const x = (m[12] as number) - (m[4] as number) * length * 0.5;
    const y = (m[13] as number) - (m[5] as number) * length * 0.5;
    const z = (m[14] as number) - (m[6] as number) * length * 0.5;
    const was = this.remember(thing, 3);
    const { at } = was;
    const sea = surfaceAt(play, x, z);
    const wet = sea !== null && y < sea.y + 0.05 ? 1 : 0;
    if (was.seen && wet === 1) {
      const speed = Math.hypot(x - (at[0] as number), z - (at[2] as number)) / frameDt;
      const push = BLADE_PUSH * speed * frameDt * 60 + (was.under === 0 ? BLADE_ENTRY : 0);
      this.field.push(x, z, 0.22, push);
      if (was.under === 0) this.field.churn(x, z, 0.2, 0.25);
    }
    /* Out again: the puddle a blade leaves, a swirl of foam where it came up and the water it let go of. */
    if (was.seen && was.under === 1 && wet === 0) {
      this.field.churn(x, z, 0.35, 0.55);
      this.field.push(x, z, 0.3, -BLADE_ENTRY * 0.6);
    }
    was.under = wet;
    at[0] = x;
    at[1] = y;
    at[2] = z;
    was.seen = true;
  }

  private remember(thing: Thing, size: number): Was {
    let was = this.was.get(thing);
    if (was === undefined || was.at.length !== size) {
      was = { at: new Float64Array(size), under: 0, seen: false };
      this.was.set(thing, was);
    }
    return was;
  }
}
