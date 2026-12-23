/**
 * Bones over the view: a line for each, a dot at each joint to pick it by, and the joints that can be dragged dragged where
 * they should be. A person's while an animation is made, and the marks of a skeleton being given to a model.
 *
 * Drawn in the page over the canvas, as the marks are: it is the editor's and never the game's, and a dot under the
 * pointer is a button a screen reader and a finger both find.
 */
import type { Triple } from '@driftengine/game';
import { h } from '../ui/dom.ts';

const SVG = 'http://www.w3.org/2000/svg';

/** A skeleton as it is seen now: each joint's name, the one it hangs from (-1 for none), and where it is in the world. */
export interface SeenBones {
  readonly names: readonly string[];
  readonly parents: readonly number[];
  readonly at: (joint: number) => Triple;
}

/** What the bones need of the view. */
export interface BonesView {
  readonly project: (x: number, y: number, z: number) => readonly [number, number] | null;
  /** Where a point under the pointer is, on the plane through `through` that faces the camera. */
  readonly onPlane: (clientX: number, clientY: number, through: Triple) => Triple | null;
}

export interface BonesCalls {
  /** The bones to draw this frame, or none. */
  readonly seen: () => SeenBones | null;
  readonly pick: (bone: string) => void;
  /** A joint dragged to a place in the world; `done` once it is let go. */
  readonly drag: (bone: string, to: Triple, done: boolean) => void;
  /** Whether a joint can be dragged, and not only picked. */
  readonly drags: (bone: string) => boolean;
  /** How many degrees past where it goes a joint is, or nought: it is marked, and says so. */
  readonly past?: (bone: string) => number;
}

/** A point of a body's space carried into the world by a column-major matrix. */
export function inWorld(world: ArrayLike<number>, x: number, y: number, z: number): Triple {
  const m = (i: number): number => world[i] as number;
  return [
    m(0) * x + m(4) * y + m(8) * z + m(12),
    m(1) * x + m(5) * y + m(9) * z + m(13),
    m(2) * x + m(6) * y + m(10) * z + m(14),
  ];
}

/** A point of the world in the space a column-major matrix carries from: turned, moved and sized back. */
export function outOfWorld(world: ArrayLike<number>, [x, y, z]: Triple): Triple {
  const m = (i: number): number => world[i] as number;
  const [px, py, pz] = [x - m(12), y - m(13), z - m(14)];
  return [0, 4, 8].map((c) => {
    const [ax, ay, az] = [m(c), m(c + 1), m(c + 2)];
    return (px * ax + py * ay + pz * az) / (ax * ax + ay * ay + az * az || 1);
  }) as Triple;
}

export class Bones {
  readonly element = h('div', { class: 'bones', hidden: true });
  private readonly lines = document.createElementNS(SVG, 'svg');
  private dots: HTMLButtonElement[] = [];
  /** The names the dots were made for, so that they are made again only when those change. */
  private madeFor: readonly string[] = [];
  /** Which is picked. */
  picked: string | null = null;
  calls: BonesCalls = {
    seen: () => null,
    pick: () => undefined,
    drag: () => undefined,
    drags: () => false,
  };

  constructor(private readonly view: BonesView) {
    this.lines.classList.add('bone-lines');
    this.element.append(this.lines);
  }

  private make(names: readonly string[]): void {
    for (const dot of this.dots) dot.remove();
    this.lines.replaceChildren();
    this.dots = names.map((name, j) => {
      const dot = h('button', {
        class: 'bone-dot',
        title: name,
        attrs: { type: 'button', 'aria-label': `The bone ${name}` },
      });
      this.listen(dot, name, j);
      this.element.append(dot);
      this.lines.append(document.createElementNS(SVG, 'line'));
      return dot;
    });
    this.madeFor = names;
  }

  private listen(dot: HTMLButtonElement, name: string, j: number): void {
    let held = false;
    dot.addEventListener('pointerdown', (event) => {
      event.stopPropagation();
      this.calls.pick(name);
      if (!this.calls.drags(name)) return;
      held = true;
      /* A pointer the page made up has nothing to be held by, and the drag goes on without it. */
      if (event.isTrusted) dot.setPointerCapture(event.pointerId);
    });
    const at = (event: PointerEvent): Triple | null => {
      const seen = this.calls.seen();
      return seen === null || j >= seen.names.length
        ? null
        : this.view.onPlane(event.clientX, event.clientY, seen.at(j));
    };
    dot.addEventListener('pointermove', (event) => {
      if (!held) return;
      const to = at(event);
      if (to !== null) this.calls.drag(name, to, false);
    });
    for (const end of ['pointerup', 'pointercancel'] as const)
      dot.addEventListener(end, (event) => {
        if (!held) return;
        held = false;
        const to = at(event);
        if (to !== null) this.calls.drag(name, to, true);
      });
  }

  /** Put every dot and line where its joint is in this frame. */
  draw(): void {
    const seen = this.calls.seen();
    this.element.hidden = seen === null;
    if (seen === null) return;
    const { names, parents } = seen;
    if (names !== this.madeFor) this.make(names);
    const screen: (readonly [number, number] | null)[] = [];
    for (let j = 0; j < names.length; j += 1) {
      const [x, y, z] = seen.at(j);
      const point = this.view.project(x, y, z);
      screen.push(point);
      const name = names[j] as string;
      const dot = this.dots[j] as HTMLButtonElement;
      dot.hidden = point === null;
      if (point !== null) dot.style.transform = `translate(${point[0]}px, ${point[1]}px)`;
      dot.classList.toggle('is-picked', name === this.picked);
      dot.classList.toggle('drags', this.calls.drags(name));
      const past = Math.round(this.calls.past?.(name) ?? 0);
      if (dot.classList.toggle('is-past', past > 0) || dot.title !== name)
        dot.title = past > 0 ? `${name}: ${past}° farther than it goes` : name;
    }
    for (let j = 0; j < names.length; j += 1) {
      const line = this.lines.children[j] as SVGLineElement;
      const a = screen[j];
      const up = parents[j] as number;
      const b = up < 0 ? null : screen[up];
      if (a === null || a === undefined || b === null || b === undefined) {
        line.setAttribute('visibility', 'hidden');
        continue;
      }
      line.setAttribute('visibility', 'visible');
      line.setAttribute('x1', String(a[0]));
      line.setAttribute('y1', String(a[1]));
      line.setAttribute('x2', String(b[0]));
      line.setAttribute('y2', String(b[1]));
    }
  }
}
