/**
 * Searching the manual and the examples of this repository: that a question a person would ask finds the
 * page that answers it, and that a page is read back whole or by section.
 */
import { describe, expect, it } from 'vitest';

import { Docs, sectionsOf, wordsOf } from './docs.ts';

const docs = new Docs();

describe('a question', () => {
  it.each([
    ['shadow of a moving lamp', 'rendering/lights'],
    ['save a game and load it', 'systems/saves'],
    ['two surfaces flicker in the same plane', 'rendering/meshes'],
    ['rebind keys', 'interface/input'],
    ['animation blend tree', 'simulation/animation'],
    ['npm run look exits 2', 'start/with-an-agent'],
  ])('LIKE "%s" FINDS ITS PAGE AMONG THE FIRST THREE SECTIONS', (question, page) => {
    expect(docs.search(question, 3).map(({ section }) => section.page)).toContain(page);
  });

  it('by an API name finds where it is used, and one of common words alone finds nothing', () => {
    const named = docs.naming('drawShadowCasters', 5);
    expect(named.length).toBeGreaterThan(0);
    expect(named.every(({ text }) => /\bdrawShadowCasters\b/.test(text))).toBe(true);
    expect(docs.search('how do I do this', 5)).toEqual([]);
  });

  it('comes with a paragraph that says something of what was asked', () => {
    const [first] = docs.search('glass coloured shadow', 1);
    expect(first?.excerpt.toLowerCase()).toMatch(/glass|shadow/);
    expect(first?.excerpt.length).toBeLessThanOrEqual(421);
  });
});

describe('a page', () => {
  it('IS FOUND HOWEVER IT IS NAMED: AS THE SITE DOES, AS THE REPOSITORY DOES, OR BY ITS LAST WORD', () => {
    for (const name of [
      'rendering/shadows',
      'rendering/shadows.md',
      'https://driftengine.dev/docs/rendering/shadows#static',
      'docs/manual/rendering/shadows.md',
      'shadows',
    ]) {
      expect(docs.page(name)?.[0]?.page, name).toBe('rendering/shadows');
    }
    expect(docs.page('first-game/main.ts')?.[0]?.page).toBe('examples/first-game/main.ts');
    expect(docs.page('examples/starter')?.[0]?.page).toBe('examples/starter/main.ts');
    expect(docs.page('rendering/nothing')).toBeNull();
  });

  it('is cut at its headings and never inside code, where a line may begin with the same mark', () => {
    const page = [
      '---',
      'title: A page',
      'description: What it is about.',
      '---',
      '',
      '# A page',
      '',
      'Before.',
      '',
      '## One',
      '```sh',
      '## not a heading',
      '```',
      '### Two',
      'After.',
    ].join('\n');
    const sections = sectionsOf('a/page', page);
    expect(sections.map(({ heading }) => heading)).toEqual(['A page', 'One', 'Two']);
    expect(sections[0]?.text).toContain('What it is about.');
    expect(sections[1]?.text).toContain('## not a heading');
  });
});

it('a name is searched for whole and in its parts, and a plural as its singular', () => {
  expect(wordsOf('drawShadowCasters')).toEqual(['drawshadowcaster', 'draw', 'shadow', 'caster']);
  expect(wordsOf('WebGL2Renderer bodies')).toContain('renderer');
  expect(wordsOf('bodies')).toEqual(['body']);
});
