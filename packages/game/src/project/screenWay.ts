/**
 * How a phone is held while a game has the whole screen.
 *
 * One answer for everything that turns a phone: the page that fills the screen, the installed app and the Android build.
 */
import { filled } from './fields.ts';
import type { ComponentData } from './types.ts';
import { SETTINGS } from './worldTable.ts';

/** On its side, upright, or as whoever plays likes. */
export type ScreenWay = 'landscape' | 'portrait' | 'any';

/** What a game says of it in its settings. On its side where it says nothing, or a word that is none of the three. */
export function screenWayOf(settings: Readonly<ComponentData>): ScreenWay {
  const said = filled(SETTINGS, settings)['screen'];
  return said === 'portrait' || said === 'any' ? said : 'landscape';
}
