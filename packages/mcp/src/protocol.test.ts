/**
 * The protocol as a client meets it: one line in, one line out, in either of its eras.
 *
 * The expected shapes are written out from the specification's two versions rather than read back from
 * the server, because what is tested is that a client nobody here wrote can read them.
 */
import { describe, expect, it } from 'vitest';

import { McpServer, refusalOf, serve, type Schema, type Tool } from './protocol.ts';

const META = {
  'io.modelcontextprotocol/protocolVersion': '2026-07-28',
  'io.modelcontextprotocol/clientCapabilities': {},
};

const ANNOTATIONS = {
  readOnlyHint: true,
  destructiveHint: false,
  idempotentHint: true,
  openWorldHint: false,
};

const echo: Tool = {
  name: 'echo',
  title: 'Echo',
  description: 'Says it back.',
  inputSchema: {
    type: 'object',
    required: ['say'],
    properties: { say: { type: 'string' }, times: { type: 'integer', minimum: 1, maximum: 3 } },
  },
  annotations: ANNOTATIONS,
  run: async ({ say }, { progress }) => {
    progress(1, 2, 'half');
    if (say === 'fail') throw new Error('it did not work, and this is why');
    return { content: [{ type: 'text', text: String(say) }] };
  },
};

/** One that ends only when it is told to. */
const waits: Tool = {
  ...echo,
  name: 'waits',
  inputSchema: { type: 'object', properties: {} },
  run: async (_args, { signal }) =>
    await new Promise((_resolve, reject) => {
      signal.addEventListener('abort', () => reject(new Error('stopped')));
    }),
};

const OPTIONS = { name: 's', version: '1.2.3', instructions: 'how', tools: [echo, waits] };
const server = (): McpServer => new McpServer(OPTIONS);
const ask = (method: string, params: object = {}): object => ({
  jsonrpc: '2.0',
  id: 7,
  method,
  params,
});

describe('a client that opens with initialize', () => {
  it('IS ANSWERED IN THE VERSION IT ASKED FOR, AND IN THE NEWEST OF ITS KIND WHERE THAT IS UNKNOWN', async () => {
    const opened = await server().handle(ask('initialize', { protocolVersion: '2025-06-18' }));
    expect(opened).toEqual({
      jsonrpc: '2.0',
      id: 7,
      result: {
        protocolVersion: '2025-06-18',
        capabilities: { tools: {} },
        serverInfo: { name: 's', version: '1.2.3' },
        instructions: 'how',
      },
    });
    const other = await server().handle(ask('initialize', { protocolVersion: '1999-01-01' }));
    expect(other).toMatchObject({ result: { protocolVersion: '2025-11-25' } });
  });

  it('gets no field the later version added, and its notifications no answer', async () => {
    const listed = await server().handle(ask('tools/list'));
    const { result } = listed as unknown as { result: { tools: object[] } };
    expect(Object.keys(result)).toEqual(['tools']);
    expect(result.tools[0]).toEqual({
      name: 'echo',
      title: 'Echo',
      description: 'Says it back.',
      inputSchema: echo.inputSchema,
      annotations: ANNOTATIONS,
    });
    const note = { jsonrpc: '2.0', method: 'notifications/initialized' };
    expect(await server().handle(note)).toBeNull();
  });
});

describe('a client that says its version with every request', () => {
  it('DISCOVERS THE SERVER WITHOUT AN OPENING, AND CALLS A TOOL WITH NOTHING REMEMBERED BETWEEN', async () => {
    const found = await server().handle(ask('server/discover', { _meta: META }));
    expect(found).toMatchObject({
      result: {
        resultType: 'complete',
        supportedVersions: expect.arrayContaining(['2026-07-28']) as string[],
        capabilities: { tools: {} },
        instructions: 'how',
        ttlMs: 3_600_000,
        cacheScope: 'public',
        _meta: { 'io.modelcontextprotocol/serverInfo': { name: 's', version: '1.2.3' } },
      },
    });
    const params = { _meta: META, name: 'echo', arguments: { say: 'hello' } };
    expect(await server().handle(ask('tools/call', params))).toMatchObject({
      result: { resultType: 'complete', content: [{ type: 'text', text: 'hello' }] },
    });
  });

  it('is refused by number where the version is unknown or half of what is required is missing', async () => {
    const unknown = { ...META, 'io.modelcontextprotocol/protocolVersion': '2031-01-01' };
    expect(await server().handle(ask('tools/list', { _meta: unknown }))).toMatchObject({
      error: { code: -32022, data: { requested: '2031-01-01' } },
    });
    const half = { 'io.modelcontextprotocol/protocolVersion': '2026-07-28' };
    expect(await server().handle(ask('tools/list', { _meta: half }))).toMatchObject({
      error: { code: -32602 },
    });
    /* And this is how a client of both learns that it has to fall back, from a server without it. */
    expect(await server().handle(ask('server/discover'))).toMatchObject({
      error: { code: -32602 },
    });
  });
});

