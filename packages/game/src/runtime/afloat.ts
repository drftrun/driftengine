/**
 * What floats rides the water it is in: a boat, and anything given the `float` component.
 *
 * **A floating thing is carried by the water it sits in, not laid over a place.** The surface is a sum of Gerstner waves, in
 * which every particle of water goes round a circle as a crest passes; `waterParticleAt` is that sum off the device. So a
 * thing is known by the water it rests in, and goes where that water goes: up and down, round and back, by the very crests
 * the picture shows. It is read at its two ends and two sides, so a short chop rocks it less than a long swell.
 *
 * **What nothing moves drifts, as far as it is let.** Something a character or a motion puts somewhere each step is put there
 * and the waves are laid over that. A thing left to itself is set to leeward by the wind at a few hundredths of its speed,
 * as a hull is, swings along an arc as the wind's bearing wanders, and is turned when the water under one end runs faster
 * than under the other; and all of it no further than its `drift`, where it is held as a mooring holds. Zero holds it where
 * it was put, still going round with the water.
 *
 * **And the bottom is under it.** Wherever a trough uncovers the ground, the part of a thing over it rests on it rather than
 * following the sea down, and it settles there, tilted, until the water comes back. A thing drifts into nothing another
 * floating thing's hull is over, and nowhere it would ground.
 *
 * What it gives up: a loose body is the physics' (`water.ts`), and something that falls is not caught by this; what drifts
 * stops against what it would meet rather than pushing it, and meets land only by grounding on it.
 */
import { createWavePoint, exactCos, exactSin, waterParticleAt } from '@driftengine/core';
import { boatSize } from './boatShape.ts';
import { groundUnder, keelDepth } from './boats.ts';
import { createFootprint, footprintOf, footprintsMeet, halvesOf } from './footprints.ts';
import type { Footprint } from './footprints.ts';
import type { Play } from './play.ts';
import { STEP } from './play.ts';
import { carryOf, seaGain, seaSeconds, seaWind } from './sea.ts';
import type { Thing } from './thing.ts';
import { surfaceAt } from './water.ts';

/** The part of the wind's speed a hull is set to leeward at, which is about what a boat's is. */
const LEEWAY = 0.035;
/** How fast the water brings a drifting thing to the speed it is set at, and its turning to the water's: per second. */
const GRIP = 0.6;
/** How hard a thing past its reach is drawn back, per metre past it and per second squared. */
const MOORING = 1.5;
/** The most a drifting thing turns from the heading it was put at, and how hard it is turned back: radians, per second². */
const MOST_TURN = 0.7;
const HOLD_TURN = 0.08;
/** How fast a drifting thing is fended off another it has come against, metres a second: a bump, and the wind sets it back. */
const FENDER = 0.8;
/** How far the wind's bearing wanders for a drifting thing, radians, and how slowly: radians a second. */
const SWING = 0.7;
const SWING_RATE = 0.045;

/** What riding laid over a thing's place last step, so that a place nobody put there again is not laid over twice. */
interface Ridden {
  /** Kept as the node keeps a place, in 32 bits, so that what riding wrote is known again when it is read back. */
  readonly base: Float32Array;
  readonly wrote: Float32Array;
  /** How far it has drifted in x and z, how fast, how far it has turned and how fast: what is its own and nobody put. */
  readonly drift: Float64Array;
}

const wind: [number, number] = [0, 0];
const middle = createWavePoint();
const wave = createWavePoint();
const turned = new Float64Array(2);
const next = new Float64Array(6);
const keels = new Float64Array(4);
const carried = new Float64Array(2);
const spins = new Float64Array(4);
const halves: [number, number] = [0, 0];
const mine = createFootprint();
const moved_ = createFootprint();
const theirs = createFootprint();
const away: [number, number] = [0, 0];
/** What floats: boats, and anything else given Floats. */
const LISTS = ['boat', 'float'] as const;

