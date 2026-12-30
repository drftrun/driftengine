/**
 * Points, edges and faces chosen by hand and changed: pulled out, inset, bevelled, cut round, closed, joined, moved by the handles.
 *
 * What was done is a list of acts on one mesh, each naming what it was done to by number, and is kept as one step. What it gives up is choosing by drawing round something: a press chooses one, Shift another, and "more" what is
 * beside what is chosen.
 */
import { ACTS, beside, doAct, flatRound } from '@driftengine/cli/model';
import type { Act, Model, Told, Triple } from '@driftengine/cli/model';
import type { MeshHandle, RendererApi } from '@driftengine/core';
import { numberField, row, toggleField } from '../ui/controls.ts';
import { fill, h } from '../ui/dom.ts';
import { icon } from '../ui/icons.ts';
import { tell } from '../ui/popover.ts';
import { HandTool } from './handTool.ts';
import type { HandDone } from './handTool.ts';
import type { ModelStage, Sight } from './stage.ts';

type Kind = 'faces' | 'edges' | 'points';
const KINDS: readonly { readonly id: Kind; readonly label: string }[] = [
  { id: 'faces', label: 'Faces' },
  { id: 'edges', label: 'Edges' },
  { id: 'points', label: 'Points' },
];
const LABELS: Readonly<Record<string, string>> = {
  pull: 'Pull out',
  inset: 'Inset',
  bevel: 'Bevel',
  loop: 'Loop cut',
  finer: 'Subdivide',
  fill: 'Fill hole',
  merge: 'Merge',
  delete: 'Delete',
};
/** What each kind of choice can have done to it. */
const DOES: Readonly<Record<Kind, readonly string[]>> = {
  faces: ['pull', 'inset', 'bevel', 'finer', 'delete'],
  edges: ['bevel', 'loop', 'fill'],
  points: ['merge', 'fill'],
};
/** No more edges than this are drawn, and none that lies in a flat face, which is how a square was made of two triangles. */
const MOST = 60_000;
const TINT = [1, 0.42, 0.04] as const;
const FLAT = Math.cos(Math.PI / 180);

export class Editing extends HandTool {
  readonly element = h('div', { class: 'model-form model-hand' });
  private kind: Kind = 'faces';
  private readonly faces = new Set<number>();
  private readonly points = new Set<number>();
  private readonly edges = new Map<string, readonly [number, number]>();
  private isWhole = true;
  private much: number;
  private steps = 3;
  private soft = 0;
  private readonly acts: Act[] = [];
  /** Where the handles are: kept while they are dragged, though what is chosen goes along. */
  private at: Triple | null = null;
  private isDragging = false;
  private isTried = false;
  private press: {
    readonly sight: Sight;
    readonly isMore: boolean;
    readonly isOne: boolean;
  } | null = null;
  private tinted: MeshHandle | null = null;
  private readonly net = this.pen(MOST, [0.05, 0.07, 0.09], 0.9, 0.8, true);
  private readonly dots = this.pen(MOST, [0.1, 0.75, 0.75], 1.3, 1, true);
  private readonly picked = this.pen(MOST, [1, 0.5, 0.08], 2.4);

  constructor(
    stage: ModelStage,
    model: Model,
    part: number,
    name: string,
    hands: HandDone,
    renderer: RendererApi,
  ) {
    super(stage, model, part, name, hands, renderer);
    this.clay.findSlants();
    this.much = tidy(this.size * 0.12);
    this.show();
    this.mark();
  }

  get middle(): Triple | null {
    return this.at;
  }
  protected told(): Told | null {
    return this.acts.length === 0
      ? null
      : ({ do: 'edit', what: this.name, acts: this.acts } as unknown as Told);
  }

  // ------------------------------------------------------------------ the panel

  private get chosen(): number {
    return this.kind === 'faces'
      ? this.faces.size
      : this.kind === 'edges'
        ? this.edges.size
        : this.points.size;
  }

