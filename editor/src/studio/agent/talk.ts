/**
 * A conversation with a model, whichever it is: what it is told, what it says, and the tools it asks for.
 *
 * Two kinds and no more. Claude is spoken to with its own library, because its answers hold parts that have to go back
 * exactly as they came. Everybody else, in the cloud or on this computer, takes the one shape they all copied. Each
 * keeps its own history, as plain data, so a conversation outlives a reload.
 */
import type Anthropic from '@anthropic-ai/sdk';
import type { ToolResult, ToolSpec } from './tools.ts';

export interface ToolCall {
  readonly id: string;
  readonly name: string;
  readonly input: unknown;
  /** What was asked could not be read as JSON, so it is not run and the model is told. */
  readonly unread?: string;
}

export interface Reply {
  readonly calls: readonly ToolCall[];
  /** Why it stopped, where that is not simply that it was done. */
  readonly stopped: 'done' | 'calls' | 'long' | 'refused';
  readonly tokens: { readonly read: number; readonly cached: number; readonly written: number };
}

export interface Hears {
  readonly text: (more: string) => void;
  /** A short word on what it is doing, between the calls. */
  readonly note: (more: string) => void;
  /** It began to ask for a tool: its name is known and what it wants is still coming. */
  readonly calling: (name: string) => void;
  /** How much of what it asks has come, in letters: a whole scene takes a while to write. */
  readonly writing: (letters: number) => void;
}

export interface TalkSettings {
  readonly model: string;
  readonly key: string;
  /** Where an OpenAI-shaped service answers. */
  readonly base?: string;
  readonly careful: boolean;
}

export interface Talk {
  /** What has been said, to keep. Plain data. */
  readonly history: readonly unknown[];
  say(text: string, pictures: readonly string[]): void;
  answer(results: readonly { readonly call: ToolCall; readonly result: ToolResult }[]): void;
  reply(
    system: string,
    tools: readonly ToolSpec[],
    hears: Hears,
    signal: AbortSignal,
  ): Promise<Reply>;
}

/** A refusal from a provider in words a person can do something about. */
export class TalkError extends Error {}

function explain(status: number | undefined, said: string): TalkError {
  if (status === 401 || status === 403)
    return new TalkError('The key was not accepted. Check it under the agent’s name at the top.');
  if (status === 402) return new TalkError('That account has no credit left.');
  if (status === 404) return new TalkError(`There is no such model for this key. ${said}`);
  if (status === 413)
    return new TalkError(
      'The conversation is longer than this model reads. Start a new one: the game stays as it is.',
    );
  if (status === 429) return new TalkError(`Too many calls for this key just now. ${said}`);
  if (status !== undefined && status >= 500)
    return new TalkError('The provider is having trouble. Try again in a minute.');
  return new TalkError(said === '' ? 'The provider could not be reached.' : said);
}

// ---------------------------------------------------------------- Claude

const ALWAYS_THINKS = /^claude-(opus-5-5|sonnet-5-5|fable-5|mythos-5)/;
const THINKS = /^claude-(opus-(5|4-[678])|sonnet-(5|4-6)|haiku-5|fable|mythos)/;

export class ClaudeTalk implements Talk {
  constructor(
    private readonly settings: TalkSettings,
    private readonly messages: Anthropic.Beta.BetaMessageParam[] = [],
  ) {}

  get history(): readonly unknown[] {
    return this.messages;
  }

  say(text: string, pictures: readonly string[]): void {
    this.messages.push({
      role: 'user',
      content: [
        ...pictures.map((data) => ({
          type: 'image' as const,
          source: { type: 'base64' as const, media_type: 'image/jpeg' as const, data },
        })),
        { type: 'text', text },
      ],
    });
  }

  /* All of them in one message: one each teaches it to ask for one at a time. */
  answer(results: readonly { readonly call: ToolCall; readonly result: ToolResult }[]): void {
    this.messages.push({
      role: 'user',
      content: results.map(({ call, result }) => ({
        type: 'tool_result' as const,
        tool_use_id: call.id,
        is_error: result.failed === true,
        content: [
          { type: 'text' as const, text: result.text || 'Done.' },
          ...(result.images ?? []).map((data) => ({
            type: 'image' as const,
            source: { type: 'base64' as const, media_type: 'image/jpeg' as const, data },
          })),
        ],
      })),
    });
  }