/** Where a boat's keel is when the waves are taken off it: the height it floats at on level water. */
export function keelAtRest(thing: Thing): number {
  const ridden = thing.memory.get('ridden') as Ridden | undefined;
  return ridden === undefined ? thing.y : (ridden.base[1] as number);
}

/** Whether something other than the water moves a thing: whoever rows it, a mind, a motion. */
const moved = (thing: Thing): boolean =>
  thing.components.has('character') ||
  thing.components.has('mind') ||
  thing.components.has('vehicle') ||
  thing.components.has('motion');

/** Lay the waves over everything that floats, after everything else has put things where they are. */
export function stepRiding(play: Play): void {
  const boats = play.having('boat');
  const floats = play.having('float');
  if (boats.length === 0 && floats.length === 0) return;
  seaWind(play.world, wind);
  for (const thing of boats)
    if (thing.on('boat', 'floats'))
      afloat(play, thing, boatSize(thing), thing.number('boat', 'drift'), 1);
  for (const thing of floats) {
    if (thing.components.has('boat')) continue;
    const half = play.solids.outline(thing)?.half;
    const size: [number, number] = [
      Math.max(0.3, (half?.[2] ?? 0.5) * 2),
      Math.max(0.3, (half?.[0] ?? 0.5) * 2),
    ];
    afloat(play, thing, size, thing.number('float', 'drift'), thing.number('float', 'leans'));
  }
}

function afloat(
  play: Play,
  thing: Thing,
  size: readonly number[],
  reach: number,
  leans: number,
): void {
  if (thing.parent !== undefined || !thing.shown) return;
  if (thing.body >= 0 && play.solids.isLoose(thing)) return;
  const sea = surfaceAt(play, thing.x, thing.z);
  if (sea === null) return;
  ride(
    play,
    thing,
    sea.lake,
    sea.y,
    seaGain(play, sea.lake),
    size,
    moved(thing) ? 0 : reach,
    leans,
  );
}

