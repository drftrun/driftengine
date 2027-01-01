/**
 * Keep the engine's shader commentary out of the bundle a consumer ships.
 *
 * **Build-time code.** It is not part of the runtime barrel and no game imports it; a
 * consuming game's bundler configuration does. See AGENTS.md on where non-runtime code
 * lives.
 *
 * The GLSL in `src/render/shaders/` is written inside template literals, which are
 * *strings*: a minifier renames every identifier around them and does not touch a byte
 * inside. So every consumer ships each shader exactly as it was authored, comments and
 * all — and these shaders are heavily commented, because the reasoning behind a term is
 * the part that is expensive to reconstruct.
 *
 * Measured on a production consumer that links 28 programs: 107 KB of a 300 KB chunk is
 * GLSL, and 62 KB of that is commentary. Stripping it took the chunk from 98 KB to 73 KB
 * gzipped. So this is a payload win of about a quarter as well as the point of the
 * exercise, and the two arguments are independent — either one would justify it.
 *
 * What it deliberately does not do is obscure the shaders. They still compile from
 * readable GLSL, because a shader that cannot be read in a driver's error log is a shader
 * that cannot be debugged in the field. What leaves is the prose.
 */

/** A Vite plugin, described structurally so the engine takes no bundler dependency. */
export interface ShaderCommentPlugin {
  name: string;
  apply: 'build';
  enforce: 'pre';
  transform(code: string, id: string): { code: string; map: null } | null;
}

export interface ShaderCommentOptions {
  /**
   * Which modules hold GLSL.
   *
   * Defaults to any module under a `shaders/` directory, which is where the engine keeps
   * them however it has been vendored — `node_modules/@driftengine/core/src/render/shaders`
   * for a symlinked consumer, `src/vendor/driftengine/render/shaders` for a copied one.
   * A consumer with GLSL of its own can widen it.
   */
  include?: (id: string) => boolean;
}

/**
 * What only shader code has: a stage's own words, or a function or a declaration of its types. A shader
 * is assembled from pieces, and a piece that is three functions has none of the first kind; asking for
 * those alone left most of the lit shader's commentary in every consumer's bundle.
 */
const GLSL_MARKERS = ['#version', 'void main', 'uniform ', 'layout('];
const SHADER_CODE =
  /\b(?:void|float|int|uint|bool|[iu]?vec[234]|mat[234])\s+\w+\s*[(=;]|\bfn\s+\w+\s*\(|\b(?:var|let|const)(?:<[^>]*>)?\s+\w+\s*[:=]/;

function isShader(span: string): boolean {
  return GLSL_MARKERS.some((marker) => span.includes(marker)) || SHADER_CODE.test(span);
}

const DEFAULT_INCLUDE = (id: string): boolean => id.includes('/shaders/');

/**
 * A template literal, read with its escapes: a backtick after a backslash is part of the
 * text, not the literal's end.
 *
 * **It was `` `[^`]*` `` until 4.8.5**, which paired the escaped backticks that quote an
 * identifier inside a comment. A `//` comment quoting one then ended its "span" halfway, the
 * line comment's match ran on through the backslash and the span's closing backtick, and the
 * rest of the comment reached the compiler as code. Every lit shader a consumer built with
 * this plugin failed to compile on WebGL2 from 4.4.0, when such a comment arrived, and the
 * WebGPU path, which never meets this GLSL, hid it.
 */
const TEMPLATE_LITERAL = /`(?:[^`\\]|\\[\s\S])*`/g;

/**
 * Strip the comments from every GLSL template literal in a module's source.
 *
 * Template literals are found by regex rather than by parsing TypeScript. That is right
 * for a file which is mostly one GLSL string and wrong in general — a stray backtick
 * inside an ordinary string would pair with the wrong partner and the "span" would be
 * code. Two things keep that from mattering: a span is only touched if it contains a GLSL
 * marker, and `shaderComments.test.ts` runs this over every shader module in the
 * repository and checks the result. The corpus is the real guard; the checks below are
 * the cheap one.
 */
export function stripShaderComments(source: string): string {
  let changed = false;
  const out = source.replace(TEMPLATE_LITERAL, (span) => {
    if (!isShader(span)) return span;
    const stripped = stripComments(span);
    if (stripped === span) return span;
    changed = true;
    return stripped;
  });
  if (!changed) return source;
  return isIntact(source, out) ? out : source;
}

/**
 * A comment of either kind, in one pass, so whichever opens first is the comment: a `/*`
 * inside a line comment opens nothing, and a `//` inside a block comment is prose. A line
 * comment ends at a newline, written or escaped, and takes a backslash's pair with it, so a
 * quoted identifier's escaped backtick leaves inside the comment it belongs to.
 */
