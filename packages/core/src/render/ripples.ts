/**
 * What things do to the water they cross: rings where something goes in, a wake behind what moves through it, and the
 * foam they churn up, as a field of small waves around one place that the water draws over its own.
 *
 * **A wave equation on a grid, on the CPU, and the water reads only its slopes.** A body of water is one displaced sheet
 * whose cells are far too coarse for a ring a hand wide, so the field is not geometry: it bends the surface's normal,
 * which is what turns a reflection and catches a light, and it says where foam is. Each cell holds a height; a height
 * pushed somewhere spreads as a ring at the speed of a ripple, and something moving faster than that through the water
 * leaves the V of a wake behind it, which nothing has to draw. It runs at a fixed step whatever the frame rate, and its
 * edge soaks up what reaches it rather than throwing it back.
 *
 * The field is a square around a place, which its caller keeps near the eye; it moves by whole cells, so what is in it
 * stays where it was in the world. Its texels are a normal's two slopes, the foam and how disturbed the water is there,
 * eight bits each, which every device filters, and a revision that says when they changed.
 *
 * **Water nothing has touched is not worked out at all**, and a field whose last ring can no longer be seen is level again
 * and stops: stepping and writing it is some millions of operations a second, and most water most of the time is still.
 *
 * What it gives up: a ripple does not lift the water it crosses, only tilts it; it does not refract into shallows or bend
 * round a hull; and a field is one square, so anything beyond it goes in without a ring. What would change it is a
 * ripple big enough to see from its height, which is a swell, and that is the waves' and not this.
 */

import { fillMips, mipChain } from './oceanDetail.ts';

/** How fast a ripple runs, metres a second: a ripple a hand long, on water. */
const SPEED = 1.4;
/** How fast its rings die away, and foam with them, a second. */
const CALM = 1.1;
const FADE = 0.9;
/** The step it runs at, whatever the frame's. */
const STEP = 1 / 60;
/** How many cells of its edge soak up what reaches them. */
const SHORE = 10;
/** What a texel holds where the water is level. */
const LEVEL = 128;
/** How steep a slope reads as the steepest a texel holds: what a texel's slope is multiplied by to be read back. */
export const RIPPLE_STEEPEST = 0.35;

/**
 * A square of water ahead of the eye where what moves in it is marked: its height, carried away as rings at the speed of a
 * ripple and fading, and the foam stirred up in it. Written into texels, with their mips, for the water to draw.
 */
export class RippleField {
  /** Where its corner is in the world, x and z, and how wide it is. */
  originX = 0;
  originZ = 0;
  readonly size: number;
  readonly cells: number;
  /** Slopes in x and z and foam, eight bits each, and a fourth unused: what a texture of the field is given. */
  readonly texels: Uint8Array;
  /** The texels and every level of a mip chain under them, rebuilt with them, so the water can filter the field far off. */
  readonly levels: readonly Uint8Array[];
  /** One more each time the texels change. */
  revision = 0;
  /** Whether nothing is in it: level everywhere, with no foam. Then `step` does nothing, and there is nothing to draw. */
  calm = true;
  private now: Float32Array;
  private before: Float32Array;
  private readonly foam: Float32Array;
  private readonly soak: Float32Array;
  private readonly scratch: Float32Array;
  private owed = 0;
  private placed = false;

  constructor(cells = 256, size = 48) {
    this.cells = cells;
    this.size = size;
    this.now = new Float32Array(cells * cells);
    this.before = new Float32Array(cells * cells);
    this.foam = new Float32Array(cells * cells);
    this.texels = new Uint8Array(cells * cells * 4);
    for (let t = 0; t < this.texels.length; t += 4) this.texels[t] = this.texels[t + 1] = LEVEL;
    this.levels = mipChain(this.texels, cells);
    fillMips(this.levels, cells);
    this.scratch = new Float32Array(cells * cells);
    /* Damping by distance from the edge: none inside, soaking everything at the rim. */
    this.soak = new Float32Array(cells * cells);
    for (let j = 0; j < cells; j += 1)
      for (let i = 0; i < cells; i += 1) {
        const edge = Math.min(i, j, cells - 1 - i, cells - 1 - j);
        this.soak[j * cells + i] = edge >= SHORE ? 0 : ((SHORE - edge) / SHORE) ** 2 * 0.25;
      }
  }

