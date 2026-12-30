/**
 * A skinned cloth's pose: where skinning puts every particle at the last two poses, where it puts
 * them at a step between, and where the colliders are.
 *
 * **Interpolated across the steps of one frame.** A frame that runs two steps moves its kinematic
 * particles half way at the first and the rest at the second, rather than all at once — a fixed
 * step must not turn a 120 Hz animation into a 60 Hz one with a jump in it. The model matrix is
 * blended the same way for the inertia carry; a blend of two rigid matrices is not quite rigid, by
 * the few thousandths of a degree a character turns between two steps.
 *
 * Before any pose the rest positions stand in, under an identity model, so a cloth that is never
 * posed is the plain solver it was in H1's tests.
 *
 * **The particles' skinned positions can be left to a device.** A GPU solver skins them itself, from
 * `skin`, so `particlesOnCpu` false keeps only what is per joint or per collider — the model
 * matrices, the skin matrices and the colliders' ends — and `position`, `normal` and `latest` then
 * hold the rest pose and are not to be read.
 */
import { netEdge, roundOf } from './clothBetween.ts';
import { placeCollider, placeColliders, skinMatrices, skinParticles } from './clothPose.ts';
import { ASIDE, BOX_RADIUS, NO_RADIUS, PLANE_RADIUS } from './skinnedClothSetup.ts';
import type { ClothCollider, ClothObstacle, SkinnedClothSetup } from './skinnedClothSetup.ts';

const IDENTITY = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];

/** Skinned positions and normals from the last two poses, and the model matrices between. */
export class ClothTargets {
  /** Where skinning puts each particle at the step being taken. */
  readonly position: Float32Array;
  /** Its skinned normal at the latest pose. */
  readonly normal: Float32Array;
  /** The model matrix at the step being taken, and at the one before it. */
  readonly modelNow = new Float32Array(IDENTITY);
  readonly modelBefore = new Float32Array(IDENTITY);
  /** Each collider's two ends, six floats a collider, at the latest pose. */
  readonly colliderEnds: Float32Array;
  /** Each collider's two radii. */
  readonly colliderRadii: Float32Array;
  /** Where each was when the last steps ran, and how hard cloth slides on it. */
  readonly colliderFrom: Float32Array;
  readonly colliderFriction: Float32Array;
  /** How each box is turned, now and when the last steps ran: a quaternion each. */
  readonly colliderTurn: Float32Array;
  readonly colliderTurnFrom: Float32Array;
  /** Whether any of them is more than a ball, a capsule or a plane on which cloth slides freely. */
  readonly isRough: boolean;
  /** Whether a pose has been given at all. */
  posed = false;

  /** `model × global × inverse bind` a joint at the latest pose, or null for a cloth with no rig. */
  readonly skin: Float32Array | null;

  private readonly from: Float32Array;
  private readonly to: Float32Array;
  private readonly modelFrom = new Float32Array(IDENTITY);
  private readonly modelTo = new Float32Array(IDENTITY);
  private readonly scratch = new Float32Array(32);
  private readonly colliders: readonly ClothCollider[];
  /** What is in each place for an obstacle, by its name, or -1. */
  private readonly known: Int32Array;
  private readonly found: Uint8Array;
  private readonly garmentFriction: number;
  /** How far apart the points are where what is between them is kept out as well, or 0. */
  private readonly edge: number;

  constructor(
    private readonly setup: SkinnedClothSetup,
    private readonly particlesOnCpu = true,
  ) {
    const count = setup.positions.length;
    this.from = new Float32Array(setup.positions);
    this.to = new Float32Array(setup.positions);
    this.position = new Float32Array(setup.positions);
    this.normal = new Float32Array(count);
    const bones = (setup.inverseBind?.length ?? 0) / 16;
    this.skin = setup.joints === undefined || bones === 0 ? null : new Float32Array(bones * 16);
    this.colliders = setup.colliders ?? [];
    const places = setup.obstacles ?? 0;
    const all = this.colliders.length + places;
    this.known = new Int32Array(places).fill(-1);
    this.found = new Uint8Array(places);
    this.garmentFriction = setup.parameters.friction ?? 0;
    this.edge = setup.parameters.keepsBetween === true ? netEdge(setup) : 0;
    this.colliderEnds = new Float32Array(all * 6);
    this.colliderRadii = new Float32Array(all * 2).fill(NO_RADIUS);
    this.colliderFrom = new Float32Array(all * 6);
    this.colliderFriction = new Float32Array(all);
    this.colliderTurn = new Float32Array(all * 4);
    this.colliderTurnFrom = new Float32Array(all * 4);
    this.colliders.forEach((collider, k) => {
      this.describe(collider, k);
    });
    this.isRough =
      places > 0 ||
      this.colliderFriction.some((one) => one !== 0) ||
      this.colliders.some(({ box }) => box !== undefined);
    this.skinAt(new Float32Array(Math.max(16, bones * 16)), this.modelTo);
  }