  private show(): void {
    const { kind, chosen } = this;
    const button = (label: string, title: string, act: () => void, isOff = false): HTMLElement =>
      h(
        'button',
        {
          class: 'button is-small',
          title,
          disabled: isOff,
          attrs: { type: 'button' },
          on: { click: act },
        },
        label,
      );
    const isIn = (act: string): boolean => DOES[kind].includes(act);
    const amount = kind !== 'points';
    fill(
      this.element,
      this.top('Edit mesh'),
      this.choice(
        'What is chosen',
        KINDS.map((one, i) => ({ ...one, title: `${one.label} (${i + 1})` })),
        kind,
        (id) => this.as(id),
      ),
      h(
        'div',
        { class: 'hand-state' },
        h(
          'span',
          { role: 'status' },
          chosen === 0
            ? 'Click to choose, Shift for more'
            : `${chosen.toLocaleString('en')} ${chosen === 1 ? kind.slice(0, -1) : kind} chosen`,
        ),
        h(
          'span',
          { class: 'hand-few' },
          h(
            'button',
            {
              class: 'tool',
              title: 'Choose more: what is beside it as well (+)',
              disabled: chosen === 0,
              attrs: { type: 'button', 'aria-label': 'Choose more' },
              on: { click: () => this.more() },
            },
            icon('add', 15),
          ),
          h(
            'button',
            {
              class: 'tool',
              title: 'Choose all (A)',
              attrs: { type: 'button', 'aria-label': 'Choose all' },
              on: { click: () => this.all() },
            },
            icon('whole', 15),
          ),
          h(
            'button',
            {
              class: 'tool',
              title: 'Choose nothing (Esc)',
              disabled: chosen === 0,
              attrs: { type: 'button', 'aria-label': 'Choose nothing' },
              on: { click: () => this.none() },
            },
            icon('close', 15),
          ),
        ),
      ),
      kind === 'faces'
        ? row(
            {
              label: 'Whole side',
              help: 'One click takes all that lies in one plane. Alt takes one triangle',
            },
            toggleField(this.isWhole, 'Whole side', (value) => (this.isWhole = value)),
          )
        : null,
      amount
        ? row(
            {
              label: 'Amount',
              help: 'How far something is pulled, inset or bevelled. Less than nought pushes in',
            },
            numberField(
              this.much,
              { label: 'Amount', unit: 'm', step: this.size * 0.01 },
              (value) => (this.much = value),
            ),
          )
        : null,
      isIn('bevel')
        ? row(
            { label: 'Bevel steps', help: 'In how many steps a bevel is rounded: one is a slope' },
            numberField(
              this.steps,
              { label: 'Bevel steps', min: 1, max: 24, whole: true },
              (value) => (this.steps = Math.max(1, Math.round(value))),
            ),
          )
        : null,
      row(
        {
          label: 'Soft reach',
          help: 'How far along the surface what is near goes with what is moved',
        },
        numberField(
          this.soft,
          { label: 'Soft reach', unit: 'm', min: 0, step: this.size * 0.01 },
          (value) => (this.soft = Math.max(0, value)),
        ),
      ),
      h(
        'div',
        { class: 'hand-acts' },
        DOES[kind].map((act) =>
          button(LABELS[act]!, ACTS[act as keyof typeof ACTS], () => this.does(act), chosen === 0),
        ),
      ),
      this.foot(this.acts.length, 'change', 'changes'),
    );
  }

  key(event: KeyboardEvent): boolean {
    const key = event.key.toLowerCase();
    if ((event.ctrlKey || event.metaKey) && key === 'z') this.back();
    else if (event.ctrlKey || event.metaKey) return false;
    else if (key === '1' || key === '2' || key === '3') this.as(KINDS[Number(key) - 1]!.id);
    else if (key === 'a') this.all();
    else if (key === '+' || key === '=') this.more();
    else if (key === 'escape' && this.chosen > 0) this.none();
    else if ((key === 'delete' || key === 'backspace') && this.kind === 'faces')
      this.does('delete');
    else return false;
    return true;
  }

  protected back(): void {
    if (this.isDragging || !this.clay.undo()) return;
    this.acts.pop();
    this.none();
  }

  // ------------------------------------------------------------------ choosing

