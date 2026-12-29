/**
 * A release moves only what changed. Each package keeps the number of the release it was last released at, so a release
 * publishes the packages whose files changed since theirs, and nothing else.
 *
 *   node scripts/release.mjs --changed     which packages changed since their own release, and why
 *   node scripts/release.mjs <version>     write the release: versions, ranges, create's templates and the lockfile,
 *                                          then print what to publish
 *
 * **One number, and the packages that carry it.** The engine's release number is the workspace's version, the tag
 * (`v<version>`) and the changelog's heading, as it always was; a package carries the number of the last release that
 * changed it. So `core` may stay at 4.20.0 while `game` is 4.20.1, and "DriftEngine 4.20.1" is the set released then.
 * Internal ranges are carets, so a package left alone keeps working with its neighbours' newer releases.
 *
 * **What goes with what.** A released package's ranges rise to the versions it was built and tested against, since it
 * may use what they added; an unreleased one's stay, as they are what the registry already has. The packager and the
 * native host go together, because the packager refuses a host of another version. Create goes with any release, because
 * it hands every package's version to the projects it starts. The private workspaces, this repository and the Studio,
 * always carry the release's number.
 *
 * What it gives up: a minor release must not break what an unreleased package uses of it, and nothing here can see that;
 * the clean room, which installs the packed set, is where such a break shows. A major release moves every range and is
 * made by hand.
 */
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const RANGE_FIELDS = [
  'dependencies',
  'devDependencies',
  'peerDependencies',
  'optionalDependencies',
];
/** What a consumer installs of a package's ranges: not what it uses only to build and test itself. */
const INSTALLED = ['dependencies', 'peerDependencies', 'optionalDependencies'];
const TOGETHER = [['@driftengine/package', '@driftengine/native-host']];
const ALWAYS = '@driftengine/create';
/**
 * What a package is built from that is not in its own folder. Its files there did not change and what is published did: the
 * editor is its application with every engine package in one bundle, and the agents' server holds the manual and the
 * examples. Until 4.23.0 only a package's own folder was asked, and a player that had learnt something new would have
 * stayed out of the editor until somebody touched the editor for another reason.
 */
const BUILT_FROM = {
  '@driftengine/editor': { app: '@driftengine/editor-app' },
  '@driftengine/mcp': { folders: ['docs/manual', 'examples'] },
};

/** The folders beside its own that a package's published files are made from. */
export function builtFrom(name, workspaces) {
  const { app, folders = [] } = BUILT_FROM[name] ?? {};
  const one = workspaces.find((each) => each.manifest.name === app);
  if (one === undefined) return folders;
  const parts = workspaces.filter(
    (each) =>
      each.manifest.name !== name && each.manifest.name in (one.manifest.dependencies ?? {}),
  );
  return [one, ...parts].map((each) => `${path.dirname(each.path)}/src`).concat(folders);
}

const parse = (version) => {
  const match = /^(\d+)\.(\d+)\.(\d+)$/.exec(version);
  if (match === null) throw new Error(`${version} is not a release number`);
  return match.slice(1).map(Number);
};
const after = (a, b) => {
  const [x, y] = [parse(a), parse(b)];
  for (let i = 0; i < 3; i += 1) if (x[i] !== y[i]) return x[i] > y[i];
  return false;
};

/** Whether a range, an exact pin or a caret on a release, takes `version`. A range of another shape is not ours to judge. */
const meets = (range, version) => {
  if (/^\d+\.\d+\.\d+$/.test(range)) return range === version;
  const floor = /^\^(\d+\.\d+\.\d+)$/.exec(range)?.[1];
  return floor === undefined || (parse(floor)[0] === parse(version)[0] && !after(floor, version));
};

/** Whether two manifests differ only in their version and their `@driftengine/*` ranges, which a release itself writes. */
export function onlyRangesMoved(before, now) {
  const strip = (manifest) => {
    const copy = structuredClone(manifest);
    delete copy.version;
    for (const field of RANGE_FIELDS)
      for (const name of Object.keys(copy[field] ?? {}))
        if (name.startsWith('@driftengine/')) delete copy[field][name];
    return JSON.stringify(copy);
  };
  return strip(before) === strip(now);
}

