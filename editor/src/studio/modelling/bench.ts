/**
 * A model open on its own: its parts on one side, itself in the middle, and on the other what can be done to it and what was.
 *
 * Nothing here changes a file until it is kept. Every change is a step, so any of them can be said otherwise later, and all of them can be
 * saved as a list to go through again when the model comes out of another program anew.
 */
import {
  EMPTY,
  ModelWork,
  Refusal,
  SHOWN,
  STEPS,
  boxOf,
  looksOf,
  describe,
  meant,
  namesOf,
  stepNamed,
} from '@driftengine/cli/model';
import type { Model, ModelHands, ModelSaid, Shown, Step, Told } from '@driftengine/cli/model';
import { fill, h } from '../ui/dom.ts';
import type { Child } from '../ui/dom.ts';
import { icon } from '../ui/icons.ts';
import type { IconName } from '../ui/icons.ts';
import { sliderField } from '../ui/controls.ts';
import { openMenu, tell, under } from '../ui/popover.ts';
import type { MenuEntry } from '../ui/popover.ts';
import { formOf, saidShortly } from './form.ts';
import type { FormHands } from './form.ts';
import type { HandTool } from './handTool.ts';
import type { Hold, ModelStage } from './stage.ts';

export interface BenchHands extends ModelHands, FormHands {
  /** Keep the model in the project, in place of the file it came from or beside it. */
  readonly keep: (model: Model) => Promise<void>;
  /** Hand it to whoever asks, as a file of their own. */
  readonly give: (model: Model, as: 'drft' | 'glb') => Promise<void>;
  /** The steps as a file, and steps out of one. */
  readonly giveSteps: (steps: readonly Told[]) => void;
  readonly takeSteps: () => Promise<readonly Told[] | null>;
}

const GROUPS: readonly {
  readonly id: Step['group'];
  readonly label: string;
  readonly icon: IconName;
}[] = [
  { id: 'add', label: 'Add a shape', icon: 'shape' },
  { id: 'parts', label: 'Parts', icon: 'boxes' },
  { id: 'shape', label: 'Shape', icon: 'cut' },
  { id: 'surface', label: 'Surface', icon: 'palette' },
  { id: 'whole', label: 'The whole model', icon: 'scale' },
  { id: 'people', label: 'People', icon: 'person' },
  { id: 'use', label: 'What it is for', icon: 'game' },
  { id: 'movement', label: 'Movements', icon: 'animation' },
];
const HOLDS: readonly {
  readonly id: Hold;
  readonly label: string;
  readonly icon: IconName;
  readonly key: string;
}[] = [
  { id: 'select', label: 'Choose', icon: 'select', key: 'Q' },
  { id: 'move', label: 'Move', icon: 'move', key: 'W' },
  { id: 'turn', label: 'Turn', icon: 'rotate', key: 'E' },
  { id: 'size', label: 'Size', icon: 'scale', key: 'R' },
];
const SHOWN_SHORT: Record<Shown, string> = {
  look: 'As it looks',
  clay: 'Shape',
  parts: 'Parts',
  normals: 'Facing',
  picture: 'Picture layout',
  triangles: 'Triangle size',
  light: 'Baked light',
};

export class ModelBench {
  readonly element: HTMLElement;
  readonly work: ModelWork;
  private readonly list = h('div', {
    class: 'model-parts',
    role: 'listbox',
    attrs: { 'aria-label': 'Parts', 'aria-multiselectable': 'true' },
  });
  private readonly more = h('div', { class: 'model-more' });
  private readonly side = h('div', { class: 'model-do' });
  private readonly head = h('div', { class: 'model-head' });
  private readonly facts = h('p', { class: 'model-facts', role: 'status' });
  private readonly bar = h('div', {
    class: 'model-bar',
    role: 'toolbar',
    attrs: { 'aria-label': 'How it is shown' },
  });
  private readonly foot = h('div', { class: 'model-time' });
  private readonly room = h('div', { class: 'model-room' });
  private chosen: string[] = [];
  private how: Shown = 'look';
  private open: {
    readonly step: Step;
    readonly said: Record<string, unknown>;
    readonly at: number | null;
  } | null = null;
  private said: ModelSaid;
  private isNew = true;
  private kept: Model;
  private busy = false;
  private stage: ModelStage | null = null;
  /** A brush, or a hand that chooses points: while there is one, it has the picture and the side. */
  private hand: HandTool | null = null;
  private handIs: 'sculpt' | 'edit' = 'sculpt';