  async reply(
    system: string,
    tools: readonly ToolSpec[],
    hears: Hears,
    signal: AbortSignal,
  ): Promise<Reply> {
    const { default: Client, APIError } = await import('@anthropic-ai/sdk');
    const { model, key, careful } = this.settings;
    /* The key is the person's own and stays in their browser, which is the one case this flag is for. */
    const client = new Client({ apiKey: key, dangerouslyAllowBrowser: true });
    const updates = ALWAYS_THINKS.test(model);
    const guarded = /^claude-(opus-5|sonnet-5-5|fable-5-[12])/.test(model);
    for (let attempt = 0; ; attempt += 1) {
      try {
        const stream = client.beta.messages.stream(
          {
            model,
            max_tokens: 64_000,
            betas: [
              ...(updates ? ['thinking-display-updates-2026-08-18'] : []),
              ...(guarded ? ['server-side-fallback-2026-07-01'] : []),
            ],
            ...(guarded ? { fallbacks: 'default' as const } : {}),
            ...(THINKS.test(model)
              ? {
                  thinking: {
                    type: 'adaptive' as const,
                    display: updates ? ('updates' as const) : ('summarized' as const),
                  },
                  output_config: { effort: careful ? ('high' as const) : ('medium' as const) },
                }
              : {}),
            /* The manual is the same in every call, and so is what was said: both are read from the cache after the first. */
            system: [{ type: 'text', text: system, cache_control: { type: 'ephemeral' } }],
            cache_control: { type: 'ephemeral' },
            tools: tools.map((tool) => ({
              name: tool.name,
              description: tool.description,
              input_schema: tool.inputSchema as unknown as Anthropic.Beta.BetaTool.InputSchema,
              eager_input_streaming: true,
            })),
            messages: this.messages,
          },
          { signal },
        );
        let written = 0;
        for await (const event of stream) {
          if (event.type === 'content_block_start' && event.content_block.type === 'tool_use')
            hears.calling(event.content_block.name);
          if (event.type !== 'content_block_delta') continue;
          if (event.delta.type === 'text_delta') hears.text(event.delta.text);
          else if (event.delta.type === 'thinking_delta') hears.note(event.delta.thinking);
          else if (event.delta.type === 'input_json_delta')
            hears.writing((written += event.delta.partial_json.length));
        }
        const message = await stream.finalMessage();
        this.messages.push({
          role: 'assistant',
          content: message.content as Anthropic.Beta.BetaContentBlockParam[],
        });
        const asked = message.content.filter((block) => block.type === 'tool_use');
        const { usage } = message;
        const tokens = {
          read: usage.input_tokens + (usage.cache_creation_input_tokens ?? 0),
          cached: usage.cache_read_input_tokens ?? 0,
          written: usage.output_tokens,
        };
        /* Cut short in the middle of asking: what it asked for may be half of it, and is not done. */
        if (message.stop_reason === 'refusal' || message.stop_reason === 'max_tokens') {
          if (asked.length > 0)
            this.answer(
              asked.map((block) => ({
                call: { id: block.id, name: block.name, input: null },
                result: { text: 'This call was cut short and was not run.', failed: true },
              })),
            );
          return {
            calls: [],
            stopped: message.stop_reason === 'refusal' ? 'refused' : 'long',
            tokens,
          };
        }
        if (message.stop_reason === 'pause_turn') return { calls: [], stopped: 'calls', tokens };
        return {
          calls: asked.map((block) => ({ id: block.id, name: block.name, input: block.input })),
          stopped: asked.length > 0 ? 'calls' : 'done',
          tokens,
        };
      } catch (error) {
        if (signal.aborted) throw error;
        if (error instanceof APIError)
          throw explain(error.status as number | undefined, error.message);
        /* A dropped connection or a call that is not JSON: nothing of it was kept, so the same is asked again. */
        if (attempt >= 2)
          throw explain(undefined, error instanceof Error ? error.message : String(error));
      }
    }
  }
}

// ---------------------------------------------------------------- everybody else

interface ChatMessage {
  readonly role: 'user' | 'assistant' | 'tool';
  readonly content:
    | string
    | null
    | readonly (
        | { readonly type: 'text'; readonly text: string }
        | { readonly type: 'image_url'; readonly image_url: { readonly url: string } }
      )[];
  readonly tool_calls?: readonly {
    readonly id: string;
    readonly type: 'function';
    readonly function: { readonly name: string; readonly arguments: string };
    readonly extra_content?: unknown;
  }[];
  readonly tool_call_id?: string;
}

