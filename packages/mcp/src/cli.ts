import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { isGameOfFiles } from './gameFiles.ts';
import { Project, findProject, followedRoot } from './project.ts';
import { serve, type ServerOptions, type Tool } from './protocol.ts';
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

/** Whether the game at `root` names a server of its own for an agent that was started in it, which would be the same tools twice. */
function bringsItsOwn(root: string): boolean {
  const file = path.join(root, '.mcp.json');
  if (!existsSync(file)) return false;
  try {
    const { mcpServers } = JSON.parse(readFileSync(file, 'utf8')) as {
      mcpServers?: Record<string, unknown>;
    };
    return mcpServers?.driftengine !== undefined;
  } catch {
    return false;
  }
}

/**
 * The server for an agent that has the tools before it has a game, as one with the engine's plugin does.
 *
 * Which game is meant is asked again at every call, so one that is made meanwhile is found: see `followedRoot`. In a game that
 * names this server itself there are no tools here, since there they are from that one, at that game's version.
 */
export function followingServer(start: string): ServerOptions {
  const own = bringsItsOwn(findProject(start).root);
  let of = '';
  let tools: readonly Tool[] = [];
  return {
    name: 'driftengine',
    version: version(),
    instructions: own
      ? 'This project starts its own driftengine server, which has the tools for the version it has installed. This one has none here.'
      : 'Tools for making a game with DriftEngine. The manual and the examples (search_docs, read_docs) can be read before there is a game. ' +
        'The rest answer for the game in this folder, or for the one last made or installed under it: lookup_api from the engine installed there, ' +
        'and look, play and measure by running it on the real GPU, which shows whether it works, as a type checker and a test do not.',
    get tools() {
      if (own) return [];
      const root = followedRoot(start);
      const project = new Project(root);
      /* Kept while it is the same game with the same engine, since reading the engine's declarations takes a moment. */
      const now = `${root} ${project.engineVersion()}`;
      if (now !== of) [of, tools] = [now, toolsFor(project)];
      return tools;
    },
  };
}

const USAGE = `driftengine-mcp: a local MCP server for a coding agent working on a DriftEngine game.

  driftengine-mcp [--project <directory>] [--follow]
  driftengine-mcp studio [--project <directory>] [--port <number>]

It speaks the Model Context Protocol on standard input and output, so it is named in an agent's
configuration rather than run by hand. Without --project it serves the game in CLAUDE_PROJECT_DIR, or
in the directory it is started in. "npm create @driftengine@latest . -- --mcp" writes the
configuration for Claude Code, Codex, Cursor and VS Code.

With --follow it also finds a game that is made later, in a folder under that one, for an agent that has
these tools before it has a game. In a game whose own .mcp.json names this server it then has no tools.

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
  const server = args.includes('--follow') ? followingServer(start) : serverFor(start);
  await serve(server, process.stdin, (line) => void write(line));
  /* A browser or a dev server still closing must not keep a server whose client has gone. */
  process.exit(0);
}