/**
 * What a release moves.
 * @param {{ workspaces: { path: string, manifest: Record<string, any> }[], changed: Set<string>, version: string,
 *   published?: Map<string, Record<string, any>> }} input
 *   `changed`: the names of the workspaces whose files changed since their own release. `published`: each package's
 *   manifest as the registry has it, whose ranges a release must not leave refusing a neighbour's new version.
 * @returns {{ released: string[], manifests: Map<string, Record<string, any>> }} the packages to publish, and every
 *   manifest as it is to be written.
 */
export function planRelease({ workspaces, changed, version, published = new Map() }) {
  const last = workspaces.find((one) => one.path === 'package.json')?.manifest.version;
  if (last === undefined) throw new Error('no workspace root among the workspaces');
  if (!after(version, last)) throw new Error(`${version} is not past ${last}, the last release`);
  if (parse(version)[0] !== parse(last)[0])
    throw new Error(
      `${version} is another major: every range moves with a major, and that release is made by hand`,
    );
  const publishable = workspaces
    .filter((one) => one.manifest.private !== true)
    .map((one) => one.manifest.name);
  const released = new Set(publishable.filter((name) => changed.has(name)));
  /*
   * Until nothing more joins: the pairs that go together, and a package left alone whose published ranges would refuse a
   * neighbour's new version, which a consumer would then be unable to install beside it.
   */
  const before = new Map(workspaces.map((one) => [one.manifest.name, one.manifest.version]));
  const next = (name) => (released.has(name) ? version : before.get(name));
  const join = (name) => {
    if (released.has(name) || !publishable.includes(name)) return false;
    released.add(name);
    return true;
  };
  for (let grew = true; grew;) {
    grew = false;
    for (const pair of TOGETHER)
      if (pair.some((name) => released.has(name)))
        for (const name of pair) grew = join(name) || grew;
    for (const name of publishable) {
      const registry = published.get(name) ?? {};
      const refuses = INSTALLED.some((field) =>
        Object.entries(registry[field] ?? {}).some(
          ([dep, range]) => before.has(dep) && !meets(range, next(dep)),
        ),
      );
      if (refuses) grew = join(name) || grew;
    }
  }
  if (released.size > 0) join(ALWAYS);

  const moves = (one) => one.manifest.private === true || released.has(one.manifest.name);
  const versionOf = new Map(
    workspaces.map((one) => [one.manifest.name, moves(one) ? version : one.manifest.version]),
  );
  const manifests = new Map();
  for (const one of workspaces) {
    const manifest = structuredClone(one.manifest);
    if (moves(one)) {
      manifest.version = version;
      for (const field of RANGE_FIELDS)
        for (const name of Object.keys(manifest[field] ?? {}))
          if (versionOf.has(name)) manifest[field][name] = `^${versionOf.get(name)}`;
    }
    manifests.set(one.path, manifest);
  }
  return { released: [...released].sort(), manifests };
}

/**
 * A manifest of the plugin as a release leaves it: the release's own number, and its tools at the version `@driftengine/mcp` has on npm.
 *
 * The two differ whenever a release leaves the tools alone, and the number of the release would then name a package that does not exist.
 * The directory's plugin has no tools, and gets the number alone.
 */
export function pluginReleased(manifest, { version, tools }) {
  return manifest
    .replace(/("version": )"[^"]*"/, `$1"${version}"`)
    .replace(/@driftengine\/mcp@[\d.]+/, `@driftengine/mcp@${tools}`);
}

/** The workspace root and every workspace it declares, with their manifests. */
export function readWorkspaces(root = ROOT) {
  const read = (relative) => JSON.parse(readFileSync(path.join(root, relative), 'utf8'));
  const paths = ['package.json'];
  for (const pattern of read('package.json').workspaces ?? []) {
    if (!pattern.endsWith('/*')) {
      paths.push(`${pattern}/package.json`);
      continue;
    }
    const dir = pattern.slice(0, -2);
    for (const entry of readdirSync(path.join(root, dir), { withFileTypes: true }))
      if (entry.isDirectory() && existsSync(path.join(root, dir, entry.name, 'package.json')))
        paths.push(`${dir}/${entry.name}/package.json`);
  }
  return paths.map((relative) => ({ path: relative, manifest: read(relative) }));
}

/**
 * Of the files that changed, those a release is made for. Tests are not published. A README is, and is still no release by itself: it
 * quotes what its package weighs with core, so every release of core would have published them all. What it gives up is a README on
 * the registry that is a few bytes out until its package has something new.
 */
