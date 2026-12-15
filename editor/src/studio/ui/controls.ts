/**
 * The controls every panel is made of, one for each kind of field.
 *
 * Each tells what was set and never where: the caller knows which field of which thing it is, and whether the change
 * is one of many while a pointer is still down (`live`) or the last of them.
 */
import type { Field, FieldValue, Triple } from '@driftengine/game';
import { giveMenu } from './context.ts';
import { fill, h, holdOn, letGo } from './dom.ts';
import { icon } from './icons.ts';
import { openAt, openMenu, under } from './popover.ts';
import type { MenuEntry } from './popover.ts';

export type Setter = (value: FieldValue, live: boolean) => void;

const trimmed = (value: number): string => String(Math.round(value * 10_000) / 10_000);

export interface NumberOptions {
  readonly min?: number;
  readonly max?: number;
  readonly step?: number;
  readonly unit?: string;
  readonly label: string;
  /** A letter before the number, coloured: the axis it belongs to. */
  readonly axis?: 'x' | 'y' | 'z';
  readonly whole?: boolean;
}

/** A number that is typed, nudged with the arrow keys, or dragged sideways by its edge. */
export function numberField(
  value: number,
  options: NumberOptions,
  set: (value: number, live: boolean) => void,
): HTMLElement {
  const step = options.step ?? (options.whole === true ? 1 : 0.1);
  const held = (next: number): number => {
    const whole = options.whole === true ? Math.round(next) : next;
    return Math.max(
      options.min ?? Number.NEGATIVE_INFINITY,
      Math.min(options.max ?? Number.POSITIVE_INFINITY, whole),
    );
  };
  let now = value;
  const input = h('input', {
    class: 'number-input',
    attrs: {
      type: 'text',
      inputmode: 'decimal',
      value: trimmed(value),
      'aria-label': options.label,
      spellcheck: 'false',
    },
    on: {
      focus: () => input.select(),
      change: () => {
        /* A sum typed in a field is worked out: 3*1.5 is 4.5. Digits and signs only, so it is arithmetic and no more. */
        const typed = input.value.replace(',', '.').trim();
        const read = /^[\d\s.+*/()-]+$/.test(typed) ? calculate(typed) : Number.NaN;
        if (Number.isFinite(read)) now = held(read);
        input.value = trimmed(now);
        if (Number.isFinite(read)) set(now, false);
      },
      keydown: (event) => {
        if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') {
          if (event.key === 'Escape') input.blur();
          return;
        }
        event.preventDefault();
        now = held(
          now +
            (event.key === 'ArrowUp' ? 1 : -1) *
              step *
              (event.shiftKey ? 10 : event.altKey ? 0.1 : 1),
        );
        input.value = trimmed(now);
        set(now, false);
      },
    },
  });
  const grip = h(
    'span',
    {
      class: `grip${options.axis === undefined ? '' : ` is-${options.axis}`}`,
      attrs: { 'aria-hidden': 'true' },
      title: 'Drag to change',
    },
    options.axis?.toUpperCase() ?? icon('wide', 12),
  );
  grip.addEventListener('pointerdown', (event) => {
    event.preventDefault();
    grip.setPointerCapture(event.pointerId);
    holdOn(grip);
    const from = now;
    const start = event.clientX;
    const range =
      options.max !== undefined && options.min !== undefined ? options.max - options.min : null;
    const rate = range !== null && range <= 10 ? Math.max(step, range / 200) : step;
    let moved = false;
    const move = (next: PointerEvent): void => {
      const by = next.clientX - start;
      if (Math.abs(by) < 2 && !moved) return;
      moved = true;
      now = held(
        Math.round((from + by * rate * (next.shiftKey ? 5 : next.altKey ? 0.1 : 1)) / (rate / 10)) *
          (rate / 10),
      );
      input.value = trimmed(now);
      set(now, true);
    };
    const end = (): void => {
      grip.removeEventListener('pointermove', move);
      letGo(grip);
      if (moved) set(now, false);
      else input.focus();
    };
    grip.addEventListener('pointermove', move);
    grip.addEventListener('pointerup', end, { once: true });
    grip.addEventListener('pointercancel', end, { once: true });
  });
  return h(
    'div',
    { class: 'number' },
    grip,
    input,
    options.unit === undefined ? null : h('span', { class: 'unit' }, options.unit),
  );
}

