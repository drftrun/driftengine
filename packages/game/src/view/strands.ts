/**
 * Hair drawn hair by hair, for the few people who are near enough for it to be seen: who they are, and how it takes over from their cards.
 *
 * **Cards are what everybody has**, and what this gives way to: a browser without WebGPU, a detail under High, somebody at the other side of a room. Whoever
 * comes near has their hair grown over their cards in a third of a second, and the cards go once all of it is there; going away it is the other way about.
 *
 * A mirror, a photograph and a shadow go on having the cards. What would make that wrong is a face that fills a mirror.
 */
import type { Environment, MeshHandle, RendererApi } from '@driftengine/core';
import type { Hair, HairOptions } from '@driftengine/hair';
import { indexOf } from '../people/rig.ts';
import type { Comb } from '../people/figure.ts';
import { hairLight } from '../people/real/light.ts';

/** From how near, and to how far: apart, so that nobody on the line between has theirs come and go. */
const NEAR = 3;
const FAR = 3.7;
/** Of so many at once, the nearest. */
const MOST = 3;
/** How long it takes to grow over the cards, in seconds. */
const GROWS = 0.35;
/** How long what is not seen is kept for somebody who comes back, in seconds. */
const KEPT = 12;
const HEAD = indexOf('head');
const NECK = indexOf('neck');
const [LEFT, RIGHT] = [indexOf('leftUpperArm'), indexOf('rightUpperArm')];

/** Somebody whose hair may be drawn so, as they are in this frame. */
export interface Combed {
  /** Who it is: the same from frame to frame. */
  readonly who: object;
  readonly comb: Comb;
  /** Where they stand, each joint's placement in their own space, and what each does to what was modelled on it. */
  readonly at: Float32Array;
  readonly joints: Float32Array;
  readonly palette: Float32Array;
  readonly tips: number;
  readonly swing: number;
  readonly color: string;
}

interface Head {
  hair: Hair | null;
  handle: number;
  brows: MeshHandle | null;
  readonly comb: Comb;
  /** How much of it is there, from none to all. */
  grown: number;
  isNear: boolean;
  isReady: boolean;
  /** Since when nobody saw it, in seconds. */
  unseen: number;
}

export class Strands {
  private readonly heads = new Map<object, Head>();
  private readonly placed = new Float32Array(16);
  private readonly solids = new Float32Array(21);
  private readonly wind = new Float32Array(3);
  private isDisposed = false;

  constructor(
    private readonly renderer: Pick<
      RendererApi,
      'backend' | 'registerPass' | 'unregisterPass' | 'drawPass' | 'createMesh' | 'disposeMesh'
    >,
    /** Whether this machine is asked for it at all: a detail of High or more. */
    isFine: boolean,
    /** What draws it, fetched when somebody first comes near. Handed in for a test. */
    private readonly load: () => Promise<{
      Hair: new (locks: Comb['locks'], o: HairOptions) => Hair;
    }> = () => import('@driftengine/hair'),
  ) {
    this.can = isFine && renderer.backend === 'webgpu';
  }

  /** Whether there is any of it here. Where there is not, nobody has to be made for it either. */
  readonly can: boolean;

  /** Before the frame begins: whose hair is drawn, where it is now, and in what light. */
  update(
    everybody: readonly Combed[],
    eye: Parameters<Hair['see']>[0],
    env: Environment,
    height: number,
    dt: number,
    blows: readonly [x: number, z: number],
  ): void {
    if (!this.can) return;
    for (const head of this.heads.values()) {
      head.unseen += dt;
      head.isNear = false;
    }
    const near = everybody
      .map((one) => ({ one, far: this.farFrom(one, eye.position) }))
      .filter(({ one, far }) => far < (this.of(one.who) > 0 ? FAR : NEAR))
      .sort((a, b) => a.far - b.far)
      .slice(0, MOST);
    for (const { one } of near) this.headOf(one).isNear = true;
    for (const one of everybody) {
      const head = this.heads.get(one.who);
      if (head === undefined) continue;
      const goes = dt / GROWS;
      head.grown = Math.min(
        1,
        Math.max(0, head.grown + (head.isNear && head.isReady ? goes : -goes)),
      );
      if (!head.isNear && head.grown === 0) continue;
      head.unseen = 0;
      const { hair } = head;
      if (hair === null) continue;
      this.place(one);
      this.wind[0] = blows[0];
      this.wind[2] = blows[1];
      hair.move(this.placed, dt, this.solids, this.wind);
      hair.most = Math.max(0.001, head.grown);
      hair.see(eye, env, height);
    }
    for (const [who, head] of this.heads)
      if (head.unseen > KEPT) {
        this.drop(head);
        this.heads.delete(who);
      }
  }

