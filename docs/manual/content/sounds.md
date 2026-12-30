---
title: Sounds from recordings
description: A folder of recordings made into a bank a game plays by name, music that follows the game, long songs, an echo out of the room, and a measured mix.
covers: ['Sounds from recordings']
packages: ['@driftengine/audio', '@driftengine/cli']
---

# Sounds from recordings

One footstep that is always the same is worse than none: after the third a player hears a machine.
So a step wants five takes, each evened to the others, cut where it begins, and played a little higher or
lower every time. That is a morning's work in a sound program and a few seconds here.

[Sound and music](audio.md) is about the mix all of this plays through, and about sounds a game makes by
itself. This page is about the ones you recorded.

## A folder is a bank

```text
recordings/
  step/stone/1.wav  2.wav  3.wav     the sound "step/stone", with three takes
  door-1.wav  door-2.wav             the sound "door", with two
  wind.wav
  sounds.json                        how each is played
```

```json
{
  "step/*": { "volume": 0.4, "vary": 0.06, "again": 0.1 },
  "wind": { "loop": true, "bus": "ambience" }
}
```

```sh
npx driftengine sound recordings -o public/sounds
```

Each take is cut where it begins and ends, made as loud to an ear as the others, and encoded as Opus with
all of them in one or two files. Whatever a browser can open can go in. In `sounds.json`, `vary` is how much
one differs from the next, `again` how many seconds go by before it may be heard again, `most` how many at once, and a `*` stands
for any letters.

`--check` writes nothing and says what is wrong: a take that is cut off for being too loud, one that is
silent. With `--uses src` it also reads your code and names what it asks for and the folder has not got.

## Playing them

```ts sample=snippets/sounds.ts#bank
/** One index and one or two files for every sound of a game. */
const sounds = await SoundBank.load(mix, '/sounds/sounds.json');

/** Another take than the last one, a little higher or lower, and never two within a tenth of a second. */
export const footstep = (surface: string) => sounds.play(`step/${surface}`);

/** A sound that goes round is stopped by whoever began it. */
const wind = sounds.play('wind');
export const indoors = () => wind?.stop(1.5);
```

A take never follows itself. They come out of a bag that is shuffled anew when it is empty, so all of them
are heard. `play` answers with what is playing, or with null where it was asked for too often. To put one
somewhere in the world, hand it a place: `sounds.play('door', { into: source.input })`, with a
[placed source](audio.md#where-a-sound-is).

## Music that follows the game

```ts sample=snippets/sounds.ts#score
/** Four loops of the same length, all of them playing, and moods that say how loud each is. */
const score = new Score(mix, {
  bpm: 96,
  layers: { pad: await loop('/music/pad.ogg'), drums: await loop('/music/drums.ogg') },
  moods: { calm: { pad: 0.8 }, chased: { pad: 0.5, drums: 1 } },
});
score.start('calm');

/** Taken up on the next bar, so it is in time with what is there. */
export const noticed = (isNoticed: boolean) => score.play(isNoticed ? 'chased' : 'calm');
```

Every layer runs from the first moment and is only heard or not, so whatever a mood brings in is in time
with what is there. `play` takes a mood up on the next bar, or on the next `beat`, or `now`. Silence is a mood
too, `null`, under which the music goes on: it comes back where it would have been. The layers have to be as
long as each other.

## Songs

A song of four minutes is eighty megabytes once it is decoded, which a phone has not got to give. `Music`
plays it as it arrives:

```ts sample=snippets/sounds.ts#music
/** Long songs play as they arrive and hold a few seconds of themselves in memory. */
const music = new Music(context, { into: mix.bus('music').input });
void music.play('/music/title.ogg', { loopFromSec: 8.25, loopToSec: 96.5 });

/** The next comes in while the last goes. `update` is called once a frame. */
export const intoTheNight = () => music.play('/music/night.ogg', { fadeSec: 4 });
export const eachFrame = () => music.update();
```

`loopFromSec` and `loopToSec` say where it goes round, from a place late in the song to the place where the
tune begins, so that nobody hears the start twice. An element of a page begins a few hundredths of a second after
it is asked, so what has to be on one beat stays with `Score`.

## The room it is heard in

```ts sample=snippets/sounds.ts#echo
const hit = createRayHit();
/** How far something solid is that way, asked of the same world a player bumps into. */
const echo = new RoomEcho((x, y, z, dx, dy, dz, reach) =>
  world.raycast(x, y, z, dx, dy, dz, reach, hit) ? hit.fraction * reach : null,
);

/** Once a frame, from where the ears are. `amount` is how much of the reverb is to be heard. */
export function listen(x: number, y: number, z: number, dt: number): number {
  return echo.update(x, y, z, dt).amount;
}
```

`RoomEcho` sends a few lines of sight out from the head at a time and remembers what they met. A cellar rings
long and a yard hardly at all, without anybody saying which is which. `seconds` in its answer is how long the
room rings, and `open` how much of it is sky.

## Listening to all of it

```sh
npx driftengine listen walk fire --seconds 20 -o mix.wav
```

This opens your game, does what it is told, and measures what comes out: how loud it is to an ear, what clips, and
which sounds were played that nobody could hear under the rest. The game says what it can do with
[`forTools()`](../tools/looking-at-a-game.md#one-call-in-the-game). `-o` keeps what was heard.
