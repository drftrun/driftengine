/**
 * Models, characters, pictures and sounds asked for in words, from services a person has an account with.
 *
 * **Their page asks the service itself, with their key, and nobody stands between.** The studio has no account anywhere, so
 * what a thing costs is between the two of them, and a key is kept in the browser it was typed into and sent to the one it
 * belongs to. Everything a service makes lands in the project as the file it would be if somebody had dropped it in.
 *
 * None of this is needed: people, cars, streets and surfaces are made here from numbers, for nothing. It is for what they
 * cannot be.
 */

export type Making = 'model' | 'character' | 'picture' | 'sound' | 'music';
export type ServiceId = 'meshy' | 'fal' | 'openrouter' | 'elevenlabs';

export interface Service {
  readonly id: ServiceId;
  readonly name: string;
  readonly makes: readonly Making[];
  readonly about: string;
  /** Where a key of one's own is made. */
  readonly keys: string;
}

export const SERVICES: readonly Service[] = [
  {
    id: 'meshy',
    name: 'Meshy',
    makes: ['model', 'character'],
    about: 'Models with textures, and characters with a skeleton',
    keys: 'https://www.meshy.ai/developers/keys',
  },
  {
    id: 'fal',
    name: 'fal',
    makes: ['model', 'character'],
    about: 'The same, paid for by use and with no plan',
    keys: 'https://fal.ai/dashboard/keys',
  },
  {
    id: 'openrouter',
    name: 'OpenRouter',
    makes: ['picture'],
    about: 'Pictures and icons, from the account that runs the models',
    keys: 'https://openrouter.ai/settings/keys',
  },
  {
    id: 'elevenlabs',
    name: 'ElevenLabs',
    makes: ['sound', 'music'],
    about: 'Sound effects and music',
    keys: 'https://elevenlabs.io/app/settings/api-keys',
  },
];
export const serviceOf = (id: ServiceId): Service =>
  SERVICES.find((one) => one.id === id) as Service;

export interface Wish {
  readonly making: Making;
  readonly prompt: string;
  /** For a model and a character: about how many triangles. */
  readonly triangles?: number;
  /** For a character: metres. */
  readonly height?: number;
  /** For a picture: with nothing behind it, and how wide for how high. */
  readonly cutOut?: boolean;
  readonly shape?: '1:1' | '16:9' | '9:16' | '4:3';
  /** For a sound and for music: seconds, and whether its end is its beginning. */
  readonly seconds?: number;
  readonly loop?: boolean;
}

export interface Hears {
  /** What it is doing now, and how far it has got from 0 to 1 where that is known. */
  readonly doing: (words: string, part: number | null) => void;
}

/** It was made, and the page could not fetch it: where it is, for the person to fetch it themselves. */
export class MadeElsewhere extends Error {
  constructor(readonly address: string) {
    super(
      'It was made, and the service does not let a page fetch it. Open it, save it, and drop the file in.',
    );
  }
}

type Get = (address: string, init?: RequestInit) => Promise<Response>;
type Json = Readonly<Record<string, unknown>>;

const at = (value: unknown, ...path: readonly (string | number)[]): unknown =>
  path.reduce<unknown>(
    (held, key) =>
      typeof held === 'object' && held !== null
        ? (held as Record<string | number, unknown>)[key]
        : undefined,
    value,
  );
const text = (value: unknown): string | null =>
  typeof value === 'string' && value !== '' ? value : null;

/** What went wrong in the service's own words, or ours for the few everybody meets. */
async function refused(answer: Response, service: string): Promise<Error> {
  const said = await answer.text().catch(() => '');
  let words = said.slice(0, 240);
  try {
    const held = JSON.parse(said) as Json;
    words =
      text(held['message']) ??
      text(at(held, 'error', 'message')) ??
      text(at(held, 'detail', 'message')) ??
      text(at(held, 'detail', 0, 'msg')) ??
      text(held['detail']) ??
      words;
  } catch {
    /* Not JSON: what it said is what there is. */
  }
  if (answer.status === 401) return new Error(`${service} did not accept the key.`);
  if (answer.status === 402) return new Error(`${service} says there is no credit left for this.`);
  if (answer.status === 429)
    return new Error(`${service} asks to wait a little before the next one.`);
  return new Error(`${service}: ${words === '' ? `it answered ${answer.status}` : words}`);
}

const pause = (ms: number, signal: AbortSignal): Promise<void> =>
  new Promise((done, stop) => {
    const timer = setTimeout(done, ms);
    signal.addEventListener('abort', () => (clearTimeout(timer), stop(signal.reason as Error)), {
      once: true,
    });
  });

export interface Maker {
  make(id: ServiceId, key: string, wish: Wish, hears: Hears, signal: AbortSignal): Promise<Blob>;
}

