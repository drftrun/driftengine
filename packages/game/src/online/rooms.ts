/** Where a page that plays a game finds rooms, and the address that invites to one of them. */
import { onlineOf } from '../project/onlineTable.ts';
import type { ProjectData } from '../project/types.ts';
import type { GamePlayerOptions } from '../player.ts';
import { readCode } from './relay.ts';

/** Ours. It introduces players to each other, for any game made with the engine. */
export const OUR_ROOMS = 'wss://play.driftengine.dev';

/** A page of ours, or one on the computer it is being made on. */
const OURS = /^(https:\/\/([\w-]+\.)*driftengine\.dev|http:\/\/([\w-]+\.)*localhost(:\d+)?)\//;

/** What of a page this reads. */
export interface PageAddress {
  readonly href: string;
  readonly origin: string;
  /** What the page says of itself: `<meta name="rooms" content="here">`, from a server that keeps rooms too. */
  readonly rooms: string | null;
}

/**
 * The rooms of a game on this page, or null for a game for one. They are where the game says, or where the page came
 * from if that keeps rooms, or ours. `?room=ABCDE` is an invitation.
 */
export function roomsFor(project: ProjectData, page: PageAddress): GamePlayerOptions['rooms'] {
  if (onlineOf(project.game) === null) return null;
  const here = new URL(page.href);
  const asked = here.searchParams.get('room');
  /* A page that holds this one in a frame is the one to invite to, and says where it is. Only one of ours is believed. */
  const held = here.searchParams.get('page');
  const inviting = held !== null && OURS.test(held) ? new URL(held) : new URL(here);
  const own = project.game.online?.relay?.trim() ?? '';
  return {
    relay: own !== '' ? own : page.rooms === 'here' ? page.origin : OUR_ROOMS,
    code: asked === null ? null : readCode(asked),
    link: (code) => {
      const link = new URL(inviting);
      for (const name of ['go', 'page']) link.searchParams.delete(name);
      link.searchParams.set('room', code);
      link.hash = '';
      return link.href;
    },
  };
}

/** The address of the page that is open. */
export const thisPage = (): PageAddress => ({
  href: location.href,
  origin: location.origin,
  // platform: browser default — whoever has no page says all three of these by hand
  rooms: document.querySelector('meta[name=rooms]')?.getAttribute('content') ?? null,
});
