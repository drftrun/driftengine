/**
 * The board the nodes lie on: moved about and looked at closer, with wires between the pins and a hand that joins, moves and picks them.
 *
 * **One transform on one element.** Nodes and wires are laid in the board's own measure, and the browser turns them and what is pressed by the same matrix, so nothing here works out twice where a pin is.
 */
import {
  beginFlow,
  isEndPin,
  joinNodes,
  layLoose,
  partNodes,
  pinAt,
  pinsJoin,
  putSteps,
  removeNodes,
  writePin,
} from '@driftengine/game';
import type { FlowNode, FlowOffer, FlowPin, NamesOf, Wire } from '@driftengine/game';
import { fill, h } from '../ui/dom.ts';
import { listOf } from './names.ts';
import { nodeView } from './nodeView.ts';
import { openPicker } from './picker.ts';
import type { Pulled } from './picker.ts';
import type { Sheet } from './sheet.ts';

const SVG = 'http://www.w3.org/2000/svg';
const [LEAST, MOST] = [0.25, 1.75];
/** What a node snaps to as it is moved. */
const GRID = 8;

type At = readonly [number, number];
interface PinRef {
  readonly node: string;
  readonly side: 'in' | 'out';
  readonly pin: number;
}

/** The way a wire goes: out to the right, and in from the left; or down, from the bottom of one to the top of another. */
function curve([x0, y0]: At, [x1, y1]: At, isDown = false): string {
  if (isDown) {
    const far = Math.max(18, Math.min(90, Math.abs(y1 - y0) * 0.5));
    return `M${x0} ${y0}C${x0} ${y0 + far} ${x1} ${y1 - far} ${x1} ${y1}`;
  }
  const out = Math.max(
    36,
    Math.min(160, Math.abs(x1 - x0) * 0.5),
    x1 < x0 ? Math.min(220, (x0 - x1) * 0.35 + 60) : 0,
  );
  return `M${x0} ${y0}C${x0 + out} ${y0} ${x1 - out} ${y1} ${x1} ${y1}`;
}
const nameOf = (wire: Wire): string => `${wire.from}:${wire.fromPin}>${wire.to}:${wire.toPin}`;

export class Board {
  readonly element: HTMLElement;
  private readonly plane = h('div', { class: 'flow-plane' });
  private readonly wires = document.createElementNS(SVG, 'svg');
  private readonly nodes = h('div', { class: 'flow-nodes' });
  private readonly lists = h('div', { hidden: true });
  private readonly pulling = document.createElementNS(SVG, 'path');
  private readonly box = h('div', { class: 'flow-box', hidden: true });
  private readonly views = new Map<string, HTMLElement>();
  private readonly paths = new Map<string, SVGGElement>();
  private readonly prefix = `flow${Math.random().toString(36).slice(2, 8)}`;
  private x = 40;
  private y = 40;
  private zoom = 1;
  private picked = new Set<string>();
  private wire: string | null = null;
  private isFitted = false;

  constructor(private readonly sheet: Sheet) {
    this.wires.classList.add('flow-wires');
    this.pulling.classList.add('flow-pulling');
    this.plane.append(this.wires, this.nodes);
    this.element = h(
      'div',
      {
        class: 'flow-board',
        tabindex: 0,
        role: 'application',
        attrs: { 'aria-label': 'As nodes' },
      },
      this.plane,
      this.box,
      this.lists,
    );
    this.element.addEventListener('wheel', (event) => this.wheel(event), { passive: false });
    this.element.addEventListener('pointerdown', (event) => this.press(event));
    this.element.addEventListener('dblclick', (event) => this.ask(event));
    this.element.addEventListener('contextmenu', (event) => this.menu(event));
    this.element.addEventListener('keydown', (event) => this.key(event));
    let over: string | null = null;
    this.element.addEventListener('pointerover', (event) => {
      const now =
        (event.target as Element).closest<HTMLElement>('.flow-node')?.dataset['id'] ?? null;
      if (now === over) return;
      over = now;
      this.near(now);
    });
    /* The first time it is seen it has a size, and is looked at whole. */
    new ResizeObserver((_, own) => {
      if (this.isFitted || this.element.clientWidth === 0) return;
      this.isFitted = true;
      own.disconnect();
      this.begin();
    }).observe(this.element);
  }

