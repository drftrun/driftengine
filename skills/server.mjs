/**
 * Starts the engine's tools for an agent that has this plugin: `@driftengine/mcp`, from npm, told to follow the session's folder.
 *
 * A file rather than `npx` in the manifest, because on Windows npx is a script that only a shell can start.
 *
 * It asks for the major version this plugin is of, so tools of a later engine with other arguments are never started by an older plugin.
 * What the tools say of the engine they read from the project itself, whatever its version is.
 */
import { spawn } from 'node:child_process';
import { readFileSync } from 'node:fs';

const { version } = JSON.parse(
  readFileSync(new URL('./.claude-plugin/plugin.json', import.meta.url), 'utf8'),
);
const [major] = version.split('.');
const server = spawn('npx', ['--yes', `@driftengine/mcp@${major}`, '--follow'], {
  stdio: 'inherit',
  shell: process.platform === 'win32',
});
server.on('error', (error) => {
  console.error(`npx could not be started, so there are no DriftEngine tools: ${error.message}`);
  process.exitCode = 1;
});
server.on('exit', (code) => {
  process.exitCode = code ?? 0;
});
for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(signal, () => server.kill(signal));
