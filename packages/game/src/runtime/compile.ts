/**
 * A project's DriftScript, compiled and linked, wherever the game runs.
 *
 * **The compiler is fetched when there is something to compile** and is no part of a game that arrives compiled. It
 * never throws, so a file with a mistake in it is a diagnostic beside the ones that compiled, and the game runs
 * without that file.
 */
import type { DriftModule } from 'driftscript';

/** What the compiler said about a script, and where in it. */
export interface ScriptDiagnostic {
  readonly path: string;
  readonly code: string;
  readonly severity: 'error' | 'warning';
  readonly message: string;
  /** Counted from 1. */
  readonly line: number;
  readonly column: number;
  /** Characters from the start of the file. */
  readonly from: number;
  readonly to: number;
}

/** One field of a component a script declares. `kind` is the language's own name for its type. */
export interface ScriptField {
  readonly name: string;
  readonly type: string;
  readonly default: number | string | boolean | null;
}

/** A component a script declares, which is what the inspector shows and a scene may hold. */
export interface ScriptComponent {
  readonly name: string;
  readonly path: string;
  readonly fields: readonly ScriptField[];
}

/** One script after the compiler: its JavaScript, and what it declares. */
export interface CompiledScript {
  readonly path: string;
  /** An ES module. It imports other scripts by their path with `.drs` after it, from its own folder. */
  readonly code: string;
  /** The scripts it imports, by path. */
  readonly imports: readonly string[];
}

/** Every script of a game after the compiler, with what it said about each. */
export interface CompiledScripts {
  /** In an order where every script comes after the ones it imports. */
  readonly scripts: readonly CompiledScript[];
  readonly diagnostics: readonly ScriptDiagnostic[];
  readonly components: readonly ScriptComponent[];
}

/** `./door` from `scripts/house/a.drs` is `scripts/house/door.drs`. Nothing outside the project resolves. */
export function resolveScript(specifier: string, from: string): string | null {
  if (!specifier.startsWith('./') && !specifier.startsWith('../')) return null;
  const parts = from.split('/').slice(0, -1);
  for (const part of specifier.split('/')) {
    if (part === '.' || part === '') continue;
    if (part === '..') {
      if (parts.length === 0) return null;
      parts.pop();
    } else parts.push(part);
  }
  const path = parts.join('/');
  return path.endsWith('.drs') ? path : `${path}.drs`;
}

/**
 * The modules a game's scripts may import, besides the language's own `std/*`.
 *
 * The engine describes many more, and each of those wants something only a program written in TypeScript has to give:
 * a mixer, a physics world, a headset. Here they would compile and then refuse to run, so they are refused while
 * somebody is still typing.
 */
export const GAME_MODULES: readonly string[] = [
  'drift/game',
  'drift/ecs',
  'drift/random',
  'drift/events',
];

/** Compile the scripts of a game, by path. What is wrong comes back as diagnostics and never as a throw. */
export async function compileScripts(
  sources: Readonly<Record<string, string>>,
): Promise<CompiledScripts> {
  const paths = Object.keys(sources).sort();
  if (paths.length === 0) return { scripts: [], diagnostics: [], components: [] };
  const [{ compileDriftScript, positionAt }, { defineTarget }, { engineRegistry }] =
    await Promise.all([
      import('driftscript/compiler'),
      import('driftscript'),
      import('@driftengine/script'),
    ]);
  const registry = engineRegistry();
  const manifest = defineTarget('game', GAME_MODULES);
  const host = {
    resolve: (specifier: string, from: string): string | null => {
      const path = resolveScript(specifier, from);
      return path !== null && sources[path] !== undefined ? path : null;
    },
    load: (id: string): string | null => sources[id] ?? null,
  };

  const compiled = new Map<string, CompiledScript>();
  const diagnostics: ScriptDiagnostic[] = [];
  const components: ScriptComponent[] = [];
  for (const path of paths) {
    const source = sources[path] as string;
    const result = compileDriftScript(source, {
      filename: path,
      registry,
      manifest,
      host,
      mode: 'development',
    });
    for (const one of result.diagnostics) {
      const at = positionAt(source, one.start);
      diagnostics.push({
        path,
        code: one.code,
        severity: one.severity,
        message: one.message,
        line: at.line,
        column: at.column,
        from: one.start,
        to: Math.max(one.start + 1, one.end),
      });
    }
    if (result.code.trim() === '') continue;
    compiled.set(path, { path, code: result.code, imports: result.metadata.imports });
    components.push(...componentsOf(path, result.code));
  }

  const scripts: CompiledScript[] = [];
  const placed = new Set<string>();
  const place = (path: string, above: readonly string[]): boolean => {
    if (placed.has(path)) return true;
    const one = compiled.get(path);
    if (one === undefined || above.includes(path)) return false;
    for (const below of one.imports) if (!place(below, [...above, path])) return false;
    placed.add(path);
    scripts.push(one);
    return true;
  };
  for (const path of compiled.keys()) place(path, []);
  return { scripts, diagnostics, components };
}

/** The components a compiled module declares, read from the description it carries without running it. */
function componentsOf(path: string, code: string): ScriptComponent[] {
  const said = /^export const __drift = (\{.*\});$/m.exec(code)?.[1];
  if (said === undefined) return [];
  const info = JSON.parse(said) as {
    components?: {
      name: string;
      fromHost: boolean;
      schema: { fields: { name: string; type: string }[] };
      defaults?: Record<string, number | string | boolean>;
    }[];
  };
  return (info.components ?? [])
    .filter((one) => !one.fromHost)
    .map((one) => ({
      name: one.name,
      path,
      fields: one.schema.fields.map((field) => ({
        name: field.name,
        type: field.type,
        default: one.defaults?.[field.name] ?? null,
      })),
    }));
}

const textUrl = (code: string): string => {
  // platform: feature probe — Node makes such an address and then cannot import it
  const page = typeof window !== 'undefined' && typeof URL.createObjectURL === 'function';
  if (page) return URL.createObjectURL(new Blob([code], { type: 'text/javascript' }));
  const bytes = new TextEncoder().encode(code);
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return `data:text/javascript;base64,${btoa(binary)}`;
};

/** A compiled script with its functions ready to be called. */
export interface LinkedScript {
  readonly path: string;
  readonly module: DriftModule;
}

/** Load compiled scripts as modules, each with the ones it imports. */
export async function linkScripts(scripts: readonly CompiledScript[]): Promise<LinkedScript[]> {
  if (scripts.length === 0) return [];
  const { loadModule } = await import('driftscript');
  const urls = new Map<string, string>();
  const linked: LinkedScript[] = [];
  try {
    for (const one of scripts) {
      const code = one.code.replace(
        /^(import [^;]*? from )"([^"]+)\.drs";$/gm,
        (whole, head: string, specifier: string) => {
          const path = resolveScript(specifier, one.path);
          const url = path === null ? undefined : urls.get(path);
          return url === undefined ? whole : `${head}"${url}";`;
        },
      );
      const url = textUrl(code);
      urls.set(one.path, url);
      const namespace = (await import(/* @vite-ignore */ url)) as Record<string, unknown>;
      linked.push({ path: one.path, module: loadModule(namespace) });
    }
  } finally {
    for (const url of urls.values()) if (url.startsWith('blob:')) URL.revokeObjectURL(url);
  }
  return linked;
}