  // ---------------------------------------------------------------- drawing

  draw(): void {
    const { sheet } = this;
    const focus = document.activeElement?.closest<HTMLElement>('.flow-node')?.dataset['id'];
    const every = sheet.drawing.flows.flatMap((flow) => flow.nodes);
    const all = sheet.drawing.flows.flatMap((flow) => flow.wires);
    const joined = new Set(all.map((one) => `${one.to}:${one.toPin}`));
    /* What a script goes through is in nearly every node of it, and a wire to each would be all anybody saw. */
    const quiet = new Map<string, string>();
    for (const wire of all) {
      const giver = sheet.node(wire.from);
      const named = sheet.node(wire.to)?.inputs[wire.toPin]?.named;
      if (named !== undefined) quiet.set(`${wire.to}:${wire.toPin}`, named);
      else if (giver?.look === 'event' && giver.outputs[wire.fromPin]?.type === 'thing')
        quiet.set(`${wire.to}:${wire.toPin}`, giver.gives[wire.fromPin] ?? '');
    }
    const wanted = new Set<NamesOf>();
    this.views.clear();
    this.picked = new Set([...this.picked].filter((id) => sheet.node(id) !== undefined));
    fill(
      this.nodes,
      every.map((node) => {
        const view = nodeView(node, {
          isJoined: (pin) => joined.has(`${node.id}:${pin}`),
          named: (pin) => quiet.get(`${node.id}:${pin}`),
          isLocked: sheet.session.locked,
          list: (of) => (wanted.add(of), `${this.prefix}-${of}`),
          write: (pin, text) =>
            void sheet.act(`Change ${node.title}`, (drawn, options) =>
              writePin(drawn, node.id, pin, text, options),
            ),
        });
        const [x, y] = sheet.spots.get(node.id) ?? [0, 0];
        view.style.translate = `${x}px ${y}px`;
        view.setAttribute('aria-selected', String(this.picked.has(node.id)));
        this.views.set(node.id, view);
        return view;
      }),
    );
    fill(
      this.lists,
      [...wanted].map((of) => listOf(sheet.session, of, `${this.prefix}-${of}`)),
    );
    this.paths.clear();
    this.wires.replaceChildren(
      ...all.map((wire) => {
        const group = document.createElementNS(SVG, 'g');
        const type = sheet.node(wire.from)?.outputs[wire.fromPin]?.type ?? 'any';
        group.dataset['type'] = type;
        group.dataset['wire'] = nameOf(wire);
        group.classList.toggle('is-quiet', quiet.has(`${wire.to}:${wire.toPin}`));
        for (const name of ['flow-touch', 'flow-line']) {
          const path = document.createElementNS(SVG, 'path');
          path.classList.add(name);
          group.append(path);
        }
        this.paths.set(nameOf(wire), group);
        return group;
      }),
      this.pulling,
    );
    this.string();
    this.near(null);
    if (this.wire !== null) this.pickWire(this.paths.has(this.wire) ? this.wire : null);
    if (focus !== undefined) this.views.get(focus)?.focus({ preventScroll: true });
  }

  /** Whether a pin is at the top or the bottom of its node. */
  private isDown(id: string, side: 'in' | 'out', pin: number): boolean {
    const node = this.sheet.node(id);
    return node !== undefined && isEndPin(node, (side === 'in' ? node.inputs : node.outputs)[pin]);
  }
  private at(ref: PinRef, moved?: ReadonlyMap<string, At>): At {
    const node = this.sheet.node(ref.node) as FlowNode;
    const [x, y] = moved?.get(ref.node) ?? this.sheet.spots.get(ref.node) ?? [0, 0];
    const [dx, dy] = pinAt(node, ref.side, ref.pin);
    return [x + dx, y + dy];
  }
  /** The wires from pin to pin, where the nodes are now. */
  private string(moved?: ReadonlyMap<string, At>): void {
    for (const flow of this.sheet.drawing.flows)
      for (const wire of flow.wires) {
        if (moved !== undefined && !moved.has(wire.from) && !moved.has(wire.to)) continue;
        const way = curve(
          this.at({ node: wire.from, side: 'out', pin: wire.fromPin }, moved),
          this.at({ node: wire.to, side: 'in', pin: wire.toPin }, moved),
          this.isDown(wire.from, 'out', wire.fromPin) && this.isDown(wire.to, 'in', wire.toPin),
        );
        for (const path of this.paths.get(nameOf(wire))?.children ?? [])
          path.setAttribute('d', way);
      }
  }