  constructor(
    first: Model | null,
    private readonly name: string,
    private readonly hands: BenchHands,
    private readonly stageOf: () => ModelStage,
  ) {
    this.work = new ModelWork(first ?? { ...EMPTY, head: { ...EMPTY.head, name } }, hands, () =>
      this.changed(),
    );
    this.kept = this.work.model;
    this.said = describe(this.work.model);
    this.element = h(
      'div',
      { class: 'model-bench', on: { keydown: (event) => this.key(event) } },
      h(
        'div',
        { class: 'model-grid' },
        h('div', { class: 'model-middle' }, this.bar, this.room, this.foot, this.facts),
        this.head,
        h(
          'section',
          { class: 'model-in', attrs: { 'aria-label': 'What is in it' } },
          this.list,
          this.more,
        ),
        h(
          'section',
          { class: 'model-to', attrs: { 'aria-label': 'What is done to it' } },
          this.side,
        ),
      ),
    );
    /* It comes into the window a moment after it is made, and takes the picture from whichever model had it. */
    this.seen = new IntersectionObserver(
      (all) => all.some((one) => one.isIntersecting) && this.takeStage(),
    );
    this.seen.observe(this.element);
    this.draw();
  }
  private readonly seen: IntersectionObserver;

  get isChanged(): boolean {
    return this.work.model !== this.kept;
  }

  private takeStage(): void {
    const stage = this.stageOf();
    if (stage.element.parentElement === this.room) return;
    this.stage = stage;
    this.room.replaceChildren(stage.element);
    stage.take({
      pressed: (part, more) => {
        const name = part === null ? null : (namesOf(this.work.model)[part] ?? null);
        this.choose(
          name === null
            ? []
            : more
              ? this.chosen.includes(name)
                ? this.chosen.filter((one) => one !== name)
                : [...this.chosen, name]
              : [name],
        );
      },
      dragged: (told) => void this.take({ ...told, what: this.chosen } as unknown as Told),
    });
    stage.onTime = (time) => this.timeAt(time);
    void this.show(true);
  }

  private async show(isNew = false): Promise<void> {
    const { stage } = this;
    if (stage === null || stage.element.parentElement !== this.room || this.hand !== null) return;
    await stage
      .show(this.work.model, this.how, isNew || this.isNew)
      .catch((error: unknown) =>
        tell(error instanceof Error ? error.message : String(error), 'bad'),
      );
    /* The first thing in an empty model is what is to be looked at, wherever it stands. */
    this.isNew = this.said.parts.length === 0;
    this.mark();
    this.drawTime();
  }

  /** Do a step, and say what is wrong with it where something is. Answers whether it was done. */
  async take(told: Told, at: number | null = null): Promise<boolean> {
    if (this.busy) return false;
    if (this.hand !== null) {
      tell('Finish what your hand is doing first', 'bad');
      return false;
    }
    this.busy = true;
    this.element.classList.add('is-busy');
    try {
      const before = new Set(namesOf(this.work.model));
      if (at === null) await this.work.do(told);
      else await this.work.change(at, told);
      const fresh = namesOf(this.work.model).filter((name) => !before.has(name));
      if (at === null && fresh.length > 0 && fresh.length < 60) this.choose(fresh);
      return true;
    } catch (error) {
      if (this.stage?.view != null) this.stage.view.dragged = null;
      tell(
        error instanceof Refusal
          ? error.sentence
          : error instanceof Error
            ? error.message
            : String(error),
        'bad',
      );
      return false;
    } finally {
      this.busy = false;
      this.element.classList.remove('is-busy');
    }
  }

  private changed(): void {
    this.said = describe(this.work.model);
    const names = new Set(namesOf(this.work.model));
    this.chosen = this.chosen.filter((one) => names.has(one));
    this.draw();
    void this.show();
  }

  choose(names: readonly string[]): void {
    if (this.hand !== null) return;
    this.chosen = [...names];
    this.drawParts();
    this.mark();
    if (this.open?.step.fields['what'] !== undefined) this.drawSide();
  }

