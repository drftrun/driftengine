/**
 * The points of whatever goes through points, to be taken hold of in the view: a road, a patrol, the way of a platform.
 *
 * A point is dragged over the ground at the height it has, and up and down with Shift. Between two there is a smaller one
 * that becomes a point when it is pulled, so a line is drawn by pulling it into shape. A right click takes one away.
 */
import type { Play, Triple } from '@driftengine/game';
import type { Session } from '../session.ts';
import { h } from '../ui/dom.ts';

interface Line {
  readonly id: string;
  readonly type: string;
  readonly points: readonly Triple[];
  readonly loop: boolean;
  readonly toWorld: (p: Triple) => Triple;
  readonly toLocal: (p: Triple) => Triple;
}

export interface PointCalls {
  readonly play: () => Play;
  /** Where in the view a place in the world is, or null behind it. */
  readonly project: (x: number, y: number, z: number) => readonly [number, number] | null;
  /** Where the pointer meets a level plane so high, or null where it looks over it. */
  readonly level: (event: PointerEvent, y: number) => readonly [number, number] | null;
  /** Metres for each pixel up at a place. */
  readonly scale: (at: Triple) => number;
}

const COMMIT = 90;
const round = (one: number): number => Math.round(one * 100) / 100;

export class PointMarks {
  readonly element = h('div', { class: 'points-over' });
  private line: Line | null = null;
  private key = '';

  constructor(
    private readonly session: Session,
    private readonly calls: PointCalls,
  ) {}

  private find(): Line | null {
    const { selection, entities } = this.session;
    const [id] = selection;
    if (selection.length !== 1 || id === undefined) return null;
    const one = entities[id];
    const thing = this.calls.play().find(id);
    if (one === undefined || thing === undefined || one.locked === true) return null;
    for (const [type, kinds] of [
      ['road', null],
      ['motion', 'path'],
      ['mind', 'patrol'],
    ] as const) {
      if (one.components?.[type] === undefined) continue;
      if (kinds !== null && thing.text(type, 'kind') !== kinds) continue;
      const points = thing.components.get(type)?.['points'] as readonly Triple[];
      const [x, y, z] = [thing.home[0], thing.home[1], thing.home[2]] as [number, number, number];
      /* A road turns with its entity, and a path is said from where its thing stands. */
      const turn = type === 'road' ? ((one.rotation?.[1] ?? 0) * Math.PI) / 180 : 0;
      const [s, c] = [Math.sin(turn), Math.cos(turn)];
      return {
        id,
        type,
        points,
        loop: type === 'road' && thing.on('road', 'loop'),
        toWorld: ([a, b, d]) => [x + a * c + d * s, y + b, z + d * c - a * s],
        toLocal: ([a, b, d]) => [(a - x) * c - (d - z) * s, b - y, (a - x) * s + (d - z) * c],
      };
    }
    return null;
  }

  /** Bring the marks up to what is selected. Called when the selection or the project changed. */
  sync(): void {
    this.line = this.find();
    const { line } = this;
    const key = line === null ? '' : `${line.id}|${line.type}|${line.points.length}|${line.loop}`;
    if (key === this.key) return;
    this.key = key;
    this.element.replaceChildren();
    if (line === null) return;
    const spans = line.loop ? line.points.length : line.points.length - 1;
    for (let i = 0; i < spans; i += 1) this.element.append(this.mark(i, true));
    for (let i = 0; i < line.points.length; i += 1) this.element.append(this.mark(i, false));
  }

  private mark(i: number, between: boolean): HTMLElement {
    const element = h('button', {
      class: between ? 'way-point is-between' : 'way-point',
      tabindex: -1,
      title: between
        ? 'Pull to add a point here'
        : 'Drag it over the ground, or with Shift up and down. Right click takes it away.',
      data: { point: i, between: between ? 'yes' : undefined },
    });
    element.addEventListener('pointerdown', (event) => {
      if (event.button === 0) this.drag(element, i, between, event);
      event.stopPropagation();
    });
    element.addEventListener('contextmenu', (event) => {
      event.preventDefault();
      event.stopPropagation();
      const { line } = this;
      if (between || line === null || line.points.length <= 2) return;
      this.write(
        line,
        line.points.filter((_, k) => k !== i),
        'Take a point away',
      );
    });
    return element;
  }

  private write(line: Line, points: readonly Triple[], label: string, merge?: string): void {
    this.session.change({
      label,
      merge,
      edits: [
        {
          set: ['scenes', 'prefabs'].includes(this.session.place[0])
            ? [...this.session.place, 'entities', line.id, 'components', line.type, 'points']
            : [],
          to: points.map((one) => one.map(round)),
        },
      ],
    });
  }

  private middle(line: Line, i: number): Triple {
    const [a, b] = [line.points[i] as Triple, line.points[(i + 1) % line.points.length] as Triple];
    return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
  }

  private drag(element: HTMLElement, i: number, between: boolean, down: PointerEvent): void {
    const { line } = this;
    if (line === null) return;
    element.setPointerCapture(down.pointerId);
    element.classList.add('is-held');
    const at = between ? i + 1 : i;
    const points = line.points.map((one) => [...one] as Triple);
    if (between) points.splice(at, 0, this.middle(line, i));
    let place = line.toWorld(points[at] as Triple);
    const merge = `points/${line.id}/${line.type}/${at}/${performance.now()}`;
    let last = 0;
    let moved = false;
    const write = (): void => {
      points[at] = line.toLocal(place);
      this.write(line, points, between ? 'Add a point' : 'Move a point', merge);
      last = performance.now();
    };
    const move = (event: PointerEvent): void => {
      if (event.shiftKey)
        place = [place[0], place[1] - event.movementY * this.calls.scale(place), place[2]];
      else {
        const over = this.calls.level(event, place[1]);
        if (over === null) return;
        place = [over[0], place[1], over[1]];
      }
      moved = true;
      const seen = this.calls.project(...place);
      if (seen !== null)
        element.style.transform = `translate(${seen[0].toFixed(1)}px, ${seen[1].toFixed(1)}px) translate(-50%, -50%)`;
      /* The road is laid again and the ground levelled under it as it is pulled, a few times a second. */
      if (performance.now() - last > COMMIT) write();
    };
    const up = (): void => {
      element.removeEventListener('pointermove', move);
      element.classList.remove('is-held');
      if (moved) write();
    };
    element.addEventListener('pointermove', move);
    element.addEventListener('pointerup', up, { once: true });
    element.addEventListener('pointercancel', up, { once: true });
  }

  /** Put every mark where its point is seen. Once a frame. */
  place(shown: boolean): void {
    this.element.hidden = !shown || this.line === null;
    const { line } = this;
    if (!shown || line === null) return;
    for (const element of this.element.children as unknown as Iterable<HTMLElement>) {
      if (element.classList.contains('is-held')) continue;
      const i = Number(element.dataset['point']);
      const local =
        element.dataset['between'] === undefined ? line.points[i] : this.middle(line, i);
      if (local === undefined) continue;
      const seen = this.calls.project(...line.toWorld(local));
      element.hidden = seen === null;
      if (seen !== null)
        element.style.transform = `translate(${seen[0].toFixed(1)}px, ${seen[1].toFixed(1)}px) translate(-50%, -50%)`;
    }
  }
}
