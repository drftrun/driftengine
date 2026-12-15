import { afterEach, describe, expect, it, vi } from 'vitest';
import { createProject } from '@driftengine/game';
import { Session } from '../session.ts';
import type { Library, StoredProject } from '../store/library.ts';
import { SYSTEM, carryOut, workOnGame } from './run.ts';
import { ChatTalk, ClaudeTalk, TalkError } from './talk.ts';
import type { Talk } from './talk.ts';
import type { ToolHost } from './tools.ts';

const settings = { model: 'm', key: 'k', careful: false };

function host(): ToolHost {
  const kept = {
    save: () => Promise.resolve(),
    putAsset: () => Promise.resolve(),
  } as unknown as Library;
  const stored: StoredProject = {
    id: 'x',
    name: 'T',
    updated: 0,
    cover: null,
    data: createProject('T'),
  };
  return {
    session: new Session(kept, stored, new Map()),
    turn: 't',
    look: () => Promise.resolve(new Blob(['p'])),
    facts: () => undefined,
  };
}

/** Answers one after another, as the service would send them, cut in awkward places. */
function service(
  answers: readonly (string | { readonly status: number; readonly body: string })[],
): { readonly asked: Record<string, unknown>[] } {
  const asked: Record<string, unknown>[] = [];
  let at = 0;
  vi.stubGlobal('fetch', (_: unknown, init: { body: string }) => {
    asked.push(JSON.parse(init.body) as Record<string, unknown>);
    const answer = answers[at++] ?? { status: 500, body: '{}' };
    if (typeof answer !== 'string')
      return Promise.resolve(
        new Response(answer.body, {
          status: answer.status,
          headers: { 'content-type': 'application/json' },
        }),
      );
    const bytes = new TextEncoder().encode(answer);
    const body = new ReadableStream<Uint8Array>({
      start(controller) {
        for (let i = 0; i < bytes.length; i += 37) controller.enqueue(bytes.slice(i, i + 37));
        controller.close();
      },
    });
    return Promise.resolve(
      new Response(body, { status: 200, headers: { 'content-type': 'text/event-stream' } }),
    );
  });
  return { asked };
}

const chat = (...chunks: unknown[]): string =>
  `${chunks.map((one) => `data: ${JSON.stringify(one)}\n\n`).join('')}data: [DONE]\n\n`;
const delta = (one: unknown, finish: string | null = null): unknown => ({
  choices: [{ index: 0, delta: one, finish_reason: finish }],
});
const claude = (events: readonly Record<string, unknown>[]): string =>
  events.map((one) => `event: ${String(one['type'])}\ndata: ${JSON.stringify(one)}\n\n`).join('');

async function play(
  talk: Talk,
  one: ToolHost,
): Promise<{ heard: string; did: string[]; ended: string | null }> {
  let heard = '';
  const did: string[] = [];
  const ended = await carryOut(
    talk,
    workOnGame(one),
    {
      text: (more) => (heard += more),
      note: () => undefined,
      calling: () => undefined,
      writing: () => undefined,
      tokens: () => undefined,
      done: (call, result) => did.push(`${call.name}${result.failed === true ? ' failed' : ''}`),
    },
    new AbortController().signal,
  );
  return { heard, did, ended };
}

afterEach(() => vi.unstubAllGlobals());

