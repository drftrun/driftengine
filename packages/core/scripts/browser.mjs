/**
 * A browser that is really using the GPU, or an error saying it is not.
 *
 * **This module exists because the default is wrong and the default is silent.** Plain
 * `--headless=new` on this machine selects SwiftShader, measured: the renderer string comes back
 * `ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero)), SwiftShader driver)` and every
 * frame it produces is a lie about what a player sees. It also saturates and overheats the CPU,
 * which is why `AGENTS.md` forbids it outright. Nothing warns. The pictures look plausible.
 *
 * So the flags below are not tuning, and neither is the check after them. A visual comparison
 * taken on a software renderer is worse than no comparison, because it reads exactly like
 * evidence.
 *
 * **This module also cannot be allowed to leak a browser, and it takes three mechanisms to keep
 * that promise, not one.** Measured on this machine: 132 live headless Chrome processes across 12
 * orphaned profiles, plus 59 stale directories, after a few hours of sessions that each thought
 * their `finally` block would cover them. It didn't, for three separate reasons, and each needs
 * its own fix. First, `spawn` was not detached: Chrome is a tree, not a process — it forks a
 * zygote, a GPU process and one renderer per page — and killing the top of the tree alone leaves
 * the rest running with the port closed and the profile gone, which is exactly the state those
 * 132 were found in. Second, `close()` only runs when the process gets far enough to call it, and
 * SIGINT, a shell timeout, an uncaught exception outside the `try`, and SIGKILL all skip it; a
 * handler can catch the first three, but nothing can run during the fourth. Third, and this is the
 * one that actually bounds the count, nothing was reaping a previous run's corpse, so every leak
 * was permanent and the total only ever grew. A sweep at the start of every launch is the only
 * mechanism that can cover the SIGKILL case, because it runs *after* the crash instead of during
 * it, and it is what turns "leaks accumulate forever" into "at most one leak per still-running
 * process."
 */
import { roomOnGpu, watchGpu } from './gpuRoom.mjs';
import { spawn, spawnSync } from 'node:child_process';
import { once } from 'node:events';
import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { sleep } from './cdp.mjs';

/**
 * Where a Chromium-based browser lives on each platform, in the order worth trying.
 *
 * **Edge is last on every list and the only thing on Windows that is always there.** It is
 * Chromium, it speaks the same DevTools protocol, and it ships with Windows 10 and 11, so a person
 * who never installed Chrome still has a browser this module can drive. Chrome comes first where it
 * exists because it is what the engine's captures are measured on.
 *
 * Windows paths are built from the environment rather than written out, because `Program Files`
 * is wherever that machine put it and a per-user install sits under `LOCALAPPDATA`; a Mac's
 * per-user install sits under `~/Applications`. Nothing here has been run on Windows or macOS by
 * this repository yet; the lists are the browsers' documented install locations.
 */
export function browserCandidates(platform = process.platform, env = process.env) {
  if (platform === 'win32') {
    const roots = [env['PROGRAMFILES'], env['PROGRAMFILES(X86)'], env['LOCALAPPDATA']].filter(
      (root) => typeof root === 'string' && root !== '',
    );
    return [
      ...roots.map((root) =>
        path.win32.join(root, 'Google', 'Chrome', 'Application', 'chrome.exe'),
      ),
      ...roots.map((root) =>
        path.win32.join(root, 'Microsoft', 'Edge', 'Application', 'msedge.exe'),
      ),
    ];
  }
  if (platform === 'darwin') {
    /* `/Applications` for an install by an administrator, `~/Applications` for one without. */
    const roots = [
      '/Applications',
      typeof env['HOME'] === 'string' && env['HOME'] !== ''
        ? path.posix.join(env['HOME'], 'Applications')
        : null,
    ].filter((root) => root !== null);
    const apps = [
      'Google Chrome.app/Contents/MacOS/Google Chrome',
      'Chromium.app/Contents/MacOS/Chromium',
      'Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
    ];
    return apps.flatMap((app) => roots.map((root) => path.posix.join(root, app)));
  }
  return [
    '/opt/google/chrome/chrome',
    '/usr/bin/google-chrome',
    '/usr/bin/google-chrome-stable',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
    '/usr/bin/microsoft-edge',
  ];
}

