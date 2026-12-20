import { describe, expect, it } from 'vitest';
import { renamePart } from '../edit/operations.ts';
import { applyEdits } from '../edit/edits.ts';
import { createProject } from './create.ts';
import { fromFiles, toFiles } from './files.ts';
import { formatGuide, partGuide } from './guide.ts';
import { actionsUsed } from './references.ts';
import { NODES, THEME, createScreen, nodeAt, nodePath, themeOf } from './screenTable.ts';
import { shaped } from './shape.ts';
import type { ProjectData, ScreenNode } from './types.ts';
import { validate } from './validate.ts';

const withScreen = (root: ScreenNode, more: Partial<ProjectData['screens'][string]> = {}) => {
  const project = createProject('Test');
  project.screens['shop'] = { name: 'Shop', ...more, root };
  return project;
};
const said = (project: ProjectData): string[] => validate(project).map((one) => one.message);

describe('screens as files', () => {
  it('COME BACK FROM A FOLDER AS THEY WERE WRITTEN, tree, steps and theme', () => {
    const project = withScreen(createScreen('Shop', 'shop').root, {
      holds: true,
      theme: { accent: '#33aa66' },
    });
    const files = toFiles(project);
    expect([...files.keys()]).toContain('screens/shop.json');
    const read = fromFiles(
      files.keys(),
      (path) => files.get(path),
      () => 0,
    );
    expect(read.problems).toEqual([]);
    expect(read.project.screens).toEqual(project.screens);
    const made = shaped(JSON.parse(JSON.stringify(project)));
    expect('project' in made && made.project.screens).toEqual(project.screens);
  });

  it('are refused where they are no tree, with the place that is wrong', () => {
    const wrong = (root: unknown): unknown =>
      shaped({ ...createProject(), screens: { shop: { root } } });
    expect(wrong({ type: 'column', children: [{ text: 'no type' }] })).toEqual({
      why: 'screens.shop.root.children.0.type has to be text.',
    });
    expect(wrong({ type: 'button', do: { type: 'send' } })).toEqual({
      why: 'screens.shop.root.do has to be a list.',
    });
    let deep: unknown = { type: 'text' };
    for (let i = 0; i < 60; i += 1) deep = { type: 'column', children: [deep] };
    expect(wrong(deep)).toHaveProperty('why');
  });

  it('A GAME KEPT BEFORE THERE WERE ANY is a game with none', () => {
    const { screens: _none, ...older } = createProject('Older');
    const made = shaped(older);
    expect('project' in made && made.project.screens).toEqual({});
  });
});