function ride(
  play: Play,
  thing: Thing,
  lake: Thing,
  seaY: number,
  gain: number,
  size: readonly number[],
  reach: number,
  leans: number,
): void {
  const seconds = seaSeconds(play, lake);
  const { node } = thing;
  const p = node.position;
  const q = node.rotation;
  const ridden = thing.remember<Ridden>('ridden', () => ({
    base: new Float32Array([
      p[0] as number,
      p[1] as number,
      p[2] as number,
      q[0] as number,
      q[1] as number,
      q[2] as number,
      q[3] as number,
    ]),
    wrote: new Float32Array(7).fill(Number.NaN),
    drift: new Float64Array(6),
  }));
  const { base, wrote, drift } = ridden;
  /*
   * Put somewhere since: that is its place now, and it has drifted nowhere from it. Its place and its turn each on its own,
   * so something that puts it somewhere every step and leaves its turn alone does not have the tilt laid on last step taken
   * for its own turn, and tilted again on top of it.
   */
  if (p[0] !== wrote[0] || p[1] !== wrote[1] || p[2] !== wrote[2]) {
    base[0] = p[0] as number;
    base[1] = p[1] as number;
    base[2] = p[2] as number;
    drift.fill(0, 0, 4);
  }
  if (q[0] !== wrote[3] || q[1] !== wrote[4] || q[2] !== wrote[5] || q[3] !== wrote[6]) {
    base[3] = q[0] as number;
    base[4] = q[1] as number;
    base[5] = q[2] as number;
    base[6] = q[3] as number;
    drift.fill(0, 4, 6);
  }
  /* Where its keel is on level water: a rowed boat's is held at its depth by the water; anything else's is where it was put. */
  const line =
    thing.components.has('boat') && thing.components.has('character')
      ? seaY - keelDepth(thing)
      : (base[1] as number);
  const [length, beam] = [size[0] as number, size[1] as number];
  const [bx, by, bz, bw] = [
    base[3] as number,
    base[4] as number,
    base[5] as number,
    base[6] as number,
  ];
  /* Its own turn about the upright, laid before the one it was put at. */
  const [ys, yc] = [exactSin((drift[4] as number) / 2), exactCos((drift[4] as number) / 2)];
  const hx = yc * bx + ys * bz;
  const hy = yc * by + ys * bw;
  const hz = yc * bz - ys * bx;
  const hw = yc * bw - ys * by;
  /*
   * Its heading, flat: where its +z points, on the water. And across it, flat, the side a turn about the heading lifts: so
   * the same arithmetic tilts a boat the right way up and one turned over.
   */
  const fx = 2 * (hx * hz + hw * hy);
  const fz = 1 - 2 * (hx * hx + hy * hy);
  const flat = Math.sqrt(fx * fx + fz * fz) || 1;
  const [ux, uz] = [fx / flat, fz / flat];
  const [ax, az] = [uz, -ux];
  const along = length * 0.4;
  const across = beam * 0.45;
  /* The water it rests in: where it was put, and as far as it has drifted. */
  const x = (base[0] as number) + (drift[0] as number);
  const z = (base[2] as number) + (drift[1] as number);
  waterParticleAt(x, z, seconds, wind[0], wind[1], gain, middle);
  /* Carried as all the water under it is, on the whole (`carryOf`). */
  carryOf(play, lake, x, z, ux, uz, length, beam, carried);
  const carryX = carried[0] as number;
  const carryZ = carried[1] as number;
  /* Bow, stern and two sides: where the keel is with the waves under it, or on the ground where a trough uncovers it. */
  for (let i = 0; i < 4; i += 1) {
    const sign = i % 2 === 0 ? 1 : -1;
    const dx = (i < 2 ? ux * along : ax * across) * sign;
    const dz = (i < 2 ? uz * along : az * across) * sign;
    waterParticleAt(x + dx, z + dz, seconds, wind[0], wind[1], gain, wave);
    const keel = line + wave.height;
    const ground = groundUnder(
      play,
      thing,
      x + dx + wave.sideX,
      z + dz + wave.sideZ,
      seaY + Math.max(0, wave.height),
      keel - 0.01,
    );
    keels[i] = ground > keel ? ground : keel;
    spins[i] = i < 2 ? wave.velX * ax + wave.velZ * az : 0;
  }
  const bow = keels[0] as number;
  const stern = keels[1] as number;
  const side = keels[2] as number;
  const other = keels[3] as number;
  const heave = (bow + stern + side + other) / 4 - line;
  if (reach > 0) {
    /* Turned as fast as the water under its bow passes that under its stern, across it. */
    const spin = ((spins[0] as number) - (spins[1] as number)) / (along * 2);
    drifting(
      drift,
      next,
      seconds,
      (base[0] as number) * 0.37 + (base[2] as number) * 0.61,
      spin,
      reach,
    );
    /* Kept from what it would drift into: its move and its turn each on its own, as a rowed hull's are. */
    const mx = x + carryX;
    const mz = z + carryZ;
    const keel = line + middle.height;
    /* What the ray for the ground starts over: the water, or where it would stand if a trough has gone from under it. */
    const surface = seaY + Math.max(0, middle.height);
    const turn = (next[4] as number) - (drift[4] as number);
    /* Against another hull already, as the waves can put it, it is fended off: the way out from the other's middle. */
    if (fendedOff(play, thing, mx, mz, ux, uz)) {
      next[0] = (drift[0] as number) + away[0] * FENDER * STEP;
      next[1] = (drift[1] as number) + away[1] * FENDER * STEP;
      next[2] = away[0] * FENDER;
      next[3] = away[1] * FENDER;
    }
    const goes = !blocked(
      play,
      thing,
      mx,
      mz,
      ux,
      uz,
      (next[0] as number) - (drift[0] as number),
      (next[1] as number) - (drift[1] as number),
      0,
      keel,
      surface,
    );
    const turns = !blocked(play, thing, mx, mz, ux, uz, 0, 0, turn, keel, surface);
    if (goes) drift.set(next.subarray(0, 4), 0);
    else {
      drift[2] = 0;
      drift[3] = 0;
    }
    if (turns) {
      drift[4] = next[4] as number;
      drift[5] = next[5] as number;
    } else drift[5] = 0;
  }
  /* A turn about `a` by a plus angle dips the bow; about the heading, it lifts the `a` side. Half angles from the slopes. */
  /*
   * Leaning with the water as far as it is let: a boat or a plank lies along the slope under it, and a thing that hangs
   * upright in the water, heavy below as a person in a lifebuoy is, leans only by its `leans` of that slope.
   */
  half((bow - stern) * leans, along * 2, -1, turned);
  const [ps, pc] = [turned[0] as number, turned[1] as number];
  half((side - other) * leans, across * 2, 1, turned);
  const [rs, rc] = [turned[0] as number, turned[1] as number];
  /* The tilt in the world, about a then about the heading; laid over the thing's own turn. */
  const tx = pc * ux * rs + ax * ps * rc;
  const ty = ps * rs * (az * ux - ax * uz);
  const tz = pc * uz * rs + az * ps * rc;
  const tw = pc * rc - (ax * ux + az * uz) * ps * rs;
  const ox = tw * hx + tx * hw + ty * hz - tz * hy;
  const oy = tw * hy - tx * hz + ty * hw + tz * hx;
  const oz = tw * hz + tx * hy - ty * hx + tz * hw;
  const ow = tw * hw - tx * hx - ty * hy - tz * hz;
  /*
   * Tilted about where it meets the water, not about its own place: a person in a lifebuoy is placed by their feet, a metre
   * under it. The point `rise` over its place, where level water stands, is kept where it is: its place moves by what the
   * tilt turns (0, rise, 0) into, less (0, rise, 0).
   */
  const rise = seaY - line;
  const turnedX = 2 * rise * (tx * ty - tw * tz);
  const turnedY = rise - 2 * rise * (tx * tx + tz * tz);
  const turnedZ = 2 * rise * (tw * tx + ty * tz);
  const px = x + carryX - turnedX;
  const py = line + heave + rise - turnedY;
  const pz = z + carryZ - turnedZ;
  node.setPosition(px, py, pz);
  node.rotation[0] = ox;
  node.rotation[1] = oy;
  node.rotation[2] = oz;
  node.rotation[3] = ow;
  node.markMoved();
  /* After everything else, so the place and all that hangs from it are where the picture is drawn from this step. */
  node.updateWorld();
  wrote.set([px, py, pz, ox, oy, oz, ow]);
}

