import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterAll, expect, test } from 'vitest';
import { fetchTexture } from './fetch.ts';

const home = mkdtempSync(path.join(tmpdir(), 'texture-'));
afterAll(() => rmSync(home, { recursive: true, force: true }));
const asked: string[] = [];
/** The library's answers as they are, cut down to what is read. */
const library = (url: string): Promise<Response> => {
  asked.push(url);
  const json = (value: unknown): Response => new Response(JSON.stringify(value));
  if (url.includes('/assets'))
    return Promise.resolve(
      json({
        red_brick_03: {
          name: 'Red Brick 03',
          tags: ['brick', 'wall', 'clean'],
          download_count: 900,
          authors: { 'Another Maker': 'All' },
        },
        mossy_brick: {
          name: 'Mossy Brick',
          tags: ['brick', 'moss'],
          download_count: 20,
          authors: { 'A Maker': 'All' },
        },
      }),
    );
  if (url.includes('/files/mossy_brick'))
    return Promise.resolve(
      json({
        Diffuse: {
          '1k': { jpg: { url: 'https://dl/m_diff_1k.jpg' } },
          '2k': { jpg: { url: 'https://dl/m_diff_2k.jpg' } },
        },
        nor_gl: { '2k': { jpg: { url: 'https://dl/m_nor_gl_2k.jpg' } } },
        arm: { '1k': { jpg: { url: 'https://dl/m_arm_1k.jpg' } } },
      }),
    );
  return Promise.resolve(
    url.startsWith('https://dl/') ? new Response(url) : new Response('', { status: 404 }),
  );
};

test('A SURFACE COMES WITH WHO MADE IT AND UNDER WHAT TERMS, at the size asked for or the nearest there is', async () => {
  const { name, files, source } = await fetchTexture(
    'moss brick',
    { from: 'polyhaven', size: 2048, out: 'pictures' },
    home,
    library,
  );
  expect(name).toBe('mossy_brick');
  expect(files).toEqual({
    colour: 'pictures/mossy_brick-colour.jpg',
    normal: 'pictures/mossy_brick-normal.jpg',
    orm: 'pictures/mossy_brick-orm.jpg',
  });
  expect(readFileSync(path.join(home, files['colour']!), 'utf8')).toBe('https://dl/m_diff_2k.jpg');
  expect(readFileSync(path.join(home, files['orm']!), 'utf8')).toBe('https://dl/m_arm_1k.jpg');
  expect(source).toMatchObject({
    by: 'A Maker',
    licence: 'CC0 1.0',
    address: 'https://polyhaven.com/a/mossy_brick',
  });
  await fetchTexture(
    'mossy_brick',
    { from: 'polyhaven', size: 1024, out: 'pictures' },
    home,
    library,
  );
  expect(JSON.parse(readFileSync(path.join(home, 'pictures/sources.json'), 'utf8'))).toHaveLength(
    1,
  );
  /* What it is told is a name and nothing of whoever asks. */
  expect(asked.every((url) => !url.includes(home))).toBe(true);
  await expect(
    fetchTexture('zebra', { from: 'polyhaven', size: 1024, out: 'pictures' }, home, library),
  ).rejects.toThrow(/Poly Haven has nothing by "zebra"/);
});
