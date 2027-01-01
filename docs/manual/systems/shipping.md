---
title: From your machine to your players
description: A release as one command that checks, numbers, builds and sends or does none of it, parts of a game that are not out yet, and the credits.
packages: ['@driftengine/cli']
---

# From your machine to your players

The last hour before a release is when things go wrong: the tests were not run because it was only a word, the version says
4 in one place and 5 in another, the chapter that is not finished is in the build, and the tag points at the commit
before. A command does not get tired.

## A release

```sh
npx driftengine release patch
npx driftengine release minor --news "The harbour, and boats to steal"
```

In this order, it runs `typecheck`, `lint` and `test` as far as your `package.json` has them, writes the new number, builds the
game, commits under that number, tags the commit with what is new, and sends it. **Where a step fails, the number, the
commit and the tag are taken back**, and what you wrote meanwhile stays. The same command begins again.

What is to be run is kept in `driftengine.json` at the top of the project:

```json
{
  "release": {
    "checks": ["npm test", "npx driftengine saves saves/", "npx driftengine check-level public/hall.drft"],
    "builds": ["npm run build"],
    "sends": ["npx @driftengine/editor publish studio"],
    "push": true
  }
}
```

What was sent cannot be taken back. So sending comes last, and where the second of two commands that send fails, the version
stays and it says what is left to do.

## Parts that are not out yet

A part of the game that nobody may see until March should not be in the build at all, since whoever reads the code finds
it there. Say it once:

```json
{ "content": { "chapter3": false } }
```

```js
import { chapter3 } from 'driftengine:content';

if (chapter3) void import('./chapters/three.ts');
```

What a part has in `public/` is asked for by its address, so say which files are its own:

```json
{ "content": { "chapter3": { "in": false, "public": ["chapters/three"] } } }
```

While you develop everything is there. In a build, what stands behind a `false` is taken out, with its imports and every file
only those ask for. A name that the file does not have is refused as it is imported. This comes with [the engine's
plugin](../content/cli.md#in-your-build), or with `pack`.

For a chapter that is to be on your server already and shut until its day, [seal it](../content/keeping-files-sealed.md).

## On DriftEngine Studio

```sh
npx driftengine pack
npx @driftengine/editor publish studio
```

`pack` makes the folder that DriftEngine Studio takes out of a game with code of its own. `driftengine.json` says what it is
called and which module runs it:

```json
{ "name": "Lighthouse", "entry": "src/studio.ts", "cover": "docs/cover.webp" }
```

A file goes in because the code asks for it with `?url`, so there is no list to forget one from. [Publish and
share](../studio/publishing.md) is about the page your game gets there.

What the Studio takes, which `pack` checks before you send anything:

| Of a game    | At most                                                   |
| ------------ | --------------------------------------------------------- |
| One file     | 25 MB                                                     |
| All of it    | 60 MB in 400 files                                        |
| Its own code | 5,592,405 letters after minifying, in one file or in more |

**Keep fonts, pictures and data out of the code.** A library build of your own writes what you import with `?url` into the
code as text, and a font grows by a third on the way: five fonts were 233,000 letters of one game. `pack` leaves each a file
and hands your game its path. With a build of your own, put them under `assets/` and read them with
`assets.read(path)`. Fonts go in as `.woff2`, `.woff`, `.ttf` or `.otf`.

## Who made what

```sh
npx driftengine credits -o public/CREDITS.md
```

This writes down who made what is in the game and under which terms. It is read out of what was fetched, out of the notices that
models carry in their files, and out of the packages the game is built with. For a file you brought yourself, put a
line into a `sources.json` beside it:

```json
[{ "what": "Harbour bell", "by": "Somebody", "licence": "CC-BY 4.0", "files": ["bell.wav"] }]
```

## For the people at home

`npx driftengine lan` keeps the last build that passed its checks at an address in your own network. [Looking at a running
game](../tools/looking-at-a-game.md#on-a-phone-and-at-home) has more of it.

## Everywhere else

[Shipping to the web](../start/shipping-to-the-web.md) is about a server for it, and [Packaging](packaging.md) makes an installer for
Windows, macOS, Linux and phones out of the same build.
