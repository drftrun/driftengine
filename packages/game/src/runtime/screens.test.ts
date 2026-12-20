import { describe, expect, it } from 'vitest';
import { createProject } from '../project/create.ts';
import type { ProjectData, ScreenNode, Rule, ScreenData, VariableValue } from '../project/types.ts';
import { compileScripts, linkScripts } from './compile.ts';
import { NO_INPUT } from './input.ts';
import type { InputFrame } from './input.ts';
import { Memento } from './memento.ts';
import { Play } from './play.ts';
import { pressWord, slid } from './screens.ts';
import { DriftScripts } from './scriptHost.ts';
import { seatFor } from './seats.ts';
import { tryOut } from './tryOut.ts';

const SHOP: ScreenData = {
  name: 'Shop',
  holds: true,
  root: {
    type: 'column',
    children: [
      { type: 'text', text: 'You have {coins} coins.' },
      {
        type: 'button',
        text: 'A potion',
        if: [{ type: 'variable', variable: 'coins', is: '>=', value: 5 }],
        do: [
          { type: 'add', variable: 'coins', amount: -5 },
          { type: 'add', variable: 'potions', amount: 1 },
        ],
      },
      { type: 'toggle', text: 'Music', variable: 'music' },
      { type: 'slider', variable: 'volume', step: 0.1, do: [{ type: 'send', message: 'louder' }] },
      { type: 'button', text: 'Leave', do: [{ type: 'screen', item: 'shop', how: 'hide' }] },
      {
        type: 'button',
        text: 'Later',
        do: [
          { type: 'wait', seconds: 0.1 },
          { type: 'screen', item: 'shop', how: 'hide' },
        ],
      },
    ],
  },
};
const [POTION, MUSIC, VOLUME, LEAVE, LATER] = [1, 2, 3, 4, 5].map((i) => [i]) as [
  number[],
  number[],
  number[],
  number[],
  number[],
];

const OPEN: Rule = {
  when: { type: 'message', message: 'open' },
  do: [{ type: 'screen', item: 'shop', how: 'toggle' }],
};

function game(
  variables: Record<string, VariableValue> = {},
  more: Partial<ProjectData['screens']> = {},
): ProjectData {
  const project = createProject('Shop');
  project.game.variables = { coins: 7, potions: 0, music: true, volume: 0.5, ...variables };
  project.screens = { shop: SHOP, ...more } as ProjectData['screens'];
  (project.scenes['main'] as NonNullable<(typeof project.scenes)[string]>).rules = [OPEN];
  return project;
}
const saying = (...said: string[]): InputFrame => ({ ...NO_INPUT, said });
const run = (project = game()): Play => new Play({ project, scene: 'main' });

describe('a screen in a run', () => {
  it('IS PRESSED BY A WORD: what it costs is taken, and no more once it is pale', () => {
    const play = run();
    play.step(saying('open'));
    expect(play.screens.isUp('shop')).toBe(true);
    play.step(saying(pressWord('shop', POTION)));
    expect([play.number('coins'), play.number('potions')]).toEqual([2, 1]);
    play.step(saying(pressWord('shop', POTION)));
    expect([play.number('coins'), play.number('potions')]).toEqual([2, 1]);
  });

  it('cannot be pressed where it is not up, nor where there is nothing to press', () => {
    const play = run();
    play.step(saying(pressWord('shop', POTION)));
    play.step(saying('open', pressWord('shop', [0]), pressWord('shop', [40]), pressWord('no', [])));
    expect(play.number('potions')).toBe(0);
    expect(play.takeCues().filter((one) => one.kind === 'log')).toEqual([]);
  });

  it('HOLDS THE GAME: nothing falls and no time goes by until it is closed', () => {
    const project = game();
    const main = project.scenes['main'] as NonNullable<(typeof project.scenes)[string]>;
    main.entities['ball'] = {
      name: 'Ball',
      position: [0, 20, 0],
      components: { shape: { kind: 'sphere' }, body: { kind: 'loose' } },
    };
    main.rules = [
      OPEN,
      { when: { type: 'after', seconds: 0.5 }, do: [{ type: 'set', variable: 'late', value: 1 }] },
    ];
    const play = run(project);
    for (let i = 0; i < 10; i += 1) play.step(NO_INPUT);
    play.step(saying('open'));
    const [height, tick] = [play.find('ball')?.y, play.tick];
    for (let i = 0; i < 120; i += 1) play.step(NO_INPUT);
    expect([play.find('ball')?.y, play.tick, play.number('late')]).toEqual([height, tick, 0]);
    play.step(saying(pressWord('shop', LEAVE)));
    for (let i = 0; i < 30; i += 1) play.step(NO_INPUT);
    expect(play.find('ball')?.y).toBeLessThan(height as number);
    expect(play.number('late')).toBe(1);
  });

  it('lets a wait of its own go by while it holds, and not one of the game’s', () => {
    const play = run();
    play.step(saying('open'));
    play.step(saying(pressWord('shop', LATER)));
    for (let i = 0; i < 4; i += 1) play.step(NO_INPUT);
    expect(play.screens.isUp('shop')).toBe(true);
    for (let i = 0; i < 4; i += 1) play.step(NO_INPUT);
    expect(play.screens.isUp('shop')).toBe(false);
  });

  it('hears a button of the game while it holds, so that the key that opened it closes it', () => {
    const project = game();
    (project.scenes['main'] as NonNullable<(typeof project.scenes)[string]>).rules = [
      {
        when: { type: 'press', action: 'use' },
        do: [{ type: 'screen', item: 'shop', how: 'toggle' }],
      },
    ];
    const play = run(project);
    const use: InputFrame = { ...NO_INPUT, pressed: new Set(['use']) };
    play.step(use);
    expect(play.screens.held).toBe('shop');
    play.step(use);
    expect(play.screens.held).toBeNull();
  });

  it('turns a variable on and off, and slides one as its file allows, with what follows', () => {
    const project = game();
    (project.scenes['main'] as NonNullable<(typeof project.scenes)[string]>).rules = [
      OPEN,
      { when: { type: 'message', message: 'louder' }, do: [{ type: 'add', variable: 'heard' }] },
    ];
    const play = run(project);
    play.step(saying('open', pressWord('shop', MUSIC)));
    /* Both words of one step: it is opened by the time the events of that step are heard, and pressed in the next. */
    expect(play.value('music')).toBe(true);
    play.step(saying(pressWord('shop', MUSIC), pressWord('shop', VOLUME, 0.72)));
    expect(play.value('music')).toBe(false);
    expect(play.number('volume')).toBe(0.7);
    play.step(saying(pressWord('shop', VOLUME, 99)));
    expect(play.number('volume')).toBe(1);
    /* Set to what it is already, nothing happened. */
    play.step(saying(pressWord('shop', VOLUME, 1)));
    expect(play.number('heard')).toBe(2);
  });

  it('slides from high to low, and to anywhere where it has no steps', () => {
    expect(slid({ type: 'slider', from: 10, to: 0, step: 4 }, 3)).toBe(2);
    expect(slid({ type: 'slider', from: 0, to: 1, step: 0 }, 0.123)).toBe(0.123);
  });
});

