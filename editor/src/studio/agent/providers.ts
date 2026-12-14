/** Who an agent can be, and how a person brings one: an account, a key, or a model on their own computer. */
import type { Library } from '../store/library.ts';
import { ChatTalk, ClaudeTalk } from './talk.ts';
import type { Talk } from './talk.ts';

export type ProviderId = 'openrouter' | 'anthropic' | 'openai' | 'google' | 'local';

export interface ModelInfo {
  readonly id: string;
  readonly name: string;
  readonly note?: string;
}

export interface Provider {
  readonly id: ProviderId;
  readonly name: string;
  readonly about: string;
  /** Where a key of one's own is made. */
  readonly keys?: string;
  readonly base: string;
}

export const PROVIDERS: readonly Provider[] = [
  {
    id: 'openrouter',
    name: 'OpenRouter',
    about: 'One sign-in for Claude, GPT, Gemini, Llama and the rest. You pay them for what is used',
    base: 'https://openrouter.ai/api/v1',
  },
  {
    id: 'anthropic',
    name: 'Claude',
    about: 'With a key from your Anthropic account',
    keys: 'https://platform.claude.com/settings/keys',
    base: '',
  },
  {
    id: 'openai',
    name: 'OpenAI',
    about: 'With a key from your OpenAI account',
    keys: 'https://platform.openai.com/api-keys',
    base: 'https://api.openai.com/v1',
  },
  {
    id: 'google',
    name: 'Gemini',
    about: 'With a key from Google AI Studio, which has a free allowance',
    keys: 'https://aistudio.google.com/apikey',
    base: 'https://generativelanguage.googleapis.com/v1beta/openai',
  },
  {
    id: 'local',
    name: 'On this computer',
    about: 'Llama, Qwen and others through Ollama, LM Studio or llama.cpp. Free and private',
    base: 'http://localhost:11434/v1',
  },
];

export const providerOf = (id: ProviderId): Provider =>
  PROVIDERS.find((one) => one.id === id) as Provider;

/** What somebody chose, kept in their browser and nowhere else. */
export interface Account {
  readonly provider: ProviderId;
  readonly key: string;
  readonly base: string;
  readonly model: string;
  readonly careful: boolean;
}

const KEPT = 'agent';

export const recallAccount = (library: Library): Promise<Account | null> =>
  library.recall<Account>(KEPT);
export const keepAccount = (library: Library, account: Account | null): Promise<void> =>
  library.keep(KEPT, account);

export function talkWith(account: Account, history: readonly unknown[] = []): Talk {
  const kept = structuredClone(history) as never[];
  return account.provider === 'anthropic'
    ? new ClaudeTalk(account, kept)
    : new ChatTalk(account, kept);
}

interface Listed {
  readonly id: string;
  readonly name?: string;
  readonly created?: number;
  readonly supported_parameters?: readonly string[];
  readonly pricing?: { readonly prompt?: string; readonly completion?: string };
}

const version = (id: string): number => Number(/(\d+(?:\.\d+)?)/.exec(id)?.[1] ?? 0);