describe('what is checked of a screen', () => {
  it('finds nothing wrong with the one a new screen starts from, nor with the guide’s', () => {
    expect(said(withScreen(createScreen('Shop', 'shop').root, { holds: true }))).toEqual([]);
    const [, written = ''] = /## Screens[\s\S]*?```json\n([\s\S]*?)```/.exec(formatGuide()) ?? [];
    const project = createProject('Guide');
    Object.assign(project.game.variables, { coins: 0, potions: 0, music: true });
    const made = shaped({ ...project, screens: { shop: JSON.parse(written) as unknown } });
    expect('why' in made ? made.why : validate(made.project)).toEqual([]);
  });

  it('SAYS WHAT WOULD NOT WORK: a part there is none of, a size that is no size, a press that does nothing', () => {
    expect(said(withScreen({ type: 'grid' }))[0]).toMatch(/No part of a screen is called grid/);
    expect(said(withScreen({ type: 'column', width: '50%' }))[0]).toMatch(/fit or grow/);
    expect(said(withScreen({ type: 'button', text: 'Go' }))[0]).toMatch(/“Go” does nothing yet/);
    expect(said(withScreen({ type: 'text', if: [{ type: 'chance', percent: 50 }] }))[0]).toMatch(
      /by chance/,
    );
    expect(
      said(withScreen({ type: 'button', do: [{ type: 'screen', item: 'nowhere' }] }))[0],
    ).toMatch(/something on the screen called “nowhere”/);
  });

  it('SAYS WHERE NOBODY WOULD GET OUT: it holds the game, Escape does not close it, and it has no button', () => {
    const root: ScreenNode = { type: 'text', text: 'Hm' };
    expect(said(withScreen(root, { holds: true, back: false }))[0]).toMatch(/nobody gets out/);
    expect(said(withScreen(root, { holds: true }))).toEqual([]);
  });

  it('knows a variable from what a thing has', () => {
    const bar = (value: string): string[] => said(withScreen({ type: 'bar', value }));
    expect(bar('health.left')).toEqual([]);
    expect(bar('light.strength')).toEqual([]);
    expect(bar('health.gone')[0]).toMatch(/not in the game's list/);
    expect(bar('mana')[0]).toMatch(/not in the game's list/);
  });
});

describe('a screen among the rest of a project', () => {
  it('IS RENAMED EVERYWHERE IT IS NAMED: in a rule, on a thing, and in its own button', () => {
    const project = withScreen({
      type: 'button',
      do: [{ type: 'screen', item: 'shop', how: 'hide' }],
    });
    const main = project.scenes['main'] as NonNullable<ProjectData['scenes'][string]>;
    main.rules = [{ when: { type: 'start' }, do: [{ type: 'screen', item: 'shop' }] }];
    main.entities['sign'] = { name: 'Sign', components: { display: { screen: 'shop' } } };
    const change = renamePart(project, 'screens', 'shop', 'Market');
    const { project: next } = applyEdits(project, change?.edits ?? []);
    expect(Object.keys(next.screens)).toEqual(['market']);
    expect(next.screens['market']?.root.do?.[0]?.['item']).toBe('market');
    expect(next.scenes['main']?.rules[0]?.do[0]?.['item']).toBe('market');
    expect(next.scenes['main']?.entities['sign']?.components?.['display']?.['screen']).toBe(
      'market',
    );
    expect(validate(next)).toEqual([]);
  });

  it('asks for the inputs its conditions name, so a phone has their buttons', () => {
    const project = withScreen({ type: 'text', if: [{ type: 'held', action: 'map' }] });
    expect(actionsUsed(project).has('map')).toBe(true);
  });

  it('finds a part by its place, and the same place in the project', () => {
    const { root } = createScreen('Shop', 'shop');
    expect(nodeAt(root, [0, 2])?.type).toBe('button');
    expect(nodeAt(root, [0, 9])).toBeUndefined();
    expect(nodePath('shop', [0, 2])).toEqual([
      'screens',
      'shop',
      'root',
      'children',
      0,
      'children',
      2,
    ]);
  });
});

describe('the theme', () => {
  it('is the engine’s, the game’s over it, and the screen’s over that', () => {
    const project = withScreen({ type: 'text' }, { theme: { radius: 2 } });
    project.game.settings['accent'] = '#112233';
    project.game.theme = { radius: 8, text: 20 };
    expect(themeOf(project)).toMatchObject({ accent: '#112233', radius: 8, text: 20, small: 14 });
    expect(themeOf(project, project.screens['shop'])).toMatchObject({ radius: 2, text: 20 });
  });

  it('HAS EVERY FIELD A PART TAKES FROM IT', () => {
    const names = new Set(THEME.fields.map((one) => one.name));
    for (const kind of NODES)
      for (const one of kind.fields)
        if (one.theme !== undefined) {
          expect(names).toContain(one.theme);
          expect(one.default).toBeNull();
        }
  });
});

describe('the guide to screens', () => {
  it('is a part of its own, and each of its parts by name', () => {
    const part = partGuide('screens');
    expect(part).toMatch(/^## Screens/);
    for (const kind of NODES) expect(part).toContain(kind.type);
    for (const one of THEME.fields) expect(part).toContain(one.name);
    expect(partGuide('slider')).toMatch(/`variable`/);
    expect(partGuide('screen')).toMatch(/scene\.hud/);
  });
});
