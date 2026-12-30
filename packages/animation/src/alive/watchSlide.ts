/**
 * Whether a foot that is on the ground goes along it, or is only on its way to it or from it.
 *
 * **A foot is low before it stands and after**, and at a run it is fast then: two pictures before it is down a runner's toe is a finger's breadth from the ground and does four metres a second. No height tells that from a slide, and no number of pictures does at every pace. What does is what a leg can do and the ground cannot. Something that
 * slides is braked by what lies on it, which is less than its own weight: it gains or loses some ten metres a second every second, and not more. A foot that lands loses a hundred, and one that leaves gains them. So what is low and fast slides where its speed stays what it is, or nearly.
 *
 * **And what slides goes along at one height.** A foot that is let down softly loses no more than something that slides does, and was told as a slide in the last two pictures before it was down: it still comes down in them, by a good part of what it goes ahead.
 *
 * What it gives up is the first picture of a slide that begins at once, and a foot that is jerked to and fro along the ground, which leaps and shakes. What would make it wrong is a foot that a machine takes along, harder than it would slide.
 */
import { sizeOf } from '../ikMath.ts';

/** So low over where it was built to stand, in metres, a foot is on the ground. */
export const LOW = 0.012;
/** A foot that slides gains or loses no more speed than this, in metres a second and second: twice what its weight brakes it by. */
const GRIPS = 20;
/** And comes down or up by no more than this for each metre it goes along. */
const FALLS = 0.2;

export class SlideWatch {
  private x = 0;
  private z = 0;
  private high = 0;
  private goesX = 0;
  private goesZ = 0;
  private isLow = false;
  private seen = 0;

  /** Nothing is known of where it was. */
  forget(): void {
    this.seen = 0;
  }

  /** How fast it slides now, in millimetres a second, from where it is over the ground and how high over where it stands. Nought where it does not. */
  see(x: number, z: number, high: number, dtSec: number): number {
    const goesX = this.seen > 0 ? (x - this.x) / dtSec : 0;
    const goesZ = this.seen > 0 ? (z - this.z) / dtSec : 0;
    const gains = sizeOf(goesX - this.goesX, 0, goesZ - this.goesZ) / dtSec;
    const isLow = high <= LOW;
    const isLevel = Math.abs(high - this.high) <= FALLS * sizeOf(goesX, 0, goesZ) * dtSec;
    const slides = this.seen > 1 && isLow && this.isLow && gains <= GRIPS && isLevel;
    this.x = x;
    this.z = z;
    this.high = high;
    this.goesX = goesX;
    this.goesZ = goesZ;
    this.isLow = isLow;
    this.seen = Math.min(2, this.seen + 1);
    return slides ? sizeOf(goesX, 0, goesZ) * 1000 : 0;
  }
}