/**
 * What it takes to reach the real card from a headless process.
 *
 * `--use-angle=vulkan` with the feature flag beside it is what moved this machine from
 * SwiftShader to an RX 9070 XT through radv. A caller on other hardware overrides `flags`
 * entirely; the guard below is what tells them whether they need to.
 *
 * **WebGPU needs no third flag, and it does need a secure context.** `navigator.gpu` is present
 * on `http://localhost` with the two below and absent on `about:blank`, which is not one — so a
 * probe that opens a blank page to ask what the adapter is gets told there is none on a machine
 * that has one, and `--enable-unsafe-webgpu` alongside changes neither answer. Both measured, in
 * both directions, because the first reading of that absence was that the card had no adapter.
 * What it reports here is `vendor amd`, `architecture rdna-4`.
 */
const GPU_FLAGS = ['--use-angle=vulkan', '--enable-features=Vulkan'];

const BASE_FLAGS = [
  '--headless=new',
  '--no-first-run',
  '--no-default-browser-check',
  '--password-store=basic',
  '--hide-scrollbars',
  /* The port is asked for as 0 and read back out of the profile, so two runs at once cannot
     collide on a number somebody picked. */
  '--remote-debugging-port=0',
];

/** Names a software rasteriser goes by. Any of them means the measurement is worthless. */
const SOFTWARE = /swiftshader|llvmpipe|softpipe|software|microsoft basic/i;

/** Every throwaway profile this module makes, so a sweep can recognise its own litter. */
const PROFILE_PREFIX = 'driftengine-shots-';
/** Written into each profile so a later run can tell whether anybody still owns it. */
const OWNER_FILE = 'driftengine-owner.json';

/**
 * Stop a browser and every process it started, escalating if it does not go.
 *
 * **Chrome is a tree, not a process.** It forks a zygote, a GPU process and one renderer per
 * page, and signalling the parent alone leaves the rest running with the port closed and the
 * profile deleted, which is the state 132 of them were found in. `launch` puts the browser in
 * its own group with `detached`, so the negative PID below reaches every descendant in one call.
 *
 * SIGTERM first because a browser asked politely flushes and exits; SIGKILL after a grace period
 * because one that is wedged never will, and a wedged browser is exactly the case this exists for.
 *
 * **Windows has no process groups to signal**, so there `taskkill /T` walks the tree from the
 * browser's own PID and `/F` ends it at once. Synchronous, because this also runs from an `exit`
 * handler, where nothing asynchronous gets to finish.
 */
function killTree(pid, graceMs = 2000) {
  if (!Number.isInteger(pid) || pid <= 0) return;
  if (process.platform === 'win32') {
    spawnSync('taskkill', ['/pid', String(pid), '/T', '/F'], {
      stdio: 'ignore',
      windowsHide: true,
    });
    return;
  }
  try {
    process.kill(-pid, 'SIGTERM');
  } catch {
    /* Already gone, or never in its own group. Either way there is nothing to signal. */
    return;
  }
  const deadline = Date.now() + graceMs;
  const timer = setTimeout(
    () => {
      try {
        process.kill(-pid, 'SIGKILL');
      } catch {
        /* it went during the grace period, which is the outcome we wanted */
      }
    },
    Math.max(0, deadline - Date.now()),
  );
  /* Do not hold the event loop open on a browser that has already been told to go. */
  timer.unref?.();
}

/**
 * How long `close()` waits for Chrome to actually exit before touching its directory.
 *
 * Measured on this machine: `killTree` followed immediately by `rmSync`, with no wait between
 * them, raced Chrome's own multi-process shutdown and lost on nearly every ordinary run, leaving
 * a directory behind after almost every `close()` call rather than only the SIGKILL case this
 * module exists for. `killTree`'s own escalation to SIGKILL fires at the 2s mark, so this only
 * needs to clear that by a margin wide enough to let a well-behaved shutdown actually finish
 * writing and release its files; a browser that is still standing after that is wedged rather
 * than slow, and gets left for the next launch's sweep, same as any other case this can't cover.
 */
