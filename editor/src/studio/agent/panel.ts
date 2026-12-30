/** The agent beside the game: who it is, what was said, what it did, and a place to ask for more. */
import type { Library } from '../store/library.ts';
import { fill, h } from '../ui/dom.ts';
import type { Child } from '../ui/dom.ts';
import { icon } from '../ui/icons.ts';
import type { IconName } from '../ui/icons.ts';
import { openDialog, openMenu, tell, under } from '../ui/popover.ts';
import type { MenuEntry } from '../ui/popover.ts';
import { chooseFiles } from '../panels/files.ts';
import { openIdeas } from './ideasWindow.ts';
import {
  PROVIDERS,
  keepAccount,
  modelsOf,
  recallAccount,
  signInWithOpenRouter,
  talkWith,
} from './providers.ts';
import type { Account, ModelInfo, Provider } from './providers.ts';
import { carryOut } from './run.ts';
import type { AgentWork } from './run.ts';
import { TalkError } from './talk.ts';
import type { Talk } from './talk.ts';

type Item =
  | { readonly kind: 'person'; readonly text: string; readonly pictures: readonly string[] }
  | { readonly kind: 'agent'; text: string }
  | {
      readonly kind: 'did';
      readonly tool: string;
      readonly said: string;
      readonly failed: boolean;
      readonly picture?: string;
      readonly detail: string;
    }
  | { readonly kind: 'end'; readonly text: string };

interface Kept {
  readonly provider: string;
  readonly model: string;
  readonly items: readonly Item[];
  readonly history: readonly unknown[];
  readonly tokens: number;
}

const FACES: Readonly<Record<string, IconName>> = {
  describe: 'search',
  read: 'search',
  write: 'file',
  edit: 'wand',
  delete_files: 'delete',
  check: 'check',
  try_out: 'game',
  look: 'eye',
  bake_light: 'light',
  guide: 'search',
  start_from: 'copy',
  undo: 'undo',
};
const DOING: Readonly<Record<string, string>> = {
  describe: 'Reading the project',
  read: 'Reading',
  write: 'Writing',
  edit: 'Changing things',
  delete_files: 'Deleting',
  check: 'Checking',
  try_out: 'Playing it',
  look: 'Looking',
  bake_light: 'Baking the light',
  guide: 'Reading the manual',
  start_from: 'Setting up',
  undo: 'Taking back',
};

/** The little of Markdown that models write, as elements. Nothing of it is ever HTML. */
/** Where Ollama, LM Studio and llama.cpp each listen when nobody says otherwise. */
const LOCAL_PLACES = [
  'http://localhost:11434/v1',
  'http://localhost:1234/v1',
  'http://localhost:8080/v1',
] as const;

