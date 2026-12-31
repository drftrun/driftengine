import { Api, heldAs, shown, type Declaration } from './api.ts';
import { Docs } from './docs.ts';
import { Game, photograph } from './game.ts';
import { engineTool } from './engineTools.ts';
import { gameFileTools } from './gameFiles.ts';
import { MEASURE, MEASURE_FLAGS, measure } from './measure.ts';
import { describeModel } from './models.ts';
import { releaseNotes } from './notes.ts';
import { MOST_SHOTS, play, type Step } from './play.ts';
import type { Project } from './project.ts';
import type { Schema, Tool, ToolResult } from './protocol.ts';
import { checkScripts } from './scripts.ts';

/**
 * What an agent can ask, as tools: four that read, four that run the game, and two more where the game is files.
 *
 * Each description says what comes back and which other tool to ask instead, because that is all a model
 * has to choose by. None writes to the project.
 */
const text = (said: string, isError = false): ToolResult => ({
  content: [{ type: 'text', text: said }],
  ...(isError ? { isError } : {}),
});

const READS = {
  readOnlyHint: true,
  destructiveHint: false,
  idempotentHint: true,
  openWorldHint: false,
};
/* It runs the project's own code in a browser, which may do what that code does. */
const RUNS = {
  readOnlyHint: false,
  destructiveHint: false,
  idempotentHint: true,
  openWorldHint: false,
};

const URL_FIELD: Schema = {
  type: 'string',
  description:
    'Where the game is already running, for example http://localhost:5173/. Left out, the project is served for this call by its own Vite. Add the query the game reads to skip a title screen.',
};
const BACKEND: Schema = {
  type: 'string',
  enum: ['webgpu', 'webgl2'],
  description: 'webgpu unless given; players without it get webgl2.',
};