  private mark(): void {
    const { model } = this.work;
    const parts = this.chosen.length === 0 ? [] : this.placesOf(this.chosen);
    this.stage?.choose(parts, parts.length === 0 ? null : (boxOf(model, parts)?.middle ?? null));
  }

  /** Names as they are, where one could be read as a pattern. */
  private placesOf(names: readonly string[]): number[] {
    const all = namesOf(this.work.model);
    return names.map((name) => all.indexOf(name)).filter((at) => at >= 0);
  }

  // ------------------------------------------------------------------ by hand

  /** Take a brush or choose points on one part: the one that is chosen, or the only one there is. */
  private async byHand(what: 'sculpt' | 'edit'): Promise<void> {
    const { stage } = this;
    const renderer = stage?.drawing ?? null;
    if (stage === null || renderer === null || this.busy) return;
    if (this.hand !== null) return this.hand.keep();
    this.handIs = what;
    const { model } = this.work;
    const names = namesOf(model);
    const [name, other] = this.chosen.length > 0 ? this.chosen : names.length === 1 ? names : [];
    const part = name === undefined ? -1 : names.indexOf(name);
    if (
      name === undefined ||
      other !== undefined ||
      part < 0 ||
      !('positions' in model.meshes[part]!)
    )
      return tell('Choose the one part to work on first', 'bad');
    const { Sculpting } = await import('./sculpting.ts');
    const { Editing } = await import('./editing.ts');
    const over = (): void => {
      this.hand = null;
      this.choose([name]);
      this.draw();
    };
    const hand = new (what === 'sculpt' ? Sculpting : Editing)(
      stage,
      model,
      part,
      name,
      {
        keep: (told, next) => {
          over();
          this.work.did(told, next);
        },
        leave: () => {
          over();
          void this.show();
        },
      },
      renderer,
    );
    this.hand = hand;
    this.open = null;
    this.draw();
    await hand.begin();
  }

  // ------------------------------------------------------------------ what is drawn

  private draw(): void {
    this.drawParts();
    this.drawMore();
    this.drawBar();
    this.drawSide();
    this.drawTime();
    const { said } = this;
    const size = said.size.map((x) => (x >= 10 ? x.toFixed(1) : x.toFixed(2))).join(' × ');
    fill(
      this.facts,
      said.parts.length === 0
        ? 'Nothing in it yet. Add a shape to begin.'
        : `${size} m, ${said.triangles.toLocaleString('en')} triangles, ${said.parts.length} ${said.parts.length === 1 ? 'part' : 'parts'}`,
    );
  }

  private drawParts(): void {
    const chosen = new Set(this.chosen);
    const { parts } = this.said;
    fill(
      this.list,
      h('h3', null, 'Parts'),
      parts.length === 0 ? h('p', { class: 'empty' }, 'None yet') : null,
      parts.slice(0, 600).map((part) =>
        h(
          'button',
          {
            class: `model-part${chosen.has(part.name) ? ' is-on' : ''}`,
            role: 'option',
            title: `${part.triangles.toLocaleString('en')} triangles${part.surface === '' ? '' : `, ${part.surface}`}${part.has.length === 0 ? '' : ` (${part.has.join(', ')})`}`,
            attrs: { 'aria-selected': String(chosen.has(part.name)), type: 'button' },
            on: {
              click: (event) => {
                const more = event.ctrlKey || event.metaKey || event.shiftKey;
                this.choose(
                  more
                    ? chosen.has(part.name)
                      ? this.chosen.filter((one) => one !== part.name)
                      : [...this.chosen, part.name]
                    : [part.name],
                );
              },
            },
          },
          icon(part.has.includes('bones') ? 'person' : 'shape', 13),
          h('span', null, part.name),
          h('i', null, part.triangles.toLocaleString('en')),
        ),
      ),
      parts.length > 600
        ? h('p', { class: 'empty' }, `and ${parts.length - 600} more: name them in a step`)
        : null,
    );
  }