interface ChatChunk {
  readonly choices?: readonly {
    readonly delta?: {
      readonly content?: string | null;
      readonly reasoning?: string | null;
      /** The same, as the programs that run models at home call it. */
      readonly reasoning_content?: string | null;
      readonly tool_calls?: readonly {
        readonly index?: number;
        readonly id?: string;
        readonly function?: { readonly name?: string; readonly arguments?: string };
        readonly extra_content?: unknown;
      }[];
    };
    readonly finish_reason?: string | null;
  }[];
  readonly usage?: {
    readonly prompt_tokens?: number;
    readonly completion_tokens?: number;
    readonly prompt_tokens_details?: { readonly cached_tokens?: number };
  } | null;
  readonly error?: { readonly message?: string; readonly code?: number };
}

/** What a model that answered with nothing is told, once. */
const GO_ON =
  'You answered with nothing. Go on: call the next tool, or say in a sentence or two what you did.';

/** The lines of a stream of events, one JSON value each. */
export async function* events(body: ReadableStream<Uint8Array>): AsyncGenerator<string> {
  const reader = body
    .pipeThrough(new TextDecoderStream() as unknown as TransformStream<Uint8Array, string>)
    .getReader();
  let held = '';
  for (;;) {
    const { done, value } = await reader.read();
    held += value ?? '';
    const lines = held.split(/\r?\n/);
    held = done ? '' : (lines.pop() ?? '');
    for (const line of lines) if (line.startsWith('data:')) yield line.slice(5).trim();
    if (done) return;
  }
}

export class ChatTalk implements Talk {
  constructor(
    private readonly settings: TalkSettings,
    private readonly messages: ChatMessage[] = [],
  ) {}

  get history(): readonly unknown[] {
    return this.messages;
  }

  say(text: string, pictures: readonly string[]): void {
    this.messages.push({
      role: 'user',
      content:
        pictures.length === 0
          ? text
          : [
              { type: 'text', text },
              ...pictures.map((data) => ({
                type: 'image_url' as const,
                image_url: { url: `data:image/jpeg;base64,${data}` },
              })),
            ],
    });
  }

  /* A tool answers in words only here, so what it drew is shown right after, as somebody would. */
  answer(results: readonly { readonly call: ToolCall; readonly result: ToolResult }[]): void {
    for (const { call, result } of results)
      this.messages.push({ role: 'tool', tool_call_id: call.id, content: result.text || 'Done.' });
    const pictures = results.flatMap(({ result }) => result.images ?? []);
    if (pictures.length > 0) this.say('What look answered:', pictures);
  }

  /*
   * Some models, small ones above all, answer a tool's result with nothing. Asked once more in so many
   * words they mostly go on, so that is done before anybody is told. The words are not kept: what is
   * kept is sent again with every turn after. It costs one more call, and never a third.
   */
  async reply(
    system: string,
    tools: readonly ToolSpec[],
    hears: Hears,
    signal: AbortSignal,
  ): Promise<Reply> {
    const first = await this.ask(system, tools, hears, signal, []);
    if (!('silent' in first)) return first;
    const again = await this.ask(system, tools, hears, signal, [{ role: 'user', content: GO_ON }]);
    if ('silent' in again)
      throw new TalkError(
        'The model said nothing, twice. Try another model: some small ones cannot use tools.',
      );
    const [a, b] = [first.silent, again.tokens];
    return {
      ...again,
      tokens: {
        read: a.read + b.read,
        cached: a.cached + b.cached,
        written: a.written + b.written,
      },
    };
  }

