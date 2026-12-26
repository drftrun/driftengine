---
title: Working with a coding agent
description: Skills that have Claude, Codex or Cursor make a game when you ask for one, the project they start, and how every change is checked by looking at the game.
packages: ['@driftengine/create', '@driftengine/core', '@driftengine/mcp']
plain: ['CHROME_PATH']
covers: ['Coding agents']
---

# Working with a coding agent

DriftEngine is built to be written by a coding agent as well as by a person. Each package has one
typed entry point, and its exports carry their documentation with them as comments. A game's rules run in Node with no GPU, so a test
of a rule is a test of the game. And a project can look at its own game on both backends and say
in words what it saw. This page sets a project up so that an agent, such as Claude Code, Codex or
Cursor, works with all three.

## Ask for a game

Two skills come with the engine. `make-a-game` takes a request to a finished game: it settles the design, starts the
project, builds it in an order that works and plays it before saying so. `driftengine` knows the engine. With both installed there is no
command to remember. Open your agent in an empty folder and say what you want:

> Make me a little game where a snowplough clears a village square before the sun comes up.

**In Claude Code**, one line installs both skills and the engine's tools:

```sh
claude plugin install driftengine --marketplace drftrun/driftengine
```

Inside a session it is `/plugin install driftengine --marketplace drftrun/driftengine`. A Claude Code too old to know
`--marketplace` there takes it in two: `/plugin marketplace add drftrun/driftengine`, then
`/plugin install driftengine@driftengine`.