export function written(text: string): Node[] {
  const spans = (line: string): Child[] => {
    const out: Child[] = [];
    let at = 0;
    for (const found of line.matchAll(/\*\*([^*]+)\*\*|`([^`]+)`/g)) {
      out.push(line.slice(at, found.index));
      out.push(
        found[1] === undefined ? h('code', null, found[2] as string) : h('b', null, found[1]),
      );
      at = found.index + found[0].length;
    }
    out.push(line.slice(at));
    return out;
  };
  return text
    .trim()
    .split(/\n{2,}/)
    .map((block) => {
      const fence = /^```\w*\n([\s\S]*?)\n?```$/.exec(block);
      if (fence !== null) return h('pre', null, fence[1] as string);
      const lines = block.split('\n');
      if (lines.every((line) => /^\s*[-*] /.test(line)))
        return h(
          'ul',
          null,
          lines.map((line) => h('li', null, spans(line.replace(/^\s*[-*] /, '')))),
        );
      if (lines.every((line) => /^\s*\d+[.)] /.test(line)))
        return h(
          'ol',
          null,
          lines.map((line) => h('li', null, spans(line.replace(/^\s*\d+[.)] /, '')))),
        );
      const heading = /^#{1,4} (.+)$/.exec(block);
      if (heading !== null) return h('p', null, h('b', null, heading[1] as string));
      return h(
        'p',
        null,
        lines.flatMap((line, i) => (i === 0 ? spans(line) : [h('br'), ...spans(line)])),
      );
    });
}

export interface AgentPanel {
  readonly element: HTMLElement;
  /** Ask for something from elsewhere: the first page's prompt. */
  ask(words: string): void;
  openAccounts(): void;
  dispose(): void;
}

export interface AgentCalls {
  readonly work: AgentWork;
  /** Let an agent somewhere else reach this tab by a link. Absent where there is nothing to pass it through. */
  readonly connect?: () => void;
}

export function agentPanel(library: Library, calls: AgentCalls): AgentPanel {
  const { work } = calls;
  const keptAs = `talk:${work.id}`;
  let account: Account | null = null;
  let models: readonly ModelInfo[] = [];
  let items: Item[] = [];
  let talk: Talk | null = null;
  let tokens = 0;
  let running: AbortController | null = null;
  let turn = 0;
  let pictures: string[] = [];
  let waiting: string | null = null;

  const list = h('div', {
    class: 'talk',
    role: 'log',
    tabindex: 0,
    attrs: { 'aria-label': 'The conversation' },
  });
  const status = h('div', { class: 'talk-now', role: 'status', hidden: true });
  const field = h('textarea', {
    class: 'talk-field',
    attrs: {
      rows: 3,
      'aria-label': 'Ask the agent',
      placeholder: work.example,
    },
  });
  const attached = h('div', { class: 'talk-pictures', hidden: true });
  const send = h('button', { class: 'button is-main talk-send' });
  const who = h('button', {
    class: 'talk-who',
    title: 'Who the agent is',
    on: { click: () => openMenu(under(who), accountMenu(), models.length > 8) },
  });
  const fresh = h(
    'button',
    {
      class: 'tool',
      title: 'New conversation. The game stays as it is',
      on: { click: () => startAgain() },
    },
    icon('add', 15),
  );
  const body = h('div', { class: 'agent' });

  const keep = (): void => {
    if (account === null || talk === null) return;
    void library
      .keep(keptAs, {
        provider: account.provider,
        model: account.model,
        items: items.slice(-200),
        history: talk.history,
        tokens,
      } satisfies Kept)
      .catch(() => undefined);
  };

  const startAgain = (): void => {
    running?.abort();
    items = [];
    tokens = 0;
    talk = account === null ? null : talkWith(account);
    keep();
    draw();
  };

  const setAccount = async (next: Account | null): Promise<void> => {
    const changed = next?.provider !== account?.provider || next?.model !== account?.model;
    account = next;
    await keepAccount(library, next);
    /* What one model was told is in its own shape, so another starts with the words alone and the project as it is. */
    if (changed) talk = next === null ? null : talkWith(next);
    draw();
    if (next !== null && models.length === 0) models = await modelsOf(next).catch(() => []);
    if (next !== null && waiting !== null) {
      const words = waiting;
      waiting = null;
      ask(words);
    }
  };

  const accountMenu = (): MenuEntry[] => {
    if (account === null) return [];
    const now = account;
    return [
      {
        label: 'Think longer',
        hint: 'Better at large things. Slower, and it costs more',
        checked: now.careful,
        act: () => void setAccount({ ...now, careful: !now.careful }),
      },
      { label: 'Another account…', icon: 'user', act: () => openAccounts() },
      { heading: 'Models' },
      ...(models.length === 0
        ? [{ label: now.model, checked: true, act: () => undefined }]
        : models.map((one): MenuEntry => ({
            label: one.name,
            hint: one.note,
            checked: one.id === now.model,
            act: () => void setAccount({ ...now, model: one.id }),
          }))),
    ];
  };

  // ---------------------------------------------------------------- choosing who it is

  const tryAccount = async (
    provider: Provider,
    key: string,
    base: string,
    said: HTMLElement,
  ): Promise<boolean> => {
    said.classList.remove('is-bad');
    said.textContent = 'Asking for its models…';
    try {
      const found = await modelsOf({ provider: provider.id, key, base });
      const [first] = found;
      if (first === undefined) throw new Error('It has no model that can do this.');
      models = found;
      await setAccount({
        provider: provider.id,
        key,
        base,
        model: first.id,
        careful: account?.careful ?? false,
      });
      return true;
    } catch (error) {
      said.classList.add('is-bad');
      const words = error instanceof Error ? error.message : String(error);
      said.textContent = /fetch/i.test(words)
        ? provider.id === 'local'
          ? 'Nothing answered there. Is it running, and may this page reach it?'
          : 'It could not be reached.'
        : words;
      return false;
    }
  };

  const ways = (done: () => void): Child => {
    const stop = new AbortController();
    return PROVIDERS.map((provider) => {
      const said = h('p', { class: 'empty', role: 'status' });
      if (provider.id === 'openrouter') {
        const button = h('button', { class: 'button is-main' }, 'Sign in with OpenRouter');
        button.addEventListener('click', () => {
          said.classList.remove('is-bad');
          said.textContent = 'Go on in the window that opened.';
          signInWithOpenRouter(stop.signal)
            .then(async (key) => (await tryAccount(provider, key, provider.base, said)) && done())
            .catch((error: unknown) => {
              said.classList.add('is-bad');
              said.textContent = error instanceof Error ? error.message : String(error);
            });
        });
        return h(
          'section',
          { class: 'way' },
          h('h3', null, provider.name),
          h('p', { class: 'empty' }, `${provider.about}.`),
          button,
          said,
        );
      }
      const local = provider.id === 'local';
      const input = h('input', {
        class: 'field',
        attrs: {
          type: local ? 'url' : 'password',
          autocomplete: 'off',
          placeholder: local ? provider.base : 'Key',
          'aria-label': local ? 'Address' : `${provider.name} key`,
          value:
            account?.provider === provider.id
              ? local
                ? account.base
                : account.key
              : local
                ? provider.base
                : '',
          spellcheck: 'false',
        },
      });
      const use = (): void => {
        const value = input.value.trim();
        if (value === '') return input.focus();
        void tryAccount(
          provider,
          local ? '' : value,
          local ? value.replace(/\/+$/, '') : provider.base,
          said,
        ).then((yes) => yes && done());
      };
      input.addEventListener('keydown', (event) => event.key === 'Enter' && use());
      return h(
        'section',
        { class: 'way' },
        h('h3', null, provider.name),
        h(
          'p',
          { class: 'empty' },
          `${provider.about}. `,
          provider.keys === undefined
            ? null
            : h(
                'a',
                { attrs: { href: provider.keys, target: '_blank', rel: 'noopener' } },
                'Make a key',
              ),
        ),
        h(
          'div',
          { class: 'inline-form' },
          input,
          h('button', { class: 'button', on: { click: use } }, 'Use'),
        ),
        local
          ? h(
              'button',
              {
                class: 'button is-small',
                title: 'Ollama, LM Studio and llama.cpp, where each listens by itself',
                on: {
                  click: () => void lookHere(provider, input, said).then((yes) => yes && done()),
                },
              },
              'Look on this computer',
            )
          : null,
        said,
        local ? howToRunOne() : null,
      );
    });
  };

  /** The three places a model on this computer usually listens, asked in turn: the first that answers is used. */
  const lookHere = async (
    provider: Provider,
    input: HTMLInputElement,
    said: HTMLElement,
  ): Promise<boolean> => {
    said.classList.remove('is-bad');
    said.textContent = 'Looking…';
    for (const base of LOCAL_PLACES) {
      const answered = await fetch(`${base}/models`, { signal: AbortSignal.timeout(1500) })
        .then((answer) => answer.ok)
        .catch(() => false);
      if (!answered) continue;
      input.value = base;
      return tryAccount(provider, '', base, said);
    }
    said.classList.add('is-bad');
    said.textContent =
      'Nothing is listening here yet. Below is how to have one, and the page may have to be allowed to reach it.';
    return false;
  };

  /** How to have a model on this computer, free, as was measured to work with the studio. */
  const howToRunOne = (): HTMLElement =>
    h(
      'details',
      { class: 'run-one' },
      h('summary', null, 'How to have one, free'),
      h(
        'p',
        null,
        'Give it room to read: what the studio tells a model about the game is some five thousand tokens before anything is said, and a model given less room forgets the beginning without saying so. Set its context to 32,000 at least.',
      ),
      h('p', null, h('b', null, 'llama.cpp')),
      h(
        'pre',
        { class: 'can-copy' },
        'llama-server -hf unsloth/Qwen3.5-35B-A3B-GGUF:Q4_K_M --jinja -c 32768',
      ),
      h('p', null, h('b', null, 'LM Studio')),
      h(
        'p',
        null,
        'Download a Qwen model, load it with a context length of 32768, and start its server under Developer.',
      ),
      h('p', null, h('b', null, 'Ollama')),
      h('pre', { class: 'can-copy' }, 'OLLAMA_CONTEXT_LENGTH=32768 ollama serve'),
      h(
        'p',
        { class: 'empty' },
        "Measured on the studio's own work: a model of four billion is quick and did one thing in six; one of thirty-five billion that runs three at a time did four in six, a minute or several each on a graphics card of sixteen gigabytes with memory beside it. Without such a card, a Gemini key has a free allowance, and OpenRouter has models that cost nothing.",
      ),
    );

  const own = (): Child => [
    h(
      'section',
      { class: 'way' },
      h('h3', null, 'Your own Claude, ChatGPT or Codex'),
      h(
        'p',
        { class: 'empty' },
        'The app or the terminal you pay for already can work in this tab: it is given a link to it, and you talk there.',
      ),
      calls.connect === undefined
        ? h(
            'p',
            { class: 'empty' },
            'Download the project and open your agent in its folder: it finds tools for it by itself. A link to the open tab comes with the studio on driftengine.dev.',
          )
        : h(
            'button',
            { class: 'button', on: { click: () => calls.connect?.() } },
            icon('link', 15),
            'Connect it',
          ),
    ),
  ];

  const openAccounts = (): void => {
    const body = h('div', { class: 'ways' });
    const open = openDialog('Who the agent is', body, { wide: true });
    fill(
      body,
      ways(() => open.close()),
      own(),
      account === null
        ? null
        : h(
            'button',
            {
              class: 'button is-danger',
              on: { click: () => (void setAccount(null), open.close()) },
            },
            'Forget this account',
          ),
    );
  };

  // ---------------------------------------------------------------- what was said

  const show = (item: Item): HTMLElement => {
    switch (item.kind) {
      case 'person':
        return h(
          'div',
          { class: 'said is-person' },
          item.pictures.length === 0
            ? null
            : h(
                'div',
                { class: 'talk-pictures' },
                item.pictures.map((data) =>
                  h('img', {
                    attrs: { src: `data:image/jpeg;base64,${data}`, alt: 'A picture you sent' },
                  }),
                ),
              ),
          h('p', null, item.text),
        );
      case 'agent':
        return h('div', { class: 'said' }, written(item.text));
      case 'did': {
        const line = h(
          'details',
          { class: `did${item.failed ? ' is-failed' : ''}` },
          h(
            'summary',
            null,
            icon(item.failed ? 'warning' : (FACES[item.tool] ?? 'wand'), 14),
            h('span', null, item.said),
          ),
          h('pre', null, item.detail),
        );
        return item.picture === undefined
          ? line
          : h(
              'div',
              null,
              line,
              h('img', {
                class: 'did-picture',
                attrs: {
                  src: `data:image/jpeg;base64,${item.picture}`,
                  alt: 'What the agent saw',
                  loading: 'lazy',
                },
              }),
            );
      }
      default:
        return h('p', { class: 'said is-end' }, item.text);
    }
  };

  const near = (): boolean => list.scrollHeight - list.scrollTop - list.clientHeight < 80;
  /*
   * Whether the list keeps to its newest line: until the person scrolls away from it, and again once they scroll back.
   * Read when they scroll rather than when a line is added, because a picture arrives after its line and grows the list
   * by most of a screen: measured then, the list looked left behind, and from the first picture on it stopped following.
   */
  let following = true;
  list.addEventListener('scroll', () => (following = near()), { passive: true });
  list.addEventListener(
    'load',
    () => {
      if (following) list.scrollTop = list.scrollHeight;
    },
    true,
  );
  const add = (item: Item): HTMLElement => {
    const stay = following;
    items.push(item);
    const element = show(item);
    list.querySelector('.talk-empty')?.remove();
    list.append(element);
    if (stay) list.scrollTop = list.scrollHeight;
    return element;
  };

  const drawSend = (): void => {
    const on = running !== null;
    fill(send, icon(on ? 'stop' : 'send', 14), on ? 'Stop' : 'Send');
    send.title = on ? 'Stop the agent' : 'Send (Enter). Shift and Enter for a new line';
    status.hidden = !on;
  };

  const drawPictures = (): void => {
    attached.hidden = pictures.length === 0;
    fill(
      attached,
      pictures.map((data, i) =>
        h(
          'span',
          null,
          h('img', { attrs: { src: `data:image/jpeg;base64,${data}`, alt: '' } }),
          h(
            'button',
            {
              class: 'tool',
              title: 'Remove',
              on: {
                click: () => ((pictures = pictures.filter((_, k) => k !== i)), drawPictures()),
              },
            },
            icon('close', 11),
          ),
        ),
      ),
    );
  };

  const draw = (): void => {
    if (account === null) {
      fill(
        body,
        h(
          'div',
          { class: 'talk-start' },
          h('h2', null, waiting === null ? 'An agent that builds with you' : 'One thing first'),
          h(
            'p',
            { class: 'empty' },
            waiting === null
              ? 'It changes the game while you watch, plays it to see that it works, and every step can be taken back. Choose whose it is. Keys stay in this browser.'
              : 'Choose who builds it. It starts as soon as you have. Keys stay in this browser.',
          ),
          ways(() => undefined),
          own(),
        ),
      );
      return;
    }
    fill(
      who,
      icon('agent', 15),
      h('span', null, models.find((one) => one.id === account?.model)?.name ?? account.model),
      icon('down', 13),
    );
    fill(
      list,
      items.length === 0
        ? h(
            'div',
            { class: 'talk-empty' },
            h('p', null, 'Ask for a whole game, or for one thing in this one.'),
            [
              'Add an enemy that guards the way out',
              'Make it evening, with fog and lamps that come on',
              'It is too easy. Make it harder without making it unfair',
              'Play it and tell me what is missing',
            ].map((words) =>
              h('button', { class: 'suggestion', on: { click: () => ask(words) } }, words),
            ),
          )
        : items.map(show),
    );
    fill(
      body,
      h('div', { class: 'talk-head' }, who, fresh),
      list,
      status,
      h(
        'div',
        { class: 'talk-box' },
        attached,
        field,
        h(
          'div',
          { class: 'talk-row' },
          h(
            'button',
            {
              class: 'tool',
              title: 'Show it a picture',
              on: { click: () => void chooseFiles('image').then((files) => attach(files)) },
            },
            icon('image', 15),
          ),
          h(
            'button',
            {
              class: 'tool',
              title: 'Ideas for a whole game',
              on: {
                click: () =>
                  void openIdeas(library, (words) => ((field.value = words), field.focus())),
              },
            },
            icon('sparkles', 15),
          ),
          h(
            'small',
            { class: 'talk-tokens', title: 'Tokens read and written in this conversation' },
            tokens === 0
              ? ''
              : `${tokens > 9999 ? `${Math.round(tokens / 1000)}k` : tokens} tokens`,
          ),
          send,
        ),
      ),
    );
    drawSend();
    list.scrollTop = list.scrollHeight;
  };

  const attach = async (files: Iterable<Blob>): Promise<void> => {
    for (const file of files) {
      try {
        const bitmap = await createImageBitmap(file);
        const scale = Math.min(1, 1400 / Math.max(bitmap.width, bitmap.height));
        const canvas = new OffscreenCanvas(
          Math.round(bitmap.width * scale),
          Math.round(bitmap.height * scale),
        );
        canvas.getContext('2d')?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
        const bytes = new Uint8Array(
          await (await canvas.convertToBlob({ type: 'image/jpeg', quality: 0.85 })).arrayBuffer(),
        );
        let binary = '';
        for (let i = 0; i < bytes.length; i += 8192)
          binary += String.fromCharCode(...bytes.subarray(i, i + 8192));
        pictures.push(btoa(binary));
      } catch {
        tell('That is not a picture this browser can read.', 'bad');
      }
    }
    drawPictures();
  };
  field.addEventListener('paste', (event) => {
    const files = [...(event.clipboardData?.files ?? [])].filter((file) =>
      file.type.startsWith('image/'),
    );
    if (files.length === 0) return;
    event.preventDefault();
    void attach(files);
  });

  // ---------------------------------------------------------------- a request

  const ask = (words: string): void => {
    const text = words.trim();
    if (text === '' || running !== null) return;
    if (account === null || talk === null) {
      waiting = text;
      draw();
      return;
    }
    const now = talk;
    const shown = pictures;
    pictures = [];
    field.value = '';
    drawPictures();
    add({ kind: 'person', text, pictures: shown });
    now.say(text, shown);
    running = new AbortController();
    const mine = running;
    turn += 1;
    work.began(`agent ${work.id} ${turn}`);
    let speaking: {
      readonly item: { kind: 'agent'; text: string };
      readonly element: HTMLElement;
    } | null = null;
    let noted = '';
    let step = 'Working';
    const doing = (what: string): void =>
      void fill(status, h('span', { class: 'busy', attrs: { 'aria-hidden': 'true' } }), what);
    doing('Thinking');
    drawSend();
    carryOut(
      now,
      /* A model on the person's own computer is told the format in outline, and asks for each part. */
      account?.provider === 'local' && work.leanSystem !== undefined
        ? { ...work, system: work.leanSystem }
        : work,
      {
        text: (more) => {
          const stay = following;
          if (speaking === null) {
            const item = { kind: 'agent' as const, text: '' };
            speaking = { item, element: add(item) };
          }
          speaking.item.text += more;
          fill(speaking.element, written(speaking.item.text));
          if (stay) list.scrollTop = list.scrollHeight;
          doing('Writing');
        },
        note: (more) => {
          noted = (noted + more).slice(-600);
          const last =
            noted
              .trim()
              .split(/(?<=[.!?])\s+|\n/)
              .at(-1)
              ?.slice(0, 120) ?? '';
          doing(last === '' ? 'Thinking' : last);
        },
        calling: (name) => {
          speaking = null;
          noted = '';
          step = DOING[name] ?? 'Working';
          doing(step);
        },
        writing: (letters) =>
          letters > 1500 && doing(`${step}, ${Math.round(letters / 1000)} KB so far`),
        done: (call, result) => {
          speaking = null;
          const [picture] = result.images ?? [];
          const asked = JSON.stringify(call.input, null, 1) ?? '';
          add({
            kind: 'did',
            tool: call.name,
            said:
              result.failed === true
                ? `Could not: ${result.text.split('\n')[0]?.slice(0, 140)}`
                : (result.said ?? DOING[call.name] ?? call.name),
            failed: result.failed === true,
            picture,
            detail: `${asked.length > 4000 ? `${asked.slice(0, 4000)}…` : asked}\n\n${result.text.slice(0, 6000)}`,
          });
          doing('Thinking');
          keep();
        },
        tokens: (used) => (tokens += used.read + used.cached + used.written),
      },
      mine.signal,
    )
      .then((ended) => ended !== null && add({ kind: 'end', text: ended }))
      .catch((error: unknown) =>
        add({
          kind: 'end',
          text: mine.signal.aborted
            ? 'Stopped.'
            : error instanceof TalkError || error instanceof Error
              ? error.message
              : String(error),
        }),
      )
      .finally(() => {
        if (running === mine) running = null;
        work.ended();
        keep();
        drawSend();
        const said = list.parentElement?.querySelector('.talk-tokens');
        if (said !== null && said !== undefined && tokens > 0)
          said.textContent = `${tokens > 9999 ? `${Math.round(tokens / 1000)}k` : tokens} tokens`;
      });
  };

  send.addEventListener('click', () => (running === null ? ask(field.value) : running.abort()));
  field.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter' || event.shiftKey || event.isComposing) return;
    event.preventDefault();
    ask(field.value);
  });

  void Promise.all([recallAccount(library), library.recall<Kept>(keptAs)]).then(([known, kept]) => {
    account = known;
    if (known !== null) {
      const same = kept !== null && kept.provider === known.provider && kept.model === known.model;
      talk = talkWith(known, same ? kept.history : []);
      items = [...(kept?.items ?? [])];
      tokens = same ? kept.tokens : 0;
      void modelsOf(known)
        .then((found) => ((models = found), running === null && draw()))
        .catch(() => undefined);
    }
    draw();
    if (waiting !== null && account !== null) {
      const words = waiting;
      waiting = null;
      ask(words);
    }
  });
  draw();

  return { element: body, ask, openAccounts, dispose: () => running?.abort() };
}