export function toolsFor(project: Project): Tool[] {
  let docs: Docs | undefined;
  let api: Api | undefined;
  const manual = (): Docs => (docs ??= new Docs());
  const exports = (): Api => (api ??= new Api(project.enginePackages()));
  const game = new Game(project);
  const files = gameFileTools(project);

  const tools: Tool[] = [
    engineTool(project),
    {
      name: 'search_docs',
      title: 'Search the DriftEngine manual',
      description:
        "Search the engine's manual and its example programs, at the installed version. Returns the sections that answer best, each with its page, heading and a few lines. Read one whole with read_docs. For the signature of a name you already know, use lookup_api.",
      inputSchema: {
        type: 'object',
        required: ['query'],
        properties: {
          query: {
            type: 'string',
            description:
              'What to find, in words or by API name: "shadow of a moving lamp", "setMaterial cutout".',
          },
          limit: {
            type: 'integer',
            minimum: 1,
            maximum: 20,
            description: 'How many sections. 6 unless given.',
          },
        },
      },
      annotations: READS,
      run: async ({ query, limit }) => {
        const found = manual().search(String(query), Number(limit ?? 6));
        if (found.length === 0)
          return text(`nothing in the manual or the examples says "${String(query)}"`);
        return text(
          found
            .map(({ section, excerpt }) => `## ${section.page} › ${section.heading}\n${excerpt}`)
            .join('\n\n'),
        );
      },
    },
    {
      name: 'read_docs',
      title: 'Read a page of the manual or an example',
      description:
        'Read a manual page, one section of it, or an example program, by the name search_docs gives: "rendering/shadows", "examples/first-game/main.ts". Returns Markdown or source. A long page with no section named comes back as its list of sections. With no page, lists every page and example.',
      inputSchema: {
        type: 'object',
        properties: {
          page: { type: 'string', description: 'The page, or "examples/<name>" for an example.' },
          section: { type: 'string', description: 'A heading on that page, or part of one.' },
        },
      },
      annotations: READS,
      run: async ({ page, section }) => {
        if (page === undefined) return text(manual().pages().join('\n'));
        const sections = manual().page(String(page));
        if (sections === null) {
          const near = manual()
            .search(String(page).replaceAll(/[/_-]/g, ' '), 5)
            .map((found) => found.section.page);
          return text(
            `there is no page ${String(page)}. Near it: ${[...new Set(near)].join(', ')}`,
            true,
          );
        }
        const wanted = section === undefined ? undefined : String(section).toLowerCase();
        const chosen =
          wanted === undefined
            ? sections
            : sections.filter(({ heading }) => heading.toLowerCase().includes(wanted));
        const list = sections.map(
          ({ heading, text: said }) => `- ${heading} (${said.length} characters)`,
        );
        if (chosen.length === 0) {
          return text(
            `${sections[0]?.page ?? ''} has no section like that. It has:\n${list.join('\n')}`,
            true,
          );
        }
        const whole = chosen
          .map(({ heading, text: said }) => `## ${heading}\n\n${said}`)
          .join('\n\n');
        if (whole.length > LONG_PAGE && sections.length > 1 && wanted === undefined) {
          const [first] = sections;
          return text(
            `# ${first?.title ?? ''}\n\n${first?.text ?? ''}\n\nThe page is long. Read it by section:\n${list.join('\n')}`,
          );
        }
        return text(whole);
      },
    },
    {
      name: 'lookup_api',
      title: 'Look up an engine API',
      description:
        'Look up an exported name in the engine packages installed in this project: its declaration, its documentation and the package to import it from. Takes a class, function, interface, type or constant ("MeshBuilder"), one member ("RendererApi.drawMesh") or a method on its own ("drawMesh"). A name it does not know comes back with the nearest there are: an engine name that is not here does not exist in this version.',
      inputSchema: {
        type: 'object',
        required: ['name'],
        properties: { name: { type: 'string', description: 'The name, as code spells it.' } },
      },
      annotations: READS,
      run: async ({ name }) => {
        const asked = String(name).trim();
        const found = lookUp(exports(), asked, project);
        if (found.isError === true) return found;
        const word = asked.slice(asked.lastIndexOf('.') + 1);
        const said = manual()
          .naming(word, 5)
          .map(({ page, heading }) => `- ${page}${heading === page ? '' : ` › ${heading}`}`);
        if (said.length === 0) return found;
        const where = {
          type: 'text',
          text: `In the manual and the examples:\n${said.join('\n')}`,
        } as const;
        return { content: [...found.content, where] };
      },
    },
    {
      name: 'release_notes',
      title: 'Read what changed in the engine',
      description:
        'What changed in DriftEngine, up to the installed version. With since, every release after that version, one sentence an entry: what to read before an upgrade. With search, the entries that mention a word, in full, from every release.',
      inputSchema: {
        type: 'object',
        properties: {
          since: {
            type: 'string',
            description: 'A version, such as 4.12.0. The last release alone unless given.',
          },
          search: { type: 'string', description: 'A word or an API name to look for.' },
        },
      },
      annotations: READS,
      run: async ({ since, search }) =>
        text(
          releaseNotes(
            project,
            since === undefined ? undefined : String(since),
            search === undefined ? undefined : String(search),
          ),
        ),
    },
    {
      name: 'inspect_model',
      title: 'See what is in a model',
      description:
        'List what a .drft, .glb or .gltf in the project holds, by the names code asks for: animation clips and their lengths, bones, materials, nodes, pictures, size and triangle count.',
      inputSchema: {
        type: 'object',
        required: ['file'],
        properties: {
          file: {
            type: 'string',
            description: 'The path from the project, such as public/hero.drft.',
          },
        },
      },
      annotations: READS,
      run: async ({ file }) => text(await describeModel(project, String(file))),
    },
    {
      name: 'check_script',
      title: 'Compile DriftScript',
      description:
        "Compile the project's DriftScript files as its own build does, and return every error with its place. One file, or all of them. A type checker does not read .drs files, so this is where a mistake in one shows before the game runs.",
      inputSchema: {
        type: 'object',
        properties: {
          file: {
            type: 'string',
            description: 'A .drs file, from the project. All of them unless given.',
          },
        },
      },
      annotations: READS,
      run: async ({ file }) => {
        const said = await checkScripts(project, file === undefined ? undefined : String(file));
        return text(said, said.includes('FAILED'));
      },
    },
    {
      name: 'look',
      title: 'Look at the game',
      description:
        "Run the game and photograph it on WebGPU and WebGL2, on this machine's GPU. Returns the pictures and a report: console errors and warnings, an empty canvas, whether it moves, which backend really drew, and surfaces that lie in one plane and will flicker. Shows the first seconds after the game starts; to reach further in, use play.",
      inputSchema: {
        type: 'object',
        properties: {
          url: URL_FIELD,
          backends: {
            type: 'array',
            maxItems: 2,
            items: { type: 'string', enum: ['webgpu', 'webgl2'] },
            description: 'Both unless given. A fault may be in one only.',
          },
          allow: {
            type: 'array',
            items: { type: 'array', items: { type: 'string' }, maxItems: 2 },
            description:
              'Pairs of mesh labels meant to share a plane, which are then not reported.',
          },
        },
      },
      annotations: RUNS,
      run: async ({ url, backends, allow }, { progress }) => {
        progress(0, 1, 'starting the game and a browser');
        const { said, ok, pictures } = await photograph(project, {
          url: url as string | undefined,
          backends: (backends as string[] | undefined) ?? ['webgpu', 'webgl2'],
          surfaces: 'warn',
          allow: (allow as unknown[] | undefined) ?? [],
        });
        return {
          content: [{ type: 'text', text: said }, ...pictures],
          ...(ok ? {} : { isError: true }),
        };
      },
    },
    {
      name: 'play',
      title: 'Play the game',
      description: `Run the game and do steps in it: hold keys or a gamepad, click, drag, pinch, tilt, wait, read a value, take a picture. Returns what each came to, the pictures and the console. It all goes to the page alone. At most ${MOST_SHOTS} pictures; with none asked for, one at the end.`,
      inputSchema: {
        type: 'object',
        required: ['steps'],
        properties: {
          steps: {
            type: 'array',
            maxItems: 60,
            description: 'In order. Each does one of these.',
            items: {
              type: 'object',
              properties: {
                keys: {
                  type: 'array',
                  items: { type: 'string' },
                  description: 'Held together, by KeyboardEvent.code: KeyW, Space.',
                },
                ms: {
                  type: 'number',
                  minimum: 0,
                  maximum: 30000,
                  description: 'How long it lasts.',
                },
                click: {
                  type: 'array',
                  items: { type: 'number' },
                  maxItems: 2,
                  description: '[x, y] from the top left.',
                },
                drag: {
                  type: 'array',
                  items: { type: 'number' },
                  maxItems: 4,
                  description: '[x, y, x, y], from and to.',
                },
                fingers: {
                  type: 'array',
                  items: { type: 'array', items: { type: 'number' } },
                  description: 'Each [x, y, x, y]: two pinch.',
                },
                pad: {
                  type: 'object',
                  description: 'A gamepad, for ms.',
                  properties: {
                    left: {
                      type: 'array',
                      items: { type: 'number' },
                      maxItems: 2,
                      description: 'Left stick, -1 to 1; up is -1.',
                    },
                    right: {
                      type: 'array',
                      items: { type: 'number' },
                      maxItems: 2,
                      description: 'Right stick.',
                    },
                    buttons: {
                      type: 'object',
                      additionalProperties: { type: 'number' },
                      description: '0 to 1 each: south, east, l1, r2, start, up …',
                    },
                  },
                },
                wheel: {
                  type: 'array',
                  items: { type: 'number' },
                  maxItems: 3,
                  description: '[x, y, down].',
                },
                tilt: {
                  type: 'array',
                  items: { type: 'number' },
                  maxItems: 3,
                  description: '[alpha, beta, gamma], degrees.',
                },
                wait: {
                  type: 'number',
                  minimum: 0,
                  maximum: 30000,
                  description: 'Milliseconds to let pass.',
                },
                eval: {
                  type: 'string',
                  description:
                    "An expression evaluated in the page; its value comes back. The game's own globals are there, its modules are not.",
                },
                shot: { type: 'string', description: 'Take a picture, under this name.' },
              },
            },
          },
          url: URL_FIELD,
          backend: BACKEND,
          width: {
            type: 'integer',
            minimum: 200,
            maximum: 3840,
            description: '1280 x 720 unless given.',
          },
          height: {
            type: 'integer',
            minimum: 200,
            maximum: 2160,
            description: 'With it.',
          },
          bare: {
            type: 'boolean',
            description: 'Nothing is looked at: isBare().',
          },
        },
      },
      annotations: RUNS,
      run: async ({ steps, url, backend, width, height, bare }, { signal, progress }) => {
        const list = steps as Step[];
        progress(0, list.length, 'starting the game and a browser');
        const presses = await game.presses();
        const options = {
          url: url as string | undefined,
          backend: String(backend ?? 'webgpu'),
          width: Number(width ?? 1280),
          height: Number(height ?? 720),
          beforeLoad: [
            bare === true ? 'globalThis.__driftengineBare = true;' : '',
            /* A pad is there only for whoever presses one: a game shows other signs as soon as it sees it. */
            list.some(({ pad }) => pad !== undefined) ? presses.padScript() : '',
          ].join('\n'),
          signal,
        };
        return await game.open(options, async (page) => {
          const { said, pictures } = await play(
            game,
            page,
            list,
            signal,
            (done, what) => progress(done, list.length, what),
            presses,
            bare === true,
          );
          const loud = page.logs.filter((line) => !line.startsWith('debug:')).slice(-40);
          const console = loud.length === 0 ? 'console: empty' : `console:\n${loud.join('\n')}`;
          return {
            content: [{ type: 'text', text: `${said.join('\n')}\n\n${console}` }, ...pictures],
          };
        });
      },
    },
    {
      name: 'measure',
      title: 'Measure what a frame costs',
      description:
        'Run the game as fast as it goes and measure its frames: time between them, time the processor spends making one, time the GPU spends drawing one, memory, and what was drawn against each budget, with anything left out. Measures the game as it starts. Run it before and after a change, on an otherwise idle machine.',
      inputSchema: {
        type: 'object',
        properties: {
          seconds: {
            type: 'number',
            minimum: 1,
            maximum: 30,
            description: 'How long to count for. 4 unless given.',
          },
          url: URL_FIELD,
          backend: BACKEND,
          width: {
            type: 'integer',
            minimum: 200,
            maximum: 3840,
            description: '1920 unless given.',
          },
          height: {
            type: 'integer',
            minimum: 200,
            maximum: 2160,
            description: '1080 unless given.',
          },
        },
      },
      annotations: RUNS,
      run: async ({ seconds, url, backend, width, height }, { signal, progress }) => {
        progress(0, 1, 'starting the game and a browser');
        const options = {
          url: url as string | undefined,
          backend: String(backend ?? 'webgpu'),
          width: Number(width ?? 1920),
          height: Number(height ?? 1080),
          flags: MEASURE_FLAGS,
          beforeLoad: MEASURE,
          signal,
        };
        return await game.open(options, async (page, gpu) => {
          const said = await measure(page, Number(seconds ?? 4));
          return text([`${options.backend} on ${gpu}`, ...said].join('\n'));
        });
      },
    },
    ...files,
  ];
  /* A game made of files has no bundler compiling its scripts, and `check_game` compiles them all. */
  return files.length === 0 ? tools : tools.filter(({ name }) => name !== 'check_script');
}

