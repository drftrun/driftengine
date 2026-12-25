# DriftEngine

Ask for a game and get one you can play. This plugin has Claude make 3D and 2D games with
[DriftEngine](https://driftengine.dev), an open source engine that draws with WebGPU and falls back to WebGL2. A game
runs in the browser, and the same project can be packaged for the desktop and for Android.

Open Claude in an empty folder and say what you want:

> Make me a little game where a snowplough clears a village square before the sun comes up.

## Install

```sh
claude plugin install driftengine --marketplace drftrun/driftengine
```

## What is in it

- **A skill that makes games**, [`make-a-game`](make-a-game/SKILL.md). It takes a request to a finished game: it settles the design,
  starts a project, builds it in an order that works, and plays it to see that a round can be won and lost.
- **A skill that knows the engine**, [`driftengine`](driftengine/SKILL.md): the shape of a program, the mistakes a compiler does not
  catch, and where each page of the manual and each example is.
- **Tools for the game**, a server on your own computer. Claude searches the manual with it and looks up a function in the engine
  your project has installed. It also photographs the game, plays it with keys and clicks, and measures what a frame costs.

The skills wait until a game is asked for, and leave a project that already has another engine alone.

## What it runs, fetches and sends

- **It fetches packages from npm**, at `registry.npmjs.org`. The tools are
  [`@driftengine/mcp`](https://www.npmjs.com/package/@driftengine/mcp), started with `npx` at the exact version this plugin names, and
  that package depends on no other. A new game is started with `@driftengine/create`, and its project installs the engine, Vite,
  TypeScript and Vitest.
- **It reads pages of the manual and examples** of the engine at `raw.githubusercontent.com`, from this repository, or at
  `driftengine.dev`, when there is no project yet that has the tools.
- **It runs your game** when Claude looks at it, plays it or measures it. That starts the project's own development server, reached
  from your computer only, and Chrome or Edge without a window. Keys and clicks go to that page and never to your keyboard or mouse.
  Both are closed again after each look.
- **It writes in the folder of your game**, where Claude writes the program. The tools themselves write nothing there. Their pictures go
  to a temporary folder that is deleted.
- **It sends nothing about you, your prompts or your game to us.** It has no account, no key and no statistics.

## What you need

- Node 22.12 or later.
- Chrome or Edge, and a graphics card, for the tools that look at the game. Without them Claude can still write a game and test its
  rules, and you are the first to see it.

The plugin has been used on Linux. It is made for Windows and macOS too and has not been tried there.

## Help

[Working with a coding agent](https://driftengine.dev/docs/start/with-an-agent) is the manual's page on it. Questions and faults go to
[the issues on GitHub](https://github.com/drftrun/driftengine/issues). The licence is Apache-2.0.
