---
title: Keeping files sealed
description: Models, pictures, sounds and texts that open only with a key: what it is good for, a key of your own, sealing in a build, and opening.
covers: ['Sealed files']
packages: ['@driftengine/drft', '@driftengine/cli']
---

# Keeping files sealed

A chapter that is not out yet is in your build long before anybody may see it. Whoever opens the
browser's tools can take a file off your server, and a tool that rips models knows what a model looks
like. A sealed file is shut to all of them: without its key it is noise.

**What it cannot do is keep a player from what they are playing.** Whatever opens the files is on their
machine, and so is the key while they play. So seal what is not out yet, or what outsiders should not have
for nothing, and do not count on it against somebody determined who owns the game.

## A key and a sealed file

```sh
npx driftengine key chapter-2
npx driftengine seal assets/chapter2 --key chapter-2 --owner "Lighthouse Games" -o public/chapter2
```

The first line makes a key and puts it into `.driftengine-keys.json`, which it also writes into your
`.gitignore`. **Keep a copy of that file somewhere else.** Nothing opens what was sealed with a key that is
lost, and that includes us.

The second seals every file in a folder. The originals stay where they are. A sealed `.drft` still
streams onto the screen piece by piece, and any other file, a picture, a song, a table of texts, is sealed
the same way. `--owner` and `--licence` stay readable in every one of them, for the day a copy turns up
somewhere. Every file has a key of its own inside, so two that are alike do not look alike.

`npx driftengine seal public/chapter2 --open -o assets/chapter2` is the way back, with the keys you have.
`view` and the other tasks open sealed models by themselves where the key is there.

## In a build

Files that Vite puts into the game can be sealed as it does:

```ts sample=snippets/vite-plugin.ts#seal
/** What lies in `chapter2/` ships sealed. A function that answers null leaves a file as it is. */
export const sealing = {
  plugins: [
    driftEngine({ seal: (file) => (file.startsWith('src/chapter2/') ? 'chapter-2' : null) }),
  ],
};
```

While you develop everything is open, and only a build is sealed.

## Where the game gets its key from

`keys` is a function that is given a key's name and answers the key, or null for a player who may not have
it. A server is the usual place, since it knows who bought what:

```ts sample=snippets/sealing.ts#keys
/** A server gives a key to whoever may have it, by the cookies of whoever asks: it answers 403 to everybody else. */
const keys = keysFromServer('/api/keys/');
```

The server answers with the text of the key, or with 401, 403 or 404. For a day on which everybody may
have it:

```ts sample=snippets/sealing.ts#date
/** Or to nobody before a day, by a clock that is not the player's own. */
const theTime = async () => new Date((await (await fetch('/api/now')).json()) as string);
export const onTheDay = keysFromDate(new Date('2027-03-01T18:00:00Z'), theTime, keys);
```

The clock has to be the server's. A player's own can be set to next March in ten seconds. `keysInBuild`
takes keys that are in the game itself, which keeps out a tool that rips models and nobody who reads code.

## Opening them

```ts sample=snippets/sealing.ts#model
/** A sealed level streams onto the screen as an open one does. */
export async function openChapter(renderer: RendererApi): Promise<DrftLoader | null> {
  const level = new DrftLoader(renderer, { keys });
  await level.load('/chapter2/hall.drft', { fit: 'none' });
  const { phase, message } = level.progress;
  if (phase !== 'failed') return level;
  say(message);
  return null;
}
```

```ts sample=snippets/sealing.ts#file
/** Anything else that was sealed, such as a picture, a song or a table of texts. */
export async function readSealed(url: string): Promise<Uint8Array | null> {
  const bytes = new Uint8Array(await (await fetch(url)).arrayBuffer());
  try {
    return await openFile(bytes, keys);
  } catch (error) {
    if (!(error instanceof SealedError)) throw error;
    say(error.state === 'no key' ? 'This chapter opens in March' : error.message);
    return null;
  }
}
```

`openFile` hands back a file that was never sealed as it is, so it can stand in front of everything a game
loads. `SealedError` says in `state` why a file stayed shut: `no key`, `wrong key`, `changed` for bytes that
are not the ones that were sealed, and `no crypto` for a page that is on neither https nor localhost, where a
browser has no cipher.

The cipher is AES-256-GCM of the browser itself, and none was written for this. [The file's
own page](drft.md) says how a sealed file is laid out.
