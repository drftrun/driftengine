import { describe, expect, it } from 'vitest';
import { Camera } from '@driftengine/core';
import type { RendererApi } from '@driftengine/core';
import type { UiPass } from '@driftengine/ui2d/interface';
import { createProject } from '../project/create.ts';
import type { HudItem, ProjectData, ScreenData, ScreenNode } from '../project/types.ts';
import { NO_INPUT } from '../runtime/input.ts';
import { Play } from '../runtime/play.ts';
import { Interface } from './layer.ts';
import type { Part } from './parts.ts';

/** A renderer that has a size and keeps the passes it was given, with which of them were drawn since it was last asked. */
function page(width = 1280, height = 720) {
  const passes: UiPass[] = [];
  const drawn: string[] = [];
  const renderer = {
    cssWidth: width,
    cssHeight: height,
    resolutionScale: 1,
    quality: { maxDevicePixelRatio: 2 },
    registerPass: (pass: UiPass) => passes.push(pass) - 1,
    unregisterPass: () => undefined,
    drawPass: (handle: number) => drawn.push(passes[handle]?.label ?? ''),
  };
  return { renderer: renderer as unknown as RendererApi, passes, drawn };
}

function open(
  screens: ProjectData['screens'],
  size: readonly [number, number] = [1280, 720],
  change: (project: ProjectData) => void = () => undefined,
) {
  const project = createProject('Test');
  project.game.variables = { coins: 5, volume: 0.5, music: false };
  project.screens = screens;
  change(project);
  const play = new Play({ project, scene: 'main' });
  const { renderer, drawn, passes } = page(...size);
  const face = new Interface(renderer, { read: async () => null }, () => undefined);
  const said: string[] = [];
  const hud: string[] = [];
  face.calls = {
    press: (word) => said.push(word),
    hud: (message, action) => hud.push(`${message}|${action}`),
  };
  const camera = new Camera();
  camera.updateMatrices(size[0] / size[1]);
  const frame = (seconds = 1 / 60): void => face.update(play, camera, 1, seconds);
  const settle = (): void => {
    for (let i = 0; i < 60; i += 1) frame();
  };
  const parts = (id: string): readonly Part[] =>
    face.laid.find((one) => one.made.id === id && !one.leaving)?.made.all ?? [];
  /** The middle of a part, in CSS pixels. */
  const at = (id: string, find: (part: Part) => boolean): readonly [number, number] => {
    const { made } = face.laid.find((one) => one.made.id === id) as (typeof face.laid)[number];
    const { x, y, w, h } = (made.all.find(find) as Part).ui.rect;
    return [(x + w / 2) * made.scale, (y + h / 2) * made.scale];
  };
  const click = (x: number, y: number): void => {
    face.point(x, y, true, true);
    face.point(x, y, false, false);
  };
  return { play, face, said, hud, frame, settle, parts, at, click, drawn, passes, camera };
}

const menu = (children: ScreenNode[], more: Partial<ScreenData> = {}): ScreenData => ({
  name: 'Menu',
  holds: true,
  shown: true,
  root: { type: 'panel', width: 420, children },
  ...more,
});
const called = (text: string) => (part: Part) => part.node['text'] === text && part.own;