/**
 * Whether a thing at (x, z), heading (ux, uz), moved on by (dx, dz) and turned by `turn`, would meet another floating thing
 * it does not meet now, or ground under its middle, where the water stands at `surface` and its keel at `keel`.
 */
function blocked(
  play: Play,
  thing: Thing,
  x: number,
  z: number,
  ux: number,
  uz: number,
  dx: number,
  dz: number,
  turn: number,
  keel: number,
  surface: number,
): boolean {
  if (groundUnder(play, thing, x + dx, z + dz, surface, keel - 0.01) > keel) return true;
  halvesOf(play, thing, halves);
  const s = exactSin(turn);
  const c = exactCos(turn);
  place(mine, x, z, ux, uz);
  place(moved_, x + dx, z + dz, ux * c + uz * s, uz * c - ux * s);
  for (const list of LISTS)
    for (const other of play.having(list))
      if ((list === 'boat' || !other.components.has('boat')) && meets(play, thing, other))
        return true;
  return false;
}

/** Whether a thing at (x, z) heading (ux, uz) is against another floating thing; if so, the way away from it, in `away`. */
function fendedOff(
  play: Play,
  thing: Thing,
  x: number,
  z: number,
  ux: number,
  uz: number,
): boolean {
  halvesOf(play, thing, halves);
  place(mine, x, z, ux, uz);
  for (const list of LISTS)
    for (const other of play.having(list)) {
      if (other === thing || other.parent !== undefined || !other.shown) continue;
      if (list === 'float' && other.components.has('boat')) continue;
      footprintOf(play, other, theirs);
      if (!footprintsMeet(mine, theirs)) continue;
      const dx = x - theirs.x;
      const dz = z - theirs.z;
      const far = Math.sqrt(dx * dx + dz * dz) || 1;
      away[0] = dx / far;
      away[1] = dz / far;
      return true;
    }
  return false;
}