  /** The model matrix the latest pose was given at. */
  get model(): Float32Array {
    return this.modelTo;
  }

  /** Take a new pose: the old one becomes where this frame's steps start from. */
  pose(globals: Float32Array, model: Float32Array): void {
    this.from.set(this.to);
    this.modelFrom.set(this.modelTo);
    this.modelTo.set(model);
    this.skinAt(globals, model);
    if (this.colliders.length > 0) {
      placeColliders(
        this.colliders,
        globals,
        model,
        this.scratch,
        this.colliderEnds,
        this.colliderTurn,
      );
    }
    this.posed = true;
  }

  /**
   * What of the world is near in this frame: `count` of `list`, before the pose they go with. One that was there keeps its place, and with it where
   * it was when cloth last moved, which is what it takes cloth along by. One that is new has not moved.
   */
  setObstacles(list: readonly ClothObstacle[], count: number): void {
    const { known, found } = this;
    if (count > known.length)
      throw new Error(`skinned cloth: ${count} obstacles for ${known.length} places`);
    found.fill(0);
    for (let i = 0; i < count; i++) {
      const at = known.indexOf((list[i] as ClothObstacle).id);
      if (at >= 0) found[at] = 1;
    }
    for (let k = 0; k < known.length; k++)
      if (found[k] === 0) {
        known[k] = -1;
        this.colliderRadii[(this.colliders.length + k) * 2] = NO_RADIUS;
      }
    for (let i = 0; i < count; i++) {
      const one = list[i] as ClothObstacle;
      let place = known.indexOf(one.id);
      const isNew = place < 0;
      if (isNew) place = known.indexOf(-1);
      if (place < 0) continue;
      known[place] = one.id;
      const k = this.colliders.length + place;
      this.describe(one, k);
      placeCollider(
        one,
        k,
        this.modelTo,
        this.modelTo,
        this.scratch,
        this.colliderEnds,
        this.colliderTurn,
      );
      if (!isNew) continue;
      for (let c = k * 6; c < k * 6 + 6; c++) this.colliderFrom[c] = this.colliderEnds[c] as number;
      for (let c = k * 4; c < k * 4 + 4; c++)
        this.colliderTurnFrom[c] = this.colliderTurn[c] as number;
    }
  }

  /** What a collider is, but where. */
  private describe(one: ClothCollider | ClothObstacle, k: number): void {
    const radius = roundOf(one.radius ?? 0, this.edge);
    this.colliderRadii[k * 2] =
      one.plane === true ? PLANE_RADIUS : one.box !== undefined ? BOX_RADIUS : radius;
    this.colliderRadii[k * 2 + 1] =
      one.radius2 === undefined ? radius : roundOf(one.radius2, this.edge);
    this.colliderFriction[k] =
      one.isAside === true ? ASIDE : (one.friction ?? this.garmentFriction);
  }

  /** Forget the pose before the latest: steps start where the latest one is. */
  settle(): void {
    this.from.set(this.to);
    this.position.set(this.to);
    this.modelFrom.set(this.modelTo);
    this.modelNow.set(this.modelTo);
    this.modelBefore.set(this.modelTo);
    this.colliderFrom.set(this.colliderEnds);
    this.colliderTurnFrom.set(this.colliderTurn);
  }

  /**
   * The steps of a frame have run: the next frame's start from this pose, not the one before it, or
   * a frame given no new pose would interpolate back from the old one and jump the cloth.
   */
  consume(): void {
    this.from.set(this.to);
    this.modelFrom.set(this.modelTo);
    this.colliderFrom.set(this.colliderEnds);
    this.colliderTurnFrom.set(this.colliderTurn);
  }

  /** The skinned positions and the model matrix `fraction` of the way from the last pose to this one. */
  at(fraction: number): void {
    const { from, to, position } = this;
    if (this.particlesOnCpu) {
      for (let i = 0; i < to.length; i++) {
        const a = from[i] as number;
        position[i] = a + ((to[i] as number) - a) * fraction;
      }
    }
    this.modelBefore.set(this.modelNow);
    for (let i = 0; i < 16; i++) {
      const a = this.modelFrom[i] as number;
      this.modelNow[i] = a + ((this.modelTo[i] as number) - a) * fraction;
    }
  }

  /** The latest skinned positions, which `reset` puts every particle at. */
  get latest(): Float32Array {
    return this.to;
  }

  private skinAt(globals: Float32Array, model: Float32Array): void {
    const { setup, skin } = this;
    if (skin !== null && setup.inverseBind !== undefined) {
      skinMatrices(globals, setup.inverseBind, model, this.scratch, skin);
    }
    if (!this.particlesOnCpu) return;
    skinParticles(
      setup.positions,
      setup.normals ?? null,
      setup.joints ?? null,
      setup.weights ?? null,
      setup.joints2 ?? null,
      setup.weights2 ?? null,
      skin,
      model,
      this.to,
      this.normal,
    );
  }
}