  private as(kind: Kind): void {
    /* What was chosen of one kind is chosen of the other, as far as it is there. */
    const points = this.pointsOf();
    this.kind = kind;
    this.clear();
    if (points.size > 0) this.takePoints(points);
    this.now();
  }
  private clear(): void {
    this.faces.clear();
    this.points.clear();
    this.edges.clear();
  }
  private none(): void {
    this.clear();
    this.now();
  }
  private all(): void {
    const { clay } = this;
    this.clear();
    this.takePoints(
      new Set(
        Array.from({ length: clay.count }, (_, p) => p).filter((p) => clay.around[p]!.length > 0),
      ),
    );
    this.now();
  }
  private more(): void {
    const { clay } = this;
    const points = this.pointsOf();
    for (const p of [...points]) clay.besides(p, points);
    this.clear();
    this.takePoints(points);
    this.now();
  }
  /** Of the kind that is chosen all that has nothing but these points. */
  private takePoints(points: ReadonlySet<number>): void {
    const { clay } = this;
    if (this.kind === 'points') for (const p of points) this.points.add(p);
    else
      for (const p of points)
        for (const t of clay.around[p] ?? []) {
          const own = [clay.point(t, 0), clay.point(t, 1), clay.point(t, 2)] as const;
          if (this.kind === 'faces') {
            if (own.every((one) => points.has(one))) this.faces.add(t);
          } else
            own.forEach(
              (a, k) =>
                void (
                  points.has(a) &&
                  points.has(own[(k + 1) % 3]!) &&
                  this.isDrawn(a, own[(k + 1) % 3]!) &&
                  this.addEdge(a, own[(k + 1) % 3]!)
                ),
            );
        }
  }
  private addEdge(a: number, b: number): void {
    this.edges.set(a < b ? `${a},${b}` : `${b},${a}`, [a, b]);
  }
  private pointsOf(): Set<number> {
    const { clay } = this;
    if (this.kind === 'points') return new Set(this.points);
    if (this.kind === 'edges') return new Set([...this.edges.values()].flat());
    return new Set(
      [...this.faces].flatMap((t) => [clay.point(t, 0), clay.point(t, 1), clay.point(t, 2)]),
    );
  }
  /** Whether an edge is one to somebody who looks at it, and not the slant within a square. */
  private isDrawn(a: number, b: number): boolean {
    const { clay } = this;
    const [one, other, third] = beside(clay, a, b);
    if (one === undefined || other === undefined || third !== undefined) return true;
    const [m, n] = [[...clay.normalOf(one)], [...clay.normalOf(other)]];
    const [l, k] = [Math.hypot(...m), Math.hypot(...n)];
    /* A hard edge is always one, and in a plane every line but those that only make triangles of it. */
    if ((m[0]! * n[0]! + m[1]! * n[1]! + m[2]! * n[2]!) / (l * k || 1) < FLAT) return true;
    return !clay.slants.has(a < b ? `${a},${b}` : `${b},${a}`);
  }

  /** What is chosen now is something else: lines round it, the handles in the middle of it. */
  private now(): void {
    this.mark();
    this.show();
  }
  private mark(): void {
    const { clay } = this;
    const place = (p: number): readonly number[] => [
      clay.at[p * 3]!,
      clay.at[p * 3 + 1]!,
      clay.at[p * 3 + 2]!,
    ];
    const net: number[] = [];
    for (let t = 0; t < clay.triangles && net.length < MOST * 6; t += 1) {
      if (clay.gone.has(t)) continue;
      for (let k = 0; k < 3; k += 1) {
        const [a, b] = [clay.point(t, k), clay.point(t, (k + 1) % 3)];
        /* Once of the two times it comes by, and always where there is only the one. */
        if (a > b && beside(clay, a, b).length > 1) continue;
        if (this.isDrawn(a, b)) net.push(...place(a), ...place(b));
      }
    }
    this.net.set(net);
    const picked: number[] = [];
    if (this.kind === 'faces')
      for (const t of this.faces) {
        const own = [0, 1, 2].map((k) => place(clay.point(t, k)));
        for (let k = 0; k < 3; k += 1) {
          const [a, b] = [clay.point(t, k), clay.point(t, (k + 1) % 3)];
          const isRim = beside(clay, a, b).every((other) => other === t || !this.faces.has(other));
          if (isRim) picked.push(...own[k]!, ...own[(k + 1) % 3]!);
        }
      }
    else if (this.kind === 'edges')
      for (const [a, b] of this.edges.values()) picked.push(...place(a), ...place(b));
    const cross = (p: number, long: number): number[] => {
      const [x, y, z] = place(p) as [number, number, number];
      return [
        x - long,
        y,
        z,
        x + long,
        y,
        z,
        x,
        y - long,
        z,
        x,
        y + long,
        z,
        x,
        y,
        z - long,
        x,
        y,
        z + long,
      ];
    };
    const dots: number[] = [];
    if (this.kind === 'points') {
      for (let p = 0; p < clay.count && dots.length < MOST * 6; p += 1)
        if (clay.around[p]!.length > 0 && !this.points.has(p))
          dots.push(...cross(p, this.size * 0.006));
      for (const p of this.points) picked.push(...cross(p, this.size * 0.016));
    }
    this.tint(this.kind === 'faces' ? this.faces : []);
    this.dots.set(dots);
    this.picked.set(picked);
    if (this.isDragging) return;
    const points = this.pointsOf();
    this.at =
      points.size === 0
        ? null
        : ([0, 1, 2].map(
            (c) => [...points].reduce((sum, p) => sum + clay.at[p * 3 + c]!, 0) / points.size,
          ) as unknown as Triple);
  }