/** Over this many characters a page is offered by section: an agent asked for an answer, not a book. */
const LONG_PAGE = 24_000;

function lookUp(api: Api, name: string, project: Project): ToolResult {
  if (api.declarations.length === 0) {
    const why =
      api.unbuilt.length > 0
        ? `the engine packages in ${project.root} are a checkout that has not been built: run npm run build in it`
        : `no @driftengine package is installed in ${project.root}`;
    return text(why, true);
  }
  const [owner, member] = name.includes('.') ? (name.split('.') as [string, string]) : [null, null];
  if (member !== null) {
    /* `RendererApi` is written in terms of the class that came first, so a member not in what was named
       is looked for in everything. */
    const found = [...api.members(member, owner), ...api.members(member, null)];
    if (found.length > 0) return text(sayMember(found));
  }
  const declared = api.named(name);
  const [best] = declared;
  if (best !== undefined) {
    const others = declared.slice(1).filter(({ exported }) => exported);
    const also = others.map(({ from, kind }) => `also a ${kind} of @driftengine/${from}`);
    const behind = api.behind(name);
    const more = behind.length === 0 ? [] : [`It also has: ${behind.join(', ')}`];
    return text([say(best), ...more, ...also].join('\n\n'));
  }
  const methods = api.members(name, null);
  if (methods.length > 0) return text(sayMember(methods));
  const near = api.like(name, 16);
  if (near.length === 0) {
    return text(`nothing in the installed engine is called anything like ${name}`, true);
  }
  const list = near.map(({ name: each, what, from, doc }) => {
    const [first = ''] = doc.replace(/\s+/g, ' ').split(/(?<=\.) /);
    const said = first === '' ? '' : `: ${first.length > 160 ? `${first.slice(0, 160)}…` : first}`;
    return `- ${each} (${what}, @driftengine/${from})${said}`;
  });
  return text(
    `the installed engine has no ${name}. What it has nearest to it:\n${list.join('\n')}`,
    true,
  );
}

