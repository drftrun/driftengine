/** Asking for something in words: what, in which words, from whom, and how the ones being made are getting on. */
import type { Session } from '../session.ts';
import { choiceField, numberField, toggleField } from '../ui/controls.ts';
import { fill, h } from '../ui/dom.ts';
import { icon } from '../ui/icons.ts';
import type { IconName } from '../ui/icons.ts';
import { openDialog, tell } from '../ui/popover.ts';
import { MadeElsewhere, SERVICES, maker, nameFor, serviceOf } from './services.ts';
import type { Making, ServiceId, Wish } from './services.ts';
import { recallAccount } from '../agent/providers.ts';

const KEPT = 'making keys';
type Keys = Partial<Record<ServiceId, string>>;

const KINDS: readonly {
  readonly id: Making;
  readonly label: string;
  readonly icon: IconName;
  readonly like: string;
  readonly free: string;
}[] = [
  {
    id: 'character',
    label: 'Character',
    icon: 'person',
    like: 'An old ferryman in oilskins, big hands, a face like a map',
    free: 'People made here cost nothing and are ready now: Add, Somebody.',
  },
  {
    id: 'model',
    label: 'Model',
    icon: 'model',
    like: 'A brass diving helmet, dented, with one cracked window',
    free: 'Cars, roads, streets and walls of brick are made here for nothing.',
  },
  {
    id: 'picture',
    label: 'Picture',
    icon: 'image',
    like: 'An icon of a silver key with a fish for a handle',
    free: 'An agent can draw plain icons as SVG for nothing.',
  },
  {
    id: 'sound',
    label: 'Sound',
    icon: 'sound',
    like: 'A heavy wooden door pushed shut in a stone hall',
    free: 'Coins, blows, engines, wind and rain are built in.',
  },
  {
    id: 'music',
    label: 'Music',
    icon: 'sound',
    like: 'A slow waltz for accordion and plucked strings, a little sad',
    free: '',
  },
];

export interface Job {
  readonly wish: Wish;
  readonly service: ServiceId;
  readonly name: string;
  doing: string;
  part: number | null;
  state: 'making' | 'made' | 'failed';
  readonly stop: () => void;
}

/** Everything being made, whether or not anybody has the window open. */
export class Workshop {
  readonly jobs: Job[] = [];
  private readonly listeners = new Set<() => void>();
  private readonly make = maker();

  constructor(
    private readonly session: Session,
    /** Put a file that has just come into the project where it can be seen. */
    private readonly put: (path: string) => void,
  ) {}

  on(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }
  private changed(): void {
    for (const one of this.listeners) one();
  }

  async keys(): Promise<Keys> {
    const kept = (await this.session.library.recall<Keys>(KEPT)) ?? {};
    if (kept.openrouter !== undefined) return kept;
    /* Whoever signed in to have a model has the account that draws. */
    const account = await recallAccount(this.session.library);
    return account?.provider === 'openrouter' && account.key !== ''
      ? { ...kept, openrouter: account.key }
      : kept;
  }
  async keepKey(id: ServiceId, key: string): Promise<void> {
    const kept = (await this.session.library.recall<Keys>(KEPT)) ?? {};
    if (key === '') delete kept[id];
    else kept[id] = key;
    await this.session.library.keep(KEPT, kept);
  }

  /** Who can make this, the ones with a key first. */
  async whoFor(
    making: Making,
  ): Promise<readonly { readonly id: ServiceId; readonly key: string | null }[]> {
    const keys = await this.keys();
    return SERVICES.filter((one) => one.makes.includes(making))
      .map((one) => ({ id: one.id, key: keys[one.id] ?? null }))
      .sort((a, b) => Number(b.key !== null) - Number(a.key !== null));
  }

