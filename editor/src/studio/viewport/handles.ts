/**
 * The handles that move, turn and size what is selected.
 *
 * The arms, the rings and what is under the pointer are the engine's own gizmo. What a drag means for the files is
 * here: every selected thing goes along, each in the space of what it hangs from, as one step that can be taken back.
 */
import { turnOf } from './carried.ts';
import {
  GIZMO_GROUP_COLORS,
  GIZMO_GROUP_COUNT,
  Gizmo,
  createEnvironment,
  gizmoScaleFor,
} from '@driftengine/core';
import type { Camera, RendererApi, Vec3 } from '@driftengine/core';
import { degreesFrom } from '@driftengine/game';
import type { Change, Edit, EntityData, Thing, Triple } from '@driftengine/game';
import type { Session } from '../session.ts';
import type { EditScene } from './editScene.ts';
import type { LineHandle } from '@driftengine/core';

export type Tool = 'select' | 'move' | 'turn' | 'size';

export interface Snap {
  on: boolean;
  move: number;
  turn: number;
  size: number;
}

const IDENTITY = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
const PIXELS = 92;

type Quat = [number, number, number, number];

const multiply = (a: ArrayLike<number>, b: ArrayLike<number>): Quat => {
  const [ax, ay, az, aw] = [a[0] as number, a[1] as number, a[2] as number, a[3] as number];
  const [bx, by, bz, bw] = [b[0] as number, b[1] as number, b[2] as number, b[3] as number];
  return [
    aw * bx + ax * bw + ay * bz - az * by,
    aw * by - ax * bz + ay * bw + az * bx,
    aw * bz + ax * by - ay * bx + az * bw,
    aw * bw - ax * bx - ay * by - az * bz,
  ];
};
const undone = (q: ArrayLike<number>): Quat => [
  -(q[0] as number),
  -(q[1] as number),
  -(q[2] as number),
  q[3] as number,
];
const tidy = (value: number): number => Math.round(value * 10_000) / 10_000 + 0;

/** How a thing is turned in the world, through everything it hangs from. */
function worldTurn(thing: Thing): Quat {
  let turn: Quat = [0, 0, 0, 1];
  const chain: Thing[] = [];
  for (let one: Thing | undefined = thing; one !== undefined; one = one.parent) {
    chain.unshift(one);
    /* What is in a hand is turned as the hand is, and the hand knows. */
    if (one.carried !== null && one.components.has('held')) {
      turn = turnOf(one.carried.in);
      break;
    }
  }
  for (const one of chain) turn = multiply(turn, one.node.rotation);
  return turn;
}

interface Grabbed {
  readonly id: string;
  readonly position: readonly [number, number, number];
  readonly rotation: Quat;
  readonly scale: readonly [number, number, number];
  readonly world: readonly [number, number, number];
  /** What it hangs from: its turn in the world, and its whole matrix. */
  readonly parentTurn: Quat;
  readonly parent: Float32Array | null;
}

export class Handles {
  tool: Tool = 'move';
  space: 'world' | 'local' = 'world';
  readonly snap: Snap = { on: false, move: 0.5, turn: 15, size: 0.25 };
  readonly gizmo = new Gizmo();
  private readonly batches: LineHandle[] = [];
  private readonly env = createEnvironment({ fogDensity: 0 });
  private grabbed: Grabbed[] = [];
  private readonly from = {
    position: new Float32Array(3),
    rotation: new Float32Array(4),
    scale: new Float32Array(3),
  };
  private round = 0;

  constructor(
    private readonly session: Session,
    private readonly renderer: RendererApi,
  ) {
    for (let group = 0; group < GIZMO_GROUP_COUNT; group += 1)
      this.batches.push(
        renderer.createLines(this.gizmo.segments(group).capacity, `handle ${group}`),
      );
  }

  get dragging(): boolean {
    return this.gizmo.dragging;
  }

  /** The things a drag moves: the selected ones that hang from no other selected one, and are not locked. */
  private roots(scene: EditScene): Thing[] {
    const { entities, selection } = this.session;
    const inside = (one: EntityData | undefined): boolean => {
      for (let up = one?.parent; up !== undefined; up = entities[up]?.parent)
        if (selection.includes(up)) return true;
      return false;
    };
    return selection.flatMap((id) => {
      const thing = scene.play.find(id);
      return thing === undefined || entities[id]?.locked === true || inside(entities[id])
        ? []
        : [thing];
    });
  }

  /** Put the handles on what is selected. Answers whether there is anything to hold. */
  place(scene: EditScene, camera: Camera): boolean {
    const [main] = this.roots(scene);
    if (main === undefined || this.tool === 'select') return false;
    const { gizmo } = this;
    gizmo.mode = this.tool === 'move' ? 'translate' : this.tool === 'turn' ? 'rotate' : 'scale';
    gizmo.space = this.tool === 'size' ? 'local' : this.space;
    if (!gizmo.dragging) {
      gizmo.position.set(main.drawn.subarray(12, 15));
      gizmo.rotation.set(worldTurn(main));
      gizmo.scale.set([1, 1, 1]);
    }
    gizmo.size = gizmoScaleFor(camera, gizmo.position, this.renderer.cssHeight, PIXELS);
    return true;
  }

  hover(origin: ArrayLike<number>, direction: ArrayLike<number>): boolean {
    return this.gizmo.hover(origin, direction) !== 0;
  }