  /** Metres a cell. */
  get cell(): number {
    return this.size / this.cells;
  }

  /** The height of the field at a place, metres, or 0 outside it. For what reads the water and for tests. */
  heightAt(x: number, z: number): number {
    const i = Math.round((x - this.originX) / this.cell - 0.5);
    const j = Math.round((z - this.originZ) / this.cell - 0.5);
    if (i < 0 || j < 0 || i >= this.cells || j >= this.cells) return 0;
    return this.now[j * this.cells + i] as number;
  }

  /** The foam at a place, 0 to 1. */
  foamAt(x: number, z: number): number {
    const i = Math.round((x - this.originX) / this.cell - 0.5);
    const j = Math.round((z - this.originZ) / this.cell - 0.5);
    if (i < 0 || j < 0 || i >= this.cells || j >= this.cells) return 0;
    return this.foam[j * this.cells + i] as number;
  }

  /** Keep the field round a place, moved by whole cells so what is in it stays where it is in the world. */
  follow(x: number, z: number): void {
    const cell = this.cell;
    const half = this.size / 2;
    const wantX = Math.floor((x - half) / cell) * cell;
    const wantZ = Math.floor((z - half) / cell) * cell;
    if (!this.placed) {
      this.placed = true;
      this.originX = wantX;
      this.originZ = wantZ;
      return;
    }
    const di = Math.round((wantX - this.originX) / cell);
    const dj = Math.round((wantZ - this.originZ) / cell);
    if (di === 0 && dj === 0) return;
    if (!this.calm) {
      shift(this.now, this.scratch, this.cells, di, dj);
      shift(this.before, this.scratch, this.cells, di, dj);
      shift(this.foam, this.scratch, this.cells, di, dj);
    }
    this.originX = wantX;
    this.originZ = wantZ;
  }

  /** Push the water down by `depth` metres over a disc `radius` wide at a place, softly to its edge. */
  push(x: number, z: number, radius: number, depth: number): void {
    this.paint(this.now, x, z, radius, -depth);
  }

  /** Churn foam up at a place, `amount` of it at the middle of a disc `radius` wide. */
  churn(x: number, z: number, radius: number, amount: number): void {
    this.paint(this.foam, x, z, radius, amount);
  }

  /** Run on by `dt` seconds, in steps of a sixtieth, and write the texels. */
  step(dt: number): void {
    if (this.calm) {
      this.owed = 0;
      return;
    }
    this.owed = Math.min(this.owed + dt, STEP * 4);
    let ran = false;
    while (this.owed >= STEP) {
      this.owed -= STEP;
      this.advance();
      ran = true;
    }
    if (ran) this.pack();
  }

  private advance(): void {
    const n = this.cells;
    const { now, before, foam, soak } = this;
    const c2 = ((SPEED * STEP) / this.cell) ** 2;
    const calm = 1 - CALM * STEP;
    const fade = 1 - FADE * STEP;
    /* Verlet: the next height from this one and the last, written over the last. */
    for (let j = 1; j < n - 1; j += 1)
      for (let i = 1; i < n - 1; i += 1) {
        const k = j * n + i;
        const h = now[k] as number;
        const around =
          (now[k - 1] as number) +
          (now[k + 1] as number) +
          (now[k - n] as number) +
          (now[k + n] as number);
        const next = 2 * h - (before[k] as number) + c2 * (around - 4 * h);
        before[k] = next * calm * (1 - (soak[k] as number));
        foam[k] = (foam[k] as number) * fade;
      }
    this.before = now;
    this.now = before;
  }

