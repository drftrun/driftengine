/**
 * The files that tell a coding agent to start `@driftengine/mcp`, the local server it asks about the
 * engine and runs the game with.
 *
 * **Three files for one server, because agents do not share one.** `.mcp.json` at the root is Claude
 * Code's, and VS Code reads it too; Cursor and Codex each have their own. All three start the server out
 * of the project's `node_modules`, so it is the engine's version that answers and nothing is fetched to
 * start it. What that gives up is a project nobody has run `npm install` in: the server is not there yet,
 * and the agent says it could not start it.
 *
 * An existing project may already name other servers in these files, so a file that is there is added to
 * and never replaced.
 */
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';

import type { PlannedFile } from './scaffold.ts';

const ARGS = ['node_modules/@driftengine/mcp/bin/driftengine-mcp.mjs'];
const SERVER = { command: 'node', args: ARGS };

/** Where the list of servers is JSON, under `mcpServers`. */
const JSON_FILES = ['.mcp.json', '.cursor/mcp.json'] as const;
const CODEX_FILE = '.codex/config.toml';

/* Photographing a game on two backends can take longer than the minute Codex waits unless told. */
const CODEX = `[mcp_servers.driftengine]
command = "node"
args = ${JSON.stringify(ARGS)}
tool_timeout_sec = 180
`;

/** The files as a new project has them. */
export function planMcp(): PlannedFile[] {
  const content = `${JSON.stringify({ mcpServers: { driftengine: SERVER } }, null, 2)}\n`;
  return [
    ...JSON_FILES.map((file) => ({ path: file, content })),
    { path: CODEX_FILE, content: CODEX },
  ];
}

/**
 * The files as the project in `dir` will have them: each as it is now, with the server added.
 *
 * Refuses, before anything is written, a file it cannot read, naming it and what to add by hand: one
 * with comments in it is legal to some agents and would lose them here.
 */
export function planMcpInto(dir: string): PlannedFile[] {
  return planMcp().map((file) => {
    const full = path.join(dir, file.path);
    if (!existsSync(full)) return file;
    const now = readFileSync(full, 'utf8');
    return {
      path: file.path,
      content: file.path === CODEX_FILE ? withToml(now) : withJson(now, file),
    };
  });
}

function withToml(now: string): string {
  if (/^\s*\[mcp_servers\.driftengine\]/m.test(now)) return now;
  return now.trim() === '' ? CODEX : `${now.trimEnd()}\n\n${CODEX}`;
}

function withJson(now: string, file: PlannedFile): string {
  let config: unknown;
  try {
    config = now.trim() === '' ? {} : JSON.parse(now);
  } catch {
    config = null;
  }
  const servers = isObject(config) ? (config.mcpServers ?? {}) : null;
  if (!isObject(config) || !isObject(servers)) {
    throw new Error(
      `${file.path} is there and is not plain JSON this can add to, so nothing was written. ` +
        `Add the server to it yourself:\n${file.content}`,
    );
  }
  const indent = /^([ \t]+)"/m.exec(now)?.[1] ?? '  ';
  const added = { ...config, mcpServers: { ...servers, driftengine: SERVER } };
  return `${JSON.stringify(added, null, indent)}\n`;
}

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);
