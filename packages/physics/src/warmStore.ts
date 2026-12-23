/**
 * What each contact bore in the last tick, kept by the pair of bodies it was between, for the next one to begin from.
 *
 * A flat table filled once a tick and read once a contact. It was a map from a number to an array, which made an array for every touching
 * pair in every tick and threw away the last tick's: a quarter of a megabyte a second for sixty boxes, for the collector.
 *
 * **A pair can have several manifolds**, one for each plane of a mesh it touches or each part of a compound, and they are one list in the order
 * they were added: `load` finds a contact in it by its feature id, never by how near it is, since a tolerance would depend on the order.
 *
 * **An id is a whole number of thirty-two bits and is kept as one.** It was a float beside the impulses, which holds twenty-four, and a point cut
 * from an edge is named past that: it began every tick from nothing, or from what its neighbour bore, and a tower of ten boxes fell in seconds.
 */
import type { Manifold } from './manifold.ts';
import type { ContactConstraints } from './solver.ts';

/** Numbers a contact: what it bore along the normal and the two ways across. */
const EACH = 3;

export class WarmStore {
  private manifolds = 0;
  private contacts = 0;
  /** The first manifold of a pair by its hash, one more than its number, and the next of the same pair. */
  private table = new Int32Array(256);
  private bodyA = new Int32Array(128);
  private bodyB = new Int32Array(128);
  private next = new Int32Array(128);
  private last = new Int32Array(128);
  private start = new Int32Array(128);
  private count = new Int32Array(128);
  private feature = new Int32Array(512);
  private bore = new Float32Array(512 * EACH);

  clear(): void {
    this.manifolds = 0;
    this.contacts = 0;
    this.table.fill(0);
  }

  /** Everything a tick ended with, in place of whatever was here. */
  keep(c: ContactConstraints): void {
    this.reserve(c.count, c.points);
    this.clear();
    const { bodyA, bodyB, next, last, start, count, feature, bore } = this;
    for (let k = 0; k < c.count; k += 1) {
      const a = c.bodyA[k] as number;
      const b = c.bodyB[k] as number;
      const from = c.pointStart[k] as number;
      const n = c.pointCount[k] as number;
      bodyA[k] = a;
      bodyB[k] = b;
      next[k] = -1;
      last[k] = k;
      start[k] = this.contacts;
      count[k] = n;
      for (let i = 0; i < n; i += 1) {
        const at = this.contacts * EACH;
        feature[this.contacts] = c.featureId[from + i] as number;
        bore[at] = c.normalImpulse[from + i] as number;
        bore[at + 1] = c.tangent1Impulse[from + i] as number;
        bore[at + 2] = c.tangent2Impulse[from + i] as number;
        this.contacts += 1;
      }
      this.manifolds += 1;
      const slot = this.slotOf(a, b);
      const first = (this.table[slot] as number) - 1;
      if (first < 0) this.table[slot] = k + 1;
      else {
        next[last[first] as number] = k;
        last[first] = k;
      }
    }
  }

  /** What each contact of a manifold bore, by its feature, and nothing for one that was not there. */
  load(
    a: number,
    b: number,
    m: Manifold,
    normal: Float32Array,
    tangent1: Float32Array,
    tangent2: Float32Array,
  ): void {
    const { next, start, count, feature, bore } = this;
    const first = (this.table[this.slotOf(a, b)] as number) - 1;
    for (let i = 0; i < m.count; i += 1) {
      normal[i] = 0;
      tangent1[i] = 0;
      tangent2[i] = 0;
      const id = m.featureIds[i] as number;
      let isFound = false;
      for (let k = first; k >= 0 && !isFound; k = next[k] as number) {
        const from = start[k] as number;
        const to = from + (count[k] as number);
        for (let one = from; one < to; one += 1) {
          if (feature[one] !== id) continue;
          normal[i] = bore[one * EACH] as number;
          tangent1[i] = bore[one * EACH + 1] as number;
          tangent2[i] = bore[one * EACH + 2] as number;
          isFound = true;
          break;
        }
      }
    }
  }

  /** Where a pair is in the table, or the empty place where it would be. */
  private slotOf(a: number, b: number): number {
    const mask = this.table.length - 1;
    let slot = (Math.imul(a, 0x9e3779b1) ^ Math.imul(b, 0x85ebca77)) >>> 8;
    for (slot &= mask; ; slot = (slot + 1) & mask) {
      const k = (this.table[slot] as number) - 1;
      if (k < 0 || (this.bodyA[k] === a && this.bodyB[k] === b)) return slot;
    }
  }

  private reserve(manifolds: number, contacts: number): void {
    if (contacts > this.feature.length) {
      this.feature = new Int32Array(contacts * 2);
      this.bore = new Float32Array(contacts * EACH * 2);
    }
    if (manifolds <= this.next.length) return;
    const size = manifolds * 2;
    this.bodyA = new Int32Array(size);
    this.bodyB = new Int32Array(size);
    this.next = new Int32Array(size);
    this.last = new Int32Array(size);
    this.start = new Int32Array(size);
    this.count = new Int32Array(size);
    /* At most half full, so that no search is long. */
    let slots = this.table.length;
    while (slots < size * 2) slots *= 2;
    this.table = new Int32Array(slots);
  }
}