export function worthReleasing(files) {
  const published = files.filter((file) => !/\.test\.[a-z]+$/.test(file));
  return published.every((file) => file.endsWith('/README.md')) ? [] : published;
}

/** What is published of a workspace that changed since its own release, tests aside: they are not published. */
function changedFiles(one, workspaces) {
  const dir = path.dirname(one.path);
  const tag = `v${one.manifest.version}`;
  try {
    execFileSync('git', ['rev-parse', '--verify', '--quiet', `${tag}^{commit}`], {
      cwd: ROOT,
      stdio: 'ignore',
    });
  } catch {
    return [`(no tag ${tag})`];
  }
  const from = [dir, ...builtFrom(one.manifest.name, workspaces)];
  const out = execFileSync('git', ['diff', '--name-only', tag, 'HEAD', '--', ...from], {
    cwd: ROOT,
    encoding: 'utf8',
  });
  const manifest = `${dir}/package.json`;
  return worthReleasing(
    out
      .split('\n')
      .filter((file) => file !== '')
      .filter((file) => file !== manifest || !onlyRangesMoved(asReleased(one) ?? {}, one.manifest)),
  );
}

/** A package's manifest as it was released, and as the registry has it: at its version's tag. Undefined before any. */
function asReleased(one) {
  try {
    const text = execFileSync('git', ['show', `v${one.manifest.version}:${one.path}`], {
      cwd: ROOT,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    });
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

function main(args) {
  const workspaces = readWorkspaces();
  const changes = new Map(
    workspaces
      .filter((one) => one.manifest.private !== true)
      .map((one) => [one.manifest.name, changedFiles(one, workspaces)]),
  );
  const changed = new Set(
    [...changes].filter(([, files]) => files.length > 0).map(([name]) => name),
  );
  if (args[0] === '--changed' || args.length === 0) {
    for (const [name, files] of changes)
      if (files.length > 0)
        console.log(
          `${name}: ${files.length} file(s) since its release, ${files.slice(0, 3).join(', ')}${files.length > 3 ? ', …' : ''}`,
        );
    if (changed.size === 0) console.log('no published package changed since its release');
    return;
  }
  const published = new Map(
    workspaces
      .filter((one) => one.manifest.private !== true)
      .map((one) => [one.manifest.name, asReleased(one) ?? {}]),
  );
  const plan = planRelease({ workspaces, changed, version: args[0], published });
  for (const [relative, manifest] of plan.manifests)
    writeFileSync(path.join(ROOT, relative), `${JSON.stringify(manifest, null, 2)}\n`);
  /* The plugin for Claude is no package and is offered from this repository, so whoever has it is given a new one when this number moves.
     The one in Anthropic's directory, `claude-plugin/`, has a number of its own, which moves when its text does. */
  const tools = JSON.parse(
    readFileSync(path.join(ROOT, 'packages/mcp/package.json'), 'utf8'),
  ).version;
  const market = path.join(ROOT, '.claude-plugin/marketplace.json');
  writeFileSync(market, pluginReleased(readFileSync(market, 'utf8'), { version: args[0], tools }));
  /* The changelog's head says what it published, if it is this release: the entries are written by hand, the list is not. */
  const changelog = path.join(ROOT, 'packages/core/CHANGELOG.json');
  const releases = JSON.parse(readFileSync(changelog, 'utf8'));
  if (releases[0]?.version === args[0]) {
    const { version, date, entries, ...rest } = releases[0];
    releases[0] = { version, date, ...rest, packages: plan.released, entries };
    writeFileSync(changelog, `${JSON.stringify(releases, null, 2)}\n`);
  } else
    console.log(
      `The changelog has no ${args[0]} yet: give it one, with "packages": ${JSON.stringify(plan.released)}.`,
    );
  execFileSync('npm', ['run', 'create:templates'], { cwd: ROOT, stdio: 'inherit' });
  execFileSync('npm', ['install', '--package-lock-only'], { cwd: ROOT, stdio: 'inherit' });
  console.log(`\n${args[0]}: ${plan.released.length} package(s) to publish`);
  for (const name of plan.released) console.log(`  ${name}`);
  if (plan.released.length > 0)
    console.log(
      `\nAfter the tag and CI:\n  npm publish ${plan.released.map((name) => `-w ${name}`).join(' ')}`,
    );
}

if (import.meta.url === `file://${process.argv[1]}`) main(process.argv.slice(2));
