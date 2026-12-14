import { expect, it } from 'vitest';
import { markFor } from './player.ts';

it('A GAME MADE OF FILES ALWAYS SHOWS THE MARK OF THE ENGINE, and an address cannot take it away', () => {
  for (const host of ['play.driftengine.dev', 'somebody.example', 'localhost.example.com']) {
    expect(markFor(host).enabled).toBe(true);
    /* An address that is not handed over is one that cannot ask. */
    expect(markFor(host).search).toBe('');
  }
  expect(markFor('localhost')).toEqual({ enabled: true });
});