  /** Ask for one. Answers the path of its file once it is in the project, and says itself what went wrong where it is not. */
  async ask(wish: Wish, service: ServiceId, key: string): Promise<string> {
    const stopper = new AbortController();
    const job: Job = {
      wish,
      service,
      name: nameFor(wish),
      doing: 'Asking',
      part: null,
      state: 'making',
      stop: () => stopper.abort(new Error('Stopped.')),
    };
    this.jobs.unshift(job);
    this.changed();
    try {
      const made = await this.make.make(
        service,
        key,
        wish,
        { doing: (words, part) => ((job.doing = words), (job.part = part), this.changed()) },
        stopper.signal,
      );
      const kind =
        wish.making === 'picture'
          ? 'image'
          : wish.making === 'sound' || wish.making === 'music'
            ? 'sound'
            : 'model';
      const path = await this.session.addAsset(job.name, made, kind);
      job.state = 'made';
      job.doing = path.replace('assets/', '');
      job.part = 1;
      this.changed();
      tell(`${job.doing} is made and in the project.`, 'good');
      if (kind === 'model') this.put(path);
      return path;
    } catch (error) {
      job.state = 'failed';
      job.doing = error instanceof Error ? error.message : String(error);
      this.changed();
      if (error instanceof MadeElsewhere) window.open(error.address, '_blank', 'noopener');
      throw error;
    }
  }
}

const DETAIL = [
  { value: '8000', label: 'Light, for telephones' },
  { value: '20000', label: 'Ordinary' },
  { value: '60000', label: 'Fine, for the one thing everybody looks at' },
] as const;
const SHAPES = [
  { value: '1:1', label: 'Square' },
  { value: '16:9', label: 'Wide' },
  { value: '4:3', label: 'A little wide' },
  { value: '9:16', label: 'Tall' },
] as const;

