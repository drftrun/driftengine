/**
 * Sounds out of a bank that a command packed, music that follows the game and songs that play as they arrive.
 *
 * A snippet, typechecked with the examples and quoted by the manual's page about sounds from recordings.
 */
import { MixConsole, Music, RoomEcho, Score, SoundBank } from '@driftengine/audio';
import { PhysicsWorld, createRayHit } from '@driftengine/core';

declare const mix: MixConsole;
declare const context: AudioContext;
declare const world: PhysicsWorld;
declare const loop: (url: string) => Promise<AudioBuffer>;

// #region bank
/** One index and one or two files for every sound of a game. */
const sounds = await SoundBank.load(mix, '/sounds/sounds.json');

/** Another take than the last one, a little higher or lower, and never two within a tenth of a second. */
export const footstep = (surface: string) => sounds.play(`step/${surface}`);

/** A sound that goes round is stopped by whoever began it. */
const wind = sounds.play('wind');
export const indoors = () => wind?.stop(1.5);
// #endregion

// #region score
/** Four loops of the same length, all of them playing, and moods that say how loud each is. */
const score = new Score(mix, {
  bpm: 96,
  layers: { pad: await loop('/music/pad.ogg'), drums: await loop('/music/drums.ogg') },
  moods: { calm: { pad: 0.8 }, chased: { pad: 0.5, drums: 1 } },
});
score.start('calm');

/** Taken up on the next bar, so it is in time with what is there. */
export const noticed = (isNoticed: boolean) => score.play(isNoticed ? 'chased' : 'calm');
// #endregion

// #region music
/** Long songs play as they arrive and hold a few seconds of themselves in memory. */
const music = new Music(context, { into: mix.bus('music').input });
void music.play('/music/title.ogg', { loopFromSec: 8.25, loopToSec: 96.5 });

/** The next comes in while the last goes. `update` is called once a frame. */
export const intoTheNight = () => music.play('/music/night.ogg', { fadeSec: 4 });
export const eachFrame = () => music.update();
// #endregion

// #region echo
const hit = createRayHit();
/** How far something solid is that way, asked of the same world a player bumps into. */
const echo = new RoomEcho((x, y, z, dx, dy, dz, reach) =>
  world.raycast(x, y, z, dx, dy, dz, reach, hit) ? hit.fraction * reach : null,
);

/** Once a frame, from where the ears are. `amount` is how much of the reverb is to be heard. */
export function listen(x: number, y: number, z: number, dt: number): number {
  return echo.update(x, y, z, dt).amount;
}
// #endregion
