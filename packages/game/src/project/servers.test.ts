import { expect, it } from 'vitest';
import { MOST_SERVERS, serversOf } from './servers.ts';

it('TAKES THE ADDRESS OF A SERVER AND NOTHING THAT STANDS FOR MORE THAN ONE', () => {
  const { all, wrong } = serversOf({
    servers: `https://Scores.example/api/v1, wss://play.example:8443
      https://scores.example`,
  });
  expect(all).toEqual(['https://scores.example', 'wss://play.example:8443']);
  expect(wrong).toEqual([]);
  for (const one of [
    'https://*.example',
    'https:',
    '*',
    'http://scores.example',
    'https://localhost',
    'https://127.0.0.1',
    "https://a.example'self'",
    'https://me@scores.example',
    'javascript://a.example',
    'scores.example',
  ])
    expect(serversOf({ servers: one }), one).toEqual({ all: [], wrong: [one] });
});

it('stops at a number, and nothing said is nothing', () => {
  const many = Array.from({ length: MOST_SERVERS + 2 }, (_, i) => `https://a${i}.example`);
  expect(serversOf({ servers: many.join(' ') }).wrong).toHaveLength(2);
  expect(serversOf({})).toEqual({ all: [], wrong: [] });
});
