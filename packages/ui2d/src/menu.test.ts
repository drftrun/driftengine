import { ActionMap } from '@driftengine/core';
import type { InputSource } from '@driftengine/core';
import { expect, test } from 'vitest';
import { GlyphAtlas } from './glyphAtlas.ts';
import type { GlyphPainter } from './glyphAtlas.ts';
import { Menu } from './menu.ts';
import type { MenuOptions } from './menu.ts';
import { creditsPage, keyRows, pictureRows, soundRows } from './menuRows.ts';
import { UI_FLOATS, createUiBatch, resetUiBatch } from './uiBatch.ts';

const painter: GlyphPainter = {
  paint(piece, _face, size, margin) {
    const [width, height] = [(size / 2) * piece.length + margin * 2, size + margin * 2];
    const coverage = new Uint8Array(width * height).fill(255);
    return {
      width,
      height,
      left: -margin,
      top: -size - margin,
      advance: (size / 2) * piece.length,
      coverage,
      color: null,
    };
  },
  line: () => ({ ascent: 1, descent: 0 }),
};
function game(more: Partial<MenuOptions> = {}) {
  const said: string[] = [];
  const now = { level: 1, auto: false, shake: true, music: 0.5 };
  const mix = {
    bus: (name: string) => ({
      level: now[name as 'music'],
      fadeLevel: (level: number) => void (now[name as 'music'] = level),
    }),
  };
  const actions = new ActionMap({ pad: () => null } as unknown as InputSource, {
    jump: { keys: ['Space'], buttons: ['faceDown'] },
    run: { keys: ['KeyR'] },
  });
  const menu = new Menu(new GlyphAtlas(painter, { side: 1024 }), {
    actions,
    onBind: (action, lost) => said.push(`bound ${action}, lost ${lost.join(' ') || 'nothing'}`),
    pages: {
      title: {
        title: 'The Long Night',
        rows: [
          { kind: 'do', label: 'Begin', does: () => said.push('begin') },
          { kind: 'go', label: 'Settings', to: 'settings' },
          { kind: 'go', label: 'Credits', to: 'credits' },
        ],
      },
      settings: {
        title: 'Settings',
        rows: [
          { kind: 'head', label: 'Picture' },
          ...pictureRows('Quality', ['Low', 'Middle', 'High'], {
            get: () => now.level,
            set: (level) => void (now.level = level),
            auto: { label: 'By itself', get: () => now.auto, set: (on) => void (now.auto = on) },
          }),
          {
            kind: 'switch',
            label: 'Shaking',
            get: () => now.shake,
            set: (on) => void (now.shake = on),
          },
          { kind: 'head', label: 'Sound' },
          ...soundRows(mix, { music: 'Music' }),
          { kind: 'head', label: 'Keys' },
          ...keyRows(actions, { jump: 'Jump', run: 'Run' }, 'As they were'),
          { kind: 'back', label: 'Back' },
        ],
      },
      credits: creditsPage(
        { Voices: Array.from({ length: 12 }, (_, i) => `Somebody ${i}`) },
        'Back',
      ),
    },
    ...more,
  });
  const batch = createUiBatch();
  const draw = (width = 1280, height = 720): void => {
    resetUiBatch(batch);
    menu.draw(batch, width, height);
  };
  /** The label of the row the choice is on. */
  const on = (): string => {
    const found = menu as unknown as {
      rowOf(node: unknown): { label: string } | null;
      input: { focused: unknown };
    };
    return found.rowOf(found.input.focused)?.label ?? 'nothing';
  };
  const rect = (label: string): { x: number; y: number; w: number; h: number } =>
    (menu as unknown as { nodes: { node: { rect: never }; row: { label: string } }[] }).nodes.find(
      ({ row }) => row.label === label,
    )!.node.rect;
  return { menu, said, now, actions, draw, batch, on, rect };
}

test('A TITLE TO THE SETTINGS AND BACK, with the choice where it was', () => {
  const { menu, said, draw, on } = game();
  menu.open('title');
  draw();
  expect(on()).toBe('Begin');
  menu.choose();
  menu.steer('down');
  menu.choose();
  expect([said, menu.page]).toEqual([['begin'], 'settings']);
  draw();
  /* A heading is nothing to choose. */
  expect(on()).toBe('By itself');
  menu.back();
  draw();
  expect([menu.page, on()]).toEqual(['title', 'Settings']);
  menu.mayClose = false;
  menu.back(false);
  expect(menu.isOpen).toBe(true);
  menu.close();
  expect(menu.isOpen).toBe(false);
});