describe('which screens are up', () => {
  const hud: ScreenData = { name: 'Over', shown: true, root: { type: 'text' } };

  it('ARE THOSE THE SCENE BEGINS WITH, in every scene or in the one that is said', () => {
    const play = run(
      game({}, { hud, other: { ...hud, scene: 'cave' }, here: { ...hud, scene: 'main' } }),
    );
    expect(play.screens.up()).toEqual(['hud', 'here']);
  });

  it('have the one that holds the game over the rest, and the one opened last over another', () => {
    const play = run(game({}, { hud, map: { ...hud, shown: false, holds: true } }));
    play.screens.show('map', true);
    play.screens.show('shop', true);
    expect(play.screens.up()).toEqual(['hud', 'map', 'shop']);
    expect(play.screens.held).toBe('shop');
    play.screens.show('shop', false);
    play.screens.show('shop', true);
    play.screens.show('map', false);
    play.screens.show('map', true);
    expect(play.screens.held).toBe('map');
  });

  it('are put back with the run', () => {
    const play = run();
    play.step(saying('open'));
    const then = Memento.of(play);
    play.step(saying(pressWord('shop', LEAVE)));
    expect(play.screens.held).toBeNull();
    then.restore();
    expect(play.screens.held).toBe('shop');
  });
});

describe('a screen where several play', () => {
  it('IS SHOWN TO WHO OPENED IT, holds nobody, and takes what it costs from them alone', () => {
    const project = game();
    project.game.online = { players: 2, each: ['coins', 'potions'] };
    const play = new Play({
      project,
      scene: 'main',
      seats: [seatFor(1, 'Ana'), seatFor(2, 'Kio')],
      role: 'together',
    });
    const [ana, kio] = play.seats as [(typeof play.seats)[number], (typeof play.seats)[number]];
    kio.input = saying('open');
    play.step(NO_INPUT);
    expect([play.screens.isUp('shop', ana), play.screens.isUp('shop', kio)]).toEqual([false, true]);
    expect(play.screens.held).toBeNull();
    kio.input = saying(pressWord('shop', POTION));
    play.step(saying(pressWord('shop', POTION)));
    expect([ana.own.get('coins'), kio.own.get('coins')]).toEqual([7, 2]);
    play.screens.show('shop', true, ana);
    expect([play.screens.isUp('shop', ana), play.screens.held]).toEqual([true, null]);
    play.screens.show('shop', false);
    expect([play.screens.isUp('shop', ana), play.screens.isUp('shop', kio)]).toEqual([
      false,
      false,
    ]);
  });

  it('has the one somebody opened again over the one they opened since', () => {
    const plain: ScreenData = { name: 'Plain', root: { type: 'text' } };
    const project = game({}, { map: plain, notes: plain });
    project.game.online = { players: 2 };
    const seats = [seatFor(1, 'Ana'), seatFor(2, 'Kio')];
    const play = new Play({ project, scene: 'main', seats, role: 'together' });
    for (const id of ['notes', 'map', 'notes']) play.screens.show(id, true, play.me);
    expect(play.screens.up()).toEqual(['map', 'notes']);
  });
});

