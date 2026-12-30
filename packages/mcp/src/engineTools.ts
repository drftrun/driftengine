/**
 * The `driftengine` command as one tool: everything it can do, and everything it will, with nothing said here that it says itself.
 *
 * The command is the project's own, found in it as the engine's packages are, so what it can do is what is installed. One tool and not
 * thirty: a tool is in every conversation of every project that has this server, and what each task takes is read when it is wanted.
 */
import { existsSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import type { Project } from './project.ts';
import type { Tool, ToolResult } from './protocol.ts';

interface Command {
  runCommand(
    words: readonly string[],
    to: { out(line: string): void; err(line: string): void },
    tasks: undefined,
    root: string,
  ): Promise<number>;
}

const PICTURE = /\.(png|jpe?g)$/i;
const [MOST_PICTURES, MOST_BYTES] = [4, 3_000_000];

export function engineTool(project: Project): Tool {
  return {
    name: 'run_tool',
    title: 'Run one of the engine’s tools',
    description:
      'Run a task of the driftengine command in this project, and see what came of it, pictures and all. Among them: model (make a 3D model out of steps, or change one), view (what is in a model, and pictures of it), bake, light (bake a level’s light), shoot and compare (pictures of the game, before and after), watch (what people’s bodies do wrong), tryout (play it from many beginnings), ui-check, font, pack. Without a tool it lists them all; with "--help" in words it says what one takes. Prefer it to writing a tool of your own. It writes the files it is asked for, under the project.',
    inputSchema: {
      type: 'object',
      properties: {
        tool: {
          type: 'string',
          description: 'Which one, as the list names it. Left out, the list.',
        },
        words: {
          type: 'array',
          items: { type: 'string', description: 'One word of the command line.' },
          description:
            'What follows its name on a command line, a word each: ["hero.glb", "-o", "hero.png"].',
        },
      },
    },
    annotations: {
      readOnlyHint: false,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
    run: async ({ tool, words = [] }): Promise<ToolResult> => {
      const cli = await project.load<Command>('@driftengine/cli', 'runs the engine’s tools');
      const lines: string[] = [];
      const given = (Array.isArray(words) ? words : []).map(String);
      const isAsking = tool === undefined || given.includes('--help');
      const code = await cli.runCommand(
        tool === undefined ? ['--help'] : [String(tool), ...given, ...(isAsking ? [] : ['--json'])],
        { out: (line) => void lines.push(line), err: (line) => void lines.push(line) },
        undefined,
        project.root,
      );
      if (isAsking) return { content: [{ type: 'text', text: lines.join('\n') }] };
      const answer = JSON.parse(lines.at(-1) ?? '{}') as Readonly<Record<string, unknown>>;
      const { said, warnings, error, ...rest } = answer as {
        said?: readonly string[];
        warnings?: readonly string[];
        error?: { what: string; where?: string; fix?: string };
      };
      const text = [
        ...(said ?? []),
        ...(warnings ?? []).map((line) => `Warning: ${line}`),
        ...(error === undefined
          ? []
          : [
              `It did not: ${error.what}${error.where === undefined ? '' : ` (${error.where})`}. ${error.fix ?? ''}`,
            ]),
        ...((said ?? []).length > 0 ? [] : [JSON.stringify(rest).slice(0, 6000)]),
      ].join('\n');
      return {
        content: [{ type: 'text', text }, ...picturesIn(rest, project.root)],
        ...(code === 0 ? {} : { isError: true }),
      };
    },
  };
}

/** The pictures an answer names, wherever in it they are named. */
function picturesIn(
  answer: unknown,
  root: string,
): { readonly type: 'image'; readonly data: string; readonly mimeType: string }[] {
  const names: string[] = [];
  const look = (value: unknown): void => {
    if (typeof value === 'string' && PICTURE.test(value)) names.push(value);
    else if (value !== null && typeof value === 'object') Object.values(value).forEach(look);
  };
  look(answer);
  return [...new Set(names)]
    .map((name) => path.resolve(root, name))
    .filter((file) => existsSync(file) && statSync(file).size < MOST_BYTES)
    .slice(0, MOST_PICTURES)
    .map((file) => ({
      type: 'image',
      data: readFileSync(file).toString('base64'),
      mimeType: /\.png$/i.test(file) ? 'image/png' : 'image/jpeg',
    }));
}
