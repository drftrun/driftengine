/**
 * A yard with every part of a screen in it: one that lies over the game, a menu that holds it, a terminal to press, a sign and
 * a bar over a head. For `game.ts`, as `?scene=screens`.
 */
import { createProject } from '@driftengine/game';
import type { EntityData, ProjectData, ScreenNode } from '@driftengine/game';

const words = (text: string, more: Partial<ScreenNode> = {}): ScreenNode => ({
  type: 'text',
  text,
  ...more,
});

export function screensYard(): ProjectData {
  const project = createProject('Screens');
  project.game.variables = {
    coins: 12,
    potions: 0,
    health: 70,
    music: true,
    hints: false,
    volume: 0.6,
    name: 'Ana',
  };
  project.game.input['bag'] = { kind: 'button', keys: ['KeyB'], touch: 'button', label: 'Bag' };
  const scene = project.scenes['main'] as NonNullable<(typeof project.scenes)[string]>;
  scene.world = { hour: 16.4, clouds: 0.3 };
  const stand = (
    name: string,
    position: [number, number, number],
    size: [number, number, number],
  ): EntityData => ({
    name,
    position,
    components: { shape: { size, color: '#3c4450', roughness: 0.6 }, body: {} },
  });
  Object.assign(scene.entities, {
    post: stand('Post', [2.6, 1, -2], [1.5, 2, 0.3]),
    terminal: {
      name: 'Terminal',
      parent: 'post',
      position: [0, 0.25, 0.16],
      components: { display: { screen: 'terminal', width: 1.3, faces: false, reach: 6 } },
    },
    guard: {
      name: 'Guard',
      position: [-2.6, 0, -1.5],
      rotation: [0, 20, 0],
      components: {
        person: { topColor: '#7a3b3b' },
        character: { control: 'none' },
        health: { amount: 8 },
      },
    },
    over: {
      name: 'Over the guard',
      parent: 'guard',
      position: [0, 2.15, 0],
      components: { display: { screen: 'over', width: 0.9 } },
    },
  });
  scene.rules = [
    {
      when: { type: 'press', action: 'bag' },
      do: [{ type: 'screen', item: 'menu', how: 'toggle' }],
    },
    {
      when: { type: 'message', message: 'hurt' },
      do: [{ type: 'damage', who: 'guard', amount: 2 }],
    },
  ];
  project.screens = {
    over: {
      name: 'Over a head',
      root: {
        type: 'column',
        align: 'center',
        gap: 4,
        children: [
          words('Guard', { bold: true }),
          {
            type: 'bar',
            value: 'health.left',
            most: 'health.amount',
            width: 160,
            height: 12,
            color: '#e5484d',
            trail: true,
          },
        ],
      },
    },
    terminal: {
      name: 'Terminal',
      root: {
        type: 'panel',
        width: 320,
        radius: 4,
        lifted: false,
        children: [
          words('TERMINAL 4', { style: 'small', color: '#6ee7b7' }),
          words('{coins} coins left'),
          {
            type: 'button',
            look: 'main',
            text: 'Hurt the guard',
            if: [{ type: 'variable', variable: 'coins', is: '>=', value: 1 }],
            do: [
              { type: 'add', variable: 'coins', amount: -1 },
              { type: 'send', message: 'hurt' },
            ],
          },
        ],
      },
    },
    hud: {
      name: 'Over the game',
      shown: true,
      root: {
        type: 'column',
        width: 'grow',
        height: 'grow',
        padding: 22,
        children: [
          {
            type: 'row',
            width: 'grow',
            align: 'start',
            justify: 'between',
            children: [
              {
                type: 'column',
                gap: 6,
                children: [
                  words('{name}', { bold: true }),
                  { type: 'bar', value: 'health', most: 100, width: 240, trail: true },
                ],
              },
              words('★ {coins}', { style: 'title' }),
            ],
          },
          { type: 'spacer' },
          {
            type: 'row',
            width: 'grow',
            justify: 'center',
            children: [
              {
                type: 'button',
                text: 'Open the bag',
                do: [{ type: 'screen', item: 'menu', how: 'show' }],
              },
            ],
          },
        ],
      },
    },
    menu: {
      name: 'Bag',
      holds: true,
      root: {
        type: 'panel',
        width: 'grow',
        height: 'grow',
        align: 'center',
        justify: 'center',
        color: '#05070b',
        opacity: 0.6,
        radius: 0,
        lineWidth: 0,
        lifted: false,
        children: [
          {
            type: 'panel',
            width: 460,
            children: [
              {
                type: 'row',
                width: 'grow',
                justify: 'between',
                children: [words('Supplies', { style: 'title' }), words('{coins} coins')],
              },
              words(
                'What is in the crates came with the last boat. Nobody has counted it since, and nobody will.',
                { color: '#b9c0cf' },
              ),
              {
                type: 'list',
                height: 150,
                children: ['Potion', 'Rope', 'Lantern', 'Bread', 'Map'].map(
                  (name, i): ScreenNode => ({
                    type: 'button',
                    width: 'grow',
                    if: [{ type: 'variable', variable: 'coins', is: '>=', value: 4 * (i + 1) }],
                    do: [
                      { type: 'add', variable: 'coins', amount: -4 * (i + 1) },
                      { type: 'add', variable: 'potions', amount: 1 },
                    ],
                    children: [words(name, { width: 'grow', bold: true }), words(`${4 * (i + 1)}`)],
                  }),
                ),
              },
              { type: 'toggle', text: 'Music', variable: 'music', width: 'grow' },
              { type: 'toggle', text: 'Hints', variable: 'hints', width: 'grow' },
              {
                type: 'row',
                width: 'grow',
                justify: 'between',
                children: [words('Volume'), { type: 'slider', variable: 'volume' }],
              },
              {
                type: 'row',
                width: 'grow',
                children: [
                  {
                    type: 'button',
                    look: 'main',
                    text: 'Leave',
                    width: 'grow',
                    do: [{ type: 'screen', item: 'menu', how: 'hide' }],
                  },
                  {
                    type: 'button',
                    look: 'quiet',
                    text: 'Help',
                    do: [{ type: 'send', message: 'help' }],
                  },
                ],
              },
            ],
          },
        ],
      },
    },
  };
  return project;
}