/** `wait` is how long to leave it between two looks at how something is getting on. */
export function maker(get: Get = (address, init) => fetch(address, init), wait = 5000): Maker {
  const json = async (service: string, address: string, init: RequestInit): Promise<Json> => {
    const answer = await get(address, init).catch((error: unknown) => {
      if (init.signal?.aborted === true) throw error;
      throw new Error(`${service} could not be reached.`);
    });
    if (!answer.ok) throw await refused(answer, service);
    return (await answer.json()) as Json;
  };
  const file = async (address: string, signal: AbortSignal): Promise<Blob> => {
    const answer = await get(address, { signal }).catch((error: unknown) => {
      if (signal.aborted) throw error;
      throw new MadeElsewhere(address);
    });
    if (!answer.ok) throw new MadeElsewhere(address);
    return answer.blob();
  };

  // ---------------------------------------------------------------- Meshy

  const meshyTask = async (
    key: string,
    path: string,
    body: Json,
    words: string,
    hears: Hears,
    share: readonly [number, number],
    signal: AbortSignal,
  ): Promise<{ readonly id: string; readonly output: unknown }> => {
    const headers = { authorization: `Bearer ${key}`, 'content-type': 'application/json' };
    let task = await json('Meshy', `https://api.meshy.ai/openapi/v2/${path}`, {
      method: 'POST',
      headers,
      body: JSON.stringify(body),
      signal,
    });
    const id = text(task['id']);
    if (id === null) throw new Error('Meshy took the order and gave it no number.');
    for (;;) {
      const status = String(task['status']);
      if (status === 'SUCCEEDED') return { id, output: task['output'] };
      if (status === 'FAILED' || status === 'CANCELED')
        throw new Error(
          `Meshy could not make it: ${text(at(task, 'task_error', 'message')) ?? 'it does not say why'}.`,
        );
      const part = Number(task['progress'] ?? 0) / 100;
      hears.doing(words, share[0] + (share[1] - share[0]) * part);
      await pause(wait, signal);
      task = await json('Meshy', `https://api.meshy.ai/openapi/v2/tasks/${id}`, {
        headers,
        signal,
      });
    }
  };

  const meshy = async (
    key: string,
    wish: Wish,
    hears: Hears,
    signal: AbortSignal,
  ): Promise<Blob> => {
    const person = wish.making === 'character';
    const made = await meshyTask(
      key,
      'text-to-3d',
      {
        prompt: wish.prompt.slice(0, 800),
        should_texture: true,
        texture_model: 'meshy-7',
        enable_pbr: true,
        should_remesh: true,
        target_polycount: wish.triangles ?? 20_000,
        target_formats: ['glb'],
        /* A skeleton is fitted to somebody who stands with their arms a little out. */
        ...(person ? { pose_mode: 'a-pose' } : {}),
      },
      'Making the model',
      hears,
      person ? [0, 0.8] : [0, 0.95],
      signal,
    );
    let address = text(at(made.output, 'model_urls', 'glb'));
    if (person) {
      const rigged = await meshyTask(
        key,
        'rigging',
        { input_task_id: made.id, height_meters: wish.height ?? 1.75, include_fingers: true },
        'Giving it a skeleton',
        hears,
        [0.8, 0.95],
        signal,
      );
      address = text(at(rigged.output, 'rigged_character_glb_url')) ?? address;
    }
    if (address === null) throw new Error('Meshy finished and gave no file.');
    hears.doing('Fetching it', 0.97);
    return file(address, signal);
  };

  // ---------------------------------------------------------------- fal

  const fal = async (key: string, wish: Wish, hears: Hears, signal: AbortSignal): Promise<Blob> => {
    const headers = { authorization: `Key ${key}`, 'content-type': 'application/json' };
    const person = wish.making === 'character';
    const asked = await json('fal', 'https://queue.fal.run/fal-ai/meshy/v6/text-to-3d', {
      method: 'POST',
      headers,
      signal,
      body: JSON.stringify({
        prompt: wish.prompt.slice(0, 600),
        mode: 'full',
        enable_pbr: true,
        target_polycount: wish.triangles ?? 20_000,
        ...(person
          ? {
              pose_mode: 'a-pose',
              enable_rigging: true,
              rigging_height_meters: wish.height ?? 1.75,
              include_fingers: true,
            }
          : {}),
      }),
    });
    /* The addresses it gives are the ones to ask: they are not made from the one the order went to. */
    const [status, result] = [text(asked['status_url']), text(asked['response_url'])];
    if (status === null || result === null)
      throw new Error('fal took the order and did not say where it would be.');
    for (;;) {
      const now = await json('fal', status, { headers, signal });
      if (now['status'] === 'COMPLETED') {
        const wrong = text(now['error']);
        if (wrong !== null) throw new Error(`fal could not make it: ${wrong}`);
        break;
      }
      const queue = Number(now['queue_position'] ?? 0);
      hears.doing(
        now['status'] === 'IN_QUEUE' && queue > 0 ? `Waiting behind ${queue}` : 'Making the model',
        null,
      );
      await pause(wait, signal);
    }
    const output = await json('fal', result, { headers, signal });
    const address =
      (person ? text(at(output, 'rigged_character_glb', 'url')) : null) ??
      text(at(output, 'model_glb', 'url')) ??
      text(at(output, 'model_urls', 'glb', 'url'));
    if (address === null) throw new Error('fal finished and gave no file.');
    hears.doing('Fetching it', 0.97);
    return file(address, signal);
  };

  // ---------------------------------------------------------------- pictures

  const picture = async (
    key: string,
    wish: Wish,
    hears: Hears,
    signal: AbortSignal,
  ): Promise<Blob> => {
    hears.doing('Drawing it', null);
    const answer = await json('OpenRouter', 'https://openrouter.ai/api/v1/images', {
      method: 'POST',
      headers: { authorization: `Bearer ${key}`, 'content-type': 'application/json' },
      signal,
      body: JSON.stringify({
        model: 'openai/gpt-image-2.6-flare',
        prompt: wish.prompt,
        response_format: 'b64_json',
        output_format: 'png',
        aspect_ratio: wish.shape ?? '1:1',
        ...(wish.cutOut === true ? { background: 'transparent' } : {}),
      }),
    });
    const held = text(at(answer, 'data', 0, 'b64_json'));
    if (held === null) {
      const address = text(at(answer, 'data', 0, 'url'));
      if (address === null) throw new Error('OpenRouter answered with no picture.');
      return file(address, signal);
    }
    const bytes = Uint8Array.from(atob(held.replace(/^data:[^,]*,/, '')), (one) =>
      one.charCodeAt(0),
    );
    return new Blob([bytes], { type: text(at(answer, 'data', 0, 'media_type')) ?? 'image/png' });
  };

  // ---------------------------------------------------------------- sounds

  const sound = async (
    key: string,
    wish: Wish,
    hears: Hears,
    signal: AbortSignal,
  ): Promise<Blob> => {
    const music = wish.making === 'music';
    hears.doing(music ? 'Composing it' : 'Making the sound', null);
    const seconds = wish.seconds;
    const answer = await get(
      music
        ? 'https://api.elevenlabs.io/v1/music?output_format=mp3_44100_128'
        : 'https://api.elevenlabs.io/v1/sound-generation?output_format=mp3_44100_128',
      {
        method: 'POST',
        headers: { 'xi-api-key': key, 'content-type': 'application/json' },
        signal,
        body: JSON.stringify(
          music
            ? {
                prompt: wish.prompt,
                music_length_ms: Math.round(Math.max(3, Math.min(600, seconds ?? 60)) * 1000),
                force_instrumental: true,
              }
            : {
                text: wish.prompt,
                loop: wish.loop === true,
                ...(seconds === undefined
                  ? {}
                  : { duration_seconds: Math.max(0.5, Math.min(30, seconds)) }),
              },
        ),
      },
    ).catch((error: unknown) => {
      if (signal.aborted) throw error;
      throw new Error('ElevenLabs could not be reached.');
    });
    if (!answer.ok) throw await refused(answer, 'ElevenLabs');
    return new Blob([await answer.arrayBuffer()], { type: 'audio/mpeg' });
  };

  return {
    make(id, key, wish, hears, signal) {
      if (!serviceOf(id).makes.includes(wish.making))
        return Promise.reject(new Error(`${serviceOf(id).name} does not make that.`));
      switch (id) {
        case 'meshy':
          return meshy(key, wish, hears, signal);
        case 'fal':
          return fal(key, wish, hears, signal);
        case 'openrouter':
          return picture(key, wish, hears, signal);
        case 'elevenlabs':
          return sound(key, wish, hears, signal);
      }
    },
  };
}

const ENDINGS: Readonly<Record<Making, string>> = {
  model: 'glb',
  character: 'glb',
  picture: 'png',
  sound: 'mp3',
  music: 'mp3',
};

/** A file's name out of what was asked for: its first few words, said as a file. */
export function nameFor(wish: Wish): string {
  const words = wish.prompt
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9 ]+/g, ' ')
    .split(' ')
    .filter((one) => one !== '' && !['a', 'an', 'the', 'of', 'with', 'and', 'in'].includes(one))
    .slice(0, 4)
    .join('-');
  return `${words === '' ? wish.making : words}.${ENDINGS[wish.making]}`;
}
