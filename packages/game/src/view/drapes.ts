/**
 * Coats and skirts that hang and swing, for whoever is near enough for it to be seen: who they are, what moves each, and what it is drawn by.
 *
 * **Bent with the legs is what everybody has**, and what this gives way to: at a low detail, across a square, or in a crowd. A few are cloth at
 * once, the nearest, and each begins where it was bent to. A mirror and a shadow have the same cloth, since it is one for the frame.
 *
 * What hangs meets whoever wears it, the floor, and whatever else is there: a wall, a crate, somebody's leg. What it gives up is other
 * cloth: two coats go through each other.
 */
import { createSkinnedCloth } from '@driftengine/core';
import type {
  ClothBindingHandle,
  MeshHandle,
  RendererApi,
  ShadowCasterCloth,
  SkinnedClothSolver,
} from '@driftengine/core';
import { ClothObstacles, clothFloor } from '@driftengine/physics';
import type { SheetBinding } from '@driftengine/physics';
import type { Drape } from '../people/drape.ts';
import { Homing, standing } from './homing.ts';

/** From how near, and to how far: apart, so that nobody on the line between has theirs come and go. */
const NEAR = 14;
const FAR = 17;
/** Of so many at once, the nearest: on the device, and where the page's own thread does it. */
const MOST = 5;
const MOST_HERE = 2;
/** How long one that is not seen is kept for somebody who comes back, in seconds. */
const KEPT = 8;

/** So many things round somebody at once, the nearest of them. */
const ROUND = 10;

/** What of somebody is drawn, each by a mesh of its own. */
export type Part = 'whole' | 'rest' | 'piece' | 'shade';

/** Somebody whose clothes may hang so, as they are in this frame. */
export interface Hung {
  /** Who it is: the same from frame to frame. */
  readonly who: object;
  readonly drape: Drape;
  readonly meshes: Readonly<Partial<Record<Part, MeshHandle | null>>>;
  /** Where they stand, and each joint's placement in their own space. */
  readonly at: Float32Array;
  readonly joints: Float32Array;
  /** How high the floor under them is. */
  readonly floor: number;
  /** Find what is round them, for what they wear to be kept out of. */
  readonly round: (found: ClothObstacles) => void;
}

interface Garment {
  readonly drape: Drape;
  readonly solver: SkinnedClothSolver;
  readonly floor: Float32Array;
  readonly round: ClothObstacles;
  readonly homing: Homing;
  isNear: boolean;
  unseen: number;
}

type Bound = Partial<Record<Part, ClothBindingHandle>>;

export class Drapes {
  private readonly garments = new Map<object, Garment>();
  private readonly bound = new Map<Drape, Bound>();

  constructor(
    private readonly renderer: RendererApi,
    /** What moves one. Handed in for a test. */
    private readonly make: typeof createSkinnedCloth = createSkinnedCloth,
  ) {}

  /** Before the frame begins: whose clothes hang, where they are now, and what blows. */
  update(
    everybody: readonly Hung[],
    eye: ArrayLike<number>,
    dt: number,
    blows: readonly [x: number, z: number],
  ): void {
    for (const one of this.garments.values()) {
      one.unseen += dt;
      one.isNear = false;
    }
    const most = this.renderer.backend === 'webgpu' ? MOST : MOST_HERE;
    const near = everybody
      .map((one) => ({ one, far: farFrom(one, eye) }))
      .filter(({ one, far }) => far < (this.garments.has(one.who) ? FAR : NEAR))
      .sort((a, b) => a.far - b.far)
      .slice(0, most);
    for (const { one } of near) {
      const garment = this.garmentOf(one);
      garment.isNear = true;
      garment.unseen = 0;
      garment.floor[13] = one.floor;
      garment.solver.setMaxDistanceScale(garment.homing.update(standing(one.joints, one.at), dt));
      one.round(garment.round);
      garment.solver.setObstacles(garment.round.list, garment.round.count);
      garment.solver.setWind(blows[0], 0, blows[1]);
      garment.solver.step(one.joints, one.at, dt);
    }
    for (const [who, one] of this.garments)
      if (one.unseen > KEPT) {
        one.solver.dispose();
        this.garments.delete(who);
      }
  }

  /** What a part of somebody is drawn by this frame, or null where it bends with their legs. */
  over(who: object, part: Part): ShadowCasterCloth | null {
    const garment = this.garments.get(who);
    if (garment === undefined || !garment.isNear) return null;
    const binding = this.bound.get(garment.drape)?.[part];
    return binding === undefined ? null : { binding, particles: garment.solver.particles };
  }

  /** What was laid out for a body that is given back. */
  forget(drape: Drape): void {
    for (const binding of Object.values(this.bound.get(drape) ?? {}))
      this.renderer.disposeClothBinding(binding);
    this.bound.delete(drape);
    for (const [who, one] of this.garments)
      if (one.drape === drape) {
        one.solver.dispose();
        this.garments.delete(who);
      }
  }

  dispose(): void {
    for (const drape of [...this.bound.keys()]) this.forget(drape);
  }

  /** Somebody's garment, made when they first come near, or again where they changed what they wear. */
  private garmentOf({ who, drape, meshes, floor }: Hung): Garment {
    const known = this.garments.get(who);
    if (known?.drape === drape) {
      this.bind(drape, meshes);
      return known;
    }
    known?.solver.dispose();
    this.bind(drape, meshes);
    /* Everybody stands on a floor of their own, so the last collider is theirs and the rest are whoever's look it is. */
    const own = clothFloor(floor);
    const setup = {
      ...drape.setup,
      obstacles: ROUND,
      colliders: [...(drape.setup.colliders ?? []).slice(0, -1), own],
    };
    const garment: Garment = {
      drape,
      solver: this.make(this.renderer, setup),
      floor: own.frame as Float32Array,
      round: new ClothObstacles(ROUND),
      homing: new Homing(),
      isNear: true,
      unseen: 0,
    };
    this.garments.set(who, garment);
    return garment;
  }

  /** Each mesh of a look by what it goes with, once there is that mesh: a body is cut into pieces only when somebody is dressed. */
  private bind(drape: Drape, meshes: Hung['meshes']): void {
    const known: Bound = this.bound.get(drape) ?? {};
    this.bound.set(drape, known);
    for (const part of ['whole', 'rest', 'piece', 'shade'] as const) {
      const mesh = meshes[part] ?? null;
      const data: SheetBinding | null = drape[part];
      if (mesh === null || data === null || known[part] !== undefined) continue;
      known[part] = this.renderer.createClothBinding(mesh, data);
      if (part !== 'shade') this.renderer.prepareMesh(mesh, null, { cloth: true });
    }
  }
}

function farFrom({ at }: Hung, eye: ArrayLike<number>): number {
  return Math.hypot(
    (at[12] as number) - (eye[0] as number),
    (at[13] as number) - (eye[1] as number),
    (at[14] as number) - (eye[2] as number),
  );
}