describe('a screen that is laid out', () => {
  const long: ScreenNode[] = [
    { type: 'text', style: 'title', text: 'Supplies' },
    { type: 'text', text: 'What is in the crates came with the last boat and was not counted.' },
    ...Array.from({ length: 8 }, (_, i): ScreenNode => ({ type: 'button', text: `Crate ${i}` })),
  ];

  it('FITS WHEREVER IT IS SHOWN: what was made on a desk is whole on a phone, either way up', () => {
    for (const size of [
      [1280, 720],
      [823, 384],
      [384, 823],
    ] as const) {
      const { frame, parts, face } = open({ menu: menu(long) }, size);
      frame();
      const scale = face.laid[0]?.made.scale as number;
      for (const { ui } of parts('menu')) {
        expect(ui.rect.x * scale).toBeGreaterThanOrEqual(-0.5);
        expect(ui.rect.y * scale).toBeGreaterThanOrEqual(-0.5);
        expect((ui.rect.x + ui.rect.w) * scale).toBeLessThanOrEqual(size[0] + 0.5);
        expect((ui.rect.y + ui.rect.h) * scale).toBeLessThanOrEqual(size[1] + 0.5);
      }
    }
  });

  it('breaks its words where the panel ends, and makes room for the lines', () => {
    const { frame, parts } = open({ menu: menu(long) });
    frame();
    const text = parts('menu').find((one) => one.text?.words.text.startsWith('What')) as Part;
    expect(text.text?.lines.lines).toBeGreaterThan(1);
    expect(text.ui.rect.h).toBe((text.text?.lines.lines ?? 0) * (text.text?.tall ?? 0));
    expect(text.ui.rect.w).toBeLessThanOrEqual(420 - 40);
  });

  it('keeps what it holds out from under a notch, and its shade under it', () => {
    const { frame, parts, face } = open(
      {
        menu: menu([], {
          scales: 'none',
          root: {
            type: 'panel',
            width: 'grow',
            height: 'grow',
            padding: 0,
            align: 'start',
            children: [{ type: 'button', text: 'A' }],
          },
        }),
      },
      [800, 400],
    );
    face.setSafe(44, 0, 0, 21);
    frame();
    const [root, button] = parts('menu') as [Part, Part];
    expect([root.ui.rect.x, root.ui.rect.w, root.ui.rect.h]).toEqual([0, 800, 400]);
    expect(button.ui.rect.x).toBe(44);
  });

  it('gives what is in a panel all its width, but what asked for a number gets the number', () => {
    const { frame, parts } = open({
      menu: menu([
        { type: 'button', text: 'A' },
        { type: 'button', text: 'B', width: 90 },
      ]),
    });
    frame();
    const [root, a, b] = parts('menu').filter((one) => one.own) as [Part, Part, Part];
    expect([root.ui.rect.w, a.ui.rect.w, b.ui.rect.w]).toEqual([420, 380, 90]);
  });

  it('shows what its values are now, and what a condition lets it', () => {
    const { frame, parts, play } = open({
      menu: menu([
        { type: 'text', text: '{coins} coins, {jump} to jump' },
        {
          type: 'text',
          text: 'Too few',
          if: [{ type: 'variable', variable: 'coins', is: '<', value: 3 }],
        },
      ]),
    });
    frame();
    const [, coins, few] = parts('menu') as [Part, Part, Part];
    expect(coins.text?.words.text).toBe('5 coins, Space to jump');
    expect(few.ui.hidden).toBe(true);
    play.setVariable('coins', 1);
    frame();
    expect(coins.text?.words.text).toBe('1 coins, Space to jump');
    expect([few.ui.hidden, few.ui.rect.h > 0]).toEqual([false, true]);
  });
});

describe('a pointer on a screen', () => {
  const buy: ScreenNode = {
    type: 'button',
    text: 'Buy',
    if: [{ type: 'variable', variable: 'coins', is: '>=', value: 3 }],
  };

  it('PRESSES WHAT IT WENT DOWN AND CAME UP ON, and nothing that is pale', () => {
    const { frame, at, click, face, said, play } = open({
      menu: menu([buy, { type: 'button', text: 'Leave' }]),
    });
    frame();
    const [x, y] = at('menu', called('Buy'));
    click(x, y);
    expect(said).toEqual(['screen:menu:0::']);
    /* Down on one and up on another is nobody's press. */
    face.point(x, y, true, true);
    face.point(...at('menu', called('Leave')), false, false);
    expect(said).toHaveLength(1);
    play.setVariable('coins', 0);
    frame();
    click(x, y);
    expect(said).toHaveLength(1);
  });

  it('IS THE SCREEN’S ALL OVER IT WHERE IT HOLDS THE GAME, and the game’s where nothing is pressed', () => {
    const held = open({ menu: menu([buy]) });
    held.frame();
    expect(held.face.point(3, 3, true, true)).toBe(true);
    const over = open({ menu: menu([buy], { holds: false }) });
    over.frame();
    expect(over.face.point(3, 3, true, true)).toBe(false);
    expect(over.face.point(...over.at('menu', called('Buy')), true, true)).toBe(true);
  });

  it('keeps hold of a slider past its end, and asks once for each step it makes', () => {
    const { frame, at, face, said } = open({
      menu: menu([{ type: 'slider', variable: 'volume', step: 0.5, width: 200 }]),
    });
    frame();
    const [x, y] = at('menu', (part) => part.type === 'slider');
    face.point(x - 90, y, true, true);
    face.point(x - 88, y, true, false);
    face.point(x + 400, y + 300, true, false);
    face.point(x + 400, y + 300, false, false);
    expect(said).toEqual(['screen:menu:0:0:', 'screen:menu:0:1:']);
  });

  it('SCROLLS A LIST UNDER A FINGER, and presses nothing as it does', () => {
    const { frame, at, face, said, parts, settle, click } = open({
      menu: menu([
        {
          type: 'list',
          height: 100,
          children: Array.from({ length: 9 }, (_, i): ScreenNode => ({
            type: 'button',
            text: `${i}`,
          })),
        },
      ]),
    });
    settle();
    const [x, y] = at('menu', called('1'));
    face.point(x, y, true, true);
    face.point(x, y - 30, true, false);
    face.point(x, y - 60, true, false);
    /* What it went down on went along with it, and is still under it as it comes up. */
    frame();
    face.point(x, y - 60, false, false);
    expect(said).toEqual([]);
    expect(parts('menu')[1]?.ui.scrollY).toBe(60);
    /* What is scrolled out of it is not under the pointer, wherever it would have been. */
    click(...at('menu', called('8')));
    expect(said).toEqual([]);
  });
});

