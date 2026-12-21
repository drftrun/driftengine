import { describe, expect, it } from 'vitest';
import { scriptsForPlayers } from './forPlayers.ts';

describe('what a game sends its players', () => {
  it('IS ITS SCRIPTS WITHOUT THEIR COMMENTS, every line where it was, so what goes wrong is said at the same place', () => {
    const source = [
      '// The guard who will not let anybody past before midnight.',
      'system patrol(dt: float) {',
      '  let said = "// still here"; /* the door, “the one on the left” */',
      '  /// Turn round at the wall.',
      '  turn(1.0)',
      '}',
      '/* A note',
      '   over two lines */',
    ].join('\n');
    const sent = scriptsForPlayers({ 'scripts/guard.drs': source })['scripts/guard.drs'] ?? '';
    expect(sent.split('\n')).toHaveLength(source.split('\n').length);
    for (const said of [
      'guard who',
      'the one on the left',
      'Turn round',
      'A note',
      'over two lines',
    ])
      expect([said, sent.includes(said)]).toEqual([said, false]);
    expect(sent).toContain('"// still here"');
    const at = (text: string, what: string): [number, number] => {
      const before = text.slice(0, text.indexOf(what)).split('\n');
      return [before.length, before.at(-1)?.length ?? 0];
    };
    for (const what of ['system patrol', 'let said', 'turn(1.0)'])
      expect(at(sent, what)).toEqual(at(source, what));
  });
});
