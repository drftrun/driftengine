/** One node, drawn: its head, its pins down both sides, and what is written in those that nothing comes into. */
import { isEndPin, nodeShape, nodeSize, pinAt } from '@driftengine/game';
import type { FlowNode, FlowPin, NamesOf } from '@driftengine/game';
import { h } from '../ui/dom.ts';
import { icon } from '../ui/icons.ts';
import { iconOf } from './nodeIcons.ts';

export interface NodeCalls {
  /** Whether a wire comes in there. */
  readonly isJoined: (pin: number) => boolean;
  /** The name of what comes in there where its wire is kept quiet: the thing the whole script is about, which nearly every node asks something of. */
  readonly named: (pin: number) => string | undefined;
  /** New words in a pin, as the language has them. */
  readonly write: (pin: number, text: string) => void;
  /** The list of a kind of names, by its element's id. */
  readonly list: (of: NamesOf) => string;
  readonly isLocked: boolean;
}

const plain = (text: string): string => {
  try {
    return String(JSON.parse(text));
  } catch {
    return text.replace(/^"|"$/g, '');
  }
};

/** What is written in a pin, to be written in: a box to tick, a name to choose, a number or anything that can be worked out. */
function written(node: FlowNode, pin: FlowPin, k: number, calls: NodeCalls): HTMLElement {
  const text = pin.text ?? '';
  const label = pin.name === '' ? node.title : `${node.title}, ${pin.name}`;
  if (pin.type === 'flag' && (text === 'true' || text === 'false')) {
    const box = h('input', {
      attrs: {
        type: 'checkbox',
        checked: text === 'true',
        'aria-label': label,
        disabled: calls.isLocked,
      },
    });
    box.addEventListener('change', () => calls.write(k, String(box.checked)));
    return box;
  }
  if (pin.color !== undefined) {
    /* Picked in the page's own picker, or typed: either way it is written as the light it is. */
    const swatch = h('input', {
      class: 'flow-color',
      attrs: {
        type: 'color',
        value: pin.color,
        'aria-label': `${label}, pick`,
        disabled: calls.isLocked,
      },
    });
    swatch.addEventListener('change', () => calls.write(k, swatch.value));
    const { color, ...plainPin } = pin;
    return h(
      'span',
      { class: 'flow-colored' },
      swatch,
      written(node, { ...plainPin, text: color }, k, calls),
    );
  }
  const isText = text.startsWith('"');
  const input = h('input', {
    class: `flow-value${isText ? ' is-text' : ''}`,
    attrs: {
      type: 'text',
      value: isText ? plain(text) : text,
      'aria-label': label,
      spellcheck: 'false',
      autocomplete: 'off',
      list: pin.names === undefined ? undefined : calls.list(pin.names),
      disabled: calls.isLocked,
    },
  });
  const was = input.value;
  const take = (): void => {
    if (input.value === was) return;
    calls.write(k, isText ? JSON.stringify(input.value) : input.value);
  };
  input.addEventListener('change', take);
  input.addEventListener('keydown', (event) => {
    event.stopPropagation();
    if (event.key === 'Enter') input.blur();
    else if (event.key === 'Escape') {
      input.value = was;
      input.blur();
    }
  });
  return input;
}

export function nodeView(node: FlowNode, calls: NodeCalls): HTMLElement {
  const shape = nodeShape(node);
  const [wide, high] = nodeSize(node);
  const dot = (pin: FlowPin, side: 'in' | 'out', k: number): HTMLElement =>
    h('button', {
      class: 'flow-pin',
      tabindex: -1,
      title: pin.name === '' ? undefined : pin.name,
      data: { type: pin.type, side, pin: k },
      attrs: {
        type: 'button',
        'aria-label': `${side === 'in' ? 'Into' : 'Out of'} ${node.title}${pin.name === '' ? '' : `, ${pin.name}`}`,
        'aria-pressed': side === 'in' && calls.isJoined(k),
      },
    });
  const row = (pin: FlowPin, side: 'in' | 'out', k: number): HTMLElement =>
    h(
      'div',
      { class: `flow-row is-${side}` },
      dot(pin, side, k),
      /* A name in one row is said by its title, and what comes in there by its wire. */
      pin.name === '' || shape === 'pill' ? null : h('span', null, pin.name),
      side === 'in' && calls.named(k) !== undefined ? h('em', null, calls.named(k)) : null,
      side === 'in' && pin.text !== undefined && !calls.isJoined(k)
        ? written(node, pin, k, calls)
        : null,
    );
  const element = h('div', {
    class: `flow-node is-${shape}${shape === 'sign' && node.title.length > 2 ? ' is-word' : ''}`,
    tabindex: 0,
    role: 'group',
    title: node.help,
    data: { id: node.id, look: node.look, loose: node.loose === undefined ? undefined : '' },
    style: `width:${wide}px;height:${high}px`,
    attrs: {
      'aria-label': `${node.title}${node.sub === undefined || node.look === 'words' ? '' : `, ${node.sub}`}`,
    },
  });
  const ins = h(
    'div',
    { class: 'flow-ins' },
    node.inputs.map((pin, k) => (isEndPin(node, pin) ? null : row(pin, 'in', k))),
  );
  const outs = h(
    'div',
    { class: 'flow-outs' },
    node.outputs.map((pin, k) =>
      isEndPin(node, pin) ? null : row(shape === 'card' ? pin : { ...pin, name: '' }, 'out', k),
    ),
  );
  if (shape === 'card') {
    element.append(
      h(
        'header',
        null,
        h('b', null, icon(iconOf(node), 14), h('span', null, node.title)),
        node.look === 'event' && node.sub !== undefined ? h('small', null, node.sub) : null,
      ),
      h('div', { class: 'flow-rows' }, ins, outs),
    );
    if (node.look === 'words') element.append(h('pre', null, node.sub));
  } else if (shape === 'pill')
    element.append(ins, h('b', null, icon(iconOf(node), 13), h('span', null, node.title)), outs);
  else element.append(ins, h('b', null, node.title), outs);
  /* The way down goes through the top and the bottom of it. */
  for (const side of ['in', 'out'] as const)
    (side === 'in' ? node.inputs : node.outputs).forEach((pin, k) => {
      if (!isEndPin(node, pin)) return;
      const end = dot(pin, side, k);
      const [x, y] = pinAt(node, side, k);
      end.classList.add('is-end');
      /* What it leads to is pulled out of it, or asked for by pressing it. */
      if (side === 'out') {
        end.append(icon('down', 12));
        end.title = 'What comes next: press to add it, or pull a wire';
      }
      end.style.translate = `${x}px ${y}px`;
      element.append(end);
    });
  /* What it was while the game runs, filled in as it is seen. */
  if (!node.isStep) element.append(h('output', { class: 'flow-seen', hidden: true }));
  return element;
}
