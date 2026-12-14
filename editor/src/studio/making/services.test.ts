/** What is asked of each service, and what is done with its answer. No account is spent here: each is played by the test. */
import { describe, expect, it } from 'vitest';

import { MadeElsewhere, SERVICES, maker, nameFor } from './services.ts';
import type { Wish } from './services.ts';

interface Asked {
  readonly address: string;
  readonly method: string;
  readonly headers: Record<string, string>;
  readonly body: Record<string, unknown> | null;
}

/** A service that gives these answers in order, and remembers what it was asked. */
function played(answers: readonly (Response | Error)[]): {
  readonly asked: Asked[];
  readonly get: (address: string, init?: RequestInit) => Promise<Response>;
} {
  const left = [...answers];
  const asked: Asked[] = [];
  return {
    asked,
    get: async (address, init) => {
      asked.push({
        address,
        method: init?.method ?? 'GET',
        headers: (init?.headers ?? {}) as Record<string, string>,
        body:
          typeof init?.body === 'string'
            ? (JSON.parse(init.body) as Record<string, unknown>)
            : null,
      });
      const next = left.shift();
      if (next === undefined) throw new Error(`nothing was expected at ${address}`);
      if (next instanceof Error) throw next;
      return next;
    },
  };
}
const says = (value: unknown, status = 200): Response =>
  new Response(JSON.stringify(value), { status });
const quiet = { doing: () => undefined };
const still = new AbortController().signal;

describe('a character asked for in words', () => {
  it('IS MADE STANDING WITH ITS ARMS OUT, GIVEN A SKELETON AND BROUGHT BACK', async () => {
    const { asked, get } = played([
      says({ id: 'one', status: 'PENDING', progress: 0 }, 202),
      says({ id: 'one', status: 'IN_PROGRESS', progress: 50 }),
      says({
        id: 'one',
        status: 'SUCCEEDED',
        progress: 100,
        output: { model_urls: { glb: 'https://files.test/plain.glb' } },
      }),
      says({ id: 'two', status: 'PENDING' }, 202),
      says({
        id: 'two',
        status: 'SUCCEEDED',
        output: { rigged_character_glb_url: 'https://files.test/rigged.glb' },
      }),
      new Response('bytes'),
    ]);
    const heard: (readonly [string, number | null])[] = [];
    const made = await maker(get, 0).make(
      'meshy',
      'k',
      { making: 'character', prompt: 'a heron in a waistcoat', height: 1.6 },
      { doing: (words, part) => heard.push([words, part]) },
      still,
    );
    expect(await made.text()).toBe('bytes');
    expect(asked.map((one) => `${one.method} ${one.address}`)).toEqual([
      'POST https://api.meshy.ai/openapi/v2/text-to-3d',
      'GET https://api.meshy.ai/openapi/v2/tasks/one',
      'GET https://api.meshy.ai/openapi/v2/tasks/one',
      'POST https://api.meshy.ai/openapi/v2/rigging',
      'GET https://api.meshy.ai/openapi/v2/tasks/two',
      'GET https://files.test/rigged.glb',
    ]);
    expect(asked[0]?.headers['authorization']).toBe('Bearer k');
    expect(asked[0]?.body).toMatchObject({
      prompt: 'a heron in a waistcoat',
      pose_mode: 'a-pose',
      texture_model: 'meshy-7',
    });
    expect(asked[3]?.body).toMatchObject({ input_task_id: 'one', height_meters: 1.6 });
    /* The key goes to the one it belongs to and to nobody's file store. */
    expect(asked[5]?.headers).toEqual({});
    expect(heard.map(([, part]) => part)).toEqual([0, 0.4, 0.8, 0.97]);
  });

  it('says so when it was made and a page may not have it', async () => {
    const { get } = played([
      says(
        {
          id: 'one',
          status: 'SUCCEEDED',
          output: { model_urls: { glb: 'https://files.test/a.glb' } },
        },
        202,
      ),
      new TypeError('Failed to fetch'),
    ]);
    const making = maker(get, 0).make(
      'meshy',
      'k',
      { making: 'model', prompt: 'a stool' },
      quiet,
      still,
    );
    await expect(making).rejects.toBeInstanceOf(MadeElsewhere);
    await expect(making).rejects.toMatchObject({ address: 'https://files.test/a.glb' });
  });

  it('asks fal where fal says to ask', async () => {
    const { asked, get } = played([
      says({
        request_id: 'r',
        status_url: 'https://queue.fal.run/fal-ai/meshy/requests/r/status',
        response_url: 'https://queue.fal.run/fal-ai/meshy/requests/r',
      }),
      says({ status: 'IN_QUEUE', queue_position: 3 }),
      says({ status: 'COMPLETED' }),
      says({
        model_glb: { url: 'https://v3.fal.media/plain.glb' },
        rigged_character_glb: { url: 'https://v3.fal.media/rigged.glb' },
      }),
      new Response('bytes'),
    ]);
    await maker(get, 0).make('fal', 'k', { making: 'character', prompt: 'somebody' }, quiet, still);
    expect(asked[0]?.headers['authorization']).toBe('Key k');
    expect(asked[0]?.body).toMatchObject({ enable_rigging: true, pose_mode: 'a-pose' });
    expect(asked[2]?.address).toBe('https://queue.fal.run/fal-ai/meshy/requests/r/status');
    expect(asked.at(-1)?.address).toBe('https://v3.fal.media/rigged.glb');
  });
});