const CLOSE_WAIT_MS = 3500;

/** How long a directory may stand unsigned before it is taken for litter: a launch signs its own at once. */
const UNSIGNED_MS = 60_000;

/**
 * Remove every throwaway profile whose owning Node process is gone, killing whatever still runs
 * in it.
 *
 * **This is the part that makes the guarantee absolute, and the reason is worth stating.** Exit
 * handlers cover a crash; they cannot cover `SIGKILL`, a power cut, or an OOM kill, because no
 * code of ours runs in those. Something has to clean up *afterwards*, and the only moment that is
 * guaranteed to come is the next launch. So a leak can survive its own run and cannot survive the
 * next one, which is what stops the count from growing.
 *
 * Every capability is a parameter because the alternative is a test that spawns browsers to check
 * that browsers get cleaned up.
 */
export function reapOrphanProfiles({
  root = tmpdir(),
  listProfiles = () => defaultListProfiles(root),
  readOwner = defaultReadOwner,
  ageMs = (dir) => Date.now() - statSync(dir).mtimeMs,
  isAlive = defaultIsAlive,
  killTree: kill = killTree,
  remove = (dir) => rmSync(dir, { recursive: true, force: true }),
} = {}) {
  let reaped = 0;
  for (const dir of listProfiles()) {
    try {
      const owner = readOwner(dir);
      /* A live owner is a run in progress, possibly in another terminal. Leave it alone. */
      if (owner !== null && isAlive(owner.ownerPid)) continue;
      /* Unsigned and new is a launch beside this one, between making its directory and signing it.
         Two browsers started at once took each other's away here, and one of them failed to start. */
      if (owner === null && ageMs(dir) < UNSIGNED_MS) continue;
      if (owner !== null) kill(owner.chromePid);
      remove(dir);
      reaped++;
    } catch {
      /* One unreadable or busy directory must not abandon the rest: a sweep that stops at the
         first problem is a sweep that stops working the first time it is needed. */
    }
  }
  return reaped;
}

function defaultListProfiles(root) {
  return readdirSync(root)
    .filter((name) => name.startsWith(PROFILE_PREFIX))
    .map((name) => path.join(root, name));
}

function defaultReadOwner(dir) {
  try {
    const parsed = JSON.parse(readFileSync(path.join(dir, OWNER_FILE), 'utf8'));
    return typeof parsed?.ownerPid === 'number' && typeof parsed?.chromePid === 'number'
      ? parsed
      : null;
  } catch {
    return null;
  }
}

/** Signal 0 asks the kernel whether a PID exists without touching it. */
function defaultIsAlive(pid) {
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
}

export function chromePath() {
  const asked = process.env['CHROME_PATH'];
  if (asked !== undefined && asked !== '') return asked;
  const candidates = browserCandidates();
  const found = candidates.find((candidate) => existsSync(candidate));
  if (found === undefined) {
    throw new Error(
      `no Chrome, Chromium or Edge found. Tried:\n  ${candidates.join('\n  ')}\nSet CHROME_PATH to one.`,
    );
  }
  return found;
}

/**
 * Start a browser and wait for its debugging port.
 *
 * Returns `{ port, close }`. `close` kills the process and removes the throwaway profile, and a
 * caller that forgets leaves a browser running for the length of the session, which is the other
 * half of the rule about stopping temporary sessions after a check.
 */
/** Where Chromium keeps the shaders it has compiled, in a profile. What is not there is passed over. */
export const SHADER_CACHES = Object.freeze([
  'Default/GPUCache',
  'Default/DawnGraphiteCache',
  'Default/DawnWebGPUCache',
  'ShaderCache',
  'GrShaderCache',
  'GraphiteDawnCache',
]);

