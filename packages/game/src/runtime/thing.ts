/** One entity while the game runs: where it is, what it is made of now, and who it belongs to. */
import { SceneNode } from '@driftengine/core';
import { componentKind } from '../project/componentTable.ts';
import { filled } from '../project/fields.ts';
import type { ComponentData, EntityData, FieldValue } from '../project/types.ts';
import { quaternionFrom } from './math.ts';

/** The things of one copy of a prefab, by the ids they have in it, and the copy that one stands in. */
export interface Scope {
  readonly things: Map<string, Thing>;
  readonly up: Scope | null;
}

/** A thing in a run: where it is, what it carries, and whether it is still there. */
export class Thing {
  readonly node = new SceneNode();
  readonly tags: Set<string>;
  /** Every component with its defaults filled in: a copy, so a rule may change it and the file never hears. */
  readonly components = new Map<string, ComponentData>();
  /** What the behaviours keep about it, by component. Never saved and never shown. */
  readonly memory = new Map<string, unknown>();
  /** Where it was placed, which is what "again", "from where it was placed" and respawning mean. */
  readonly home = new Float32Array(3);
  readonly homeTurn = new Float32Array(4);
  /** Its world matrix at the start of the step, so a picture between two steps can be drawn between them. */
  readonly before = new Float32Array(16);
  private beforeRevision = -1;
  /**
   * Where it is drawn, where that is not where it stands: the hand it is in, or the way it comes into the picture. The place
   * it hangs in and its own. Only whoever draws the run writes it, and no rule, body or script reads it, so a run with
   * nothing drawn goes the same.
   */
  carried: {
    readonly in: Float32Array;
    readonly at: Float32Array;
    /** The same for a mesh built in the world's own metres. */
    world?: Float32Array;
  } | null = null;
  /** Whose it is: the number of a seat, or -1 for what is nobody's. */
  seat = -1;
  hidden: boolean;
  gone = false;
  /** Its body in the physics, or -1. `Solids` keeps it right as bodies come and go. */
  body = -1;
  /** Which of its places the body was last put at. */
  bodyRevision = -1;
  /** Goes up when something the picture is built from changes. */
  look = 0;

  constructor(
    readonly id: string,
    /** The order it was made in, which is the order everything is worked through. */
    readonly serial: number,
    readonly source: Readonly<EntityData>,
    /** The things made together with it, where it came out of a prefab. */
    readonly scope: Scope | null,
    /** Its id in the file it was made from, which every copy of it has. */
    readonly key: string = id,
  ) {
    this.tags = new Set(source.tags);
    this.hidden = source.hidden === true;
    for (const [type, data] of Object.entries(source.components ?? {})) {
      const kind = componentKind(type);
      this.components.set(type, kind === undefined ? { ...data } : filled(kind, data));
    }
    const [x, y, z] = source.position ?? [0, 0, 0];
    this.node.setPosition(x, y, z);
    quaternionFrom(source.rotation ?? [0, 0, 0], this.node.rotation);
    const [sx, sy, sz] = source.scale ?? [1, 1, 1];
    this.node.setScale(sx, sy, sz);
    this.node.markMoved();
  }

  get name(): string {
    return this.source.name;
  }

  /** In the world, and not hidden by itself or by what it hangs from. */
  get shown(): boolean {
    if (this.gone) return false;
    let one: Thing | undefined = this as Thing;
    while (one !== undefined) {
      if (one.hidden) return false;
      one = one.parent;
    }
    return true;
  }

  parent: Thing | undefined = undefined;
  readonly children: Thing[] = [];

  /** Where the picture has it: its own place, or the hand it is in. */
  get drawn(): Float32Array {
    return this.carried?.at ?? (this.node.worldMatrix as Float32Array);
  }

  get x(): number {
    return this.node.worldMatrix[12] as number;
  }
  get y(): number {
    return this.node.worldMatrix[13] as number;
  }
  get z(): number {
    return this.node.worldMatrix[14] as number;
  }

  /** A component's data, which the caller knows it has. */
  data(type: string): ComponentData {
    const found = this.components.get(type);
    if (found === undefined) throw new Error(`${this.name} has no ${type}`);
    return found;
  }

  number(type: string, field: string): number {
    const value = this.components.get(type)?.[field];
    return typeof value === 'number' ? value : 0;
  }

  text(type: string, field: string): string {
    const value = this.components.get(type)?.[field];
    return typeof value === 'string' ? value : '';
  }

  on(type: string, field: string): boolean {
    return this.components.get(type)?.[field] === true;
  }

  triple(type: string, field: string): readonly [number, number, number] {
    const value = this.components.get(type)?.[field] as FieldValue;
    return Array.isArray(value) && typeof value[0] === 'number'
      ? (value as unknown as [number, number, number])
      : [0, 0, 0];
  }

  remember<T>(type: string, make: () => T): T {
    const known = this.memory.get(type);
    if (known !== undefined) return known as T;
    const made = make();
    this.memory.set(type, made);
    return made;
  }

  /** Keep where it is now as where it was. Called at the head of each step. */
  settle(): void {
    if (this.beforeRevision === this.node.worldRevision) return;
    this.beforeRevision = this.node.worldRevision;
    this.before.set(this.node.worldMatrix);
  }

  /** It did not travel here: draw it here and nowhere in between. */
  jump(): void {
    this.node.updateWorld();
    this.beforeRevision = this.node.worldRevision;
    this.before.set(this.node.worldMatrix);
  }
}
