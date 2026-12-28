/** Where a page that plays a game finds rooms, the address that invites to one of them, and who is playing. */
import { readCode } from '@driftengine/network';
import type { OnlinePlace, PlayerPass } from '@driftengine/network';
import { onlineOf } from '../project/onlineTable.ts';
import type { ProjectData } from '../project/types.ts';

/** Ours. It introduces players to each other, for any game made with the engine. */
export const OUR_ROOMS = 'wss://play.driftengine.dev';

/** A page of ours, or one on the computer it is being made on. */
export const OURS =
  /^(https:\/\/([\w-]+\.)*driftengine\.dev|http:\/\/([\w-]+\.)*localhost(:\d+)?)\//;

/** What of a page this reads. */
export interface PageAddress {
  readonly href: string;
  readonly origin: string;
  /** What the page says of itself: `<meta name="rooms" content="here">`, from a server that keeps rooms too. */
  readonly rooms: string | null;
  /** Asks the page that holds this one, at that origin, who is playing. Without it nobody is asked. */
  readonly ask?: (origin: string) => Promise<PlayerPass | null>;
}

/** Where a game is played with others, as the page it is on has it. */
export interface PagePlace extends OnlinePlace {
  /** Whether the page that holds this one can say who is playing. */
  readonly known: boolean;
}

/**
 * The rooms of a game on this page, or null for a game for one. They are where the game says, or where the page came
 * from if that keeps rooms, or ours. `?room=ABCDE` is an invitation, and `&watch=1` one to watch.
 */
export function roomsFor(project: ProjectData, page: PageAddress): PagePlace | null {
  if (onlineOf(project.game) === null) return null;
  const here = new URL(page.href);
  const asked = here.searchParams.get('room');
  /* A page that holds this one in a frame is the one to invite to, and says where it is. Only one of ours is believed. */
  const held = here.searchParams.get('page');
  const holder = held !== null && OURS.test(held) ? new URL(held) : null;
  const inviting = holder ?? new URL(here);
  const own = project.game.online?.relay?.trim() ?? '';
  const { ask } = page;
  const known = holder !== null && ask !== undefined && own === '';
  return {
    relay: own !== '' ? own : page.rooms === 'here' ? page.origin : OUR_ROOMS,
    game: project.game.id,
    code: asked === null ? null : readCode(asked),
    watch: here.searchParams.get('watch') === '1',
    link: (code, watch = false) => {
      const link = new URL(inviting);
      for (const name of ['go', 'page', 'watch', 'saves']) link.searchParams.delete(name);
      link.searchParams.set('room', code);
      if (watch) link.searchParams.set('watch', '1');
      link.hash = '';
      return link.href;
    },
    known,
    pass: () =>
      known && holder !== null && ask !== undefined ? ask(holder.origin) : Promise.resolve(null),
  };
}

/** How long a person may take to say whether a game may know them. */
const ASKED_FOR = 10 * 60_000;

/**
 * Ask the page this one is in who is playing. That page asks the person, in its own words and where this one cannot reach,
 * and answers with a pass for this game alone.
 */
function askHolder(origin: string): Promise<PlayerPass | null> {
  // platform: browser default — whoever has no page around it has nobody to ask, and says its own `pass`
  const { parent } = globalThis as unknown as Window;
  if (parent === (globalThis as unknown as Window)) return Promise.resolve(null);
  return new Promise((resolve) => {
    const id = `${performance.now()}`;
    const done = (pass: PlayerPass | null): void => {
      clearTimeout(timer);
      removeEventListener('message', heard);
      resolve(pass);
    };
    const heard = ({ source, origin: from, data }: MessageEvent): void => {
      const said = data as { drift?: unknown; id?: unknown; pass?: PlayerPass | null } | null;
      if (source !== parent || from !== origin || said?.drift !== 'pass' || said.id !== id) return;
      const { pass } = said;
      done(typeof pass?.token === 'string' ? { token: pass.token, name: String(pass.name) } : null);
    };
    const timer = setTimeout(() => done(null), ASKED_FOR);
    addEventListener('message', heard);
    parent.postMessage({ drift: 'pass', id }, origin);
  });
}

/** The address of the page that is open. */
export const thisPage = (): PageAddress => ({
  href: location.href,
  origin: location.origin,
  // platform: browser default — whoever has no page says all of these by hand
  rooms: document.querySelector('meta[name=rooms]')?.getAttribute('content') ?? null,
  ask: askHolder,
});