/** The models an account can use that can hold a conversation and use tools, the likeliest first. */
export async function modelsOf(
  account: Pick<Account, 'provider' | 'key' | 'base'>,
): Promise<ModelInfo[]> {
  if (account.provider === 'anthropic') {
    const { default: Client } = await import('@anthropic-ai/sdk');
    const client = new Client({ apiKey: account.key, dangerouslyAllowBrowser: true });
    const found: ModelInfo[] = [];
    for await (const one of client.models.list({ limit: 100 }))
      found.push({ id: one.id, name: one.display_name });
    return found.sort(
      (a, b) => Number(b.id === 'claude-opus-5-5') - Number(a.id === 'claude-opus-5-5'),
    );
  }
  const answer = await fetch(
    `${account.base}/models`,
    account.key === '' ? {} : { headers: { authorization: `Bearer ${account.key}` } },
  );
  if (!answer.ok)
    throw new Error(
      answer.status === 401 || answer.status === 403 || answer.status === 400
        ? 'The key was not accepted.'
        : `No list of models came back (${answer.status}).`,
    );
  const { data } = (await answer.json()) as { data: readonly Listed[] };
  switch (account.provider) {
    case 'openrouter': {
      const first = [
        'anthropic/claude-opus-5.5',
        'anthropic/claude-sonnet-5.5',
        'openai/gpt-5.6-sol',
        'openai/gpt-5.6-terra',
        'google/gemini-3.8-flash',
        'qwen/qwen3.8-max-0902',
        'deepseek/deepseek-v4-pro-0813',
      ];
      const rank = (id: string): number => (first.includes(id) ? first.indexOf(id) : first.length);
      const price = (one: Listed): string =>
        `$${(Number(one.pricing?.prompt ?? 0) * 1e6).toFixed(2)} in, $${(Number(one.pricing?.completion ?? 0) * 1e6).toFixed(2)} out, a million tokens`;
      return data
        .filter(
          (one) =>
            one.supported_parameters?.includes('tools') === true &&
            !one.id.includes(':') &&
            !one.id.startsWith('~'),
        )
        .sort((a, b) => rank(a.id) - rank(b.id) || (b.created ?? 0) - (a.created ?? 0))
        .map((one) => ({ id: one.id, name: one.name ?? one.id, note: price(one) }));
    }
    case 'openai':
      return data
        .filter(
          (one) =>
            /^(gpt-\d|o\d)/.test(one.id) &&
            !/(audio|realtime|image|transcribe|tts|search|instruct|embedding|\d{4}-\d{2}-\d{2})/.test(
              one.id,
            ),
        )
        .sort(
          (a, b) =>
            version(b.id) - version(a.id) ||
            Number(/pro|mini|nano|codex|cyber/.test(a.id)) -
              Number(/pro|mini|nano|codex|cyber/.test(b.id)) ||
            (b.created ?? 0) - (a.created ?? 0),
        )
        .map((one) => ({ id: one.id, name: one.id }));
    case 'google':
      return data
        .map((one) => ({ ...one, id: one.id.replace(/^models\//, '') }))
        .filter(
          (one) =>
            one.id.startsWith('gemini-') &&
            !/(image|tts|audio|live|embedding|robotics|computer)/.test(one.id),
        )
        .sort(
          (a, b) =>
            version(b.id) - version(a.id) ||
            Number(/lite|preview|exp/.test(a.id)) - Number(/lite|preview|exp/.test(b.id)),
        )
        .map((one) => ({ id: one.id, name: one.id }));
    default:
      return data
        .filter((one) => !/embed|rerank|whisper/.test(one.id))
        .map((one) => ({ id: one.id, name: one.id }));
  }
}

// ---------------------------------------------------------------- signing in with OpenRouter

const CHANNEL = 'studio-sign-in';
const safe = (bytes: Uint8Array): string =>
  btoa(String.fromCharCode(...bytes))
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replace(/=+$/, '');

/** This page, opened again by a sign-in that finished: hand the answer to the page that asked, and close. */
export function finishSignIn(): boolean {
  const asked = new URLSearchParams(location.search);
  const code = asked.get('code');
  if (asked.get('signin') !== 'openrouter' || code === null) return false;
  new BroadcastChannel(CHANNEL).postMessage({ code });
  window.close();
  return true;
}

/** A key made for this page by the person's own account, which they can take back there. */
export async function signInWithOpenRouter(signal: AbortSignal): Promise<string> {
  const secret = safe(crypto.getRandomValues(new Uint8Array(48)));
  const challenge = safe(
    new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(secret))),
  );
  const back = new URL(location.pathname, location.origin);
  back.searchParams.set('signin', 'openrouter');
  const page = new URL('https://openrouter.ai/auth');
  page.searchParams.set('callback_url', back.href);
  page.searchParams.set('code_challenge', challenge);
  page.searchParams.set('code_challenge_method', 'S256');
  const channel = new BroadcastChannel(CHANNEL);
  if (window.open(page, 'studio-sign-in', 'popup,width=520,height=720') === null) {
    channel.close();
    throw new Error(
      'The browser stopped the window from opening. Let this page open windows, and try again.',
    );
  }
  try {
    const code = await new Promise<string>((resolve, reject) => {
      channel.addEventListener(
        'message',
        (event: MessageEvent<{ code?: string }>) =>
          typeof event.data.code === 'string' && resolve(event.data.code),
      );
      signal.addEventListener('abort', () => reject(new Error('Signing in was stopped.')));
    });
    const answer = await fetch('https://openrouter.ai/api/v1/auth/keys', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ code, code_verifier: secret, code_challenge_method: 'S256' }),
    });
    const { key } = (await answer.json()) as { key?: string };
    if (!answer.ok || key === undefined)
      throw new Error('OpenRouter did not accept the sign-in. Try it again.');
    return key;
  } finally {
    channel.close();
  }
}
