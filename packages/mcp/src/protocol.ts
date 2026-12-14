/**
 * The Model Context Protocol over standard input and output: one JSON-RPC message a line.
 *
 * **Both of its eras, because an agent may be of either.** Until November 2025 a client opened with
 * `initialize` and the two agreed on a version for as long as the process lived. From 2026-07-28 there
 * is no opening: every request carries its version and what its client can do in `_meta`, and a client
 * asks `server/discover` what it is talking to, falling back to `initialize` where that is an error. So
 * each request is answered by what it says of itself, and nothing is remembered between two.
 *
 * Written here rather than taken from the official SDK, which brings an HTTP server, a router, a token
 * library and a schema library for a server that reads lines. What it gives up is everything but tools:
 * no resources, prompts or sampling, which this server has none of and says so by not naming them.
 */
export const MODERN = ['2026-07-28'] as const;
export const LEGACY = ['2025-11-25', '2025-06-18', '2025-03-26', '2024-11-05'] as const;

const VERSION_KEY = 'io.modelcontextprotocol/protocolVersion';
const CAPABILITIES_KEY = 'io.modelcontextprotocol/clientCapabilities';
const SERVER_KEY = 'io.modelcontextprotocol/serverInfo';

export type Content =
  | { readonly type: 'text'; readonly text: string }
  | { readonly type: 'image'; readonly data: string; readonly mimeType: string };

export interface ToolResult {
  readonly content: readonly Content[];
  /** The call was made and did not work: said to the model, in words it can act on. */
  readonly isError?: boolean;
}

/** The part of JSON Schema the tools here use, and all that `refusalOf` checks. */
export interface Schema {
  readonly type: 'object' | 'string' | 'number' | 'integer' | 'boolean' | 'array';
  readonly description?: string;
  readonly properties?: Readonly<Record<string, Schema>>;
  readonly required?: readonly string[];
  readonly items?: Schema;
  /** What a field not named under `properties` holds, for an object whose keys are the caller's. */
  readonly additionalProperties?: Schema;
  readonly enum?: readonly string[];
  readonly minimum?: number;
  readonly maximum?: number;
  readonly maxItems?: number;
}

export interface CallContext {
  /** Aborted when the client takes the call back or goes away. */
  readonly signal: AbortSignal;
  /** Say how far along a long call is, to a client that asked to be told. */
  readonly progress: (done: number, total: number, message: string) => void;
}

export interface Tool {
  readonly name: string;
  readonly title: string;
  readonly description: string;
  readonly inputSchema: Schema;
  readonly annotations: {
    readonly readOnlyHint: boolean;
    readonly destructiveHint: boolean;
    readonly idempotentHint: boolean;
    readonly openWorldHint: boolean;
  };
  run(args: Readonly<Record<string, unknown>>, context: CallContext): Promise<ToolResult>;
}

export interface ServerOptions {
  readonly name: string;
  readonly version: string;
  /** What the client puts in front of its model about the tools as a whole. */
  readonly instructions: string;
  readonly tools: readonly Tool[];
}

type Json = Readonly<Record<string, unknown>>;
export type Reply = Json & { readonly jsonrpc: '2.0' };

const isObject = (value: unknown): value is Json =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

class Refusal extends Error {
  constructor(
    readonly code: number,
    message: string,
    readonly data?: Json,
  ) {
    super(message);
  }
}

export class McpServer {
  private readonly running = new Map<unknown, AbortController>();

  constructor(
    private readonly options: ServerOptions,
    /** Where what is not an answer goes: progress. */
    private readonly notify: (message: Reply) => void = () => {},
  ) {}

