/**
 * What a game's page says while there is no game on it yet, on the engine's own badge.
 *
 * In the words of whoever waits: what is being fetched and how much of it there is, since a large game on a slow line is a
 * minute, and then that it is starting, which is the device's work and not the line's.
 */
const MB = 1024 * 1024;

/** Of so many bytes: whole megabytes from ten on, and a tenth below, where a whole one would stand still. */
const megabytes = (bytes: number, all: number): string =>
  (bytes / MB).toFixed(all < 10 * MB ? 1 : 0);

/** A game under this is here before anybody could read how large it is. */
const COUNTED = MB;

export function downloading(name: string, have: number, all: number): string {
  if (all < COUNTED) return `Downloading ${name}`;
  return `Downloading ${name} · ${megabytes(have, all)} of ${megabytes(all, all)} MB`;
}

export const starting = (name: string): string => `Starting ${name}`;

/** What a line brings in a second, for the most of them, and how long a device takes to start what it has. */
const A_SECOND = 5 * MB;
const START_SEC = 2.5;

/**
 * How much of the bar each wait is given: about as long as it takes. A game that is a program is started by its own code, and how
 * far along that is nobody here knows, so its files are all of the bar.
 */
export const sharesOf = (all: number, isProgram: boolean): { files: number; start: number } => ({
  files: all / A_SECOND,
  start: isProgram ? 0 : START_SEC,
});

/** `gaveUp` where the device's graphics stopped on the way, after which every error is about something else. */
export function wentWrong(error: unknown, gaveUp: boolean): string {
  const said = error instanceof Error ? error.message : String(error);
  const why = gaveUp
    ? 'The graphics of this device stopped on the way, most often because its memory was full. Close other tabs and apps.'
    : said;
  return `It could not start here. ${why} Load the page again to try once more.`;
}
