/** Elements, said briefly. The studio has no framework: a panel is a function that fills an element again. */

export type Child = Node | string | number | null | undefined | false | readonly Child[];

type Handlers = { [K in keyof HTMLElementEventMap]?: (event: HTMLElementEventMap[K]) => void };

export interface Props {
  readonly class?: string;
  readonly id?: string;
  readonly title?: string;
  readonly role?: string;
  readonly tabindex?: number;
  readonly hidden?: boolean;
  readonly disabled?: boolean;
  readonly style?: string;
  readonly on?: Handlers;
  readonly data?: Readonly<Record<string, string | number | undefined>>;
  /** Anything else, as attributes. An undefined or false one is left out. */
  readonly attrs?: Readonly<Record<string, string | number | boolean | undefined>>;
}

function add(to: Node, child: Child): void {
  if (child === null || child === undefined || child === false) return;
  if (Array.isArray(child)) for (const one of child as readonly Child[]) add(to, one);
  else to.appendChild(child instanceof Node ? child : document.createTextNode(String(child)));
}

export function h<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  props: Props | null = null,
  ...children: Child[]
): HTMLElementTagNameMap[K] {
  const element = document.createElement(tag);
  if (props !== null) {
    if (props.class !== undefined) element.className = props.class;
    if (props.id !== undefined) element.id = props.id;
    if (props.title !== undefined) element.title = props.title;
    if (props.role !== undefined) element.setAttribute('role', props.role);
    if (props.tabindex !== undefined) element.tabIndex = props.tabindex;
    if (props.hidden === true) element.hidden = true;
    if (props.disabled === true) element.setAttribute('disabled', '');
    if (props.style !== undefined) element.style.cssText = props.style;
    for (const [name, value] of Object.entries(props.data ?? {}))
      if (value !== undefined) element.dataset[name] = String(value);
    for (const [name, value] of Object.entries(props.attrs ?? {}))
      if (value !== undefined && value !== false)
        element.setAttribute(name, value === true ? '' : String(value));
    for (const [name, act] of Object.entries(props.on ?? {}))
      element.addEventListener(name, act as EventListener);
  }
  for (const child of children) add(element, child);
  return element;
}

/** Once what was just drawn has been seen, so that whoever waits is told so before the page is busy. */
export const seen = (): Promise<void> =>
  new Promise((done) => requestAnimationFrame(() => setTimeout(done, 0)));

/** Fill an element again with other children. */
export function fill(element: Element, ...children: Child[]): void {
  const fresh = document.createDocumentFragment();
  for (const child of children) add(fresh, child);
  element.replaceChildren(fresh);
}

let held: Element | null = null;
const waiting = new Set<() => void>();

/** Somebody has hold of this control: a panel that would draw it again waits until they let go. */
export function holdOn(control: Element): void {
  held = control;
}

export function letGo(control: Element): void {
  if (held !== control) return;
  held = null;
  const acts = [...waiting];
  waiting.clear();
  for (const act of acts) act();
}

/** One call for many changes in a frame: a panel that draws itself again does it once, and never under a hand. */
export function soon(act: () => void, root?: Element): () => void {
  let asked = false;
  const ask = (): void => {
    if (asked) return;
    asked = true;
    requestAnimationFrame(() => {
      asked = false;
      if (held !== null && root?.contains(held) === true) waiting.add(ask);
      else act();
    });
  };
  return ask;
}