  /** The answer to one message, or null where it has none: a notification, or a call taken back. */
  async handle(message: unknown): Promise<Reply | null> {
    if (!isObject(message) || typeof message.method !== 'string') {
      /* An answer to something, and this server asks nothing. */
      if (isObject(message) && ('result' in message || 'error' in message)) return null;
      return failed(null, new Refusal(-32600, 'Invalid request: no method'));
    }
    const { id, method } = message;
    const params = isObject(message.params) ? message.params : {};
    if (id === undefined) {
      if (method === 'notifications/cancelled') this.running.get(params.requestId)?.abort();
      return null;
    }
    const stop = new AbortController();
    this.running.set(id, stop);
    try {
      const result = await this.answer(method, params, stop.signal);
      return stop.signal.aborted ? null : { jsonrpc: '2.0', id, result };
    } catch (error) {
      if (stop.signal.aborted) return null;
      return failed(id, error);
    } finally {
      this.running.delete(id);
    }
  }

  /** Take back everything under way: the client has gone. */
  stop(): void {
    for (const call of this.running.values()) call.abort();
  }

  private async answer(method: string, params: Json, signal: AbortSignal): Promise<Json> {
    const { name, version, instructions, tools } = this.options;
    if (method === 'initialize') {
      const asked = params.protocolVersion;
      return {
        protocolVersion: LEGACY.find((each) => each === asked) ?? LEGACY[0],
        capabilities: { tools: {} },
        serverInfo: { name, version },
        instructions,
      };
    }
    const modern = modernOf(params, method === 'server/discover');
    /* What only the newer version's results carry, and only they: an older client never asked for it. */
    const complete = modern
      ? { resultType: 'complete', _meta: { [SERVER_KEY]: { name, version } } }
      : {};
    /* The tools are the package's, so they stay what they are until another is installed. */
    const cached = modern ? { ttlMs: 3_600_000, cacheScope: 'public' } : {};
    if (method === 'server/discover') {
      return {
        ...complete,
        ...cached,
        supportedVersions: [...MODERN, ...LEGACY],
        capabilities: { tools: {} },
        instructions,
      };
    }
    if (method === 'ping') return { ...complete };
    if (method === 'tools/list') {
      return {
        ...complete,
        ...cached,
        tools: tools.map(({ run: _run, ...described }) => described),
      };
    }
    if (method === 'tools/call') {
      const tool = tools.find((each) => each.name === params.name);
      if (tool === undefined) throw new Refusal(-32602, `Unknown tool: ${String(params.name)}`);
      return { ...complete, ...(await this.call(tool, params, signal)) };
    }
    throw new Refusal(-32601, `Method not found: ${method}`);
  }

  private async call(tool: Tool, params: Json, signal: AbortSignal): Promise<ToolResult> {
    const args = isObject(params.arguments) ? params.arguments : {};
    const refusal = refusalOf(args, tool.inputSchema, 'arguments');
    if (refusal !== null) return { isError: true, content: [{ type: 'text', text: refusal }] };
    const token = isObject(params._meta) ? params._meta.progressToken : undefined;
    const progress = (done: number, total: number, message: string): void => {
      if (token === undefined) return;
      const told = { progressToken: token, progress: done, total, message };
      this.notify({ jsonrpc: '2.0', method: 'notifications/progress', params: told });
    };
    try {
      return await tool.run(args, { signal, progress });
    } catch (error) {
      const text = error instanceof Error ? error.message : String(error);
      return { isError: true, content: [{ type: 'text', text }] };
    }
  }
}

/** Whether a request is of the version without an opening, refused where it names one this has not. */
function modernOf(params: Json, has: boolean): boolean {
  const meta = isObject(params._meta) ? params._meta : {};
  const version = meta[VERSION_KEY];
  if (version === undefined && !has) return false;
  if (typeof version !== 'string' || !isObject(meta[CAPABILITIES_KEY])) {
    throw new Refusal(-32602, `Invalid params: _meta needs ${VERSION_KEY} and ${CAPABILITIES_KEY}`);
  }
  if (!MODERN.some((each) => each === version)) {
    const supported = [...MODERN, ...LEGACY];
    throw new Refusal(-32022, 'Unsupported protocol version', { supported, requested: version });
  }
  return true;
}

