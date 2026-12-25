# DriftEngine

Ask for a game and get one you can play. This plugin has Claude make 3D and 2D games with
[DriftEngine](https://driftengine.dev), an open source engine that draws with WebGPU and falls back to WebGL2. A game
runs in the browser, and the same project can be packaged for the desktop and for Android.

Open Claude in an empty folder and say what you want:

> Make me a little game where a snowplough clears a village square before the sun comes up.

## What is in it

- **A skill that makes games**, [`make-a-game`](make-a-game/SKILL.md). It takes a request to a finished game: it settles the design,
  starts a project, builds it in an order that works, and plays it to see that a round can be won and lost.
- **A skill that knows the engine**, [`driftengine`](driftengine/SKILL.md): the shape of a program, the mistakes a compiler does not
  catch, and where each page of the manual and each example is.

They wait until a game is asked for, and leave a project that already has another engine alone.

## What it runs, fetches and sends

The plugin is text. It starts no program, has no server and no hook, and nothing happens until you ask for a game. Then Claude does this, with
the permissions you give it:

- **It fetches packages from npm**, at `registry.npmjs.org`. `@driftengine/create` starts the project, and the project installs the
  engine, Vite, TypeScript and Vitest.
- **It reads pages of the manual and examples** of the engine at `raw.githubusercontent.com`, from this repository, or at
  `driftengine.dev`.
- **It runs your game** to see whether it works, with commands the project has: its own development server, reached from your
  computer only, and Chrome or Edge without a window. Keys and clicks go to that page and never to your keyboard or mouse.
- **It writes in the folder of your game**: the program, and pictures of it.
- **It sends nothing about you, your prompts or your game to us.** There is no account, no key and no statistics.

A project it starts names a local server of the engine's tools in its `.mcp.json`, `@driftengine/mcp`. Claude Code asks you before it
starts that one.

## What you need

- Node 22.12 or later.
- Chrome or Edge, and a graphics card, for Claude to look at the game. Without them it can still write a game and test its rules, and
  you are the first to see it.

The skills have been used on Linux. They are made for Windows and macOS too and have not been tried there.

## From this repository

The engine's own marketplace has the same two skills together with those tools, for whoever wants them before there is a project:

```sh
claude plugin install driftengine --marketplace drftrun/driftengine
```

## Help

[Working with a coding agent](https://driftengine.dev/docs/start/with-an-agent) is the manual's page on it. Questions and faults go to
[the issues on GitHub](https://github.com/drftrun/driftengine/issues). The licence is Apache-2.0.
