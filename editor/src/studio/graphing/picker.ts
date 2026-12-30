/** What can be added, looked for by its name: a list that opens where somebody asked, and only with what fits where a wire was pulled from one. */
import { offerFits, soughtOffers } from '@driftengine/game';
import type { FlowOffer, FlowPin } from '@driftengine/game';
import { fill, h } from '../ui/dom.ts';
import { icon } from '../ui/icons.ts';
import { openAt } from '../ui/popover.ts';
import { iconOf } from './nodeIcons.ts';
import type { PlaceAt } from '../ui/popover.ts';

export interface Pulled {
  readonly pin: FlowPin;
  readonly side: 'in' | 'out';
}

/** Opens it at a place on the screen. `chosen` is told once, with what was taken, and never where it was closed. */
export function openPicker(
  at: PlaceAt,
  offers: readonly FlowOffer[],
  pulled: Pulled | null,
  chosen: (offer: FlowOffer) => void,
): void {
  const fitting =
    pulled === null ? offers : offers.filter((one) => offerFits(one, pulled.pin, pulled.side));
  const list = h('div', {
    class: 'flow-offers',
    role: 'listbox',
    attrs: { 'aria-label': 'What can be added' },
  });
  const about = h('p', { class: 'flow-about', attrs: { 'aria-live': 'polite' } });
  let shown: readonly FlowOffer[] = [];
  let at0 = 0;
  const mark = (k: number): void => {
    at0 = Math.max(0, Math.min(shown.length - 1, k));
    const all = [...list.querySelectorAll('button')];
    all.forEach((one, i) => one.setAttribute('aria-selected', String(i === at0)));
    all[at0]?.scrollIntoView({ block: 'nearest' });
    about.textContent = shown[at0]?.help ?? '';
  };
  const take = (offer: FlowOffer | undefined): void => {
    if (offer === undefined) return;
    popover.close();
    chosen(offer);
  };
  const draw = (words: string): void => {
    shown = soughtOffers(fitting, words);
    const isAll = words.trim() === '';
    const rows: Node[] = [];
    let group = '';
    for (const offer of shown) {
      if (isAll && offer.group !== group) {
        ({ group } = offer);
        rows.push(h('p', { class: 'flow-group' }, group));
      }
      rows.push(
        h(
          'button',
          {
            role: 'option',
            tabindex: -1,
            data: { look: offer.look },
            on: { click: () => take(offer), pointermove: () => mark(shown.indexOf(offer)) },
          },
          h('i', { class: 'flow-dot' }, icon(iconOf(offer), 14)),
          h('span', null, offer.title),
          isAll ? null : h('small', null, offer.group),
        ),
      );
    }
    fill(
      list,
      rows.length > 0
        ? rows
        : h(
            'p',
            { class: 'empty' },
            pulled === null ? 'Nothing is called that.' : 'Nothing that fits here is called that.',
          ),
    );
    mark(0);
  };
  const search = h('input', {
    class: 'field',
    attrs: {
      type: 'search',
      placeholder:
        pulled === null ? 'Add…' : pulled.pin.type === 'flow' ? 'What comes next…' : 'Join it to…',
      'aria-label': 'Look for something to add',
      spellcheck: 'false',
    },
    on: {
      input: () => draw(search.value),
      keydown: (event) => {
        if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
          event.preventDefault();
          mark(at0 + (event.key === 'ArrowDown' ? 1 : -1));
        } else if (event.key === 'Enter') {
          event.preventDefault();
          take(shown[at0]);
        }
      },
    },
  });
  /* Filled before it is opened, or it is put where an empty one would have had room. */
  draw('');
  const popover = openAt(at, 'flow-picker', [search, list, about]);
  search.focus();
}
