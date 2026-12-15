# `@driftengine/mcp`

A local [MCP](https://modelcontextprotocol.io) server for a coding agent working on a DriftEngine
game. It answers questions about the engine from the version the project has installed, and it runs
the game: photographs it, plays it and measures it on the machine's own GPU.

A project started with `npm create @driftengine@latest` already has it. For one you have:

```sh
npm create @driftengine@latest . -- --mcp
npm install --save-dev @driftengine/mcp
```

The first line tells Claude Code and VS Code (`.mcp.json`), Cursor (`.cursor/mcp.json`) and Codex
(`.codex/config.toml`) how to start the server, adding to whatever those files already hold. Restart
the agent afterwards; Claude Code asks once before it starts a server a project brings. Any other
client wants this command, run in the project's directory:

```sh
node node_modules/@driftengine/mcp/bin/driftengine-mcp.mjs
```

## The tools

| Tool            | What an agent gets from it                                                                          |
| --------------- | --------------------------------------------------------------------------------------------------- |
| `search_docs`   | The sections of the manual and the examples that answer a question, with the paragraph that does    |
| `read_docs`     | A page, a section or an example's source                                                            |
| `lookup_api`    | A name's declaration, its documentation, its import, and where the manual uses it                   |
| `release_notes` | What changed since a version, or every entry that mentions a word                                   |
| `inspect_model` | The clips, bones, materials and size of a `.drft`, `.glb` or `.gltf`                                |
| `check_script`  | The project's DriftScript compiled as its own build does it, with every error in place              |
| `look`          | The game photographed on WebGPU and WebGL2, with what is wrong in the console or the picture        |
| `play`          | The game after a list of steps: keys held, clicks, drags, values read, pictures taken               |
| `measure`       | What a frame costs the processor and the GPU, the memory held, and what was drawn against its limit |

The first six read. The last three run the project in Chrome or Edge, headless, each time from a dev
server started for that call, so what is looked at is what is on the disk. Keys and clicks are given
to that page and never to the machine's own keyboard or pointer.

## For a person: `driftengine-mcp studio`

```sh
npx @driftengine/mcp studio
```

Runs the project's own development server so that [DriftEngine Studio](https://studio.driftengine.dev), in a browser tab,
can show the game, hold its time, take its camera and turn what it is drawn with. Nothing is written to the project, and a
build never has it. `--port 5200` says where, and `--project <folder>` which.

## What it does not do

- It writes nothing in the project, and reads no file outside it for being asked to.
- It opens no port for anybody else and uses no network. The manual and the examples come in the
  package, at its version.
- It does not look where there is no hardware GPU: a software rasteriser's picture is not what a
  player sees, so `look`, `play` and `measure` say so instead.
- It has been run on Linux. On Windows and macOS it finds the browser the way `npm run look` does, and
  that has not been measured either.

## How it is made

It has no dependency beyond a peer on `@driftengine/core`. The protocol is `src/protocol.ts`, in both of its
eras: a client that opens with `initialize`, and one that sends its version with every request as the
specification of 2026-07-28 has it. Vite, the language's compiler and the engine's own browser
instruments are the project's, found from its `node_modules`.

`content/` holds the manual and the examples, copied from the engine's repository when the package is
built. `npm run cleanroom` in that repository starts a project from the packed tarballs and asks its
server a question of each kind.