describe('a picture and a sound', () => {
  it('a picture comes back as the bytes in the answer, cut out where that was asked', async () => {
    const { asked, get } = played([
      says({ data: [{ b64_json: btoa('png!'), media_type: 'image/png' }] }),
    ]);
    const made = await maker(get, 0).make(
      'openrouter',
      'k',
      { making: 'picture', prompt: 'a key', cutOut: true },
      quiet,
      still,
    );
    expect(made.type).toBe('image/png');
    expect(await made.text()).toBe('png!');
    expect(asked[0]?.body).toMatchObject({ background: 'transparent', output_format: 'png' });
  });

  it('a sound is no longer and no shorter than the service makes', async () => {
    const { asked, get } = played([new Response('mp3'), new Response('mp3')]);
    const { make } = maker(get, 0);
    await make(
      'elevenlabs',
      'k',
      { making: 'sound', prompt: 'rain', seconds: 90, loop: true },
      quiet,
      still,
    );
    await make('elevenlabs', 'k', { making: 'music', prompt: 'a waltz', seconds: 1 }, quiet, still);
    expect(asked[0]?.headers['xi-api-key']).toBe('k');
    expect(asked[0]?.body).toEqual({ text: 'rain', loop: true, duration_seconds: 30 });
    expect(asked[1]?.body).toMatchObject({ prompt: 'a waltz', music_length_ms: 3000 });
  });

  it('what went wrong is said in words', async () => {
    const wrong = (answer: Response, id: 'elevenlabs' | 'openrouter'): Promise<Blob> =>
      maker(played([answer]).get, 0).make(
        id,
        'k',
        { making: id === 'elevenlabs' ? 'sound' : 'picture', prompt: 'x' },
        quiet,
        still,
      );
    await expect(wrong(says({}, 401), 'elevenlabs')).rejects.toThrow(
      'ElevenLabs did not accept the key.',
    );
    await expect(wrong(says({}, 402), 'openrouter')).rejects.toThrow('no credit left');
    await expect(
      wrong(
        says({ detail: [{ loc: ['body', 'text'], msg: 'Field required' }] }, 422),
        'elevenlabs',
      ),
    ).rejects.toThrow('ElevenLabs: Field required');
  });
});

it('a file is called what was asked for', () => {
  const called = (making: Wish['making'], prompt: string): string => nameFor({ making, prompt });
  expect(called('character', 'A heron in a waistcoat, with a cane')).toBe(
    'heron-waistcoat-cane.glb',
  );
  expect(called('sound', 'Ça grince!')).toBe('ca-grince.mp3');
  expect(called('picture', '???')).toBe('picture.png');
  for (const one of SERVICES) expect(one.keys).toMatch(/^https:\/\//);
});