function failed(id: unknown, error: unknown): Reply {
  const refusal = error instanceof Refusal ? error : null;
  const message = error instanceof Error ? error.message : String(error);
  const data = refusal?.data === undefined ? {} : { data: refusal.data };
  return { jsonrpc: '2.0', id, error: { code: refusal?.code ?? -32603, message, ...data } };
}

/** What is wrong with `value` by `schema`, in words that name the field, or null where nothing is. */
export function refusalOf(value: unknown, schema: Schema, at: string): string | null {
  const is = Array.isArray(value) ? 'array' : value === null ? 'null' : typeof value;
  const wanted = schema.type === 'integer' ? 'number' : schema.type;
  if (is !== wanted) return `${at} is ${is}, expected ${schema.type}`;
  if (schema.type === 'integer' && !Number.isInteger(value)) return `${at} is not a whole number`;
  if (schema.enum !== undefined && !schema.enum.includes(value as string)) {
    return `${at} is ${JSON.stringify(value)}, expected one of ${schema.enum.join(', ')}`;
  }
  const number = value as number;
  if (schema.minimum !== undefined && number < schema.minimum) {
    return `${at} is ${number}, expected at least ${schema.minimum}`;
  }
  if (schema.maximum !== undefined && number > schema.maximum) {
    return `${at} is ${number}, expected at most ${schema.maximum}`;
  }
  if (Array.isArray(value)) {
    if (schema.maxItems !== undefined && value.length > schema.maxItems) {
      return `${at} has ${value.length} items, expected at most ${schema.maxItems}`;
    }
    for (const [i, item] of value.entries()) {
      const refusal =
        schema.items === undefined ? null : refusalOf(item, schema.items, `${at}[${i}]`);
      if (refusal !== null) return refusal;
    }
  }
  if (!isObject(value)) return null;
  for (const name of schema.required ?? []) {
    if (value[name] === undefined) return `${at}.${name} is missing`;
  }
  for (const [name, field] of Object.entries(value)) {
    const known = schema.properties?.[name] ?? schema.additionalProperties;
    if (known === undefined) {
      const names = Object.keys(schema.properties ?? {}).join(', ');
      return `${at}.${name} is not a field here. There is: ${names}`;
    }
    const refusal = field === undefined ? null : refusalOf(field, known, `${at}.${name}`);
    if (refusal !== null) return refusal;
  }
  return null;
}

const LAST_WORDS_MS = 1000;

/**
 * Serve over `input` and `output` until the input ends, which is how a client says goodbye.
 *
 * Messages are answered as each is done and not in the order they came, so a question about the API is
 * not kept waiting behind a game being photographed.
 */
export async function serve(
  options: ServerOptions,
  input: AsyncIterable<string | Uint8Array>,
  output: (line: string) => void,
): Promise<void> {
  const send = (message: Reply): void => output(`${JSON.stringify(message)}\n`);
  const server = new McpServer(options, send);
  const answering = new Set<Promise<void>>();
  const take = (line: string): void => {
    if (line.trim() === '') return;
    let message: unknown;
    try {
      message = JSON.parse(line);
    } catch {
      send(failed(null, new Refusal(-32700, 'Parse error: one JSON message a line')));
      return;
    }
    const answer = server.handle(message).then((reply) => {
      if (reply !== null) send(reply);
      answering.delete(answer);
    });
    answering.add(answer);
  };
  const decoder = new TextDecoder();
  let rest = '';
  for await (const chunk of input) {
    rest += typeof chunk === 'string' ? chunk : decoder.decode(chunk, { stream: true });
    const lines = rest.split('\n');
    rest = lines.pop() ?? '';
    for (const line of lines) take(line);
  }
  take(rest);
  /* What is nearly answered is, and what is not is taken back: nobody is left to read it. */
  const gone = setTimeout(() => server.stop(), LAST_WORDS_MS);
  await Promise.allSettled(answering);
  clearTimeout(gone);
}
