/**
 * The running game of a project: its own development server's page in a frame, and what is said to and fro with it.
 *
 * The page answers where it was started by `driftengine-mcp studio`, which puts the other half of this on it. Started by its
 * own `npm run dev` it is shown all the same, and nothing can be asked of it.
 */
import { compareVersions } from '@driftengine/game';
import type { LiveAsk, LiveSaid } from '@driftengine/mcp';
import { version } from '../../../package.json';
import { h } from '../ui/dom.ts';

/**
 * The command that runs a game for the studio, once there is a release that has it: before that the one on npm would be
 * asked for something it does not know. A game runs by its own command meanwhile.
 */
export const COMMAND =
  compareVersions(version, '4.19.0') >= 0 ? 'npx @driftengine/mcp studio' : null;

/** Where the command says which game it runs, and the ports it takes after it. */
const ANNOUNCED = 47190;

export interface Announced {
  readonly name: string;
  readonly url: string;
}

/**
 * Whether a page of the web may reach what runs on this computer: `prompt` where the browser is going to ask somebody. It
 * has had two names, and a page that is on this computer itself, or a browser that does not ask, may.
 */
export async function mayReach(): Promise<PermissionState> {
  if (isLocal(location.href)) return 'granted';
  for (const name of ['loopback-network', 'local-network-access'])
    try {
      return (await navigator.permissions.query({ name: name as PermissionName })).state;
    } catch {
      /* Not a name this browser knows. */
    }
  return 'granted';
}

/** Ask this computer which games run on it for the studio. `patience` is in milliseconds, long where somebody is asked. */
export async function announced(patience = 900): Promise<Announced[]> {
  const asked = await Promise.all(
    Array.from({ length: 4 }, async (_, i): Promise<Announced | null> => {
      try {
        const answer = await fetch(`http://127.0.0.1:${ANNOUNCED + i}/`, {
          signal: AbortSignal.timeout(patience),
        });
        const said = (await answer.json()) as Partial<Announced>;
        return typeof said.name === 'string' && isLocal(said.url)
          ? { name: said.name, url: said.url }
          : null;
      } catch {
        return null;
      }
    }),
  );
  return asked.filter((one) => one !== null);
}

/** An address on this computer, which is the only place a project's own server is. */
export function isLocal(url: unknown): url is string {
  if (typeof url !== 'string') return false;
  try {
    const { protocol, hostname } = new URL(url);
    return /^https?:$/.test(protocol) && /^(localhost|127\.0\.0\.1|\[::1\])$/.test(hostname);
  } catch {
    return false;
  }
}

type Heard<K extends LiveSaid['say']> = (said: Extract<LiveSaid, { say: K }>) => void;

export class Running {
  readonly element: HTMLElement;
  private frame: HTMLIFrameElement | null = null;
  private origin = '';
  private calling: ReturnType<typeof setInterval> | undefined;
  private readonly listeners = new Map<string, Set<(said: never) => void>>();
  private pictures = new Map<number, (picture: Blob | null) => void>();
  private serial = 0;
  /** The page answered, so it can be asked. */
  answers = false;

  constructor() {
    this.element = h('div', { class: 'run-stage' });
    window.addEventListener('message', this.hear);
  }

  on<K extends LiveSaid['say']>(say: K, act: Heard<K>): void {
    const all = this.listeners.get(say) ?? new Set();
    all.add(act as (said: never) => void);
    this.listeners.set(say, all);
  }

  open(url: string): void {
    this.close();
    this.origin = new URL(url).origin;
    /* The mark a game opens with is for who plays it, and is off here as it is for who photographs it. */
    const address = new URL(url);
    if (!address.searchParams.has('splash')) address.searchParams.set('splash', '0');
    const frame = h('iframe', {
      class: 'run-frame',
      attrs: {
        src: address.href,
        title: 'The game',
        allow:
          'fullscreen; gamepad; autoplay; xr-spatial-tracking; cross-origin-isolated; loopback-network; local-network-access',
      },
    });
    this.frame = frame;
    this.element.prepend(frame);
    /* Until somebody answers, and from then on each time the page was loaded again. */
    this.calling = setInterval(() => {
      if (!this.answers) this.ask({ ask: 'hello' });
    }, 400);
    frame.addEventListener('load', () => (this.answers = false));
  }

  close(): void {
    clearInterval(this.calling);
    this.frame?.remove();
    this.frame = null;
    this.answers = false;
  }

  ask(one: LiveAsk): void {
    this.frame?.contentWindow?.postMessage({ driftLive: 1, ...one }, this.origin);
  }

  /** A picture of the game as it is now, or null where its page cannot be asked. */
  picture(): Promise<Blob | null> {
    if (!this.answers) return Promise.resolve(null);
    this.serial += 1;
    const id = this.serial;
    return new Promise((resolve) => {
      this.pictures.set(id, resolve);
      this.ask({ ask: 'picture', id });
      setTimeout(() => {
        if (this.pictures.delete(id)) resolve(null);
      }, 4000);
    });
  }

  private readonly hear = (event: MessageEvent<LiveSaid & { driftLive?: number }>): void => {
    if (event.source !== this.frame?.contentWindow || event.origin !== this.origin) return;
    if (event.data?.driftLive !== 1) return;
    const { data } = event;
    if (data.say === 'hello' || data.say === 'frame') this.answers = true;
    if (data.say === 'picture') {
      this.pictures.get(data.id)?.(data.picture);
      this.pictures.delete(data.id);
    }
    for (const act of this.listeners.get(data.say) ?? []) (act as (said: unknown) => void)(data);
  };

  dispose(): void {
    this.close();
    window.removeEventListener('message', this.hear);
  }
}