  /**
   * Into the texels. Every value here is none or more, so half more and cut off is what `Math.round` would answer, and the
   * length of the slope is a square root: `Math.hypot` guards against numbers a slope never is, and took most of a step.
   */
  private pack(): void {
    const n = this.cells;
    const { now, foam, texels } = this;
    let seen = 0;
    const scale = 1 / (2 * this.cell * RIPPLE_STEEPEST);
    for (let j = 0; j < n; j += 1)
      for (let i = 0; i < n; i += 1) {
        const k = j * n + i;
        const sx =
          ((now[i < n - 1 ? k + 1 : k] as number) - (now[i > 0 ? k - 1 : k] as number)) * scale;
        const sz =
          ((now[j < n - 1 ? k + n : k] as number) - (now[j > 0 ? k - n : k] as number)) * scale;
        const t = k * 4;
        const white = foam[k] as number;
        const foamed = ((white > 1 ? 1 : white) * 255 + 0.5) | 0;
        /* How disturbed the water is here, which the water roughens by: the slope, a gentle one already a good deal. */
        const steep = Math.sqrt(sx * sx + sz * sz) * 1.6;
        const stirred = ((steep > 1 ? 1 : steep) * 255 + 0.5) | 0;
        texels[t] = ((sx < -1 ? -1 : sx > 1 ? 1 : sx) * 127.5 + LEVEL) | 0;
        texels[t + 1] = ((sz < -1 ? -1 : sz > 1 ? 1 : sz) * 127.5 + LEVEL) | 0;
        texels[t + 2] = foamed;
        texels[t + 3] = stirred;
        seen |= foamed | stirred;
      }
    if (seen === 0) this.settle();
    fillMips(this.levels, n);
    this.revision += 1;
  }

  /**
   * Too faint for a texel to say the water is stirred, so it is over: level, and not carried on unseen. The slopes say
   * nothing here, as level lies between two of their values and the least of a ring goes from one to the other for ever.
   */
  private settle(): void {
    this.now.fill(0);
    this.before.fill(0);
    this.foam.fill(0);
    for (let t = 0; t < this.texels.length; t += 4) this.texels[t] = this.texels[t + 1] = LEVEL;
    this.calm = true;
  }

  private paint(field: Float32Array, x: number, z: number, radius: number, amount: number): void {
    if (amount === 0) return;
    const cell = this.cell;
    const n = this.cells;
    const ci = (x - this.originX) / cell - 0.5;
    const cj = (z - this.originZ) / cell - 0.5;
    const r = Math.max(radius / cell, 0.75);
    const i0 = Math.max(1, Math.floor(ci - r));
    const i1 = Math.min(n - 2, Math.ceil(ci + r));
    const j0 = Math.max(1, Math.floor(cj - r));
    const j1 = Math.min(n - 2, Math.ceil(cj + r));
    for (let j = j0; j <= j1; j += 1)
      for (let i = i0; i <= i1; i += 1) {
        const d = Math.hypot(i - ci, j - cj) / r;
        if (d >= 1) continue;
        const w = 0.5 + 0.5 * Math.cos(Math.PI * d);
        const k = j * n + i;
        field[k] = (field[k] as number) + amount * w;
        this.calm = false;
      }
  }
}

/** Move a field by whole cells through a scratch of its size, what leaves it gone and what comes in calm. */
function shift(field: Float32Array, copy: Float32Array, n: number, di: number, dj: number): void {
  if (Math.abs(di) >= n || Math.abs(dj) >= n) {
    field.fill(0);
    return;
  }
  copy.set(field);
  field.fill(0);
  const first = Math.max(0, di);
  const wide = n - Math.abs(di);
  const into = Math.max(0, -di);
  for (let j = 0; j < n; j += 1) {
    const from = j + dj;
    if (from < 0 || from >= n) continue;
    const at = from * n + first;
    for (let i = 0; i < wide; i += 1) field[j * n + into + i] = copy[at + i] as number;
  }
}