  begin(scene: EditScene, origin: ArrayLike<number>, direction: ArrayLike<number>): boolean {
    if (!this.gizmo.beginDrag(origin, direction)) return false;
    this.round += 1;
    this.from.position.set(this.gizmo.position);
    this.from.rotation.set(this.gizmo.rotation);
    this.from.scale.set(this.gizmo.scale);
    this.grabbed = this.roots(scene).map((thing) => ({
      id: thing.id,
      position: [...thing.node.position] as [number, number, number],
      rotation: [...thing.node.rotation] as Quat,
      scale: [...thing.node.scale] as [number, number, number],
      world: [...thing.drawn.subarray(12, 15)] as [number, number, number],
      parentTurn:
        thing.carried !== null && thing.components.has('held')
          ? turnOf(thing.carried.in)
          : thing.parent === undefined
            ? [0, 0, 0, 1]
            : worldTurn(thing.parent),
      parent: (thing.carried?.in ?? thing.node.parent?.worldMatrix)?.slice() ?? null,
    }));
    return true;
  }

  drag(origin: ArrayLike<number>, direction: ArrayLike<number>, snapping: boolean): void {
    if (!this.gizmo.updateDrag(origin, direction)) return;
    const edits = this.grabbed.flatMap((one) => this.edited(one, snapping));
    if (edits.length === 0) return;
    const name =
      this.grabbed.length === 1
        ? (this.session.entities[this.grabbed[0]?.id ?? '']?.name ?? 'it')
        : `${this.grabbed.length} things`;
    const word = this.tool === 'move' ? 'Move' : this.tool === 'turn' ? 'Turn' : 'Size';
    const change: Change = { label: `${word} ${name}`, edits, merge: `handles ${this.round}` };
    this.session.change(change);
  }

  private edited(one: Grabbed, snapping: boolean): Edit[] {
    const { gizmo, from, snap } = this;
    const key = [...this.session.place, 'entities', one.id];
    if (this.tool === 'move') {
      const moved = [0, 1, 2].map(
        (i) => (gizmo.position[i] as number) - (from.position[i] as number),
      );
      const wanted = one.world.map((at, i) => {
        const next = at + (moved[i] as number);
        return snapping && Math.abs(moved[i] as number) > 1e-4
          ? Math.round(next / snap.move) * snap.move
          : next;
      }) as [number, number, number];
      return [{ set: [...key, 'position'], to: this.local(one, wanted).map(tidy) as Triple }];
    }
    if (this.tool === 'turn') {
      let turn = multiply(gizmo.rotation, undone(from.rotation));
      if (snapping) {
        const half = Math.acos(Math.max(-1, Math.min(1, Math.abs(turn[3]))));
        const sign = turn[3] < 0 ? -1 : 1;
        const angle = Math.round((half * 2 * 180) / Math.PI / snap.turn) * snap.turn;
        const s = Math.sin(half) || 1;
        const to = (angle * Math.PI) / 360;
        turn = [
          ((turn[0] * sign) / s) * Math.sin(to),
          ((turn[1] * sign) / s) * Math.sin(to),
          ((turn[2] * sign) / s) * Math.sin(to),
          Math.cos(to),
        ];
      }
      /* The turn is the world's, and the file holds one inside whatever the thing hangs from. */
      const next = multiply(
        multiply(multiply(undone(one.parentTurn), turn), one.parentTurn),
        one.rotation,
      );
      return [
        {
          set: [...key, 'rotation'],
          to: degreesFrom(next).map((value) => Math.round(value * 100) / 100 + 0) as Triple,
        },
      ];
    }
    const next = one.scale.map((size, i) => {
      const by = (gizmo.scale[i] as number) / (from.scale[i] as number);
      const wanted = size * by;
      return tidy(
        Math.max(
          0.001,
          snapping ? Math.max(snap.size, Math.round(wanted / snap.size) * snap.size) : wanted,
        ),
      );
    }) as Triple;
    return [{ set: [...key, 'scale'], to: next }];
  }

  /** A place in the world as a place inside what a thing hangs from. */
  private local(one: Grabbed, world: readonly [number, number, number]): [number, number, number] {
    const m = one.parent;
    if (m === null) return [...world];
    const d = [
      world[0] - (m[12] as number),
      world[1] - (m[13] as number),
      world[2] - (m[14] as number),
    ] as const;
    return [0, 4, 8].map((c) => {
      const [x, y, z] = [m[c] as number, m[c + 1] as number, m[c + 2] as number];
      return (d[0] * x + d[1] * y + d[2] * z) / Math.max(1e-12, x * x + y * y + z * z);
    }) as [number, number, number];
  }

  end(): void {
    this.gizmo.endDrag();
    this.grabbed = [];
    this.session.doc.seal();
  }

  draw(camera: Camera, exposure: number): void {
    const brightness = Math.max(0.4, exposure);
    this.gizmo.build();
    for (let group = 0; group < GIZMO_GROUP_COUNT; group += 1) {
      const segments = this.gizmo.segments(group);
      if (segments.count === 0) continue;
      this.renderer.drawLines(
        this.batches[group] as LineHandle,
        segments,
        IDENTITY,
        camera,
        this.env,
        (GIZMO_GROUP_COLORS[group] as Vec3).map((one) => one / brightness) as Vec3,
        0.001,
        1,
        0.35,
        0.0026,
      );
    }
  }
}