  private drawMore(): void {
    const { said } = this;
    const lines = (label: string, all: readonly Child[]): Child =>
      all.length === 0 ? null : [h('h3', null, label), ...all];
    fill(
      this.more,
      said.wrong.length === 0
        ? null
        : [
            h('h3', { class: 'is-warned' }, 'Worth a look'),
            said.wrong.slice(0, 6).map((one) => h('p', { class: 'model-wrong' }, one)),
          ],
      lines(
        'Movements',
        said.movements.map(({ name, seconds }) =>
          h(
            'button',
            {
              class: `model-part${this.stage?.view?.clip === name ? ' is-on' : ''}`,
              attrs: { type: 'button' },
              on: { click: () => this.play(name) },
            },
            icon('play', 13),
            h('span', null, name),
            h('i', null, `${seconds} s`),
          ),
        ),
      ),
      lines(
        'Pictures',
        said.pictures
          .slice(0, 40)
          .map(({ name, size }) =>
            h(
              'p',
              { class: 'model-line' },
              h('span', null, name === '' ? 'unnamed' : name),
              h('i', null, size),
            ),
          ),
      ),
      lines(
        'Lamps',
        said.lamps
          .slice(0, 40)
          .map(({ name, kind }) =>
            h(
              'p',
              { class: 'model-line' },
              h('span', null, name === '' ? 'unnamed' : name),
              h('i', null, kind),
            ),
          ),
      ),
      lines(
        'And',
        Object.entries(said.more).map(([what, count]) =>
          h(
            'p',
            { class: 'model-line' },
            h('span', null, what),
            h('i', null, count.toLocaleString('en')),
          ),
        ),
      ),
    );
  }

  private toggle(label: string, name: IconName, on: boolean, act: () => void): HTMLElement {
    return h(
      'button',
      {
        class: `tool${on ? ' is-on' : ''}`,
        title: label,
        attrs: { 'aria-pressed': String(on), 'aria-label': label, type: 'button' },
        on: { click: act },
      },
      icon(name, 15),
    );
  }

  private drawBar(): void {
    const { stage } = this;
    const settings = stage?.view?.settings;
    const flip = (name: 'edges' | 'bodies' | 'floor') => (): void => {
      if (settings !== undefined) settings[name] = !settings[name];
      this.drawBar();
    };
    const how: HTMLButtonElement = h(
      'button',
      {
        class: 'button is-small',
        attrs: { 'aria-haspopup': 'menu', type: 'button' },
        on: {
          click: () =>
            openMenu(
              under(how),
              (Object.keys(SHOWN) as Shown[]).map((one): MenuEntry => ({
                label: SHOWN_SHORT[one],
                hint: SHOWN[one],
                checked: one === this.how,
                act: () => ((this.how = one), this.drawBar(), void this.show()),
              })),
            ),
        },
      },
      SHOWN_SHORT[this.how],
      icon('down', 12),
    );
    fill(
      this.bar,
      HOLDS.map(({ id, label, icon: name, key }) =>
        this.toggle(`${label} (${key})`, name, (stage?.hold ?? 'move') === id, () => {
          if (this.stage !== null) this.stage.hold = id;
          this.drawBar();
        }),
      ),
      h('span', { class: 'model-gap' }),
      this.toggle(
        'Sculpt (B)',
        'brush',
        this.hand !== null && this.handIs === 'sculpt',
        () => void this.byHand('sculpt'),
      ),
      this.toggle(
        'Edit mesh (V)',
        'point',
        this.hand !== null && this.handIs === 'edit',
        () => void this.byHand('edit'),
      ),
      h('span', { class: 'model-gap' }),
      how,
      this.toggle('Triangles over it', 'grid', settings?.edges === true, flip('edges')),
      this.toggle(
        'What it collides as',
        ('shield' as IconName) in {} ? 'body' : 'body',
        settings?.bodies === true,
        flip('bodies'),
      ),
      this.toggle('A floor under it', 'plain', settings?.floor !== false, flip('floor')),
      h(
        'label',
        { class: 'model-light', title: 'From where the light comes' },
        icon('sun', 14),
        this.lightSlider(),
      ),
      this.toggle('All of it in the picture (F)', 'whole', false, () => this.stage?.all()),
      h('span', { class: 'model-gap' }),
      h(
        'button',
        {
          class: 'tool',
          title: 'Undo',
          disabled: !this.work.canUndo || this.hand !== null,
          attrs: { 'aria-label': 'Undo', type: 'button' },
          on: { click: () => this.work.undo() },
        },
        icon('undo', 15),
      ),
      h(
        'button',
        {
          class: 'tool',
          title: 'Redo',
          disabled: !this.work.canRedo || this.hand !== null,
          attrs: { 'aria-label': 'Redo', type: 'button' },
          on: { click: () => this.work.redo() },
        },
        icon('redo', 15),
      ),
    );
  }

