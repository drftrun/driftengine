/**
 * A generated shader's permutations, stored once, and handed over as no more than a pipeline uses.
 *
 * **A compiler drops the code of a switch that is off, and reads all of it first.** The lit fragment
 * stage whole is 160 KB of WGSL, with every feature a material can ask for behind a `const bool` the
 * pipeline sets; a browser spent 78 ms parsing it as it was and 158 more building a pipeline, for a box
 * with none of them. What a pipeline switches is known before its module is made, so the lines an off
 * switch would never run are left out of the text, with the functions nothing left calls, and the module
 * is a third the size and compiles in half the time.
 *
 * `scripts/wgsl/compact.mjs` decides which lines those are, when the file is generated, and has naga read
 * every shader back whole and cut. Nothing here reads WGSL: it copies the pieces whose conditions hold.
 */

/** A file's shaders as `storeShaders` writes them. */
export interface ShaderStore {
  /** Lines of WGSL, each piece once. */
  readonly texts: readonly string[];
  /** One of `texts` spelled out, in a package as it is published, where they are said with phrases. See `packed.ts`. */
  readonly text?: (at: number) => string;
  /** Conditions: `+NAME` a switch on, `-NAME` one off, every one of them needed; '' for always. */
  readonly needs: readonly string[];
  /**
   * Functions and declarations. `body` is indices into `texts`, with `RUN` and an index into `needs`
   * before each run of them; `calls` is pairs of a condition and the name of a function it calls.
   */
  readonly items: readonly {
    readonly name: string;
    readonly body: readonly number[];
    readonly calls: readonly (number | string)[];
  }[];
}

/** Opens a run of lines in a function's body. See `ShaderStore.items`. */
const RUN = -1;
/** The condition of a local nothing uses: in the whole text, and in no cut of it. */
const UNUSED = 'unused';

/** One shader with permutations. */
export interface StoredShader {
  /** Each permutation's whole text, joined the first time it is read and kept. */
  readonly whole: Readonly<Record<string, string>>;
  /**
   * A permutation with only the switches in `on` on: the rest must be false where the pipeline is made,
   * since their code is not there. Not kept, because a shader module is (`shaderModules.ts`).
   */
  cut(variant: string, on: ReadonlySet<string>): string;
}

/** The shader whose permutations `tables` lists, each the indices of its items in order. */
export function storedShader(
  store: ShaderStore,
  tables: Readonly<Record<string, readonly number[]>>,
): StoredShader {
  const whole: Record<string, string> = {};
  for (const [variant, table] of Object.entries(tables)) {
    let text: string | null = null;
    Object.defineProperty(whole, variant, {
      enumerable: true,
      get: () => (text ??= assemble(store, table, null)),
    });
  }
  return {
    whole,
    cut(variant, on) {
      const table = tables[variant];
      if (table === undefined) throw new Error(`storedShader: no permutation "${variant}"`);
      return assemble(store, table, on);
    },
  };
}

function holds(need: string, on: ReadonlySet<string> | null): boolean {
  if (need === '' || on === null) return true;
  if (need === UNUSED) return false;
  for (const want of need.split(' ')) {
    if (on.has(want.slice(1)) !== want.startsWith('+')) return false;
  }
  return true;
}

function assemble(
  store: ShaderStore,
  table: readonly number[],
  on: ReadonlySet<string> | null,
): string {
  const { texts, items } = store;
  const runs = store.needs.map((need) => holds(need, on));
  const live = new Set<number>();
  if (on === null) {
    for (const at of table) live.add(at);
  } else {
    const named = new Map<string, number>();
    for (const at of table) {
      const name = items[at]?.name ?? '';
      if (name === '') live.add(at);
      else named.set(name, at);
    }
    const reached: (number | undefined)[] = [named.get('main')];
    while (reached.length > 0) {
      const at = reached.pop();
      if (at === undefined || live.has(at)) continue;
      live.add(at);
      const calls = items[at]?.calls ?? [];
      for (let i = 0; i < calls.length; i += 2) {
        if (runs[calls[i] as number]) reached.push(named.get(calls[i + 1] as string));
      }
    }
  }
  const out: string[] = [];
  for (const at of table) {
    if (!live.has(at)) continue;
    const body = items[at]?.body ?? [];
    let running = true;
    for (let i = 0; i < body.length; i += 1) {
      const piece = body[i] as number;
      if (piece === RUN) {
        i += 1;
        running = runs[body[i] as number] ?? false;
      } else if (running) {
        out.push(store.text?.(piece) ?? (texts[piece] as string));
      }
    }
  }
  const text = out.join('\n');
  return on === null ? text : reachable(text.split('\n')).join('\n');
}

/** A statement nothing after it in its block is run behind. */
const EXIT = /^(return\b.*|break|continue);$/;

interface Block {
  readonly opener: string;
  readonly otherLeft: boolean;
  left: boolean;
}

/**
 * `lines` without what is behind an exit. A switched block that always runs loses its braces, and where
 * it ended in a `return` whatever followed it is then behind a plain one: a browser calls that a mistake,
 * in the console of every game. Two switches can do it between them, so it is only seen here, in the text
 * as it will be compiled.
 *
 * **A loop's `continuing` is not behind a `continue`: it is where a `continue` goes.** Left out, the
 * counter never moves and the loop never ends, which no validator sees. It hung a desktop's GPU once,
 * and `wgsl-share.test.mjs` counts every loop in every cut because of it.
 */
function reachable(lines: readonly string[]): string[] {
  const out: string[] = [];
  /* The blocks open around the line, innermost last: what opened each, and whether it has left. */
  const open: Block[] = [{ opener: '', otherLeft: false, left: false }];
  let skipped = 0;
  for (const line of lines) {
    const block = open[open.length - 1] as Block;
    const closes = line.startsWith('}');
    const opens = line.endsWith('{');
    if (block.left && (skipped > 0 || !closes) && !(skipped === 0 && line === 'continuing {')) {
      /* Behind the exit, up to the end of its block and over whatever blocks are in between. */
      if (opens && !closes) skipped += 1;
      else if (closes && !opens) skipped -= 1;
      continue;
    }
    out.push(line);
    if (closes) {
      open.pop();
      const around = open[open.length - 1] as Block;
      if (opens) open.push({ opener: 'else', otherLeft: block.left, left: false });
      /* Both ways out of an `if` leave, so what comes after it is behind them both. */
      else if (block.opener === 'else' && block.otherLeft && block.left) around.left = true;
    } else if (opens) {
      open.push({ opener: line.startsWith('if') ? 'if' : line, otherLeft: false, left: false });
    } else if (EXIT.test(line)) {
      block.left = true;
    }
  }
  return out;
}
