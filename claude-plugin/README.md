# DriftEngine

Ask for a game and get one you can play. This plugin has Claude make 3D and 2D games with
[DriftEngine](https://driftengine.dev), an open source engine that draws with WebGPU and falls back to WebGL2. A game
runs in the browser, and the same project can be packaged for the desktop and for Android.

## How to use it

1. **Start a project**, once for each game, with the command under "Start a project" on
   [this page](https://driftengine.dev/docs/start/with-an-agent). It takes about a minute and makes a
   folder for the game. The page says what is in it.
2. **Open Claude in its folder** and say what you want:

> Make me a little game where a snowplough clears a village square before the sun comes up.

## What is in it

- **A skill that makes games**, [`make-a-game`](make-a-game/SKILL.md). It takes a request to a finished game: it settles the design,
  builds it in an order that works, and plays it to see that a round can be won and lost.
- **A skill that knows the engine**, [`driftengine`](driftengine/SKILL.md): the shape of a program, the mistakes a compiler does not
  catch, and where each page of the manual and each example is.

They wait until a game is asked for, and leave a project that already has another engine alone.

## What it runs, fetches and sends

The plugin is text. It installs nothing, starts no program, and has no server and no hook. If there is no project yet, Claude says where
to start one and waits for you. In a project, Claude does this, with the permissions you give it:

- **It reads pages of the manual and examples** of the engine at `raw.githubusercontent.com`, from this repository, or at
  `driftengine.dev`.
- **It runs your game** to see whether it works, with commands the project has: its own development server, reached from your
  computer only, and Chrome or Edge without a window. Keys and clicks go to that page and never to your keyboard or mouse.
- **It writes in the folder of your game**: the program, and pictures of it.
- **It sends nothing about you, your prompts or your game to us.** There is no account, no key and no statistics. A page of the manual
  that is read at `driftengine.dev` is logged there as any visit is, which the [privacy page](https://driftengine.dev/privacy) describes.

## What you need

- Node 22.12 or later, for the project.
- Chrome or Edge, and a graphics card, for Claude to look at the game. Without them it can still write a game and test its rules, and
  you are the first to see it.

The skills have been used on Linux. They are made for Windows and macOS too and have not been tried there.

## Help

[Working with a coding agent](https://driftengine.dev/docs/start/with-an-agent) is the manual's page on it. Questions and faults go to
[the issues on GitHub](https://github.com/drftrun/driftengine/issues). The licence is Apache-2.0.
