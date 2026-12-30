---
title: Talk, voices and subtitles
description: Everything that is said in a game in one file, subtitles a player can read, voices that take turns, and a mouth that moves with a recording.
covers: ['Dialogue, voices and menus']
packages: ['@driftengine/core', '@driftengine/audio', '@driftengine/ui2d']
areas: ['dialogue']
---

# Talk, voices and subtitles

A line of talk is a text in several languages, a recording for some of them, a length, a speaker and
perhaps a face that moves. Kept in four places those drift apart: a line is recorded again, and its
subtitle stands for as long as the old one did. So they are kept in one file, which is written by
hand, and what a tool can find out about the recordings is written beside it.

## The file

```json
{
  "languages": ["en", "de"],
  "recordings": "voices/{language}/{line}.ogg",
  "speakers": {
    "keeper": { "name": { "en": "Keeper", "de": "Wärter" }, "color": "#ffd9a0" }
  },
  "lines": {
    "tide": {
      "who": "keeper",
      "text": {
        "en": "He said that he would be back before the tide.",
        "de": "Er wollte vor der Flut zurück sein."
      },
      "as": "looking at the clock"
    },
    "door": { "who": "keeper", "text": "Who is there?", "recording": false }
  },
  "talks": { "evening": ["tide", { "line": "door", "after": 1.5 }] }
}
```

The first language is what is said where another has no words yet, with the recording of the first,
since a voice and a text that do not agree are worse than either. `"recording": false` is a line
nobody has to record. `as` is for whoever speaks it, and no game reads it.

`new Dialogue(file)` checks it as it is read, and names what is wrong with it. `said('tide')` answers
the line as it is said now: the speaker's name and colour, the text, the address of its recording and
how long it lasts, which is the time it takes to read where there is no recording. `language` can be
set at any moment, `talk('evening')` lays a talk out with the time each line begins, and
`missing('de')` lists what still has to be translated. Choices and conditions are not in it. Who says
what, and when, is a rule of your game.

## Subtitles

`Subtitles` is in `@driftengine/ui2d/interface` and draws into the same batch as the rest of an
[interface](./interface.md):

```ts sample=snippets/dialogue.ts#subtitles
const subtitles = new Subtitles(atlas, { size: 1, box: 0.4 });

/** Each frame, on a screen of so many units. `insets` are the edges it keeps for itself. */
export function drawSubtitles(dt: number, width: number, height: number, insets: ScreenInsets) {
  subtitles.step(dt);
  subtitles.draw(batch, width, height, devicePixelRatio, insets);
}
```

`subtitles.say(dialogue.said('tide'))` puts a line there. It is split into pages of even length, never
after an article or inside a name. Its `look` can
be written to between two frames, so size, outline, box and the place of the speaker's name can be
settings of the player. A larger size has shorter lines and more pages. `insets` are the edges a
phone keeps for itself, and `lift` keeps clear of something of your own at the bottom.

## Voices

Three things happen at once in a game, and each has something to be said about it. `Voices` gives
every speaker one line at a time:

```ts sample=snippets/dialogue.ts#voices
const voices = new Voices<Said>(mix, {
  load: (recording) => fetchSound(recording),
  onBegin: ({ said, seconds }) => subtitles.say(said, seconds),
  onEnd: ({ said }) => subtitles.hush(said.who),
});

/** It may cut off a lesser line, and is not said at all once three seconds have gone by. */
export const someoneKnocks = () => voices.say(dialogue.said('door'), { rank: 2, waits: 3 });
/** Each frame: whose turn it is, and how loud the music is. */
export const speak = () => voices.step();
```

A line waits its turn, cuts off one of a lower `rank`, or is dropped once it has waited longer than
`waits` seconds. While somebody speaks the music steps back, or whichever buses `ducks` names. A line
without a recording takes as long as it takes to read, so a game can be played with all its words
before it has a voice. `mix` is the console of [audio](../content/audio.md), and `fetchSound` stands
for whatever loads and decodes your files.

## A mouth that moves

With [`@driftengine/cli`](../content/cli.md) installed:

```sh
npx driftengine lips src/dialogue.json --in public
```

This listens to every recording along its words and writes `dialogue.heard.json` beside the file: how
long each one is, and what a mouth does in it. Lips are shut on every M, B and P. Hand it over with
`new Dialogue(file, { heard })`, and `said('tide').mouth` is a track for `Speaking`, which
[people in a world](../simulation/people-in-a-world.md) puts on a face. `voice.at` says how far into
the recording it is.

It works for one recording too, with `--text` for what is said in it. Without the words lips are shut
by ear, which finds about a third of those that should be. Everything happens on your machine.

## Before you ship

```sh
npx driftengine dialogue src/dialogue.json --in public
```

It ends with 1 where a line has no words in a language or no recording, where a recording is silent,
cut off for being too loud or spoken faster than a listener follows, and where one fits another line
better than its own, which is what two swapped takes look like. It hears lips, hisses and vowels and
does not know what words mean, so one word in place of another that a mouth says the same way passes.
