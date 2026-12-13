/**
 * That the server a started project's agents are told about answers, from the packed tarball.
 *
 * **Over a real pipe and not by calling its functions**, because what breaks between the two is invisible
 * from inside: a module of the project that prints on standard output, a file the tarball left behind, a
 * server that does not stop when its client has gone. `--look` adds the three tools that open a browser,
 * which need a hardware GPU.
 */
import { spawn } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { createInterface } from 'node:readline';

const SERVER = 'node_modules/@driftengine/mcp/bin/driftengine-mcp.mjs';
const PATIENCE_MS = 120_000;

/** Ask the server of the project in `dir` what an agent would. Resolves to what went wrong, or nothing. */
export async function checkMcp(dir, { look = false } = {}) {
  const problems = [];
  const expect = (is, what) => {
    if (!is) problems.push(what);
  };
  /* Every agent's file has to name the file that is there. */
  for (const file of ['.mcp.json', '.cursor/mcp.json', '.codex/config.toml']) {
    const full = path.join(dir, file);
    expect(existsSync(full) && readFileSync(full, 'utf8').includes(SERVER), `${file} names it`);
  }

  const child = spawn(process.execPath, [SERVER], { cwd: dir, stdio: ['pipe', 'pipe', 'pipe'] });
  const gone = new Promise((resolve) => child.once('exit', resolve));
  const waiting = new Map();
  let errors = '';
  child.stderr.on('data', (text) => (errors += text));
  createInterface({ input: child.stdout }).on('line', (line) => {
    let message;
    try {
      message = JSON.parse(line);
    } catch {
      problems.push(`standard output carries something that is not the protocol: ${line}`);
      return;
    }
    waiting.get(message.id)?.(message);
  });
  let id = 0;
  const ask = (method, params) =>
    new Promise((resolve, reject) => {
      id += 1;
      const late = setTimeout(() => reject(new Error(`${method} was not answered`)), PATIENCE_MS);
      waiting.set(id, (message) => {
        clearTimeout(late);
        resolve(message);
      });
      child.stdin.write(`${JSON.stringify({ jsonrpc: '2.0', id, method, params })}\n`);
    });
  const call = async (name, args) => {
    const { result, error } = await ask('tools/call', { name, arguments: args });
    const text = (result?.content ?? []).map((each) => each.text ?? '').join('\n');
    const pictures = (result?.content ?? []).filter(({ type }) => type === 'image').length;
    return { text, pictures, failed: error !== undefined || result?.isError === true };
  };

  try {
    const { result } = await ask('initialize', { protocolVersion: '2025-11-25', capabilities: {} });
    const engine = JSON.parse(
      readFileSync(path.join(dir, 'node_modules/@driftengine/core/package.json'), 'utf8'),
    ).version;
    expect(result?.instructions?.includes(engine), `it says the engine is ${engine}`);
    const listed = await ask('tools/list', {});
    expect(listed.result?.tools?.length >= 9, 'it lists its tools');

    const found = await call('search_docs', { query: 'shadow casters' });
    expect(found.text.includes('rendering/shadows'), 'the manual is in it');
    const page = await call('read_docs', { page: 'examples/starter' });
    expect(page.text.includes('createRenderer'), 'the examples are in it');
    const name = await call('lookup_api', { name: 'createRenderer' });
    expect(name.text.includes("from '@driftengine/core'"), 'it reads the installed declarations');
    const scripts = await call('check_script', {});
    expect(!scripts.failed && /^ok {2}src\//m.test(scripts.text), `it compiles the scripts`);
    const notes = await call('release_notes', {});
    expect(!notes.failed && notes.text.startsWith('## '), 'it reads the release notes');

    if (look) {
      const seen = await call('look', {});
      expect(!seen.failed && seen.pictures === 2, `it looks at the game: ${seen.text}`);
      const played = await call('play', {
        steps: [{ keys: ['KeyW'], ms: 300 }, { shot: 'after' }],
      });
      expect(!played.failed && played.pictures === 1, `it plays the game: ${played.text}`);
      for (const backend of ['webgpu', 'webgl2']) {
        const cost = await call('measure', { seconds: 2, backend });
        expect(!cost.failed && /on the GPU: \d/.test(cost.text), `it measures: ${cost.text}`);
      }
    }
  } catch (error) {
    problems.push(String(error.message));
  }
  child.stdin.end();
  const late = setTimeout(() => {
    problems.push('it went on running after its client had gone');
    child.kill();
  }, 10_000);
  await gone;
  clearTimeout(late);
  if (problems.length > 0 && errors !== '') problems.push(errors.trim());
  return problems;
}