  /** How much of somebody's hair is drawn hair by hair, from 0 for none of it to 1, where their cards are not. */
  of(who: object): number {
    return this.heads.get(who)?.grown ?? 0;
  }

  /** The brows and the lashes by themselves, for whoever has no cards. */
  browsOf(who: object): MeshHandle | null {
    return this.heads.get(who)?.brows ?? null;
  }

  draw(who: object): void {
    const head = this.heads.get(who);
    if (head !== undefined && head.grown > 0 && head.hair !== null)
      this.renderer.drawPass(head.handle);
  }

  /** Everybody is somewhere else: nobody's hair is whipped across a cut. */
  cut(): void {
    for (const { hair } of this.heads.values()) hair?.reset();
  }

  private headOf(one: Combed): Head {
    const known = this.heads.get(one.who);
    if (known !== undefined && known.comb === one.comb) return known;
    if (known !== undefined) this.drop(known);
    const head: Head = {
      hair: null,
      handle: -1,
      brows: one.comb.brows === null ? null : this.renderer.createMesh(one.comb.brows),
      comb: one.comb,
      grown: 0,
      isNear: true,
      isReady: false,
      unseen: 0,
    };
    this.heads.set(one.who, head);
    void this.load().then(async ({ Hair: Made }) => {
      if (this.isDisposed || this.heads.get(one.who) !== head) return;
      head.hair = new Made(one.comb.locks, {
        look: { color: [...one.comb.color], tips: one.tips, ...hairLight(one.color) },
        motion: { swing: one.swing },
      });
      head.handle = this.renderer.registerPass(head.hair.pass);
      await head.hair.ready;
      head.isReady = true;
    });
    return head;
  }

  private drop(head: Head): void {
    if (head.hair !== null) this.renderer.unregisterPass(head.handle);
    if (head.brows !== null) this.renderer.disposeMesh(head.brows);
    head.hair = null;
    head.brows = null;
    head.isReady = false;
  }

  private farFrom({ at, joints }: Combed, eye: ArrayLike<number>): number {
    const p = point(at, joints, HEAD * 16 + 12);
    return Math.hypot(
      p[0] - (eye[0] as number),
      p[1] - (eye[1] as number),
      p[2] - (eye[2] as number),
    );
  }

  /** Where the head is, as what was modelled on it is placed, and what the hair is kept out of: the skull, the neck and the shoulders. */
  private place({ at, joints, palette, comb }: Combed): void {
    const { placed, solids } = this;
    const o = HEAD * 16;
    for (let column = 0; column < 4; column += 1)
      for (let row = 0; row < 4; row += 1) {
        let sum = 0;
        for (let k = 0; k < 4; k += 1)
          sum += (at[k * 4 + row] as number) * (palette[o + column * 4 + k] as number);
        placed[column * 4 + row] = sum;
      }
    const [x, y, z, reach] = comb.skull;
    const size = Math.hypot(placed[0] as number, placed[1] as number, placed[2] as number);
    for (let c = 0; c < 3; c += 1)
      solids[c] = solids[3 + c] =
        (placed[c] as number) * x +
        (placed[4 + c] as number) * y +
        (placed[8 + c] as number) * z +
        (placed[12 + c] as number);
    solids[6] = reach * size;
    solids.set(point(at, joints, NECK * 16 + 12), 7);
    solids.set(point(at, joints, HEAD * 16 + 12), 10);
    solids[13] = reach * 0.58 * size;
    solids.set(point(at, joints, LEFT * 16 + 12), 14);
    solids.set(point(at, joints, RIGHT * 16 + 12), 17);
    solids[20] = reach * 0.62 * size;
  }

  dispose(): void {
    this.isDisposed = true;
    for (const head of this.heads.values()) this.drop(head);
    this.heads.clear();
  }
}

/** A joint's place in the world. */
function point(at: Float32Array, joints: Float32Array, o: number): [number, number, number] {
  const [x, y, z] = [joints[o] as number, joints[o + 1] as number, joints[o + 2] as number];
  return [0, 1, 2].map(
    (c) =>
      (at[c] as number) * x +
      (at[4 + c] as number) * y +
      (at[8 + c] as number) * z +
      (at[12 + c] as number),
  ) as [number, number, number];
}