describe('a conversation with a model', () => {
  it('IN THE SHAPE MOST TAKE: tools in pieces, done in order, and the answers sent back', async () => {
    const { asked } = service([
      chat(
        delta({ role: 'assistant', content: 'Making it ' }),
        delta({ content: 'warmer.' }),
        delta({
          tool_calls: [
            {
              index: 0,
              id: 'a',
              function: {
                name: 'edit',
                arguments: '{"why":"Evening","edits":[{"set":"scenes/main/wor',
              },
            },
          ],
        }),
        delta({ tool_calls: [{ index: 0, function: { arguments: 'ld/hour","to":19}]}' } }] }),
        delta({ tool_calls: [{ index: 1, id: 'b', function: { name: 'look', arguments: '' } }] }),
        delta({}, 'tool_calls'),
        {
          choices: [],
          usage: {
            prompt_tokens: 100,
            completion_tokens: 9,
            prompt_tokens_details: { cached_tokens: 60 },
          },
        },
      ),
      chat(delta({ content: 'Done.' }, 'stop')),
    ]);
    const one = host();
    const talk = new ChatTalk(settings);
    talk.say('Make it evening', []);
    expect(await play(talk, one)).toEqual({
      heard: 'Making it warmer.Done.',
      did: ['edit', 'look'],
      ended: null,
    });
    expect(one.session.project.scenes['main']?.world['hour']).toBe(19);
    const second = asked[1]?.['messages'] as {
      role: string;
      content: unknown;
      tool_call_id?: string;
    }[];
    expect(second.map((message) => message.role)).toEqual([
      'system',
      'user',
      'assistant',
      'tool',
      'tool',
      'user',
    ]);
    expect(second[0]?.content).toBe(SYSTEM);
    expect(second[3]?.tool_call_id).toBe('a');
    expect(JSON.stringify(second[5])).toContain('data:image/jpeg;base64,');
    /* Plain data: kept, read back and gone on with. */
    expect(
      new ChatTalk(settings, JSON.parse(JSON.stringify(talk.history)) as never).history,
    ).toEqual(talk.history);
  });

  it('WITH CLAUDE: what it thought goes back as it came, and every answer in one message', async () => {
    const start = {
      type: 'message_start',
      message: {
        id: 'msg_1',
        type: 'message',
        role: 'assistant',
        model: 'claude-opus-5-5',
        content: [],
        stop_reason: null,
        stop_sequence: null,
        usage: { input_tokens: 5, output_tokens: 1, cache_read_input_tokens: 50 },
      },
    };
    const { asked } = service([
      claude([
        start,
        {
          type: 'content_block_start',
          index: 0,
          content_block: { type: 'thinking', thinking: '', signature: '' },
        },
        {
          type: 'content_block_delta',
          index: 0,
          delta: { type: 'signature_delta', signature: 'sealed' },
        },
        { type: 'content_block_stop', index: 0 },
        {
          type: 'content_block_start',
          index: 1,
          content_block: { type: 'tool_use', id: 'toolu_1', name: 'edit', input: {} },
        },
        {
          type: 'content_block_delta',
          index: 1,
          delta: {
            type: 'input_json_delta',
            partial_json: '{"why":"Night","edits":[{"set":"scenes/main/world/hour","to":23}]}',
          },
        },
        { type: 'content_block_stop', index: 1 },
        {
          type: 'content_block_start',
          index: 2,
          content_block: { type: 'tool_use', id: 'toolu_2', name: 'look', input: {} },
        },
        { type: 'content_block_stop', index: 2 },
        {
          type: 'message_delta',
          delta: { stop_reason: 'tool_use', stop_sequence: null },
          usage: { output_tokens: 20 },
        },
        { type: 'message_stop' },
      ]),
      claude([
        start,
        { type: 'content_block_start', index: 0, content_block: { type: 'text', text: '' } },
        {
          type: 'content_block_delta',
          index: 0,
          delta: { type: 'text_delta', text: 'It is night.' },
        },
        { type: 'content_block_stop', index: 0 },
        {
          type: 'message_delta',
          delta: { stop_reason: 'end_turn', stop_sequence: null },
          usage: { output_tokens: 4 },
        },
        { type: 'message_stop' },
      ]),
    ]);
    const one = host();
    const talk = new ClaudeTalk({ ...settings, model: 'claude-opus-5-5' });
    talk.say('Make it night', []);
    expect(await play(talk, one)).toEqual({
      heard: 'It is night.',
      did: ['edit', 'look'],
      ended: null,
    });
    expect(one.session.project.scenes['main']?.world['hour']).toBe(23);
    expect(asked[0]).toMatchObject({
      thinking: { type: 'adaptive' },
      output_config: { effort: 'medium' },
      fallbacks: 'default',
    });
    const second = asked[1]?.['messages'] as {
      role: string;
      content: { type: string; signature?: string; tool_use_id?: string }[];
    }[];
    expect(second.map((message) => message.role)).toEqual(['user', 'assistant', 'user']);
    expect(second[1]?.content[0]).toMatchObject({ type: 'thinking', signature: 'sealed' });
    expect(second[2]?.content.map((block) => block.tool_use_id)).toEqual(['toolu_1', 'toolu_2']);
  });

  it('DOES NOT DO HALF A CALL: one that was cut short or is not JSON is told back and not run', async () => {
    const { asked } = service([
      chat(
        delta({
          tool_calls: [
            {
              index: 0,
              id: 'a',
              function: { name: 'edit', arguments: '{"why":"x","edits":[{"remove":"scenes/main' },
            },
          ],
        }),
        delta({}, 'tool_calls'),
      ),
      chat(
        delta({
          content: 'Sorry.',
          tool_calls: [{ index: 0, id: 'b', function: { name: 'undo', arguments: '{}' } }],
        }),
        delta({}, 'length'),
      ),
    ]);
    const one = host();
    const before = one.session.project;
    const talk = new ChatTalk(settings);
    talk.say('x', []);
    const run = await play(talk, one);
    expect(run.did).toEqual(['edit failed']);
    expect(run.ended).toContain('cut short');
    expect(one.session.project).toBe(before);
    expect(JSON.stringify(asked[1])).toContain('INVALID_JSON');
    expect(JSON.stringify(talk.history.at(-1))).toContain('was not run');
  });

  it('a model that says nothing is asked once more, and never a third time', async () => {
    const nothing = chat(delta({}, 'stop'));
    const once = service([nothing, chat(delta({ content: 'Here.' }, 'stop'))]);
    const talk = new ChatTalk(settings);
    talk.say('x', []);
    expect((await play(talk, host())).ended).toBeNull();
    expect(once.asked).toHaveLength(2);
    expect(JSON.stringify(once.asked[1])).toContain('You answered with nothing');
    /* What it was told is not part of the talk: that is sent again with every turn after. */
    expect(talk.history).toEqual([
      expect.objectContaining({ role: 'user' }),
      { role: 'assistant', content: 'Here.' },
    ]);

    const twice = service([nothing, nothing, chat(delta({ content: 'Late.' }, 'stop'))]);
    const other = new ChatTalk(settings);
    other.say('x', []);
    await expect(play(other, host())).rejects.toThrow(/said nothing, twice/);
    expect(twice.asked).toHaveLength(2);
  });

  it('a reply cut short before its first word is not asked for again', async () => {
    const { asked } = service([chat(delta({}, 'length'))]);
    const talk = new ChatTalk(settings);
    talk.say('x', []);
    expect((await play(talk, host())).ended).toMatch(/\w{4}/);
    expect(asked).toHaveLength(1);
  });

  it('says in plain words why a provider would not answer', async () => {
    for (const [status, words] of [
      [401, /key was not accepted/],
      [402, /no credit/],
      [429, /Too many calls/],
      [503, /trouble/],
    ] as const) {
      service([{ status, body: JSON.stringify({ error: { message: 'no' } }) }]);
      const talk = new ChatTalk(settings);
      talk.say('x', []);
      await expect(play(talk, host())).rejects.toThrow(words);
    }
    service([
      {
        status: 401,
        body: JSON.stringify({
          type: 'error',
          error: { type: 'authentication_error', message: 'no' },
        }),
      },
    ]);
    const talk = new ClaudeTalk({ ...settings, model: 'claude-opus-5-5' });
    talk.say('x', []);
    await expect(play(talk, host())).rejects.toBeInstanceOf(TalkError);
  });
});
