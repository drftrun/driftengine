import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { WORD_FIELDS, wordsOf } from './wordsTable.ts';

describe('the words a game says by itself', () => {
  it('ARE THE GAME’S OWN: a word it changed is said, with what fills it, and one it emptied says nothing', () => {
    const word = wordsOf({ wordCarryOn: 'Weiter', wordCame: '{name} ist da', wordVersion: '' });
    expect(word('wordCarryOn')).toBe('Weiter');
    expect(word('wordCame', { name: 'Ada' })).toBe('Ada ist da');
    expect(word('wordVersion', { version: '1.2.0' })).toBe('');
    expect(word('wordPaused')).toBe('Paused');
    expect(word('wordHere', { n: 2 })).toBe('2 of {most} here.');
  });

  it('no word is listed twice, or the first of the two would never be said', () => {
    const names = WORD_FIELDS.map((one) => one.name);
    expect(names.filter((name, i) => names.indexOf(name) !== i)).toEqual([]);
  });

  it('NO WORD OF THE MENUS IS WRITTEN INTO THE SCREENS: each is asked of the table', () => {
    const screens = ['../hud/overlay.ts', '../player.ts']
      .map((file) => readFileSync(new URL(file, import.meta.url), 'utf8'))
      .join('\n');
    const written = WORD_FIELDS.map((one) => String(one.default))
      .filter((said) => !said.includes('{'))
      .filter((said) => screens.includes(`'${said}'`) || screens.includes(`\`${said}\``));
    expect(written).toEqual([]);
  });
});