  /** Chosen faces have a colour laid over them. */
  private tint(faces: Iterable<number>): void {
    const { clay, renderer } = this;
    if (renderer === null) return;
    if (this.tinted !== null) renderer.disposeMesh(this.tinted);
    this.tinted = null;
    const positions: number[] = [];
    const normals: number[] = [];
    for (const t of faces) {
      const n = clay.normalOf(t);
      const l = Math.hypot(n[0]!, n[1]!, n[2]!) || 1;
      for (let k = 0; k < 3; k += 1) {
        const p = clay.point(t, k) * 3;
        positions.push(clay.at[p]!, clay.at[p + 1]!, clay.at[p + 2]!);
        normals.push(n[0]! / l, n[1]! / l, n[2]! / l);
      }
    }
    if (positions.length === 0) return;
    const count = positions.length / 3;
    this.tinted = renderer.createMesh(
      {
        positions: Float32Array.from(positions),
        normals: Float32Array.from(normals),
        colors: Float32Array.from({ length: count * 3 }, (_, i) => TINT[i % 3]!),
        emissive: new Float32Array(count),
        indices: Uint32Array.from({ length: count }, (_, i) => i),
      },
      { label: 'chosen by hand' },
    );
  }
  protected override within(renderer: RendererApi, nearer: Float32Array): void {
    if (this.tinted !== null)
      renderer.drawTranslucentMesh(this.tinted, nearer, 0.45, { lit: false, depthWrite: false });
  }
  override dispose(): void {
    super.dispose();
    this.tint([]);
  }

  // ------------------------------------------------------------------ the hand

  down(sight: Sight, event: PointerEvent): boolean {
    if (this.clay.met(sight.from, sight.toward) === null) return false;
    this.press = {
      sight: { from: sight.from.slice(), toward: sight.toward.slice() },
      isMore: event.shiftKey,
      isOne: event.altKey,
    };
    return true;
  }
  move(): void {}
  protected frame(): void {}
  up(): void {
    const { press, clay } = this;
    this.press = null;
    if (press === null) return;
    const met = clay.met(press.sight.from, press.sight.toward);
    if (met === null) return;
    if (this.kind === 'faces') {
      const piece =
        this.isWhole && !press.isOne ? flatRound(clay, met.triangle) : new Set([met.triangle]);
      const isOut = press.isMore && [...piece].every((t) => this.faces.has(t));
      if (!press.isMore) this.clear();
      for (const t of piece)
        if (isOut) this.faces.delete(t);
        else this.faces.add(t);
    } else {
      const own = [0, 1, 2].map((k) => clay.point(met.triangle, k));
      const place = (p: number): Triple => [
        clay.at[p * 3]!,
        clay.at[p * 3 + 1]!,
        clay.at[p * 3 + 2]!,
      ];
      if (this.kind === 'points') {
        const p = own.reduce((best, one) =>
          farFrom(place(one), met.at) < farFrom(place(best), met.at) ? one : best,
        );
        const isOut = press.isMore && this.points.has(p);
        if (!press.isMore) this.clear();
        if (isOut) this.points.delete(p);
        else this.points.add(p);
      } else {
        const sides = own
          .map((a, k) => [a, own[(k + 1) % 3]!] as const)
          .filter(([a, b]) => this.isDrawn(a, b));
        const [side] = sides.sort(
          ([a, b], [c, d]) =>
            offLine(met.at, place(a), place(b)) - offLine(met.at, place(c), place(d)),
        );
        if (side === undefined) return;
        const key = side[0] < side[1] ? `${side[0]},${side[1]}` : `${side[1]},${side[0]}`;
        const isOut = press.isMore && this.edges.has(key);
        if (!press.isMore) this.clear();
        if (isOut) this.edges.delete(key);
        else this.edges.set(key, side);
      }
    }
    this.now();
  }