export function openMaking(shop: Workshop, first: Making = 'character'): void {
  let kind = first;
  let chosen: ServiceId | null = null;
  const said: Partial<Record<Making, string>> = {};
  let detail = '20000';
  let shape: (typeof SHAPES)[number]['value'] = '1:1';
  let [height, seconds, cutOut, loop] = [1.75, 4, true, false];
  const body = h('div', { class: 'making-window' });
  const jobs = h('div', { class: 'making-jobs', attrs: { 'aria-live': 'polite' } });

  const drawJobs = (): void =>
    fill(
      jobs,
      shop.jobs
        .slice(0, 8)
        .map((job) =>
          h(
            'div',
            { class: `making-job is-${job.state}` },
            icon(
              job.state === 'made'
                ? 'check'
                : job.state === 'failed'
                  ? 'warning'
                  : (KINDS.find((one) => one.id === job.wish.making)?.icon ?? 'model'),
              14,
            ),
            h(
              'div',
              null,
              h('strong', null, job.name),
              h('span', null, job.doing),
              job.state === 'making'
                ? h('progress', job.part === null ? null : { attrs: { value: job.part, max: 1 } })
                : null,
            ),
            job.state === 'making'
              ? h(
                  'button',
                  { class: 'tool', title: 'Stop waiting for it', on: { click: job.stop } },
                  icon('close', 13),
                )
              : null,
          ),
        ),
    );

  const draw = async (): Promise<void> => {
    const one = KINDS.find((each) => each.id === kind) as (typeof KINDS)[number];
    const who = await shop.whoFor(kind);
    const now = who.find((each) => each.id === chosen) ?? who[0];
    if (now === undefined) return;
    const service = serviceOf(now.id);
    const words = h('textarea', {
      class: 'field is-long',
      attrs: { rows: 4, placeholder: one.like, 'aria-label': 'What to make' },
    });
    words.value = said[kind] ?? '';
    words.addEventListener('input', () => (said[kind] = words.value));
    const key = h('input', {
      class: 'field',
      attrs: {
        type: 'password',
        autocomplete: 'off',
        placeholder: `Your ${service.name} key`,
        'aria-label': `Your ${service.name} key`,
      },
    });
    const option = (label: string, control: HTMLElement): HTMLElement =>
      h('label', { class: 'making-option' }, h('span', null, label), control);

    const go = async (): Promise<void> => {
      const prompt = words.value.trim();
      if (prompt === '') return words.focus();
      let held = now.key;
      if (held === null) {
        held = key.value.trim();
        if (held === '') return key.focus();
        await shop.keepKey(now.id, held);
      }
      const person = kind === 'character';
      const wish: Wish = {
        making: kind,
        prompt,
        ...(person || kind === 'model' ? { triangles: Number(detail) } : {}),
        ...(person ? { height } : {}),
        ...(kind === 'picture' ? { shape, cutOut } : {}),
        ...(kind === 'sound'
          ? { seconds, loop }
          : kind === 'music'
            ? { seconds: Math.max(10, seconds) }
            : {}),
      };
      void shop.ask(wish, now.id, held).catch(() => undefined);
      said[kind] = '';
      void draw();
    };

    fill(
      body,
      h(
        'div',
        { class: 'segments', role: 'tablist' },
        KINDS.map((each) =>
          h(
            'button',
            {
              role: 'tab',
              attrs: { 'aria-selected': String(each.id === kind) },
              on: {
                click: () => ((kind = each.id), (seconds = kind === 'music' ? 60 : 4), void draw()),
              },
            },
            icon(each.icon, 14),
            each.label,
          ),
        ),
      ),
      words,
      h(
        'div',
        { class: 'making-options' },
        kind === 'character' || kind === 'model'
          ? option(
              'Detail',
              choiceField(detail, DETAIL, 'Detail', (value) => (detail = value)),
            )
          : null,
        kind === 'character'
          ? option(
              'Height',
              numberField(
                height,
                { label: 'Height', min: 0.2, max: 10, step: 0.05, unit: 'm' },
                (value) => (height = value),
              ),
            )
          : null,
        kind === 'picture'
          ? option(
              'Shape',
              choiceField(shape, SHAPES, 'Shape', (value) => (shape = value as typeof shape)),
            )
          : null,
        kind === 'picture'
          ? option(
              'Nothing behind it',
              toggleField(cutOut, 'Nothing behind it', (value) => (cutOut = value)),
            )
          : null,
        kind === 'sound' || kind === 'music'
          ? option(
              'Lasts',
              numberField(
                seconds,
                {
                  label: 'Lasts',
                  min: kind === 'music' ? 3 : 0.5,
                  max: kind === 'music' ? 600 : 30,
                  step: 0.5,
                  unit: 's',
                },
                (value) => (seconds = value),
              ),
            )
          : null,
        kind === 'sound'
          ? option(
              'Goes round',
              toggleField(loop, 'Goes round', (value) => (loop = value)),
            )
          : null,
        option(
          'Made by',
          choiceField(
            now.id,
            who.map((each) => ({ value: each.id, label: serviceOf(each.id).name })),
            'Made by',
            (value) => ((chosen = value as ServiceId), void draw()),
          ),
        ),
      ),
      now.key === null
        ? h(
            'div',
            { class: 'making-key' },
            key,
            h(
              'p',
              null,
              `${service.about}. `,
              h(
                'a',
                { attrs: { href: service.keys, target: '_blank', rel: 'noopener' } },
                'Make a key there',
              ),
              `. It is kept in this browser and sent to ${service.name} and nobody else, and what you make is paid for there.`,
            ),
          )
        : h(
            'p',
            { class: 'making-note' },
            `Paid for from your ${service.name} account. `,
            h(
              'button',
              { class: 'link', on: { click: () => void shop.keepKey(now.id, '').then(draw) } },
              'Use another key',
            ),
          ),
      h(
        'div',
        { class: 'making-go' },
        h('span', { class: 'empty' }, one.free),
        h(
          'button',
          { class: 'button is-main', on: { click: () => void go() } },
          icon('sparkles', 14),
          'Make it',
        ),
      ),
      jobs,
    );
    drawJobs();
  };

  const stop = shop.on(drawJobs);
  openDialog('Make with words', body, { closed: stop });
  void draw();
}