/** Copy those that are there from one folder into another, each in place of what was there of it. */
export function copyShaderCaches(from, to) {
  for (const name of SHADER_CACHES) {
    const source = path.join(from, name);
    if (!existsSync(source)) continue;
    rmSync(path.join(to, name), { recursive: true, force: true });
    cpSync(source, path.join(to, name), { recursive: true });
  }
}

/**
 * **`cache` is a folder to keep the browser's compiled shaders in from one launch to the next.** Each launch has a new profile, which is what makes two of them the same, and so each compiles every shader again: what
 * a start costs somebody who comes back cannot be measured that way. With it they are laid into the profile first and taken out again as the browser closes. The driver has a cache of its own beside this one.
 */
/** How many browsers of these tools, whoever's, were opened in the last quarter of a minute: they have not taken what they will of the card. */
function openedJustNow() {
  let count = 0;
  for (const name of readdirSync(tmpdir())) {
    if (!name.startsWith(PROFILE_PREFIX)) continue;
    try {
      if (Date.now() - statSync(path.join(tmpdir(), name, OWNER_FILE)).mtimeMs < 15_000) count += 1;
    } catch {
      /* it closed meanwhile */
    }
  }
  return count;
}

export async function launch({
  flags = GPU_FLAGS,
  headless = true,
  timeoutMs = 20_000,
  cache = null,
} = {}) {
  /* A launch that begins by clearing the last run's corpse is what bounds the leaked count at
     one per still-running process instead of letting it grow across every session that forgot. */
  reapOrphanProfiles();
  if (process.env.DRIFTENGINE_GPU_ROOM !== '0') await roomOnGpu({ young: openedJustNow });

  const binary = chromePath();
  const profile = mkdtempSync(path.join(tmpdir(), PROFILE_PREFIX));
  if (cache !== null) copyShaderCaches(cache, profile);
  const args = [
    ...BASE_FLAGS.filter((flag) => headless || flag !== '--headless=new'),
    `--user-data-dir=${profile}`,
    ...flags,
    'about:blank',
  ];
  /* `detached` puts Chrome in its own process group so `killTree` can reach the zygote, the GPU
     process and every renderer with one signal to the negative PID. `unref()` is deliberately
     not called: the parent must stay attached, or its own exit and signal handlers below never
     fire, and those are half of what closes the other three holes. */
  const child = spawn(binary, args, { stdio: 'ignore', detached: true, windowsHide: true });
  writeFileSync(
    path.join(profile, OWNER_FILE),
    JSON.stringify({ ownerPid: process.pid, chromePid: child.pid }),
  );

  /*
   * The paths `close()` never gets to run on. `exit` must stay synchronous and best-effort by
   * necessity, not by choice: a `process.once('exit', ...)` handler cannot await anything, full
   * stop, so there is no version of this that waits for Chrome to actually leave before touching
   * its directory. Do not "fix" the race here by making this async — it will not run. The next
   * launch's sweep is the backstop for exactly this case, the same as it is for a SIGKILL this
   * process never even got a handler for. The signal handlers re-raise after cleaning up so the
   * exit code still means what it meant, which matters to a CI character reading it, and they go
   * through this same synchronous path for the same reason: by the time one fires, the process is
   * on its way out either way.
   */
  let cleaned = false;
  const cleanup = () => {
    if (cleaned) return;
    cleaned = true;
    unwatch();
    killTree(child.pid);
    try {
      rmSync(profile, { recursive: true, force: true });
    } catch {
      /* the browser may still hold a handle; the next launch's sweep will collect it */
    }
  };
  const onSignal = (signal) => {
    cleanup();
    process.removeListener(signal, onSignal);
    process.kill(process.pid, signal);
  };
  process.once('exit', cleanup);
  for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.once(signal, onSignal);

  const unwatch =
    process.env.DRIFTENGINE_GPU_ROOM === '0' ? () => {} : watchGpu(() => killTree(child.pid));

  const portFile = path.join(profile, 'DevToolsActivePort');
  const started = Date.now();
  let port = 0;
  while (port === 0) {
    if (existsSync(portFile)) {
      const first = readFileSync(portFile, 'utf8').split('\n')[0];
      if (first !== undefined && first !== '') port = Number(first);
    }
    if (port === 0) {
      if (Date.now() - started > timeoutMs) {
        /* The fourth hole: this used to be `child.kill()`, which killed one process and left the
           profile on disk. `cleanup()` is the same path every other exit takes. */
        cleanup();
        throw new Error(`${binary} did not open a debugging port within ${timeoutMs} ms`);
      }
      await sleep(150);
    }
  }

  return {
    port,
    binary,
    async close() {
      unwatch();
      if (!cleaned) {
        cleaned = true;
        /* Asked to go rather than killed where its cache is kept, since it writes that as it goes. */
        if (cache !== null && (await askToClose(port)))
          await Promise.race([once(child, 'exit'), sleep(CACHE_WAIT_MS)]);
        killTree(child.pid);
        /*
         * Unlike `cleanup()` above, this is already inside an async function, so it is not stuck
         * removing the directory in the same tick as the signal. Waiting for the real exit event
         * (or the grace period, whichever comes first) is what turns "usually leaves a directory
         * behind" into "does not," on the one path that runs every single time.
         */
        if (child.exitCode === null && child.signalCode === null)
          await Promise.race([once(child, 'exit'), sleep(CLOSE_WAIT_MS)]);
        if (cache !== null) {
          mkdirSync(cache, { recursive: true });
          copyShaderCaches(profile, cache);
        }
        try {
          rmSync(profile, { recursive: true, force: true });
        } catch {
          /* still busy after waiting: wedged rather than slow. The next launch's sweep collects it. */
        }
      }
      /* Unconditional and idempotent, so a second close() call (or one that follows a signal that
         already ran cleanup()) still detaches every listener rather than leaving the leftover two
         behind. Without this, a long-lived process launching many browsers accumulates one
         listener per signal per launch and eventually trips Node's max-listeners warning. */
      process.removeListener('exit', cleanup);
      for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP'])
        process.removeListener(signal, onSignal);
    },
  };
}