describe('the keys on a screen that holds the game', () => {
  it('GO THROUGH WHAT CAN BE PRESSED, past what cannot, and an arrow moves a slider', () => {
    const { frame, face, said } = open({
      menu: menu([
        {
          type: 'button',
          text: 'Pale',
          if: [{ type: 'variable', variable: 'coins', is: '>', value: 99 }],
        },
        { type: 'slider', variable: 'volume', step: 0.25 },
        { type: 'button', text: 'Leave' },
      ]),
    });
    frame();
    for (const key of ['ArrowDown', 'ArrowRight', 'ArrowDown', 'Enter']) face.key(key, false);
    expect(said).toEqual(['screen:menu:1:0.75:', 'screen:menu:2::']);
  });

  it('bring what they go to into what is seen of a list', () => {
    const { settle, face, parts, frame } = open({
      menu: menu([
        {
          type: 'list',
          height: 100,
          children: Array.from({ length: 9 }, (_, i): ScreenNode => ({
            type: 'button',
            text: `${i}`,
          })),
        },
      ]),
    });
    settle();
    for (let i = 0; i < 9; i += 1) {
      face.key('ArrowDown', false);
      frame();
    }
    const [, list] = parts('menu') as [Part, Part];
    const last = list.parts.at(-1) as Part;
    expect(last.ui.rect.y + last.ui.rect.h).toBeLessThanOrEqual(list.ui.rect.y + 100);
  });

  it('are the game’s where nothing holds it, and Escape closes what may be closed', () => {
    const free = open({ menu: menu([], { holds: false }) });
    free.frame();
    expect([free.face.key('Enter', false), free.face.back()]).toEqual([false, false]);
    const held = open({ menu: menu([]) });
    held.frame();
    expect(held.face.back()).toBe(true);
    expect(held.play.screens.held).toBeNull();
    const kept = open({ menu: menu([], { back: false }) });
    kept.frame();
    kept.face.back();
    expect(kept.play.screens.held).toBe('menu');
  });
});

describe('which screens are drawn, and where', () => {
  it('COMES IN AND GOES OUT, over the frame, or in it where a shader covers the picture', () => {
    const { play, face, frame, settle, drawn } = open({
      over: menu([], { holds: false }),
      clean: menu([], { holds: false, under: false }),
    });
    settle();
    face.drawOver();
    expect(drawn.splice(0)).toEqual(['interface over']);
    face.drawUnder(1);
    face.drawOver();
    expect(drawn.splice(0)).toEqual(['interface under', 'interface over']);
    play.screens.show('over', false);
    play.screens.show('clean', false);
    frame();
    face.drawOver();
    expect(drawn.splice(0)).toEqual(['interface over']);
    settle();
    face.drawOver();
    expect(drawn).toEqual([]);
  });

  it('shows an editor the one it works on, whether it is up or not, and none of them otherwise', () => {
    const { face, frame } = open({ a: menu([]), b: menu([], { shown: false }) });
    face.showing = { only: 'b' };
    frame();
    expect(face.laid.map((one) => one.made.id)).toEqual(['b']);
    face.showing = 'none';
    frame();
    expect(face.laid).toEqual([]);
  });
});

