/** Where a game is played with others, and what it can ask there. */

/** Says who somebody is to the service that keeps the ranks, for one game and for some hours. */
export interface PlayerPass {
  readonly token: string;
  /** What they are called there. */
  readonly name: string;
}

/** What of `fetch` is used here. */
export type Fetching = (
  address: string,
  init?: {
    readonly method?: string;
    readonly headers?: Record<string, string>;
    readonly body?: string;
  },
) => Promise<{ readonly ok: boolean; readonly status: number; json(): Promise<unknown> }>;

/**
 * Where the rooms, the matches and the ranks of a game are. DriftEngine Studio hands one to every game that is played there
 * by several, and a game that is kept anywhere else writes its own.
 */
export interface OnlinePlace {
  /** `wss://play.driftengine.dev`, or a server of your own. */
  readonly relay: string;
  /** The game's id there. */
  readonly game: string;
  /** The room somebody was invited to, or null, and whether they were invited to watch it. */
  readonly code: string | null;
  readonly watch: boolean;
  /** The address that invites to a room, to play in it or to watch. */
  readonly link: (code: string, watch?: boolean) => string;
  /** Who is playing, where they let this game know, or null. Only where accounts are kept. */
  readonly pass: () => Promise<PlayerPass | null>;
  /** Off where nobody's internet address may be seen by the others. */
  readonly direct?: boolean;
  /** Opens the way to the rooms: a `WebSocket`, unless somebody has another. */
  readonly socket?: (address: string) => WebSocket;
  readonly fetch?: Fetching;
}

/** The address of something a place keeps for the game, for a socket. */
export const socketAt = (place: Pick<OnlinePlace, 'relay' | 'game'>, what: string): string =>
  `${place.relay.replace(/^http/, 'ws').replace(/\/+$/, '')}/${what}/${encodeURIComponent(place.game)}`;

/** Ask a place for something and answer what it said, or throw in words a person can read. */
export async function asked<T>(
  place: OnlinePlace,
  path: string,
  body?: object,
  pass?: PlayerPass,
): Promise<T> {
  // platform: browser default — a place says another where there is none
  const get = place.fetch ?? ((address, init) => fetch(address, init));
  const at = `${place.relay.replace(/^ws/, 'http').replace(/\/+$/, '')}/${path}`;
  const headers: Record<string, string> = {
    ...(body === undefined ? {} : { 'content-type': 'application/json' }),
    ...(pass === undefined ? {} : { authorization: `Bearer ${pass.token}` }),
  };
  let answer: Awaited<ReturnType<Fetching>>;
  try {
    answer = await get(at, {
      headers,
      ...(body === undefined ? {} : { method: 'POST', body: JSON.stringify(body) }),
    });
  } catch {
    throw new Error('The service cannot be reached. Is there a network?');
  }
  const said = (await answer.json().catch(() => null)) as (T & { message?: unknown }) | null;
  if (answer.ok && said !== null) return said;
  throw new Error(
    typeof said?.message === 'string' ? said.message : `The service answered ${answer.status}.`,
  );
}