/** Write a footprint of this thing's size, which `halves` holds. */
function place(out: Footprint, x: number, z: number, ux: number, uz: number): void {
  out.x = x;
  out.z = z;
  out.ux = ux;
  out.uz = uz;
  out.halfLength = halves[0];
  out.halfBeam = halves[1];
}

/**
 * Whether a thing, as `moved_` has it, would meet another floating thing it does not meet as `mine` has it, or come nearer
 * one it meets already: so two the waves have put against each other may come apart and not further together.
 */
function meets(play: Play, thing: Thing, other: Thing): boolean {
  if (other === thing || other.parent !== undefined || !other.shown) return false;
  footprintOf(play, other, theirs);
  if (!footprintsMeet(moved_, theirs)) return false;
  if (!footprintsMeet(mine, theirs)) return true;
  const before = (mine.x - theirs.x) ** 2 + (mine.z - theirs.z) ** 2;
  return (moved_.x - theirs.x) ** 2 + (moved_.z - theirs.z) ** 2 < before;
}

/**
 * One step of a thing's own drift, from `drift` into `out`: set to leeward along a bearing that wanders by `phase`, drawn back
 * past `reach`, and turned at the water's `spin` within a bound. Each holds x and z off its place, their speeds, its turn and
 * its speed.
 */
function drifting(
  drift: Float64Array,
  out: Float64Array,
  seconds: number,
  phase: number,
  spin: number,
  reach: number,
): void {
  const bearing = SWING * exactSin(seconds * SWING_RATE + phase);
  const [s, c] = [exactSin(bearing), exactCos(bearing)];
  const setX = LEEWAY * (wind[0] * c - wind[1] * s);
  const setZ = LEEWAY * (wind[0] * s + wind[1] * c);
  let vx = (drift[2] as number) + (setX - (drift[2] as number)) * GRIP * STEP;
  let vz = (drift[3] as number) + (setZ - (drift[3] as number)) * GRIP * STEP;
  const [ox, oz] = [drift[0] as number, drift[1] as number];
  const off = Math.sqrt(ox * ox + oz * oz);
  if (off > reach) {
    const past = off - reach;
    vx -= (MOORING * past * ox * STEP) / off;
    vz -= (MOORING * past * oz * STEP) / off;
    /* What runs on outwards the mooring takes up, as a line does. */
    const out = (vx * ox + vz * oz) / off;
    if (out > 0) {
      vx -= (out * ox * GRIP * STEP) / off;
      vz -= (out * oz * GRIP * STEP) / off;
    }
  }
  out[0] = ox + vx * STEP;
  out[1] = oz + vz * STEP;
  out[2] = vx;
  out[3] = vz;
  let turning = (drift[5] as number) + (spin - (drift[5] as number)) * GRIP * STEP;
  turning -= HOLD_TURN * (drift[4] as number) * STEP;
  out[4] = Math.max(-MOST_TURN, Math.min(MOST_TURN, (drift[4] as number) + turning * STEP));
  out[5] = turning;
}

/** The sine and cosine of half the angle whose slope is `rise` over `run`, turned by `sign`, into `out`. */
function half(rise: number, run: number, sign: number, out: Float64Array): void {
  const cosine = run / Math.sqrt(run * run + rise * rise);
  const s = Math.sqrt(Math.max(0, (1 - cosine) / 2));
  out[0] = (rise >= 0 ? s : -s) * sign;
  out[1] = Math.sqrt(Math.max(0, (1 + cosine) / 2));
}