  private look(): void {
    this.plane.style.transform = `translate(${this.x}px, ${this.y}px) scale(${this.zoom})`;
    this.element.style.setProperty('--flow-x', `${this.x}px`);
    this.element.style.setProperty('--flow-y', `${this.y}px`);
    this.element.style.setProperty('--flow-zoom', String(this.zoom));
  }
  /** A place on the screen, on the board. */
  private place(event: { readonly clientX: number; readonly clientY: number }): At {
    const box = this.element.getBoundingClientRect();
    return [
      (event.clientX - box.left - this.x) / this.zoom,
      (event.clientY - box.top - this.y) / this.zoom,
    ];
  }

  private bounds(ids: readonly string[]): readonly [number, number, number, number] | null {
    let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity];
    for (const id of ids) {
      const view = this.views.get(id);
      const [x, y] = this.sheet.spots.get(id) ?? [0, 0];
      if (view === undefined) continue;
      [x0, y0, x1, y1] = [
        Math.min(x0, x),
        Math.min(y0, y),
        Math.max(x1, x + view.offsetWidth),
        Math.max(y1, y + view.offsetHeight),
      ];
    }
    return x0 === Infinity ? null : [x0, y0, x1, y1];
  }

  /** As it is opened: its beginning at the corner and as large as words are read, rather than all of it too small to. */
  private begin(): void {
    const box = this.bounds([...this.views.keys()]);
    const { clientWidth: wide, clientHeight: high } = this.element;
    if (box !== null) {
      const whole = Math.min((wide - 64) / (box[2] - box[0]), (high - 64) / (box[3] - box[1]));
      this.zoom = Math.min(1, Math.max(0.7, whole));
      /* Of what goes down, that is at the right, and what it is worked out from to the left of it. */
      const isDown = this.sheet.drawing.flows[0]?.nodes[0]?.isDown === true && whole < this.zoom;
      this.x = isDown ? wide - 32 - box[2] * this.zoom : 32 - box[0] * this.zoom;
      this.y = 32 - box[1] * this.zoom;
    }
    this.look();
  }
  /** All of what is picked in view, or all there is. */
  fit(): void {
    const box = this.bounds(this.picked.size > 0 ? [...this.picked] : [...this.views.keys()]);
    if (box === null) return;
    const { clientWidth: wide, clientHeight: high } = this.element;
    this.zoom = Math.max(
      LEAST,
      Math.min(1.1, (wide - 64) / (box[2] - box[0]), (high - 64) / (box[3] - box[1])),
    );
    this.x = wide / 2 - ((box[0] + box[2]) / 2) * this.zoom;
    this.y = high / 2 - ((box[1] + box[3]) / 2) * this.zoom;
    this.look();
  }
  zoomBy(by: number, x = this.element.clientWidth / 2, y = this.element.clientHeight / 2): void {
    const zoom = Math.max(LEAST, Math.min(MOST, this.zoom * by));
    this.x = x - ((x - this.x) * zoom) / this.zoom;
    this.y = y - ((y - this.y) * zoom) / this.zoom;
    this.zoom = zoom;
    this.look();
  }

  // ---------------------------------------------------------------- picking

  get selection(): readonly string[] {
    return [...this.picked];
  }
  pick(ids: readonly string[]): void {
    this.picked = new Set(ids);
    for (const [id, view] of this.views)
      view.setAttribute('aria-selected', String(this.picked.has(id)));
    this.near(null);
    if (ids.length > 0) this.pickWire(null);
  }
  /** Shows the quiet wires of what is picked, and of the node a hand rests on. */
  private near(over: string | null): void {
    for (const flow of this.sheet.drawing.flows)
      for (const wire of flow.wires)
        this.paths
          .get(nameOf(wire))
          ?.classList.toggle(
            'is-near',
            wire.from === over ||
              wire.to === over ||
              this.picked.has(wire.from) ||
              this.picked.has(wire.to),
          );
  }
  private pickWire(name: string | null): void {
    this.wire = name;
    for (const [own, path] of this.paths) path.classList.toggle('is-picked', own === name);
  }
  private wireNamed(name: string | null): Wire | undefined {
    return this.sheet.drawing.flows
      .flatMap((flow) => flow.wires)
      .find((one) => nameOf(one) === name);
  }

  // ---------------------------------------------------------------- a hand on it

  /** Follows a pointer until it is let go. `done` is told whether it moved at all. */
  private follow(
    event: PointerEvent,
    moved: (event: PointerEvent) => void,
    done: (event: PointerEvent, isMoved: boolean) => void,
  ): void {
    const from = [event.clientX, event.clientY] as const;
    let isMoved = false;
    this.element.setPointerCapture(event.pointerId);
    const ears = new AbortController();
    const { signal } = ears;
    this.element.addEventListener(
      'pointermove',
      (now) => {
        if (now.pointerId !== event.pointerId || this.fingers.size > 1) return;
        isMoved ||= Math.hypot(now.clientX - from[0], now.clientY - from[1]) > 3;
        if (isMoved) moved(now);
      },
      { signal },
    );
    const end = (now: PointerEvent): void => {
      if (now.pointerId !== event.pointerId) return;
      ears.abort();
      done(now, isMoved);
    };
    this.element.addEventListener('pointerup', end, { signal });
    this.element.addEventListener('pointercancel', end, { signal });
  }

  /** The fingers that are on it, and how far apart two of them are. */
  private readonly fingers = new Map<number, At>();
  /** Two fingers look closer or farther, about the middle between them, and move it along. */
  private pinch(event: PointerEvent): boolean {
    if (event.pointerType !== 'touch') return false;
    this.fingers.set(event.pointerId, [event.clientX, event.clientY]);
    const ears = new AbortController();
    const { signal } = ears;
    const end = (now: PointerEvent): void => {
      if (now.pointerId !== event.pointerId) return;
      this.fingers.delete(now.pointerId);
      ears.abort();
    };
    window.addEventListener('pointerup', end, { signal });
    window.addEventListener('pointercancel', end, { signal });
    window.addEventListener(
      'pointermove',
      (now) => {
        if (now.pointerId !== event.pointerId) return;
        const before = this.fingers.get(now.pointerId) as At;
        const other = [...this.fingers].find(([id]) => id !== now.pointerId)?.[1];
        const at: At = [now.clientX, now.clientY];
        this.fingers.set(now.pointerId, at);
        if (other === undefined) return;
        const far = (a: At): number => Math.hypot(a[0] - other[0], a[1] - other[1]);
        const box = this.element.getBoundingClientRect();
        this.x += (at[0] - before[0]) / 2;
        this.y += (at[1] - before[1]) / 2;
        this.zoomBy(
          far(at) / Math.max(1, far(before)),
          (at[0] + other[0]) / 2 - box.left,
          (at[1] + other[1]) / 2 - box.top,
        );
      },
      { signal },
    );
    return this.fingers.size > 1;
  }

  private press(event: PointerEvent): void {
    if (this.pinch(event)) return;
    const target = event.target as Element;
    if (target.closest('input, select, textarea') !== null) return;
    const pin = target.closest<HTMLElement>('.flow-pin');
    const view = target.closest<HTMLElement>('.flow-node');
    const wire = target.closest<SVGGElement>('g[data-wire]');
    if (event.button !== 0) {
      this.pan(event);
      return;
    }
    if (pin !== null && view !== null) {
      event.preventDefault();
      this.pull(event, {
        node: view.dataset['id'] as string,
        side: pin.dataset['side'] as 'in' | 'out',
        pin: Number(pin.dataset['pin']),
      });
    } else if (view !== null) this.carry(event, view.dataset['id'] as string);
    else if (wire !== null) {
      const name = wire.dataset['wire'] as string;
      this.pick([]);
      this.pickWire(name);
      if (event.altKey) this.cut();
    } else if (event.shiftKey) this.round(event);
    else this.pan(event);
  }

  private pan(event: PointerEvent): void {
    const from = [this.x - event.clientX, this.y - event.clientY] as const;
    this.follow(
      event,
      (now) => {
        this.element.classList.add('is-panned');
        [this.x, this.y] = [from[0] + now.clientX, from[1] + now.clientY];
        this.look();
      },
      (_, isMoved) => {
        this.element.classList.remove('is-panned');
        if (isMoved) this.isPanned = true;
        else if (event.button === 0) {
          this.pick([]);
          this.pickWire(null);
          this.element.focus({ preventScroll: true });
        }
      },
    );
  }
  /** Whether the right button moved the board just now, and wants no menu. */
  private isPanned = false;

  /** A box drawn round nodes picks them. */
  private round(event: PointerEvent): void {
    const from = this.place(event);
    const before = event.shiftKey ? [...this.picked] : [];
    this.follow(
      event,
      (now) => {
        const to = this.place(now);
        const [x, y, w, k] = [
          Math.min(from[0], to[0]),
          Math.min(from[1], to[1]),
          Math.abs(to[0] - from[0]),
          Math.abs(to[1] - from[1]),
        ];
        this.box.hidden = false;
        this.box.style.cssText = `left:${x * this.zoom + this.x}px;top:${y * this.zoom + this.y}px;width:${w * this.zoom}px;height:${k * this.zoom}px`;
        const inside = [...this.views].filter(([id, view]) => {
          const [a, b] = this.sheet.spots.get(id) ?? [0, 0];
          return a < x + w && a + view.offsetWidth > x && b < y + k && b + view.offsetHeight > y;
        });
        this.pick([...before, ...inside.map(([id]) => id)]);
      },
      () => {
        this.box.hidden = true;
      },
    );
  }

  /** Nodes go with the hand, all that are picked if this is one of them. */
  private carry(event: PointerEvent, id: string): void {
    const isAdded = event.shiftKey || event.ctrlKey || event.metaKey;
    const was = this.picked.has(id);
    if (!was) this.pick(isAdded ? [...this.picked, id] : [id]);
    const ids = [...this.picked];
    const from = this.place(event);
    const at = new Map<string, At>();
    this.follow(
      event,
      (now) => {
        if (this.sheet.session.locked) return;
        const to = this.place(now);
        const snap = (value: number): number => Math.round(value / GRID) * GRID;
        for (const one of ids) {
          const [x, y] = this.sheet.spots.get(one) ?? [0, 0];
          const spot = [snap(x + to[0] - from[0]), snap(y + to[1] - from[1])] as const;
          at.set(one, spot);
          (this.views.get(one) as HTMLElement).style.translate = `${spot[0]}px ${spot[1]}px`;
        }
        this.string(at);
      },
      (_, isMoved) => {
        if (isMoved && at.size > 0) this.sheet.move(Object.fromEntries(at), false);
        else if (was && isAdded) this.pick(ids.filter((one) => one !== id));
        else if (!isAdded) this.pick([id]);
      },
    );
  }

  /** A wire drawn out of a pin: to another pin, or to nowhere, where it asks what to put there. */
  private pull(event: PointerEvent, from: PinRef): void {
    if (this.sheet.session.locked) return;
    const node = this.sheet.node(from.node);
    const own = (from.side === 'in' ? node?.inputs : node?.outputs)?.[from.pin];
    if (own === undefined) return;
    /* From a pin that has a wire coming in, the other end of that one is in the hand. */
    const comes =
      from.side === 'in'
        ? this.sheet.drawing.flows
            .flatMap((flow) => flow.wires)
            .find((one) => one.to === from.node && one.toPin === from.pin)
        : undefined;
    const start: PinRef =
      comes === undefined ? from : { node: comes.from, side: 'out', pin: comes.fromPin };
    const pin =
      comes === undefined ? own : (this.sheet.node(comes.from)?.outputs[comes.fromPin] as FlowPin);
    this.element.classList.add('is-pulling');
    this.element.dataset['pulled'] = pin.type;
    for (const [id, view] of this.views)
      for (const one of view.querySelectorAll<HTMLElement>('.flow-pin')) {
        const goes =
          one.dataset['side'] !== start.side &&
          id !== start.node &&
          pinsJoin(pin.type, one.dataset['type'] as FlowPin['type']);
        one.classList.toggle('is-open', goes);
      }
    const drawn = comes === undefined ? undefined : this.paths.get(nameOf(comes));
    const isDown = this.isDown(start.node, start.side, start.pin);
    const show = (now: PointerEvent): void => {
      drawn?.classList.add('is-held');
      const to = this.place(now);
      this.pulling.dataset['type'] = pin.type;
      this.pulling.setAttribute(
        'd',
        start.side === 'out'
          ? curve(this.at(start), to, isDown)
          : curve(to, this.at(start), isDown),
      );
    };
    this.follow(event, show, (now, isMoved) => {
      this.element.classList.remove('is-pulling');
      this.pulling.removeAttribute('d');
      drawn?.classList.remove('is-held');
      for (const one of this.nodes.querySelectorAll('.is-open')) one.classList.remove('is-open');
      if (!isMoved) {
        /* Pressed and not pulled, the way on asks what comes next. */
        if (pin.type === 'flow' && from.side === 'out') this.offer(now, { pin, side: 'out' }, from);
        return;
      }
      const over = document.elementFromPoint(now.clientX, now.clientY);
      const on = this.pinUnder(over, start, pin);
      if (on !== null) {
        const wire: Wire =
          start.side === 'out'
            ? { from: start.node, fromPin: start.pin, to: on.node, toPin: on.pin }
            : { from: on.node, fromPin: on.pin, to: start.node, toPin: start.pin };
        if (comes !== undefined && on.node === comes.to && on.pin === comes.toPin) return;
        void this.sheet.act('Join nodes', (words, options) => joinNodes(words, wire, options));
      } else if (comes !== undefined && over?.closest('.flow-node') === null)
        void this.sheet.act('Cut a wire', (words, options) => partNodes(words, comes, options));
      else if (this.element.contains(over) && over?.closest('.flow-node') === null)
        this.offer(now, { pin, side: start.side }, start);
    });
  }

  /** The pin a wire is let go on, or on a node the first of its pins that it can go to. */
  private pinUnder(over: Element | null, start: PinRef, pin: FlowPin): PinRef | null {
    const view = over?.closest<HTMLElement>('.flow-node');
    const id = view?.dataset['id'];
    if (view === null || view === undefined || id === undefined || id === start.node) return null;
    const side = start.side === 'out' ? 'in' : 'out';
    const row = over?.closest<HTMLElement>('.flow-row')?.querySelector<HTMLElement>('.flow-pin');
    if (row !== null && row !== undefined && row.dataset['side'] === side)
      return { node: id, side, pin: Number(row.dataset['pin']) };
    const node = this.sheet.node(id);
    const first =
      (side === 'in' ? node?.inputs : node?.outputs)?.findIndex((one) =>
        pinsJoin(pin.type, one.type),
      ) ?? -1;
    return first < 0 ? null : { node: id, side, pin: first };
  }

  // ---------------------------------------------------------------- adding and taking away

  /** Opens the list of what can be added at a place, and puts what is chosen there. */
  offer(
    event: { readonly clientX: number; readonly clientY: number },
    pulled: Pulled | null = null,
    from: PinRef | null = null,
  ): void {
    if (this.sheet.session.locked) return;
    const spot = this.place(event);
    const near = from?.node ?? [...this.picked][0] ?? null;
    const at = { x: event.clientX, y: event.clientY };
    /* Once the hand that asked has let go: what opens under a press is closed by the same press. */
    setTimeout(
      () => openPicker(at, this.sheet.offers(near), pulled, (offer) => this.add(offer, spot, from)),
      0,
    );
  }

  private add(offer: FlowOffer, spot: At, from: PinRef | null): void {
    const { sheet } = this;
    const label = `Add ${offer.title}`;
    /* A step pulled out of a step goes after it; anything else is laid down first, and joined to what it was pulled from. */
    const isAfter =
      from !== null &&
      from.side === 'out' &&
      sheet.node(from.node)?.outputs[from.pin]?.type === 'flow';
    const fresh = sheet.act(
      label,
      (drawn, options) => {
        if (offer.kind === 'flow') return beginFlow(drawn, offer.source, options);
        if (isAfter)
          return putSteps(drawn, offer.source, { node: from.node, pin: from.pin }, options);
        if (from !== null && from.side === 'in' && offer.kind === 'value')
          return writePin(drawn, from.node, from.pin, offer.source, options);
        return layLoose(drawn, offer.kind === 'value' ? 'value' : 'steps', offer.source);
      },
      spot,
    );
    const [made] = fresh;
    if (made === undefined || offer.kind === 'flow') return;
    if (from !== null && !isAfter && from.side === 'out') {
      const pin = sheet.node(from.node)?.outputs[from.pin];
      const to =
        pin === undefined
          ? -1
          : made.inputs.findIndex((one) => pinsJoin(pin.type, one.type) && one.type !== 'flow');
      if (to >= 0)
        sheet.act(label, (drawn, options) =>
          joinNodes(drawn, { from: from.node, fromPin: from.pin, to: made.id, toPin: to }, options),
        );
    }
    this.pick(
      fresh
        .filter((one) => sheet.node(one.id) !== undefined)
        .slice(0, 1)
        .map((one) => one.id),
    );
  }

  /** Takes the picked wire off, or the picked nodes away. */
  cut(): void {
    const wire = this.wireNamed(this.wire);
    if (wire !== undefined) {
      void this.sheet.act('Cut a wire', (drawn, options) => partNodes(drawn, wire, options));
      this.pickWire(null);
    } else if (this.picked.size > 0) {
      const ids = [...this.picked];
      this.pick([]);
      void this.sheet.act(
        ids.length === 1
          ? `Delete ${this.sheet.node(ids[0] as string)?.title ?? 'a node'}`
          : `Delete ${ids.length} nodes`,
        (drawn, options) => removeNodes(drawn, ids, options),
      );
    }
  }

  /** The same again, beside it and joined to nothing. */
  again(): void {
    const ids = [...this.picked];
    const fresh: string[] = [];
    for (const id of ids) {
      const node = this.sheet.node(id);
      if (node === undefined || node.look === 'event') continue;
      const [x, y] = this.sheet.spots.get(id) ?? [0, 0];
      const words = this.sheet.wordsOf(node);
      fresh.push(
        ...this.sheet
          .act(
            `Copy ${node.title}`,
            (drawn) => layLoose(drawn, node.isStep ? 'steps' : 'value', words),
            [x + 32, y + (this.views.get(id)?.offsetHeight ?? 60) + 24],
          )
          .slice(0, 1)
          .map((one) => one.id),
      );
    }
    if (fresh.length > 0) this.pick(fresh);
  }

  private ask(event: MouseEvent): void {
    if ((event.target as Element).closest('.flow-node, g[data-wire]') === null) this.offer(event);
  }
  private menu(event: MouseEvent): void {
    event.preventDefault();
    event.stopPropagation();
    if (this.isPanned) {
      this.isPanned = false;
      return;
    }
    const id = (event.target as Element).closest<HTMLElement>('.flow-node')?.dataset['id'];
    if (id === undefined) this.offer(event);
    else {
      if (!this.picked.has(id)) this.pick([id]);
      this.onMenu?.(event, id);
    }
  }
  /** What is offered for a node, which the panel knows. */
  onMenu: ((event: MouseEvent, id: string) => void) | null = null;

  private wheel(event: WheelEvent): void {
    event.preventDefault();
    const box = this.element.getBoundingClientRect();
    /* A wheel that clicks looks closer; two fingers on a pad move, and pinched they look closer as well. */
    const isWheel = event.deltaMode !== 0 || (event.deltaX === 0 && Math.abs(event.deltaY) >= 80);
    if (event.ctrlKey || event.metaKey || isWheel) {
      const by = event.deltaMode === 0 ? event.deltaY : event.deltaY * 33;
      this.zoomBy(
        Math.exp(-Math.max(-120, Math.min(120, by)) * (event.ctrlKey && !isWheel ? 0.01 : 0.0014)),
        event.clientX - box.left,
        event.clientY - box.top,
      );
      return;
    }
    this.x -= event.deltaX;
    this.y -= event.deltaY;
    this.look();
  }

  private key(event: KeyboardEvent): void {
    if ((event.target as Element).closest('input, select, textarea') !== null) return;
    const isCommand = event.ctrlKey || event.metaKey;
    const step = event.shiftKey ? GRID * 5 : GRID;
    const ways: Readonly<Record<string, At>> = {
      ArrowLeft: [-step, 0],
      ArrowRight: [step, 0],
      ArrowUp: [0, -step],
      ArrowDown: [0, step],
    };
    const way = ways[event.key];
    if (event.key === 'Delete' || event.key === 'Backspace') this.cut();
    else if (isCommand && event.key.toLowerCase() === 'd') this.again();
    else if (isCommand && event.key.toLowerCase() === 'a') this.pick([...this.views.keys()]);
    else if (isCommand) return;
    else if (event.key.toLowerCase() === 'f') this.fit();
    else if (event.key.toLowerCase() === 'a' || event.key === 'Insert') {
      const box = this.element.getBoundingClientRect();
      this.offer({ clientX: box.left + box.width / 2 - 140, clientY: box.top + 80 });
    } else if (event.key === 'Escape') {
      this.pick([]);
      this.pickWire(null);
    } else if (event.key === 'Enter' && (event.target as Element).matches('.flow-node'))
      this.pick([(event.target as HTMLElement).dataset['id'] as string]);
    else if (way !== undefined && this.picked.size > 0)
      this.sheet.move(
        Object.fromEntries(
          [...this.picked].map((id) => [
            id,
            [
              (this.sheet.spots.get(id)?.[0] ?? 0) + way[0],
              (this.sheet.spots.get(id)?.[1] ?? 0) + way[1],
            ] as const,
          ]),
        ),
        true,
      );
    else return;
    event.preventDefault();
    event.stopPropagation();
  }

  // ---------------------------------------------------------------- while it runs

  /** Lights what was come to just now, and says what was worked out. `seen` answers for a node by its name. */
  live(
    seen:
      | ((
          id: string,
        ) => { readonly isNow: boolean; readonly value?: number | string | boolean } | undefined)
      | null,
  ): void {
    for (const [id, view] of this.views) {
      const one = seen?.(id);
      view.classList.toggle('is-live', one?.isNow === true);
      const out = view.lastElementChild;
      if (!(out instanceof HTMLOutputElement)) continue;
      out.hidden = one?.value === undefined;
      if (one?.value !== undefined) {
        const { value } = one;
        const text =
          typeof value === 'number'
            ? String(Math.abs(value) >= 1000 ? Math.round(value) : Number(value.toFixed(3)))
            : typeof value === 'boolean'
              ? value
                ? 'yes'
                : 'no'
              : `“${value}”`;
        if (out.value !== text) out.value = text;
      }
    }
    for (const wire of seen === null ? [] : this.sheet.drawing.flows.flatMap((flow) => flow.wires))
      this.paths
        .get(nameOf(wire))
        ?.classList.toggle(
          'is-live',
          seen?.(wire.to)?.isNow === true && seen(wire.from)?.isNow === true,
        );
    if (seen === null) for (const path of this.paths.values()) path.classList.remove('is-live');
  }
}