describe('a screen in the world', () => {
  const sign = (change: (project: ProjectData) => void = () => undefined) =>
    open(
      { sign: menu([{ type: 'button', text: 'Open' }], { holds: false, shown: false }) },
      [1000, 1000],
      (project) => {
        const main = project.scenes['main'] as NonNullable<(typeof project.scenes)[string]>;
        main.entities['sign'] = {
          name: 'Sign',
          position: [0, 0, -2],
          components: { display: { screen: 'sign', width: 1, faces: false, reach: 50 } },
        };
        change(project);
      },
    );
  const ray = (x: number, until = 100) => ({ origin: [0, 0, 0], direction: [x, 0, -1], until });

  it('IS PRESSED ALONG A LINE FROM THE EYE, about the thing it is on, unless a wall is before it', () => {
    const { face, frame, said } = sign();
    frame();
    face.aim(ray(0));
    expect(face.point(0, 0, true, true)).toBe(true);
    face.point(0, 0, false, false);
    expect(said).toEqual(['screen:sign:0::sign']);
    face.aim(ray(0, 1));
    expect(face.point(0, 0, true, true)).toBe(false);
    face.aim(ray(2));
    expect(face.point(0, 0, true, true)).toBe(false);
  });

  it('is not seen from behind, nor from farther than it says', () => {
    const turned = sign((project) => {
      const thing = project.scenes['main']?.entities['sign'];
      if (thing !== undefined) thing.rotation = [0, 180, 0];
    });
    turned.frame();
    turned.face.drawWorld(turned.camera, 1);
    expect(turned.drawn).toEqual([]);
    const { face, frame, drawn, camera } = sign();
    frame();
    face.drawWorld(camera, 1);
    expect(drawn.splice(0)).toEqual(['interface world']);
    camera.position[2] = 60;
    camera.updateMatrices(1);
    frame();
    face.drawWorld(camera, 1);
    expect(drawn).toEqual([]);
  });

  it('shows what the thing it hangs from has, until that is gone', () => {
    const { frame, face, play } = sign((project) => {
      const main = project.scenes['main'] as NonNullable<(typeof project.scenes)[string]>;
      main.entities['guard'] = { name: 'Guard', components: { health: { amount: 8 } } };
      (main.entities['sign'] as { parent?: string }).parent = 'guard';
      project.screens['sign'] = {
        name: 'Over a head',
        root: { type: 'text', text: '{health.left} of {health.amount}' },
      };
    });
    play.step(NO_INPUT);
    frame();
    const words = (): string => face.displayed('sign')?.all[0]?.text?.words.text ?? '';
    expect(words()).toBe('8 of 8');
    play.rules.perform([{ type: 'damage', who: 'guard', amount: 3 }], { self: null, other: null });
    frame();
    expect(words()).toBe('5 of 8');
  });
});

describe('the HUD of a scene, drawn by the engine', () => {
  const hud = (items: Record<string, HudItem>, size: readonly [number, number] = [1280, 720]) =>
    open({}, size, (project) => {
      project.game.settings['hud'] = 'engine';
      (project.scenes['main'] as NonNullable<(typeof project.scenes)[string]>).hud = items;
    });

  it('STANDS WHERE THE PAGE PUTS IT: so far from its edge, in the middle of it, and clear of a notch', () => {
    const { face, frame } = hud({
      left: { type: 'bar', value: 'coins', most: 10, width: 200, x: 24, y: 24 },
      right: {
        type: 'bar',
        value: 'coins',
        most: 10,
        width: 200,
        x: 30,
        y: 40,
        at: 'bottom-right',
      },
      middle: { type: 'cross', kind: 'dot', size: 8 },
      top: { type: 'picture', file: null, width: 100, at: 'top', x: 34, y: 10 },
    });
    frame();
    const at = (id: string): readonly number[] => {
      const { x, y, made } = face.hud.item(id) as NonNullable<ReturnType<typeof face.hud.item>>;
      return [x, y, made.root.ui.rect.w];
    };
    expect(at('left')).toEqual([24, 24, 200]);
    expect(at('right')).toEqual([1280 - 200 - 30, 720 - 16 - 40, 200]);
    expect(at('middle')).toEqual([636, 356, 8]);
    face.setSafe(50, 0, 0, 0);
    frame();
    expect(at('left')[0]).toBe(50);
  });

  it('is shown and hidden by the rules that name it, and its button says its message', () => {
    const {
      face,
      frame,
      play,
      hud: pressed,
      click,
    } = hud({
      go: { type: 'button', text: 'Go', message: 'go', action: 'jump', at: 'top-left', x: 0, y: 0 },
      late: { type: 'text', text: 'Late', shown: false },
    });
    frame();
    expect(face.hud.item('late')?.shown).toBe(false);
    play.screens.show('late', true);
    frame();
    expect(face.hud.item('late')?.shown).toBe(true);
    click(12, 12);
    expect(pressed).toEqual(['go|jump']);
  });

  it('is nothing at all in a game whose page draws it', () => {
    const { face, frame, drawn } = open({}, [1280, 720], (project) => {
      (project.scenes['main'] as NonNullable<(typeof project.scenes)[string]>).hud = {
        score: { type: 'counter' },
      };
    });
    frame();
    face.drawOver();
    expect(drawn).toEqual([]);
  });
});