  /** What is chosen, as an act has it. */
  private naming(): Pick<Act, 'faces' | 'edges' | 'points'> {
    if (this.kind === 'faces') return { faces: [...this.faces] };
    if (this.kind === 'edges') return { edges: [...this.edges.values()].flat() };
    return { points: [...this.points] };
  }

  private does(act: string): void {
    const told: Act = {
      act,
      ...this.naming(),
      ...(act === 'pull' || act === 'inset' || act === 'bevel'
        ? { much: act === 'pull' ? this.much : Math.abs(this.much) }
        : {}),
      ...(act === 'bevel' ? { steps: this.steps } : {}),
      ...(act === 'loop' ? { much: 0.5 } : {}),
    };
    const { clay } = this;
    clay.begin();
    try {
      const left = doAct(clay, told);
      if (!clay.end())
        return tell(
          'There is nothing there for that: an edge between two faces that lie in one plane has nothing to take off',
        );
      this.acts.push(told);
      /* What was pulled is still in hand, to be pulled on. */
      if (act !== 'pull' && act !== 'inset') {
        this.clear();
        if (act === 'merge' || act === 'loop' || act === 'finer') this.takePoints(left);
      }
    } catch (error) {
      if (clay.end()) clay.undo();
      tell(error instanceof Error ? error.message : String(error), 'bad');
    }
    this.now();
  }

  dragged(told: Omit<Told, 'what'> | null, isDone: boolean): void {
    const { clay } = this;
    this.isDragging = true;
    if (this.isTried) clay.undo();
    this.isTried = false;
    if (told !== null) {
      const act = {
        ...actOf(told as unknown as Readonly<Record<string, unknown>>),
        ...this.naming(),
        ...(this.soft > 0 ? { soft: this.soft } : {}),
      } as Act;
      clay.begin();
      doAct(clay, act);
      this.isTried = clay.end();
      if (isDone && this.isTried) this.acts.push(act);
    }
    if (isDone) this.isDragging = this.isTried = false;
    this.mark();
    if (isDone) this.show();
  }
}

/** What the handles tell of a part, as what is done to points. */
function actOf({ do: what, by, times, about }: Readonly<Record<string, unknown>>): Partial<Act> {
  if (what === 'move') return { act: 'move', by: by as Triple };
  if (what === 'turn') return { act: 'turn', by: by as Triple, about: about as Triple };
  return { act: 'size', by: (by ?? [times, times, times]) as Triple, about: about as Triple };
}
const tidy = (x: number): number => Number(x.toPrecision(2));
const farFrom = (a: Triple, b: Triple): number => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
function offLine(q: Triple, a: Triple, b: Triple): number {
  const [e, r] = [
    [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
    [q[0] - a[0], q[1] - a[1], q[2] - a[2]],
  ] as const;
  const t = Math.max(
    0,
    Math.min(
      1,
      (r[0]! * e[0]! + r[1]! * e[1]! + r[2]! * e[2]!) / (e[0]! ** 2 + e[1]! ** 2 + e[2]! ** 2 || 1),
    ),
  );
  return Math.hypot(r[0]! - e[0]! * t, r[1]! - e[1]! * t, r[2]! - e[2]! * t);
}