describe('a screen on a thing', () => {
  it('is pressed where it stands, whether or not it is up, and is about that thing', () => {
    const project = game(
      {},
      {
        hatch: {
          name: 'Hatch',
          root: { type: 'button', text: 'Open', do: [{ type: 'show', who: 'self', how: 'hide' }] },
        },
      },
    );
    const main = project.scenes['main'] as NonNullable<(typeof project.scenes)[string]>;
    for (const id of ['left', 'right'])
      main.entities[id] = { name: id, components: { display: { screen: 'hatch' } } };
    const play = run(project);
    play.step(saying(pressWord('hatch', [], null, 'right')));
    expect([play.find('left')?.shown, play.find('right')?.shown]).toEqual([true, false]);
  });

  it('is not pressed from farther than it says', () => {
    const project = game(
      {},
      {
        hatch: {
          name: 'Hatch',
          root: { type: 'button', do: [{ type: 'add', variable: 'coins' }] },
        },
      },
    );
    const main = project.scenes['main'] as NonNullable<(typeof project.scenes)[string]>;
    main.entities['far'] = {
      name: 'Far',
      position: [6, 0, 0],
      components: { display: { screen: 'hatch' } },
    };
    const play = run(project);
    play.step(saying(pressWord('hatch', [], null, 'far')));
    expect(play.number('coins')).toBe(7);
    play.write(play.find('far') as NonNullable<ReturnType<typeof play.find>>, 'display.reach', 9);
    play.step(saying(pressWord('hatch', [], null, 'far')));
    expect(play.number('coins')).toBe(8);
  });
});

describe('a script', () => {
  it('SHOWS A SCREEN AND HIDES IT, and knows whether it is there', async () => {
    const source = `import { showScreen, hideScreen, screenShown, setNumber, seconds } from "drift/game"

system Opens {
    update {
        if game.seconds() > 0.5 {
            game.hideScreen("map")
        } else if game.screenShown("map") {
            game.setNumber("seen", 1)
        } else {
            game.showScreen("map")
        }
    }
}
`;
    const { scripts, diagnostics } = await compileScripts({ 'scripts/opens.drs': source });
    expect(diagnostics).toEqual([]);
    const project = game({}, { map: { name: 'Map', root: { type: 'text' } } });
    const play = new Play({
      project,
      scene: 'main',
      scripts: new DriftScripts(await linkScripts(scripts)),
    });
    for (let i = 0; i < 5; i += 1) play.step(NO_INPUT);
    expect([play.screens.isUp('map'), play.number('seen')]).toEqual([true, 1]);
    for (let i = 0; i < 40; i += 1) play.step(NO_INPUT);
    expect(play.screens.isUp('map')).toBe(false);
  });
});

describe('a run without a picture', () => {
  it('PRESSES BY THE WORDS ON A BUTTON, and reads what a screen says', () => {
    const project = game({ coins: 5 });
    const main = project.scenes['main'] as NonNullable<(typeof project.scenes)[string]>;
    main.rules = [{ when: { type: 'start' }, do: [{ type: 'screen', item: 'shop' }] }];
    const tried = tryOut(project, {
      seconds: 1,
      inputs: [
        { at: 0.1, press: 'a potion' },
        { at: 0.3, press: 'A sword' },
        { at: 0.5, press: 'Leave' },
      ],
    });
    expect(tried.variables).toMatchObject({ coins: 0, potions: 1 });
    expect(tried.text).toMatch(
      /shop came up: You have 5 coins\. \[A potion\] \[Music\] \[Slider\]/,
    );
    expect(tried.text).toMatch(/nothing that is up says “A sword”/);
    expect(tried.text).toMatch(/the screen shop went/);
  });

  it('CALLS A CARD BY ITS NAME, and neither says nor presses what is not there', () => {
    const off = [{ type: 'variable', variable: 'coins', is: '=', value: 0 }];
    const card = (name: string, more: Partial<ScreenNode> = {}): ScreenNode => ({
      type: 'button',
      do: [{ type: 'add', variable: 'bought', amount: 1 }],
      children: [
        { type: 'text', text: name },
        { type: 'text', text: 'Sold', if: off },
        { type: 'text', text: '5 coins' },
      ],
      ...more,
    });
    const project = game(
      { coins: 5, bought: 0 },
      {
        shop: {
          name: 'Shop',
          shown: true,
          root: {
            type: 'column',
            children: [
              card('Rope'),
              card('Bread', { if: off, otherwise: 'hide' }),
              { type: 'column', if: off, children: [card('Lamp')] },
            ],
          },
        },
      },
    );
    const tried = tryOut(project, {
      seconds: 1,
      inputs: ['Rope', 'Bread', 'Lamp', 'Ro'].map((press, i) => ({ at: 0.1 * (i + 1), press })),
    });
    expect(tried.text).toContain('shop is up from the start: [Rope 5 coins]\n');
    expect(tried.variables).toMatchObject({ bought: 1 });
    for (const name of ['Bread', 'Lamp', 'Ro'])
      expect(tried.text).toContain(`nothing that is up says “${name}”`);
  });
});