**From Claude's directory**,
[add DriftEngine](https://claude.ai/customize/plugins/id/d791d541-34a7-4d58-9a00-33dee4abba64%40anthropic-plugin-directory?via=directory)
in Claude Code, Cowork or the Claude apps. That one is a single short skill: it settles the design, has you start the project as
[Installation](installation.md) says, and then goes by the two skills the project has in it.

**In Codex, Cursor, Gemini CLI and others**, a command that knows where each of them looks:

```sh
npx skills add drftrun/driftengine -g
```

`-g` makes them there in every folder; without it they are in this one. It is a tool of its authors and not of ours, and
asks which agents you use.

**In Claude on the web or the desktop**, download
[make-a-game.zip](https://driftengine.dev/skills/make-a-game.zip) and
[driftengine.zip](https://driftengine.dev/skills/driftengine.zip) and add each
[as a skill of your own](https://support.claude.com/en/articles/12512180-using-skills-in-claude). Code execution has to
be on. Claude works in a machine of its own there, with no graphics card, so it cannot look at the game: it builds it
and tests its rules, and you are the first to see it.

They do nothing until a game is asked for, and they leave a project that has another engine alone. A new version comes with each
release: `claude plugin update driftengine@driftengine`, or `npx skills update`.

## Start a project

By hand, or when the agent has no skill yet:

```sh
npm create @driftengine@latest my-game
cd my-game
npm install
npm run dev
```

That starts from a lit cube turning at a rate a DriftScript rule decides. For a complete 3D game
to build on, with physics, a character, sound, shadows and a HUD, name the other template:

```sh
npm create @driftengine@latest my-game -- --template first-game
```

The command asks nothing and installs nothing, so an agent can run it unattended. It writes a Vite
and TypeScript project, its program under `src/`, and five things for an agent:

```text
my-game/
  AGENTS.md                        how this project works, and when a change is done
  .agents/skills/                  both skills, where Codex, Cursor and others look
  .claude/skills/                  the same two, where Claude Code looks
  scripts/look.mjs                 npm run look: the game photographed on both backends
  scripts/play.mjs                 npm run play: a round of it, played by a script
  .mcp.json  .cursor/  .codex/     how each agent starts the engine's tools, described below
```

`AGENTS.md` is the file most coding agents read on their own when they open a project, Claude Code
among them unless the project gives it an instructions file of its own. It lists the commands, the rules the compiler
cannot check, and what done means here. The `driftengine` skill is longer and is read when the work needs it:
the shape of a program, the traps that look like problems in the engine, and where every page of this
manual and every example is, at the version the project installed.

## Check every change

```sh
npm run check
```

`check` runs `typecheck`, then `test`, which runs the project's tests in Node, then `look`. `look`
starts the game, opens it once with `?backend=webgpu` and once with `?backend=webgl2` in Chrome, or
in Edge where Chrome is not installed, on the machine's own GPU, and writes what it saw:

```text
.driftengine/look/webgpu.png    what a player sees on WebGPU
.driftengine/look/webgl2.png    and on WebGL2
.driftengine/look/look.json     the report, with every console line
```

It fails on a console error or warning, on a canvas of one flat colour, and when the backend it
asked for is not the one that drew. It exits with 2 when it cannot look at all: when it finds no
browser, which `CHROME_PATH` answers, or no hardware GPU, which it refuses rather than trust a
software rasteriser's picture. `npm run look -- --headed` opens a real browser window, which reaches
the GPU on a machine where a headless browser does not.

It also lists surfaces that lie in the same plane, facing the same way, which flicker as the camera
moves and which no still picture shows: both meshes by name, where they meet and how much they
overlap. These do not fail the look, because it cannot tell what a wall hides; pass
`surfaces: 'fail'` to `look` in `scripts/look.mjs` to make them, and `allow` to name the pairs you
mean. [Meshes](../rendering/meshes.md#two-surfaces-in-one-plane) says how to settle one.

A report can say a frame is not empty. Only looking says it is the right frame, so the project's
`AGENTS.md` tells the agent to open both pictures before it says a change works. Most agents can
read an image.

`look` runs on Windows, macOS and Linux. It has been measured on Linux; on Windows and macOS it uses
each system's own graphics path through ANGLE, Direct3D 11 and Metal, and reports the GPU it found
on its second line, which is the line to read the first time.

## Have it play

`look` sees the first screen. Whether a round can be won is another question, and `npm run play` answers it:
`scripts/play.mjs` plays the game with real keys on WebGPU and on WebGL2, and with thumbs on a phone's glass, takes
pictures on the way and says what was as it should be.

The script is the game's own, so the agent writes it with the game. The one in `first-game` walks to three orbs, stops
the clock and walks by thumb. What plays is the engine's, `@driftengine/core/scripts/play.mjs`:

```js
await play({ url, phone: true }, async (game) => {
  await game.shoot('1-start');
  await game.keys('KeyW', 'KeyD'); // hold exactly these
  game.check('an orb was reached', await game.until('globalThis.game.round.gathered > 0', 10));
  await game.keys();
});
```

A script that holds keys for a time somebody guessed wins nothing but the simplest game. So while a game is developed it
puts what a player goes by on `globalThis`, and the script steers by that, as a player steers by the picture. The keys
and the fingers are the page's own: your keyboard and pointer are not touched.

## Give the agent tools

`@driftengine/mcp` is a server that runs on your machine and speaks the Model Context Protocol, which
Claude Code, Codex, Cursor and VS Code all use to give an agent tools. A new project has it installed
and configured: start the agent in the project's directory, and allow the `driftengine` server if it
asks. The agent can then:

- **Look things up.** `search_docs` and `read_docs` find and read the manual and the examples.
  `lookup_api` gives a name's declaration and documentation from the packages the project has
  installed, and says when a name does not exist. `release_notes` says what changed since a version,
  for an upgrade.
- **Look inside files.** `inspect_model` lists the clips, bones and materials of a model by the names
  code asks for. `check_script` compiles the project's DriftScript and returns each error with its
  place.
- **Run the game.** `look` returns the pictures `npm run look` writes. `play` holds keys, clicks, reads
  values and takes pictures along the way, so a level behind a menu can be looked at too. `measure`
  says what a frame costs the processor and the GPU.

All of it is answered from the project's own `node_modules`, at the version it runs, with no network.
The three that run the game start a server and a headless browser for each question and close both
afterwards. They press keys in that page and never on your keyboard, so you can go on working.

Ask in your own words. "Walk the player to the stairs and check that the shadow follows", "how much
does the fog cost on WebGL2" and "why does this script not compile" each have a tool.

## Set up a project you already have

From the project's directory:

```sh
npm create @driftengine@latest . -- --skill --mcp
npm install --save-dev @driftengine/mcp
```

`--skill` writes both skills into both folders, replacing older copies of them. `--mcp` adds the server to
`.mcp.json`, `.cursor/mcp.json` and `.codex/config.toml`, keeping what those files hold. Neither
touches anything else. Keep `@driftengine/mcp` at the version of the other engine packages, and run the
first command again after an upgrade, so the skills describe the version installed.

Another client can start the same server with `node
node_modules/@driftengine/mcp/bin/driftengine-mcp.mjs`, run in the project's directory.

The skills an agent has in every folder, [installed as above](#ask-for-a-game), follow the engine's newest release, and the
two in a project are of the version it was started on.

## What the agent can read

- **The installed types.** `node_modules/@driftengine/core/dist/index.d.ts` names every export of
  the version the project runs and the module each comes from, whose own declarations document it,
  and so does each other package's. DriftScript's own reference is
  `node_modules/driftscript/docs/LANGUAGE.md`.
- **This manual, at that version.** Each page is Markdown in the engine's repository, at the tag of
  every release, and the skill lists every page's address.
- **The examples**, one capability each, at the same tag. [Hello world](hello-world.md) and
  [Your first game](first-game.md) are the two templates, explained.
- **The whole manual as one file**, for an agent that searches rather than browses:
  `https://driftengine.dev/llms-full.txt`, with an index of every page at
  `https://driftengine.dev/llms.txt`.

## What still needs a person

`npm run look` sees the first seconds after the game starts and `npm run play` a round of it, and neither can say how
the controls feel or whether the game is any good. Nor can
`measure` say how fast the game runs on a phone, which only a phone can:
[Shipping to the web](shipping-to-the-web.md) covers testing on one.