  private lightSlider(): HTMLElement {
    const input = h('input', {
      attrs: {
        type: 'range',
        min: 0,
        max: 360,
        value: this.stage?.view?.settings.light ?? 40,
        'aria-label': 'From where the light comes',
      },
    });
    input.addEventListener('input', () => {
      if (this.stage?.view != null) this.stage.view.settings.light = Number(input.value);
    });
    return input;
  }

  private drawSide(): void {
    const save: HTMLButtonElement = h(
      'button',
      {
        class: 'button is-main',
        disabled: !this.isChanged || this.said.parts.length === 0 || this.hand !== null,
        attrs: { type: 'button' },
        on: { click: () => void this.keep() },
      },
      icon('done', 14),
      'Keep it',
    );
    const more: HTMLButtonElement = h(
      'button',
      {
        class: 'button',
        attrs: { 'aria-haspopup': 'menu', 'aria-label': 'More to do with it', type: 'button' },
        on: { click: () => openMenu(under(more), this.menu()) },
      },
      icon('more', 14),
    );
    fill(this.head, h('b', null, this.name), h('div', null, save, more));
    if (this.hand !== null) return fill(this.side, this.hand.element);
    if (this.open !== null) return fill(this.side, this.form());
    fill(
      this.side,
      this.chosen.length > 0
        ? h(
            'p',
            { class: 'model-chosen' },
            this.chosen.length === 1 ? this.chosen[0] : `${this.chosen.length} parts chosen`,
          )
        : null,
      GROUPS.map(({ id, label, icon: name }) => {
        const steps = STEPS.filter(({ group }) => group === id);
        if (id === 'movement' && this.said.movements.length === 0) return null;
        return h(
          'details',
          {
            class: 'model-group',
            attrs: {
              open:
                id === 'add' ? this.said.parts.length === 0 : id === 'parts' || id === 'surface',
            },
          },
          h('summary', null, icon(name, 14), label),
          h(
            'div',
            { class: 'model-steps' },
            steps.map((step) =>
              h(
                'button',
                {
                  class: 'chip',
                  title: step.about,
                  attrs: { type: 'button' },
                  on: { click: () => this.begin(step) },
                },
                step.title,
              ),
            ),
          ),
        );
      }),
      this.work.steps.length === 0
        ? null
        : [
            h('h3', null, 'What was done'),
            h(
              'ol',
              { class: 'model-done' },
              this.work.steps.map((told, i) =>
                h(
                  'li',
                  null,
                  h(
                    'button',
                    {
                      attrs: { type: 'button' },
                      title: 'Say it otherwise',
                      on: { click: () => this.begin(stepNamed(told.do), told, i) },
                    },
                    saidShortly(told),
                  ),
                  h(
                    'button',
                    {
                      class: 'tool',
                      title: 'Take this step out',
                      attrs: { 'aria-label': `Take step ${i + 1} out`, type: 'button' },
                      on: { click: () => void this.takeOut(i) },
                    },
                    icon('close', 12),
                  ),
                ),
              ),
            ),
          ],
    );
  }

  private async takeOut(i: number): Promise<void> {
    try {
      await this.work.change(i, null);
    } catch (error) {
      tell(error instanceof Error ? error.message : String(error), 'bad');
    }
  }

  /** Begin a step, or one that was done over again. One that needs nothing said is done at once. */
  begin(step: Step, told: Told | null = null, at: number | null = null): void {
    const { do: _, ...said } = told ?? { do: step.name };
    const asks = Object.entries(step.fields).filter(([name]) => name !== 'what');
    const hasChosen = this.chosen.length > 0;
    if (told === null && asks.length === 0 && (step.fields['what']?.needed !== true || hasChosen))
      return void this.take({ do: step.name, ...(hasChosen ? { what: this.chosen } : {}) } as Told);
    this.open = { step, said: { ...said }, at };
    this.drawSide();
    (this.side.parentElement ?? this.side).scrollTop = 0;
    this.side
      .querySelector<HTMLElement>('.model-form input, .model-form button, .model-form textarea')
      ?.focus({ preventScroll: true });
  }