/** The four signs and brackets, read by hand: nothing typed in a field is ever run. */
export function calculate(text: string): number {
  let at = 0;
  const skip = (): void => {
    while (text[at] === ' ') at += 1;
  };
  const unit = (): number => {
    skip();
    if (text[at] === '-') return ((at += 1), -unit());
    if (text[at] === '+') return ((at += 1), unit());
    if (text[at] === '(') {
      at += 1;
      const inner = sum();
      skip();
      if (text[at] !== ')') return Number.NaN;
      at += 1;
      return inner;
    }
    const digits = /^\d*\.?\d+|^\d+\.?/.exec(text.slice(at))?.[0];
    if (digits === undefined) return Number.NaN;
    at += digits.length;
    return Number(digits);
  };
  const product = (): number => {
    let value = unit();
    for (skip(); text[at] === '*' || text[at] === '/'; skip()) {
      const times = text[at] === '*';
      at += 1;
      const by = unit();
      value = times ? value * by : value / by;
    }
    return value;
  };
  const sum = (): number => {
    let value = product();
    for (skip(); text[at] === '+' || text[at] === '-'; skip()) {
      const plus = text[at] === '+';
      at += 1;
      const by = product();
      value = plus ? value + by : value - by;
    }
    return value;
  };
  const value = sum();
  skip();
  return at === text.length ? value : Number.NaN;
}

export function sliderField(
  value: number,
  options: NumberOptions,
  set: (value: number, live: boolean) => void,
): HTMLElement {
  const [min, max] = [options.min ?? 0, options.max ?? 1];
  const number = h('div', { class: 'slider-number' });
  const draw = (now: number): void =>
    fill(
      number,
      numberField(
        now,
        { ...options, label: options.label },
        (next, live) => ((range.value = String(next)), paint(next), set(next, live)),
      ),
    );
  const paint = (now: number): void =>
    range.style.setProperty('--part', `${((now - min) / (max - min)) * 100}%`);
  const range = h('input', {
    class: 'range',
    attrs: {
      type: 'range',
      min,
      max,
      step: options.step ?? (max - min) / 100,
      value,
      'aria-label': options.label,
    },
  });
  range.addEventListener('input', () => {
    holdOn(range);
    paint(Number(range.value));
    draw(Number(range.value));
    set(Number(range.value), true);
  });
  range.addEventListener('change', () => (letGo(range), set(Number(range.value), false)));
  paint(value);
  draw(value);
  return h('div', { class: 'slider' }, range, number);
}

export function vectorField(
  value: readonly number[],
  options: NumberOptions,
  set: (value: Triple, live: boolean) => void,
): HTMLElement {
  const now: Triple = [value[0] ?? 0, value[1] ?? 0, value[2] ?? 0];
  return h(
    'div',
    { class: 'vector' },
    (['x', 'y', 'z'] as const).map((axis, i) =>
      numberField(
        now[i] as number,
        { ...options, unit: undefined, axis, label: `${options.label} ${axis}` },
        (next, live) => {
          now[i] = next;
          set([...now], live);
        },
      ),
    ),
  );
}

export function toggleField(
  value: boolean,
  label: string,
  set: (value: boolean) => void,
): HTMLElement {
  const box = h('input', {
    attrs: { type: 'checkbox', role: 'switch', checked: value, 'aria-label': label },
  });
  box.addEventListener('change', () => set(box.checked));
  return h('span', { class: 'switch' }, box, h('i', null));
}

export function textField(
  value: string,
  label: string,
  set: (value: string, live: boolean) => void,
  long = false,
  placeholder = '',
): HTMLElement {
  const input = long
    ? h('textarea', { class: 'field', attrs: { rows: 2, 'aria-label': label, placeholder } })
    : h('input', {
        class: 'field',
        attrs: { type: 'text', 'aria-label': label, placeholder, spellcheck: 'false' },
      });
  input.value = value;
  input.addEventListener('input', () => (holdOn(input), set(input.value, true)));
  input.addEventListener('blur', () => letGo(input));
  input.addEventListener('change', () => set(input.value, false));
  return input;
}

export function choiceField(
  value: string,
  options: readonly { readonly value: string; readonly label: string }[],
  label: string,
  set: (value: string) => void,
): HTMLElement {
  const select = h(
    'select',
    { class: 'field', attrs: { 'aria-label': label } },
    options.map((one) =>
      h('option', { attrs: { value: one.value, selected: one.value === value } }, one.label),
    ),
  );
  if (!options.some((one) => one.value === value))
    select.prepend(
      h(
        'option',
        { attrs: { value, selected: true } },
        value === '' ? 'None' : `${value} (not there)`,
      ),
    );
  select.addEventListener('change', () => set(select.value));
  return h('span', { class: 'select' }, select, icon('down', 14));
}