/** One of everything a scene can have on its screen, for holding the page's against the engine's: `?scene=hud&hud=engine`. */
export function hudYard(): ProjectData {
  const project = screensYard();
  project.screens = {};
  project.game.online = { players: 4 };
  const scene = project.scenes['main'] as NonNullable<(typeof project.scenes)[string]>;
  const { post: _post, terminal: _terminal, over: _over, ...entities } = scene.entities;
  scene.entities = {
    ...entities,
    sign: {
      name: 'Sign',
      position: [2, 2, -2],
      components: { label: { text: 'To the harbour', size: 18 } },
    },
  };
  scene.hud = {
    name: { type: 'text', text: 'The quay, {coins} coins', size: 22, at: 'top' },
    goal: {
      type: 'text',
      text: 'Find the crates\nbefore the tide',
      size: 16,
      bold: false,
      panel: true,
      at: 'left',
    },
    big: { type: 'text', text: 'Night 3', size: 60, at: 'bottom-right' },
    health: { type: 'bar', value: 'health', most: 100, label: 'Health', trail: true },
    other: {
      type: 'bar',
      value: 'health',
      most: 100,
      label: 'Kio',
      at: 'top-right',
      flip: true,
      color: '#3ecf8e',
    },
    coins: { type: 'counter', value: 'coins', y: 80, at: 'top-right' },
    book: { type: 'text', text: 'Book letters', face: 'book', at: 'bottom-left', size: 20 },
    typed: {
      type: 'text',
      text: 'Typed letters',
      face: 'typed',
      at: 'bottom-left',
      size: 16,
      y: 60,
    },
    go: { type: 'button', text: 'Cast off', message: 'go' },
    who: { type: 'players', value: 'coins', title: 'Aboard', at: 'right' },
    aim: { type: 'cross', kind: 'cross', size: 22 },
  };
  scene.rules = [
    {
      when: { type: 'message', message: 'go' },
      do: [
        { type: 'add', variable: 'coins', amount: 1 },
        { type: 'add', variable: 'health', amount: -15 },
      ],
    },
  ];
  return project;
}
