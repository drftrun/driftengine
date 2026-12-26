/**
 * The plugin in `claude-plugin/`, which Anthropic's directory lists: our skills, less what starts or installs a program.
 *
 * **Why there is a copy at all.** From who is not verified there, the directory takes no step in which a skill downloads our own
 * code, at a fixed version or not, and no line that brings a server the plugin does not declare. It refused ours for both on
 * 2026-12-26, and it was right: `make-a-game` ran `npm create`, and what that starts has our server in its `.mcp.json`. So here the
 * user starts the project, from a page of ours, and the agent does all the rest.
 *
 * **What it gives up** is a game out of one sentence in an empty folder, which is why `skills/` is as it was: that is what
 * `npx skills add`, our own marketplace, driftengine.dev and `npm create` carry. **What would end it** is verified status for the
 * organization, with which a plugin may declare a local server.
 *
 * It takes no picture or font but the icon, either, and that only where no text names an image by its file, so the pictures an agent
 * opens are said by their folder.
 *
 * Each change is a passage of ours, whole, and what stands there instead. One that is no longer in the skill stops the generator,
 * so a skill cannot be rewritten and leave its copy saying the old thing. `create-templates.test.mjs` reads what came of it.
 * Written by `npm run create:templates`. `README.md` and the manifest in the folder are written by hand.
 */
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');

/** Where the plugin is, which is the path it was submitted at: the directory cannot be told of another. */
export const PLUGIN = 'claude-plugin';

const START = 'https://driftengine.dev/docs/start/with-an-agent';

/** From one line of a skill up to another, the second not included. */
const between = (from, to) => ({ from, to });

const CHANGES = {
  'make-a-game/SKILL.md': [
    [
      'Decides the design, starts the project, builds the game',
      'Decides the design, builds the game',
    ],
    [
      `reference for engine code. Load that one as well before writing any. Starting a project puts a copy of it
in the project.`,
      'reference for engine code. Load that one as well before writing any.',
    ],
    [
      between('## 2. Start the project\n', '`first-game` is a whole 3D game'),
      `## 2. Have the project started

This skill installs nothing. A project is started by the user, once, with the command under "Start a project" on
${START}.

- **There is one already**, a \`package.json\` with \`@driftengine/core\` in it: go on.
- **There is none**: say what you decided and where that page is. It has one command for each of the two templates below: say which.
  The command makes a folder for the game inside the one it is run in, and the page says how to install what the project needs. Then
  wait until the user says it is there, and work in that folder. Do not run the command for them, and do not write a project of
  your own in its place.

`,
    ],
    [
      'Leave the template out for the `starter`, a lit cube, when nothing in it would stay, as in most 2D games.',
      'The other is the `starter`, a lit cube, for when nothing in `first-game` would stay, as in most 2D games.',
    ],
    [
      "\naddress in `references/manual.md`. The project's `driftengine` tools read both, with `read_docs`.",
      '\naddress in `references/manual.md`.',
    ],
    [
      `the keys. Have it win, lose, start again twice, and pause, and open the pictures it takes on the way. For one look at one thing the \`play\`
  tool is quicker.`,
      'the keys. Have it win, lose, start again twice, and pause, and open the pictures it takes on the way.',
    ],
    [between('- `measure` says what a frame costs', '- At the size of a phone'), ''],
    [
      '- `npm run check` passes, and you have opened `.driftengine/look/webgpu.png` and `webgl2.png`. They are',
      '- `npm run check` passes, and you have opened both pictures it leaves in `.driftengine/look/`, one of each backend. They are',
    ],
  ],
  'driftengine/SKILL.md': [
    [
      between('## Start a project\n', '## Check every change with `npm run check`'),
      `## Have a project started

This skill installs nothing. The user starts a project, once, with the command under "Start a project" on
${START}: the starter, a lit cube with a rule in DriftScript, or
\`first-game\`, a complete 3D game to build on. Say which fits and wait until it is there. What comes is a
Vite and TypeScript project in a folder of its own, with \`AGENTS.md\`, a test runner and a \`look\`
script. \`npm run dev\` in it shows the game. To a project they have already, the user adds the engine as
https://driftengine.dev/docs/start/installation says.

`,
    ],
    [between('- **The `play` tool**, if you have it', 'A project without the script'), '\n'],
    [
      'with `?backend=webgl2`, and writes `.driftengine/look/webgpu.png`, `webgl2.png` and `look.json`.',
      'with `?backend=webgl2`, and leaves a picture of each in `.driftengine/look/`, called after its backend, with\nwhat it found in `look.json`.',
    ],
    ['- **Open both PNGs** after it passes.', '- **Open both pictures** after it passes.'],
  ],
  'driftengine/references/packages.md': [
    [
      between('Every package is published to npm', "Generated from the packages' own manifests."),
      'Every package is published to npm under `@driftengine/`. `@driftengine/core` is the one every game needs.\nA release publishes only the packages that changed, so they need not carry the same version.\n',
    ],
    [between('- `@driftengine/create`:', '- `@driftengine/drft`:'), ''],
    [
      between('- `@driftengine/editor`:', '- `@driftengine/entities`:'),
      '- `@driftengine/editor`: The model of a scene editor: a tree, an inspector, play-in-editor.\n',
    ],
    [between('- `@driftengine/mcp`:', '- `@driftengine/media`:'), ''],
  ],
};