const packageOf = (name: string): string => `@driftengine/${name}`;

function say(declaration: Declaration): string {
  const { name, from, kind, doc, exported } = declaration;
  const how = exported
    ? `import ${kind === 'interface' || kind === 'type' ? 'type ' : ''}{ ${name} } from '${packageOf(from)}';`
    : `(inside @driftengine/${from}; not exported, so a game cannot import it)`;
  return [how, doc, `\`\`\`ts\n${shown(declaration)}\n\`\`\``]
    .filter((part) => part !== '')
    .join('\n\n');
}

function sayMember(
  found: readonly {
    readonly of: Declaration;
    readonly name: string;
    readonly doc: string;
    readonly text: string;
  }[],
): string {
  const [first, ...rest] = found as [(typeof found)[number], ...(typeof found)[number][]];
  const where = `${heldAs(first.of.name)}.${first.name}, in @driftengine/${first.of.from}`;
  const others = [...new Set(rest.map(({ of }) => heldAs(of.name)))].filter(
    (name) => name !== heldAs(first.of.name),
  );
  return [
    where,
    first.doc,
    `\`\`\`ts\n${first.text}\n\`\`\``,
    others.length === 0 ? '' : `also in ${others.slice(0, 12).join(', ')}`,
  ]
    .filter((part) => part !== '')
    .join('\n\n');
}