const SWATCHES = [
  '#ffffff',
  '#b8bcc4',
  '#5b616e',
  '#1c1f27',
  '#e5484d',
  '#f76b15',
  '#f5a524',
  '#ffe16a',
  '#7c9a63',
  '#30a46c',
  '#12a594',
  '#3e9bdd',
  '#3e63dd',
  '#8e4ec6',
  '#d6409f',
  '#a1745a',
];

export function colorField(
  value: string,
  label: string,
  set: (value: string, live: boolean) => void,
): HTMLElement {
  const code = h('input', {
    class: 'field color-code',
    attrs: {
      type: 'text',
      value,
      'aria-label': `${label} as a code`,
      spellcheck: 'false',
      maxlength: 7,
    },
  });
  const picker = h('input', {
    class: 'color-well',
    attrs: { type: 'color', value, 'aria-label': label },
  });
  const choose = h(
    'button',
    { class: 'tool', title: 'Colours to pick from', on: { click: () => open() } },
    icon('palette', 14),
  );
  const show = (next: string): void => {
    picker.value = next;
    code.value = next;
  };
  picker.addEventListener('input', () => {
    code.value = picker.value;
    holdOn(picker);
    set(picker.value, true);
  });
  picker.addEventListener('change', () => (letGo(picker), set(picker.value, false)));
  picker.addEventListener('blur', () => letGo(picker));
  code.addEventListener('change', () => {
    const typed = code.value
      .trim()
      .toLowerCase()
      .replace(/^#?([0-9a-f]{3}|[0-9a-f]{6})$/, '#$1');
    const whole = /^#[0-9a-f]{3}$/.test(typed)
      ? `#${[...typed.slice(1)].map((c) => c + c).join('')}`
      : typed;
    if (/^#[0-9a-f]{6}$/.test(whole)) {
      show(whole);
      set(whole, false);
    } else code.value = picker.value;
  });
  const open = (): void => {
    const pop = openAt(
      under(choose),
      'swatches',
      SWATCHES.map((one) =>
        h('button', {
          class: 'swatch',
          title: one,
          style: `--swatch:${one}`,
          attrs: { 'aria-label': one },
          on: { click: () => (show(one), set(one, false), pop.close()) },
        }),
      ),
    );
  };
  return h('div', { class: 'color' }, picker, code, choose);
}

/** A button that names what is chosen and opens a list to choose from. */
export function pickField(
  shown: string | null,
  label: string,
  placeholder: string,
  entries: () => readonly MenuEntry[],
  clear?: () => void,
): HTMLElement {
  const button: HTMLButtonElement = h(
    'button',
    {
      class: `pick${shown === null ? ' is-empty' : ''}`,
      attrs: { 'aria-label': `${label}: ${shown ?? 'nothing'}`, 'aria-haspopup': 'menu' },
      on: { click: () => openMenu(under(button), entries(), entries().length > 8) },
    },
    h('span', null, shown ?? placeholder),
    icon('down', 14),
  );
  return h(
    'div',
    { class: 'pick-row' },
    button,
    clear === undefined || shown === null
      ? null
      : h('button', { class: 'tool', title: 'Clear', on: { click: clear } }, icon('close', 13)),
  );
}

/** A labelled row of a panel. The label is the help. */
export function row(
  field: Pick<Field, 'label' | 'help' | 'unit'>,
  control: Node,
  wide = false,
  changed = false,
  reset?: () => void,
): HTMLElement {
  const made = h(
    'div',
    { class: `row${wide ? ' is-wide' : ''}${changed ? ' is-set' : ''}` },
    h(
      'span',
      { class: 'row-label', title: field.help },
      field.label,
      changed && reset !== undefined
        ? h(
            'button',
            { class: 'tool reset', title: `Back to the usual`, on: { click: reset } },
            icon('undo', 12),
          )
        : null,
    ),
    control,
  );
  if (!changed || reset === undefined) return made;
  const usual = { label: `${field.label}: back to the usual`, icon: 'undo', act: reset } as const;
  return giveMenu(made, () => [usual], true);
}
