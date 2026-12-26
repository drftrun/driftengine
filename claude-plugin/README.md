# DriftEngine

Ask for a game and get one you can play. This plugin has Claude make 3D and 2D games with
[DriftEngine](https://driftengine.dev), an open source engine that draws with WebGPU and falls back to WebGL2. A game
runs in the browser, and the same project can be packaged for the desktop and for Android.

## How to use it

1. **Say what you want.** Claude settles the design and tells you what it decided.

   > Make me a little game where a snowplough clears a village square before the sun comes up.

2. **Start a project**, once for each game, as [this page](https://driftengine.dev/docs/start/installation) says under "A new
   project". Claude sends you there and tells you which of its two kinds fits your game. It takes about a minute and makes a folder
   for the game.
3. **Tell Claude it is there**, or open Claude in that folder. It builds the game and plays it.

## What is in it

One skill, [make-a-game](make-a-game/SKILL.md), in plain words. It takes a request to a finished game: it settles the design, has you
start the project, builds in an order that works, and plays the game to see that a round can be won and lost.

It waits until a game is asked for, and leaves a project that already has another engine alone.

## What it does, and what it does not

- **The plugin is text.** It puts nothing on your computer, and nothing in it runs.
- **The project you start brings more**: two longer skills for Claude, written for the version of the engine it has, and tools that Claude asks you
  about before it uses them. [The manual](https://driftengine.dev/docs) says what is in a project. The plugin goes by those skills
  once the project is there.
- **In the project Claude writes your game**, and runs it to see whether it works, in a browser window of its own and as far as you allow it. It may
  read the engine's manual on its site and the examples on [GitHub](https://github.com/drftrun/driftengine).
- **Nothing about you, your prompts or your game is sent to us.** A page of the manual that is read on our site is logged as any
  visit is, which the [privacy page](https://driftengine.dev/privacy) describes.

## What you need

What the engine's page above asks for, and for Claude to see the game a graphics card and Chrome or Edge. Without them it can still write a game and test
its rules, and you are the first to see it.

It has been used on Linux. It is made for Windows and macOS too and has not been tried there.

## Help

Questions and faults go to [the issues](https://github.com/drftrun/driftengine/issues). The licence is Apache-2.0.