/** How long a browser that was asked to go is given to write its caches. */
const CACHE_WAIT_MS = 5_000;

/** Ask the browser itself to close. False where nobody answers at its port. */
async function askToClose(port) {
  try {
    const { webSocketDebuggerUrl } = await (
      await fetch(`http://127.0.0.1:${port}/json/version`)
    ).json();
    const socket = new WebSocket(webSocketDebuggerUrl);
    await once(socket, 'open');
    socket.send(JSON.stringify({ id: 1, method: 'Browser.close' }));
    return true;
  } catch {
    return false;
  }
}

/**
 * Which renderer this browser actually chose, asked of a real WebGL2 context.
 *
 * `WEBGL_debug_renderer_info` is the only way to see past the masked string, and its absence is
 * itself worth reporting rather than papering over: a browser that hides it cannot be checked.
 */
export async function rendererName(client) {
  const page = await client.page('about:blank', 320, 240);
  try {
    return await page.eval(`(() => {
      const gl = document.createElement('canvas').getContext('webgl2');
      if (gl === null) return 'no webgl2';
      const info = gl.getExtension('WEBGL_debug_renderer_info');
      if (info === null) return 'unknown: WEBGL_debug_renderer_info absent';
      return gl.getParameter(info.UNMASKED_RENDERER_WEBGL);
    })()`);
  } finally {
    await page.close();
  }
}

/**
 * Refuse to go on unless a physical GPU is drawing. Returns the renderer string.
 *
 * Called by `shots.mjs` before anything is captured. A consumer driving its own captures should
 * call it too, once per browser, for the same reason.
 */
export async function requireHardwareGpu(client) {
  const name = await rendererName(client);
  if (SOFTWARE.test(name) || name.startsWith('no webgl2')) {
    throw new Error(
      `this browser is drawing with ${name}, which cannot be measured or looked at.\n` +
        `Try launch({ flags: ['--use-angle=vulkan', '--enable-features=Vulkan'] }), or a ` +
        `different backend for this platform, or run with headless: false.`,
    );
  }
  return name;
}