test('A SETTING IS CHANGED WHERE THE CHOICE IS ON IT, and what goes with another is there only with that one', () => {
  const { menu, now, draw, on } = game();
  menu.open('settings');
  draw();
  menu.steer('down');
  expect(on()).toBe('Quality');
  menu.steer('right');
  menu.steer('right');
  expect(now.level).toBe(2);
  menu.steer('left');
  expect(now.level).toBe(1);
  menu.steer('up');
  menu.choose();
  draw();
  expect(now.auto).toBe(true);
  /* The level is the device's now, and its row is gone. */
  menu.steer('down');
  expect(on()).toBe('Shaking');
  menu.steer('down');
  expect(on()).toBe('Music');
  for (let i = 0; i < 3; i += 1) menu.steer('right');
  expect(now.music).toBe(0.65);
  for (let i = 0; i < 40; i += 1) menu.steer('left');
  expect(now.music).toBe(0);
});

test('A POINTER DOES THE SAME: a click on a row, a slider that is drawn along, the far side of a choice', () => {
  const { menu, now, draw, on, rect } = game();
  menu.open('settings');
  draw();
  const click = (x: number, y: number): void => {
    menu.point(x, y, false);
    menu.point(x, y, true);
    menu.point(x, y, false);
  };
  const quality = rect('Quality');
  click(quality.x + quality.w - 20, quality.y + quality.h / 2);
  expect([now.level, on()]).toEqual([2, 'Quality']);
  click(quality.x + quality.w * 0.62, quality.y + quality.h / 2);
  expect(now.level).toBe(1);
  const music = rect('Music');
  menu.point(music.x + music.w * 0.8, music.y + 10, true);
  const half = now.music;
  /* It is held past the end of it and off the row. */
  menu.point(music.x + music.w + 90, music.y + 200, true);
  expect(half).toBeGreaterThan(0.3);
  expect(half).toBeLessThan(0.9);
  expect(now.music).toBe(1);
  menu.point(0, 0, false);
});

test('A KEY IS BOUND TO WHAT IS PRESSED NEXT, in place of the one that hand had, and who lost it is told', () => {
  const { menu, actions, said, draw } = game();
  menu.open('settings');
  draw();
  for (let i = 0; i < 4; i += 1) menu.steer('down');
  menu.choose();
  expect(menu.isBinding).toBe('jump');
  /* Nothing moves while it waits. */
  menu.steer('down');
  menu.heard({ device: 'keyboard', code: 'KeyR' });
  expect(actions.bindingsFor('jump')).toEqual([
    { device: 'gamepad', button: 'faceDown' },
    { device: 'keyboard', code: 'KeyR' },
  ]);
  expect(actions.bindingsFor('run')).toEqual([]);
  expect(said).toEqual(['bound jump, lost run']);
  menu.choose();
  menu.back();
  expect([menu.isBinding, menu.page]).toEqual([null, 'settings']);
});

test('IT FITS EVERY SCREEN: nothing is drawn past its edges, and what the choice is on is seen', () => {
  for (const [width, height] of [
    [1920, 1080],
    [390, 844],
    [700, 320],
    [320, 568],
    [2560, 1080],
  ] as const) {
    const { menu, draw, batch, rect } = game();
    menu.open('settings');
    draw(width, height);
    for (let i = 0; i < 12; i += 1) {
      menu.steer('down');
      draw(width, height);
      const row = [
        ...['By itself', 'Quality', 'Shaking', 'Music', 'Jump', 'Run', 'As they were', 'Back'],
      ].map(rect);
      expect(row.some(({ y, h }) => y >= 0 && y + h <= height)).toBe(true);
    }
    const right = Array.from({ length: batch.count }, (_, i) => {
      const f = batch.instances.subarray(i * UI_FLOATS, (i + 1) * UI_FLOATS);
      /* What cuts it is told from its own corner. */
      return Math.min(f[0]! + f[7]!, f[0]! + f[26]!);
    });
    expect(Math.max(...right), `${width} by ${height}`).toBeLessThanOrEqual(width + 0.5);
  }
});

test('credits go up by themselves, and a page that goes nowhere is said as it is made', () => {
  const { menu, draw } = game();
  menu.open('credits');
  draw(700, 200);
  for (let i = 0; i < 400; i += 1) {
    menu.step(1 / 60);
    draw(700, 200);
  }
  expect((menu as unknown as { list: { scrollY: number } }).list.scrollY).toBeGreaterThan(5);
  expect(() => game({ pages: { a: { rows: [{ kind: 'go', label: 'x', to: 'b' }] } } })).toThrow(
    /"a" goes to "b"/,
  );
});
