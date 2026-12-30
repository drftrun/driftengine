/** Baked light in the world's panel: made with a press, looked at by itself, and told when the scene has moved on from it. */
import type { GameView, LightShown } from '@driftengine/game/player';
import type { Play } from '@driftengine/game';
import type { LightBefore } from '@driftengine/light';
import type { Session } from '../session.ts';
import { fill, h } from '../ui/dom.ts';
import type { Child } from '../ui/dom.ts';
import { icon } from '../ui/icons.ts';
import { tell } from '../ui/popover.ts';

/** What the card needs of the view: the scene as it is shown, and what draws it. */
export interface LitView {
  readonly view: GameView;
  readonly play: Play;
}

const WAYS: readonly (readonly [LightShown, string, string])[] = [
  ['all', 'Scene', 'The scene as it is played'],
  ['alone', 'Light', 'The light by itself, on white'],
  ['points', 'Points', 'The points it is kept in, a field for each'],
];
/** How many rays: to look at, and to keep. */
const QUICK = 32;
const GOOD = 256;

export class LightCard {
  readonly element = h('div', { class: 'lit' });
  private going: { readonly stop: AbortController; says: string; done: number } | null = null;

  /** What the last bake of each scene left, for as long as the project is open. */
  private readonly before = new Map<string, LightBefore>();
  private said = '';

  constructor(
    private readonly session: Session,
    private readonly at: () => LitView | null,
  ) {
    /* How old it is changes with every hand's breadth something is moved, and is only worth saying once it has stopped. */
    setInterval(() => this.element.isConnected && this.going === null && this.draw(), 1000);
  }

  /** Bake the scene that is open. Answers what is to be said of it, for whoever asked: a button, or an agent. */
  async bake(rays: number, isWhole: boolean): Promise<string> {
    const { session } = this;
    const [part, scene] = session.place;
    const world = part === 'scenes' ? session.project.scenes[scene as string]?.world : undefined;
    const lit = this.at();
    if (world === undefined || lit === null || scene === undefined)
      throw new Error('Open a scene first: its light is baked, and not a prefab’s');
    if (this.going !== null) throw new Error('Its light is being baked already');
    const stop = new AbortController();
    this.going = { stop, says: 'Beginning', done: 0 };
    this.draw(true);
    try {
      const { bakeScene } = await import('./bakeScene.ts');
      const made = await bakeScene(lit.play, lit.view, {
        rays,
        before: isWhole ? undefined : this.before.get(scene),
        signal: stop.signal,
        progress: (says, done) => {
          if (this.going === null) return;
          Object.assign(this.going, { says, done });
          this.draw();
        },
      });
      this.before.set(scene, made.before);
      const file = new Blob([made.bytes.slice()]);
      const known =
        typeof world['bakedLight'] === 'string' &&
        session.project.assets[world['bakedLight']] !== undefined
          ? world['bakedLight']
          : null;
      if (known === null) {
        const path = await session.addAsset(`${scene}-light.drft`, file, 'model');
        session.change({
          label: 'Bake the light',
          edits: [{ set: ['scenes', scene, 'world', 'bakedLight'], to: path }],
        });
      } else {
        await session.putFile(known, file);
        session.change({
          label: 'Bake the light again',
          edits: [{ set: ['assets', known, 'size'], to: file.size }],
        });
      }
      const { texels, seconds } = made.made;
      const share =
        made.traced < texels
          ? `, ${Math.max(1, Math.round((made.traced / texels) * 100))}% of them traced again`
          : '';
      return `${texels.toLocaleString('en')} points of light in ${seconds} s${share}, ${(file.size / 1e6).toFixed(1)} MB${made.notes.length === 0 ? '' : `. ${made.notes.slice(0, 3).join('. ')}`}`;
    } finally {
      this.going = null;
      this.draw(true);
    }
  }

  private start(rays: number, isWhole: boolean): void {
    this.bake(rays, isWhole).then(
      (says) => tell(says, 'good'),
      (error: Error) => {
        if (error.name !== 'AbortError') tell(error.message, 'bad');
      },
    );
  }

  /** What is there and how old it is, in words. */
  age(): string | null {
    const lit = this.at();
    const age = lit?.view.lightAge(lit.play) ?? null;
    if (age === null) return null;
    const many = (n: number, one: string, all: string): string[] =>
      n === 0 ? [] : [`${n} ${n === 1 ? one : all}`];
    const older = [
      ...many(age.changed.length, 'thing was changed', 'things were changed'),
      ...many(age.fresh.length, 'is new', 'are new'),
      ...many(age.lamps.length, 'lamp is another', 'lamps are others'),
      ...(age.isSkyOld ? ['the sky is another'] : []),
    ];
    return older.length === 0
      ? 'As the scene is now.'
      : `Older than the scene: ${older.join(', ')}. What changed is lit as it goes.`;
  }

  draw(isNew = false): void {
    const { going } = this;
    const age = going === null ? this.age() : null;
    const shown = this.at()?.view.baked.shown ?? 'all';
    const said = JSON.stringify([
      going?.says,
      going === null ? 0 : Math.round(going.done * 100),
      age,
      shown,
    ]);
    if (said === this.said && !isNew) return;
    this.said = said;
    fill(
      this.element,
      going === null
        ? this.resting(age, shown)
        : [
            h(
              'div',
              { class: 'lit-going', role: 'status' },
              h(
                'span',
                null,
                `${going.says}${going.done > 0 && going.done < 1 ? `, ${Math.round(going.done * 100)}%` : ''}`,
              ),
              h(
                'button',
                {
                  class: 'button is-small',
                  on: {
                    click: () =>
                      going.stop.abort(Object.assign(new Error('stopped'), { name: 'AbortError' })),
                  },
                },
                'Stop',
              ),
            ),
            h('progress', {
              attrs: { max: '1', value: String(going.done), 'aria-label': going.says },
            }),
          ],
    );
  }

  private resting(age: string | null, shown: LightShown): Child[] {
    const has = age !== null;
    return [
      h('p', { class: 'hint' }, age ?? 'None yet: everything is lit as it goes.'),
      h(
        'div',
        { class: 'lit-do' },
        h(
          'button',
          {
            class: 'button is-small is-main',
            attrs: {
              title: has
                ? 'Only what has changed since is worked out again'
                : 'A first look, in a few seconds',
            },
            on: { click: () => this.start(QUICK, false) },
          },
          icon('light', 13),
          has ? 'Bake what changed' : 'Bake the light',
        ),
        h(
          'button',
          {
            class: 'button is-small',
            attrs: { title: 'Eight times as sure, for a game that is given to somebody' },
            on: { click: () => this.start(GOOD, true) },
          },
          'Bake it for good',
        ),
      ),
      has
        ? h(
            'div',
            {
              class: 'segments',
              role: 'tablist',
              attrs: { 'aria-label': 'How the light is shown' },
            },
            WAYS.map(([way, name, title]) =>
              h(
                'button',
                {
                  role: 'tab',
                  attrs: { 'aria-selected': String(shown === way), title },
                  on: { click: () => this.look(way) },
                },
                name,
              ),
            ),
          )
        : null,
    ];
  }

  private look(as: LightShown): void {
    this.at()?.view.baked.show(as);
    this.draw(true);
  }
}