const COMMENT = /\/\*[\s\S]*?\*\/|\/\/(?:[^\n\\]|\\[^n])*/g;

/**
 * Comments out, without joining the tokens either side.
 *
 * A block comment becomes a single space rather than nothing: deleting it outright can
 * weld the identifier before it to the one after, turning two tokens into one. A line
 * comment keeps its newline for the same reason, and because a preprocessor directive
 * must own its line.
 *
 * A comment containing an interpolation is left alone. Nothing in the engine writes one,
 * but removing it would delete a value the shader is assembled from, and that failure is
 * a shader which compiles and is subtly wrong rather than one which does not compile.
 */
function stripComments(span: string): string {
  return (
    span
      .replace(COMMENT, (comment) =>
        comment.includes('${') ? comment : comment.startsWith('/*') ? ' ' : '',
      )
      .replace(/[ \t]+$/gm, '')
      /* The blank lines the comments left behind, and what stands before a line: 30,000 letters of core's. */
      .replace(/\$\{[^}]*\}|\n[ \t\n]+/g, (found) => (found.startsWith('$') ? found : '\n'))
  );
}

/**
 * The source with only the comments that cannot be anything else taken out: a line that
 * opens with `//`, and a block comment that opens a line. Cruder than `COMMENT` on purpose,
 * because it is the reading the strip is checked against: a marker it still finds is in code
 * and must survive, and a marker only the prose carried — "a branch on a uniform is uniform
 * control flow" — is not asked to.
 */
function plainCode(text: string): string {
  return text.replace(/^[ \t]*\/\*[\s\S]*?\*\//gm, '').replace(/^[ \t]*\/\/[^\n]*/gm, '');
}

/** How many template literals a source opens and closes: its unescaped backticks. */
function boundaries(text: string): number {
  return (text.match(/\\[\s\S]|`/g) ?? []).filter((token) => token === '`').length;
}

/**
 * The three things whose loss would be silent.
 *
 * Every `${...}` must survive unchanged and in order — those are the values a shader is
 * assembled from, and a missing one is a program that still compiles and is wrong. Every
 * GLSL marker in the code must still be there, which catches a span that was gutted rather
 * than trimmed; until 4.8.5 that asked for every marker anywhere, prose included, and so
 * refused a correct strip of the lit shader's three modules, whose only `uniform ` is in a
 * sentence. And the module must open and close as many literals as it did, which is what a
 * strip cutting through a literal's end changes — the 4.4.0 defect, caught here in every
 * consumer's build rather than only in this repository's corpus. None of the three can
 * prove the transform was correct; all are cheap, and the failure mode is to ship the
 * comments, which costs bytes and nothing else.
 */
function isIntact(before: string, after: string): boolean {
  const interpolations = (text: string): string => (text.match(/\$\{[^}]*\}/g) ?? []).join('\0');
  if (interpolations(before) !== interpolations(after)) return false;
  if (boundaries(before) !== boundaries(after)) return false;
  const code = plainCode(before);
  return GLSL_MARKERS.every((marker) => !code.includes(marker) || after.includes(marker));
}

/**
 * The plugin, for a consumer's bundler configuration.
 *
 * **The engine's own packages are published with this done already**, by `scripts/build.mjs`: a page that
 * installs them needs no plugin, and this is for a bundle made from their source, or for shaders of a
 * consumer's own.
 *
 * `apply: 'build'` so a dev server serves the shaders as written — that is where they are
 * read and edited, and a stripped shader in devtools would cost exactly the debuggability
 * this is careful to preserve everywhere else. `enforce: 'pre'` so it sees the module's
 * own source rather than something another plugin has already rewritten.
 */
export function shaderCommentStripper(options: ShaderCommentOptions = {}): ShaderCommentPlugin {
  const include = options.include ?? DEFAULT_INCLUDE;
  return {
    name: 'driftengine:strip-shader-comments',
    apply: 'build',
    enforce: 'pre',
    transform(code: string, id: string) {
      if (!include(id)) return null;
      const stripped = stripShaderComments(code);
      return stripped === code ? null : { code: stripped, map: null };
    },
  };
}