  private async ask(
    system: string,
    tools: readonly ToolSpec[],
    hears: Hears,
    signal: AbortSignal,
    more: readonly ChatMessage[],
  ): Promise<Reply | { readonly silent: Reply['tokens'] }> {
    const { model, key, base = 'https://api.openai.com/v1', careful } = this.settings;
    const openai = base.startsWith('https://api.openai.com');
    const router = base.startsWith('https://openrouter.ai');
    /* A model on this computer is told when to stop: a small one can fall into saying one thing over and over, and was
       measured writing twenty-seven thousand tokens for five minutes before anything gave up. */
    const onThisComputer = /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(:|\/|$)/.test(base);
    const answer = await fetch(`${base}/chat/completions`, {
      method: 'POST',
      signal,
      headers: {
        'content-type': 'application/json',
        ...(key === '' ? {} : { authorization: `Bearer ${key}` }),
      },
      body: JSON.stringify({
        model,
        stream: true,
        stream_options: { include_usage: true },
        messages: [{ role: 'system', content: system }, ...this.messages, ...more],
        tools: tools.map((tool) => ({
          type: 'function',
          function: {
            name: tool.name,
            description: tool.description,
            parameters: tool.inputSchema,
          },
        })),
        ...(onThisComputer ? { max_tokens: 8192 } : {}),
        ...(openai ? { reasoning_effort: careful ? 'high' : 'medium' } : {}),
        ...(router ? { reasoning: { effort: careful ? 'high' : 'medium' } } : {}),
      }),
    }).catch((error: unknown) => {
      if (signal.aborted) throw error;
      const local = /localhost|127\.0\.0\.1/.test(base);
      throw new TalkError(
        local
          ? 'Nothing answered on this computer. Start the program that runs the model, and let this page reach it: for Ollama, start it with OLLAMA_ORIGINS set to this page’s address.'
          : 'The provider could not be reached.',
      );
    });
    if (!answer.ok || answer.body === null) {
      const said = await answer.text().catch(() => '');
      let words = said.slice(0, 300);
      try {
        const read = JSON.parse(said) as
          { error?: { message?: string } } | { error?: { message?: string } }[];
        words = (Array.isArray(read) ? read[0] : read)?.error?.message ?? words;
      } catch {
        /* Not JSON: what it said is what there is. */
      }
      throw explain(answer.status, words);
    }

    let content = '';
    let finish = '';
    let tokens = { read: 0, cached: 0, written: 0 };
    const calls: { id: string; name: string; args: string; extra?: unknown }[] = [];
    for await (const line of events(answer.body)) {
      if (line === '' || line === '[DONE]') continue;
      let chunk: ChatChunk;
      try {
        chunk = JSON.parse(line) as ChatChunk;
      } catch {
        continue;
      }
      if (chunk.error !== undefined) throw explain(chunk.error.code, chunk.error.message ?? '');
      if (chunk.usage) {
        const cached = chunk.usage.prompt_tokens_details?.cached_tokens ?? 0;
        tokens = {
          read: (chunk.usage.prompt_tokens ?? 0) - cached,
          cached,
          written: chunk.usage.completion_tokens ?? 0,
        };
      }
      const [choice] = chunk.choices ?? [];
      if (choice?.finish_reason) finish = choice.finish_reason;
      if (choice?.delta?.content) {
        content += choice.delta.content;
        hears.text(choice.delta.content);
      }
      const thought = choice?.delta?.reasoning ?? choice?.delta?.reasoning_content;
      if (thought) hears.note(thought);
      for (const part of choice?.delta?.tool_calls ?? []) {
        const at = part.index ?? Math.max(0, calls.length - (part.id === undefined ? 1 : 0));
        let call = calls[at];
        if (call === undefined) {
          call = { id: part.id ?? `call_${crypto.randomUUID().slice(0, 8)}`, name: '', args: '' };
          calls[at] = call;
        }
        if (part.id !== undefined && part.id !== '') call.id = part.id;
        if (part.function?.name !== undefined && call.name === '') {
          call.name = part.function.name;
          hears.calling(call.name);
        }
        call.args += part.function?.arguments ?? '';
        hears.writing(calls.reduce((sum, one) => sum + (one?.args.length ?? 0), 0));
        /* One provider hides what it was thinking in here, and wants it back. */
        if (part.extra_content !== undefined) call.extra = part.extra_content;
      }
    }

    const asked = calls.filter((call) => call !== undefined && call.name !== '');
    if (content === '' && asked.length === 0) {
      /* Cut short before its first word is a reason, and asking again would end the same way. */
      if (finish === 'length' || finish === 'content_filter')
        return { calls: [], stopped: finish === 'length' ? 'long' : 'refused', tokens };
      return { silent: tokens };
    }
    this.messages.push({
      role: 'assistant',
      content: content === '' ? null : content,
      ...(asked.length === 0
        ? {}
        : {
            tool_calls: asked.map((call) => ({
              id: call.id,
              type: 'function' as const,
              function: { name: call.name, arguments: call.args === '' ? '{}' : call.args },
              ...(call.extra === undefined ? {} : { extra_content: call.extra }),
            })),
          }),
    });
    if (finish === 'length' || finish === 'content_filter') {
      if (asked.length > 0)
        this.answer(
          asked.map((call) => ({
            call: { id: call.id, name: call.name, input: null },
            result: { text: 'This call was cut short and was not run.', failed: true },
          })),
        );
      return { calls: [], stopped: finish === 'length' ? 'long' : 'refused', tokens };
    }
    return {
      calls: asked.map((call): ToolCall => {
        try {
          return {
            id: call.id,
            name: call.name,
            input: JSON.parse(call.args === '' ? '{}' : call.args) as unknown,
          };
        } catch {
          return { id: call.id, name: call.name, input: null, unread: call.args };
        }
      }),
      stopped: asked.length > 0 ? 'calls' : 'done',
      tokens,
    };
  }
}
