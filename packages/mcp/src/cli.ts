import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { isGameOfFiles } from './gameFiles.ts';
import { findProject } from './project.ts';
import { serve, type ServerOptions } from './protocol.ts';
import { runForStudio } from './studio.ts';
import { toolsFor } from './tools.ts';

const version = (): string =>
  (
    JSON.parse(
      readFileSync(fileURLToPath(new URL('../package.json', import.meta.url)), 'utf8'),
    ) as {
      version: string;
    }
  ).version;

/** The server for the game at or above `start`: its name, what it says of itself, and its tools. */
export function serverFor(start: string): ServerOptions {
  const project = findProject(start);
  const engine = project.engineVersion();
  const installed =
    engine === null
      ? `No DriftEngine is installed in ${project.root}, so the tools that need it will say so.`
      : `DriftEngine ${engine}, in ${project.root}.`;
  const apart =
    engine === null || engine === version()
      ? ''
      : `This server is ${version()}, so its manual may describe what that engine does not have: ` +
        `npm install --save-dev @driftengine/mcp@${engine} puts them together. `;
  return {
    name: 'driftengine',
    version: version(),
    instructions:
      `${installed} ${apart}The manual (search_docs, read_docs) and the API (lookup_api) here are the installed version's; ` +
      'they are the reference for engine code, and a name lookup_api does not know does not exist. ' +
      'look, play and measure run the real game on the real GPU and return pictures and numbers: they show whether a change to what is drawn worked, which a type checker and a test do not.' +
      (isGameOfFiles(project)
        ? ' This game is files and has no program to write: its scenes, rules and scripts are described in AGENTS.md and in the manual under games. Call check_game after every change to them, and try_game to prove that it can still be won.'
        : ''),
    tools: toolsFor(project),
  };
}

const USAGE = `driftengine-mcp: a local MCP server for a coding agent working on a DriftEngine game.

  driftengine-mcp [--project <directory>]
  driftengine-mcp studio [--project <directory>] [--port <number>]

It speaks the Model Context Protocol on standard input and output, so it is named in an agent's
configuration rather than run by hand. Without --project it serves the game in CLAUDE_PROJECT_DIR, or
in the directory it is started in. "npm create @driftengine@latest . -- --mcp" writes the
configuration for Claude Code, Codex, Cursor and VS Code.

"studio" is for a person: it runs the game's own development server so that DriftEngine Studio, in a
browser tab, can show the game, look into it and change it while it runs. Nothing is written to the project.`;

export async function main(args: readonly string[]): Promise<void> {
  if (args.includes('--help') || args.includes('-h')) {
    console.log(USAGE);
    return;
  }
  const at = args.indexOf('--project');
  const start = (at === -1 ? process.env.CLAUDE_PROJECT_DIR : args[at + 1]) ?? process.cwd();

  if (args.includes('studio')) {
    let stop: () => Promise<void>;
    try {
      const asked = args.indexOf('--port');
      stop = await runForStudio(
        findProject(start),
        (line) => console.log(`  ${line}`),
        asked === -1 ? undefined : Number(args[asked + 1]),
      );
    } catch (error) {
      /* For a person, who is told what to install and not where in here it was found out. */
      console.error(`  ${error instanceof Error ? error.message : String(error)}`);
      process.exitCode = 1;
      return;
    }
    for (const signal of ['SIGINT', 'SIGTERM'] as const)
      process.once(signal, () => void stop().finally(() => process.exit(0)));
    return;
  }

  /*
   * **Standard output is the protocol and nothing else may be written to it.** The project's own Vite
   * config runs in this process, and one `console.log` in it would be a line the client cannot read. So
   * the stream is kept here and everything else that writes to it writes to standard error.
   */
  const write = process.stdout.write.bind(process.stdout);
  process.stdout.write = process.stderr.write.bind(process.stderr);
  await serve(serverFor(start), process.stdin, (line) => void write(line));
  /* A browser or a dev server still closing must not keep a server whose client has gone. */
  process.exit(0);
}
