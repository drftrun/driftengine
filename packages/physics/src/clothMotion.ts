/**
 * Where a garment's body is in each substep of a step: its skin, which way that faces, and every limb.
 *
 * **Over the whole of the step, and not all of it in the first substep.** What pushes cloth out of its way does it in a substep, and how far divided by how long is
 * how fast the cloth leaves. A limb that was 5 cm on at once had pushed it 5 cm in an eighth of a step at eight substeps, and it left eight times as fast as the
 * limb had come: the finer a garment was solved the harder it was thrown about, and its folds were turned inside out by it. It is the same
 * for what holds the cloth, for how far it may be from its skin and for its back stop.
 *
 * It starts from where the body was as the last step ended, carried as the cloth is (`clothCarry.ts`), or a character that runs would leave behind the skin its
 * cloth was carried with. With one substep it is where the step ends, as it always was.
 *
 * **What it gives up**: a straight way between two poses, so a limb that turns by a right angle in a sixtieth of a second is nearer to its joint half way.
 */
import { carryPlace, carryTurn, carryWay } from './clothCarry.ts';
import type { ClothCarry } from './clothCarry.ts';
import type { ClothTargets } from './clothTargets.ts';
import { PLANE_RADIUS } from './skinnedClothSetup.ts';

export class ClothMotion {
  /** Where skinning has each particle in this substep, and which way it faces there. */
  readonly skin: Float32Array;
  readonly normal: Float32Array;
  /** Where each collider is in it and how each box is turned, and the same as the step began. */
  readonly ends: Float32Array;
  readonly turn: Float32Array;
  readonly endsFrom: Float32Array;
  readonly turnFrom: Float32Array;

  private readonly skinFrom: Float32Array;
  private readonly normalFrom: Float32Array;
  /** As the last step ended. */
  private readonly skinLast: Float32Array;
  private readonly normalLast: Float32Array;
  /** As this one ends, where that is not the latest pose. */
  private readonly endsTo: Float32Array;
  private readonly turnTo: Float32Array;

  constructor(private readonly targets: ClothTargets) {
    const { position, normal, colliderEnds, colliderTurn } = targets;
    this.skin = new Float32Array(position);
    this.normal = new Float32Array(normal);
    this.ends = new Float32Array(colliderEnds);
    this.turn = new Float32Array(colliderTurn);
    this.endsFrom = new Float32Array(colliderEnds);
    this.turnFrom = new Float32Array(colliderTurn);
    this.skinFrom = new Float32Array(position);
    this.normalFrom = new Float32Array(normal);
    this.skinLast = new Float32Array(position);
    this.normalLast = new Float32Array(normal);
    this.endsTo = new Float32Array(colliderEnds);
    this.turnTo = new Float32Array(colliderTurn);
  }

  /** The cloth is at its latest pose, and has come from nowhere. */
  rest(): void {
    this.skinLast.set(this.targets.latest);
    this.normalLast.set(this.targets.normal);
  }

  /** A step begins that ends `fraction` of the way from the last pose to the latest, of which it is `share`: nothing where no pose came. */
  begin(fraction: number, share: number, carry: ClothCarry): void {
    const { targets, skinFrom, normalFrom, endsFrom, turnFrom, endsTo, turnTo } = this;
    const { colliderFrom, colliderEnds, colliderTurnFrom, colliderTurn, colliderRadii } = targets;
    skinFrom.set(this.skinLast);
    normalFrom.set(this.normalLast);
    this.skinLast.set(targets.position);
    this.normalLast.set(targets.normal);
    if (share > 0) {
      const began = Math.max(0, fraction - share);
      mix(endsFrom, colliderFrom, colliderEnds, began);
      mix(endsTo, colliderFrom, colliderEnds, fraction);
      mixTurns(turnFrom, colliderTurnFrom, colliderTurn, began);
      mixTurns(turnTo, colliderTurnFrom, colliderTurn, fraction);
    } else {
      endsFrom.set(colliderEnds);
      endsTo.set(colliderEnds);
      turnFrom.set(colliderTurn);
      turnTo.set(colliderTurn);
    }
    if (!carry.isCarried) return;
    for (let at = 0; at < skinFrom.length; at += 3) {
      carryPlace(skinFrom, at, carry);
      carryWay(normalFrom, at, carry);
    }
    for (let k = 0; k * 6 < endsFrom.length; k++) {
      const radius = colliderRadii[k * 2] as number;
      carryPlace(endsFrom, k * 6, carry);
      /* A ball and a limb have a second end, a plane faces some way, and a box is as wide as it was. */
      if (radius >= 0) carryPlace(endsFrom, k * 6 + 3, carry);
      else if (radius === PLANE_RADIUS) carryWay(endsFrom, k * 6 + 3, carry);
      else carryTurn(turnFrom, k * 4, carry);
    }
  }

  /** `along` of the way through the step, from above nothing to 1. */
  at(along: number): void {
    const { normal, normalFrom, normalLast } = this;
    mix(this.skin, this.skinFrom, this.skinLast, along);
    mix(this.ends, this.endsFrom, this.endsTo, along);
    mixTurns(this.turn, this.turnFrom, this.turnTo, along);
    mix(normal, normalFrom, normalLast, along);
    if (along === 1) return;
    for (let at = 0; at < normal.length; at += 3) {
      const x = normal[at] as number;
      const y = normal[at + 1] as number;
      const z = normal[at + 2] as number;
      const long = Math.sqrt(x * x + y * y + z * z);
      if (long < 1e-6) continue;
      normal[at] = x / long;
      normal[at + 1] = y / long;
      normal[at + 2] = z / long;
    }
  }
}

/** From `a` to `b`, and exactly `b` at the end of it. */
function mix(out: Float32Array, a: Float32Array, b: Float32Array, along: number): void {
  if (along === 1) {
    out.set(b);
    return;
  }
  for (let i = 0; i < out.length; i++) {
    const from = a[i] as number;
    out[i] = from + ((b[i] as number) - from) * along;
  }
}

/** The same of quaternions, the short way round. What is no box has none, and keeps none. */
function mixTurns(out: Float32Array, a: Float32Array, b: Float32Array, along: number): void {
  if (along === 1) {
    out.set(b);
    return;
  }
  for (let at = 0; at < out.length; at += 4) {
    let same = 0;
    for (let k = at; k < at + 4; k++) same += (a[k] as number) * (b[k] as number);
    const way = same < 0 ? -along : along;
    let long = 0;
    for (let k = at; k < at + 4; k++) {
      const x = (a[k] as number) * (1 - along) + (b[k] as number) * way;
      out[k] = x;
      long += x * x;
    }
    if (long < 1e-12) continue;
    long = Math.sqrt(long);
    for (let k = at; k < at + 4; k++) out[k] = (out[k] as number) / long;
  }
}