describe('a call', () => {
  it('THAT FAILS IS A RESULT THE MODEL READS, AND ONE TO NO TOOL IS AN ERROR THE CLIENT READS', async () => {
    const failed = await server().handle(
      ask('tools/call', { name: 'echo', arguments: { say: 'fail' } }),
    );
    expect(failed).toMatchObject({
      result: {
        isError: true,
        content: [{ type: 'text', text: 'it did not work, and this is why' }],
      },
    });
    const nobody = await server().handle(ask('tools/call', { name: 'nope' }));
    expect(nobody).toMatchObject({ error: { code: -32602, message: 'Unknown tool: nope' } });
    expect(await server().handle(ask('resources/list'))).toMatchObject({ error: { code: -32601 } });
  });

  it('with an argument that is not what the schema says is told which, before anything runs', async () => {
    const wrong = { name: 'echo', arguments: { say: 'x', times: 9 } };
    expect(await server().handle(ask('tools/call', wrong))).toMatchObject({
      result: {
        isError: true,
        content: [{ type: 'text', text: 'arguments.times is 9, expected at most 3' }],
      },
    });
  });

  it('TAKEN BACK IS STOPPED AND NEVER ANSWERED', async () => {
    const one = server();
    const answer = one.handle(ask('tools/call', { name: 'waits' }));
    await one.handle({
      jsonrpc: '2.0',
      method: 'notifications/cancelled',
      params: { requestId: 7 },
    });
    expect(await answer).toBeNull();
  });
});

describe('a schema', () => {
  const schema: Schema = {
    type: 'object',
    required: ['steps'],
    properties: {
      steps: {
        type: 'array',
        maxItems: 2,
        items: { type: 'object', properties: { wait: { type: 'number', minimum: 0 } } },
      },
      side: { type: 'string', enum: ['left', 'right'] },
    },
  };
  it.each([
    [{}, 'a.steps is missing'],
    [{ steps: {} }, 'a.steps is object, expected array'],
    [{ steps: [{}, {}, {}] }, 'a.steps has 3 items, expected at most 2'],
    [{ steps: [{ wait: -1 }] }, 'a.steps[0].wait is -1, expected at least 0'],
    [{ steps: [{ wiat: 1 }] }, 'a.steps[0].wiat is not a field here. There is: wait'],
    [{ steps: [], side: 'up' }, 'a.side is "up", expected one of left, right'],
    [{ steps: [{ wait: 5 }], side: 'left' }, null],
  ])('of %j says %j', (value, said) => {
    expect(refusalOf(value, schema, 'a')).toBe(said);
  });
});

describe('the lines', () => {
  async function through(chunks: readonly string[]): Promise<Record<string, unknown>[]> {
    const lines: string[] = [];
    const input = (async function* () {
      yield* chunks;
    })();
    await serve(OPTIONS, input, (line) => lines.push(line));
    expect(
      lines.every((line) => line.endsWith('\n') && line.indexOf('\n') === line.length - 1),
    ).toBe(true);
    return lines.map((line) => JSON.parse(line) as Record<string, unknown>);
  }

  it('ARE ONE MESSAGE EACH HOWEVER THEY ARRIVE, CUT IN TWO OR SEVERAL AT ONCE', async () => {
    const a = JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'ping' });
    const b = JSON.stringify({ jsonrpc: '2.0', id: 2, method: 'ping' });
    const said = await through([a.slice(0, 11), `${a.slice(11)}\n${b}`]);
    expect(said.map(({ id }) => id)).toEqual([1, 2]);
  });

  it('that are not JSON are answered as that, and the next one is still read', async () => {
    const said = await through(['{nonsense\n', '{"jsonrpc":"2.0","id":3,"method":"ping"}\n']);
    expect(said[0]).toMatchObject({ id: null, error: { code: -32700 } });
    expect(said[1]).toMatchObject({ id: 3, result: {} });
  });

  it('carry progress to a client that gave a token, ahead of the answer, and to no other', async () => {
    const call = (id: number, _meta?: object): string =>
      `${JSON.stringify({ jsonrpc: '2.0', id, method: 'tools/call', params: { name: 'echo', arguments: { say: 'x' }, _meta } })}\n`;
    const told = await through([call(1, { progressToken: 'p' })]);
    expect(told[0]).toEqual({
      jsonrpc: '2.0',
      method: 'notifications/progress',
      params: { progressToken: 'p', progress: 1, total: 2, message: 'half' },
    });
    expect(told[1]).toMatchObject({ id: 1 });
    expect(await through([call(1)])).toHaveLength(1);
  });

  it('END WITH THE CLIENT: A CALL STILL UNDER WAY IS STOPPED RATHER THAN WAITED FOR', async () => {
    const call = JSON.stringify(ask('tools/call', { name: 'waits' }));
    expect(await through([`${call}\n`])).toEqual([]);
  });
});