/** `text` with each change made, every one of them where it is and nowhere else. */
export function changed(text, changes, file) {
  let out = text;
  const only = (what) => {
    const at = out.indexOf(what);
    if (at < 0)
      throw new Error(`claude-plugin: ${file} no longer says ${JSON.stringify(what.slice(0, 70))}`);
    if (out.includes(what, at + 1))
      throw new Error(`claude-plugin: ${file} says ${JSON.stringify(what.slice(0, 70))} twice`);
    return at;
  };
  for (const [what, instead] of changes) {
    if (typeof what === 'string') {
      const at = only(what);
      out = out.slice(0, at) + instead + out.slice(at + what.length);
      continue;
    }
    const from = only(what.from);
    const to = only(what.to);
    if (to < from)
      throw new Error(
        `claude-plugin: in ${file}, ${JSON.stringify(what.to)} comes before ${JSON.stringify(what.from)}`,
      );
    out = out.slice(0, from) + instead + out.slice(to);
  }
  return out;
}

const filesUnder = (dir) =>
  readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    return entry.isDirectory() ? filesUnder(full) : [full];
  });

/** Every file of the plugin's skills: a map from a path under `claude-plugin/` to its text. */
export function directorySkills(root = ROOT) {
  const from = path.join(root, 'skills');
  const out = new Map();
  for (const file of filesUnder(from)) {
    const relative = path.relative(from, file).split(path.sep).join('/');
    out.set(relative, changed(readFileSync(file, 'utf8'), CHANGES[relative] ?? [], relative));
  }
  for (const file of Object.keys(CHANGES))
    if (!out.has(file)) throw new Error(`claude-plugin: skills/${file} is not there to be changed`);
  return out;
}

export function writePlugin(root = ROOT) {
  const files = directorySkills(root);
  for (const [relative, text] of files) {
    const at = path.join(root, PLUGIN, relative);
    mkdirSync(path.dirname(at), { recursive: true });
    writeFileSync(at, text);
  }
  return files.size;
}

/** Every file of it that is not what `writePlugin` would write, or is nobody's. */
export function stalePlugin(root = ROOT) {
  const files = directorySkills(root);
  const byHand = /^(README\.md|\.claude-plugin\/)/;
  const problems = [];
  for (const [relative, text] of files) {
    const at = path.join(root, PLUGIN, relative);
    if (!existsSync(at)) problems.push(`missing: ${PLUGIN}/${relative}`);
    else if (readFileSync(at, 'utf8') !== text) problems.push(`stale: ${PLUGIN}/${relative}`);
  }
  for (const file of filesUnder(path.join(root, PLUGIN))) {
    const relative = path.relative(path.join(root, PLUGIN), file).split(path.sep).join('/');
    if (!files.has(relative) && !byHand.test(relative))
      problems.push(`extra: ${PLUGIN}/${relative}`);
  }
  return problems;
}