  private form(): HTMLElement {
    const { step, said, at } = this.open!;
    const wants = step.fields['what'];
    const go = async (): Promise<void> => {
      const what =
        said['what'] ??
        (wants !== undefined && this.chosen.length > 0 && at === null
          ? [...this.chosen]
          : undefined);
      const told = {
        do: step.name,
        ...exampleOf(step, said),
        ...said,
        ...(what === undefined ? {} : { what }),
      } as Told;
      if (await this.take(told, at)) {
        this.open = null;
        this.drawSide();
      }
    };
    return h(
      'form',
      {
        class: 'model-form',
        on: {
          submit: (event) => {
            event.preventDefault();
            void go();
          },
        },
      },
      h('h3', null, step.title),
      h('p', { class: 'model-about' }, step.about),
      wants !== undefined && said['what'] === undefined && at === null
        ? h(
            'p',
            { class: 'model-chosen' },
            this.chosen.length === 0
              ? wants.needed === true
                ? 'Choose a part in the picture or the list'
                : 'On the whole model'
              : this.chosen.length === 1
                ? `On ${this.chosen[0]}`
                : `On ${this.chosen.length} parts`,
          )
        : null,
      h(
        'div',
        { class: 'rows' },
        formOf(
          step,
          said,
          this.hands,
          () => this.drawSide(),
          step.name === 'surface' && this.chosen.length === 1 && at === null
            ? looksOf(this.work.model, this.placesOf(this.chosen)[0] ?? 0)
            : {},
          said['what'] === undefined && at === null ? ['what'] : [],
        ),
      ),
      h(
        'div',
        { class: 'model-go' },
        h(
          'button',
          {
            class: 'button',
            attrs: { type: 'button' },
            on: { click: () => ((this.open = null), this.drawSide()) },
          },
          'Cancel',
        ),
        h(
          'button',
          { class: 'button is-main', attrs: { type: 'submit' } },
          at === null ? 'Do it' : 'Change it',
        ),
      ),
    );
  }

  private menu(): MenuEntry[] {
    const { hands } = this;
    const guarded = (work: () => Promise<unknown>) => (): void =>
      void work().catch((error: unknown) =>
        tell(
          error instanceof Refusal
            ? error.sentence
            : error instanceof Error
              ? error.message
              : String(error),
          'bad',
        ),
      );
    return [
      {
        label: 'Save a copy as .drft',
        icon: 'download',
        disabled: this.said.parts.length === 0,
        act: guarded(() => hands.give(this.work.model, 'drft')),
      },
      {
        label: 'Save a copy as .glb',
        icon: 'download',
        hint: 'For Blender and other programs',
        disabled: this.said.parts.length === 0,
        act: guarded(() => hands.give(this.work.model, 'glb')),
      },
      'line',
      {
        label: 'Save its steps',
        icon: 'list',
        hint: 'To go through them again',
        disabled: this.work.steps.length === 0,
        act: () => hands.giveSteps(this.work.steps),
      },
      {
        label: 'Go through steps from a file',
        icon: 'forward',
        act: guarded(async () => {
          const steps = await hands.takeSteps();
          if (steps !== null) await this.work.do(...steps);
        }),
      },
    ];
  }

  async keep(): Promise<void> {
    const { model } = this.work;
    try {
      await this.hands.keep(model);
      this.kept = model;
      this.drawSide();
    } catch (error) {
      tell(
        error instanceof Refusal
          ? error.sentence
          : error instanceof Error
            ? error.message
            : String(error),
        'bad',
      );
    }
  }

  // ------------------------------------------------------------------ movements

  private play(name: string): void {
    const view = this.stage?.view;
    if (this.stage === null || view == null) return;
    const isSame = view.clip === name;
    view.clip = isSame ? null : name;
    view.time = 0;
    this.stage.playing = !isSame;
    this.drawMore();
    this.drawTime();
  }

  private drawTime(): void {
    const view = this.stage?.view;
    const clip = view?.movements.find(({ name }) => name === view.clip);
    this.foot.hidden = clip === undefined;
    if (clip === undefined || view == null) return;
    const slider = sliderField(
      view.time,
      { min: 0, max: clip.seconds, label: `Where in ${clip.name}`, unit: 's' },
      (time) => {
        if (this.stage !== null) this.stage.playing = false;
        view.time = time;
      },
    );
    this.slider = slider.querySelector('input[type=range]');
    fill(
      this.foot,
      h(
        'button',
        {
          class: 'tool',
          title: 'Play or stop',
          attrs: { 'aria-label': 'Play or stop', type: 'button' },
          on: { click: () => ((this.stage!.playing = !this.stage!.playing), this.drawTime()) },
        },
        icon(this.stage?.playing === true ? 'pause' : 'play', 14),
      ),
      slider,
    );
  }
  private slider: HTMLInputElement | null = null;
  private timeAt(time: number): void {
    if (this.slider !== null) this.slider.value = String(time);
  }

  // ------------------------------------------------------------------ keys

  private key(event: KeyboardEvent): void {
    const inField = (event.target as HTMLElement).closest('input, textarea, select') !== null;
    const isCommand = event.ctrlKey || event.metaKey;
    const taken = (act: () => void): void => {
      event.preventDefault();
      event.stopPropagation();
      act();
    };
    if (this.hand !== null && !inField && this.stage?.eye.flying !== true) {
      if (this.hand.key(event)) return taken(() => {});
      if (event.key === 'Escape') return taken(() => this.hand?.leave());
    }
    if (isCommand && event.key.toLowerCase() === 'z' && !inField)
      return taken(() => (event.shiftKey ? this.work.redo() : this.work.undo()));
    if (isCommand && event.key.toLowerCase() === 'y' && !inField)
      return taken(() => this.work.redo());
    if (isCommand && event.key.toLowerCase() === 's') return taken(() => void this.keep());
    if (inField || isCommand || this.stage?.eye.flying === true) return;
    const hold = HOLDS.find(({ key }) => key === event.key.toUpperCase());
    if (hold !== undefined)
      return taken(() => {
        if (this.stage !== null) this.stage.hold = hold.id;
        this.drawBar();
      });
    if (event.key.toLowerCase() === 'f') return taken(() => this.stage?.all());
    if (event.key.toLowerCase() === 'b' && !event.shiftKey)
      return taken(() => void this.byHand('sculpt'));
    if (event.key.toLowerCase() === 'v' && !event.shiftKey)
      return taken(() => void this.byHand('edit'));
    if ((event.key === 'Delete' || event.key === 'Backspace') && this.chosen.length > 0)
      return taken(() => void this.take({ do: 'remove', what: this.chosen } as unknown as Told));
    if (event.key === 'Escape')
      return taken(() =>
        this.open === null ? this.choose([]) : ((this.open = null), this.drawSide()),
      );
  }

  /** The file it came from is another now: what was done is done to that one. */
  async renew(first: Model): Promise<void> {
    const steps = this.work.steps.length;
    try {
      await this.work.begin(first);
      if (steps === 0) this.kept = this.work.model;
      this.drawSide();
      tell(
        steps === 0
          ? `${this.name} is as its file is now`
          : `The file changed, and ${steps === 1 ? 'the step was' : `all ${steps} steps were`} done to the new one`,
        'good',
      );
    } catch (error) {
      tell(
        error instanceof Refusal
          ? error.sentence
          : error instanceof Error
            ? error.message
            : String(error),
        'bad',
      );
    }
  }

  private readonly ends: (() => void)[] = [];
  /** Done when it is closed. */
  onEnd(act: (() => void) | undefined): void {
    if (act !== undefined) this.ends.push(act);
  }

  dispose(): void {
    for (const end of this.ends) end();
    this.seen.disconnect();
    if (this.stage?.element.parentElement === this.room) this.stage.element.remove();
  }
}

/** What a form shows where nobody wrote anything is what it says when it is sent, for whatever the step cannot do without. */
function exampleOf(step: Step, said: Readonly<Record<string, unknown>>): Record<string, unknown> {
  return Object.fromEntries(
    Object.entries(step.fields).flatMap(([name, field]) =>
      field.needed === true &&
      said[name] === undefined &&
      ['number', 'triple', 'colour'].includes(field.kind) &&
      step.example[name] !== undefined
        ? [[name, step.example[name]]]
        : [],
    ),
  );
}

export { meant };
