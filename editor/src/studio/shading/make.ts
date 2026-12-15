/**
 * The shaders of a project as somebody types them: made ready for both backends, and asked of both compilers whether they are
 * right, whichever of the two this browser draws with. A game goes to people with either.
 */
import { askedOfWebgl2, compileShader, loadTranslator } from '@driftengine/game';
import type { CompiledShader, CompiledShaders, ShaderProblem, Translate } from '@driftengine/game';

let context: WebGL2RenderingContext | null | undefined;

/** What WebGL2's own compiler says of one, each of its errors on the line it was written on. */
function askWebgl2(path: string, text: string): ShaderProblem[] {
  context ??=
    typeof OffscreenCanvas === 'undefined' ? null : new OffscreenCanvas(1, 1).getContext('webgl2');
  const asked = askedOfWebgl2(path, text);
  if (asked === null || context === null) return [];
  const shader = context.createShader(context.FRAGMENT_SHADER);
  if (shader === null) return [];
  context.shaderSource(shader, asked.text);
  context.compileShader(shader);
  const right = context.getShaderParameter(shader, context.COMPILE_STATUS) === true;
  const log = right ? '' : (context.getShaderInfoLog(shader) ?? '');
  context.deleteShader(shader);
  if (right || context.isContextLost()) return [];
  const last = text.split('\n').length;
  const said = log.split('\n').flatMap((one) => {
    const found = /ERROR:\s*\d+:(\d+):\s*(.*)$/.exec(one);
    if (found === null) return [];
    const [, line, message] = found as unknown as [string, string, string];
    return [
      {
        path,
        line: Math.max(1, Math.min(last, Number(line) - asked.before)),
        message: message.replace(/\bown_(\w+)/g, '$1').trim(),
        by: 'webgl2' as const,
      },
    ];
  });
  return said.length > 0 ? said : [{ path, line: 1, message: log.trim(), by: 'webgl2' }];
}

interface Kept {
  readonly text: string;
  readonly problems: readonly ShaderProblem[];
  /** The last that was right. It goes on being drawn while somebody is in the middle of a word. */
  readonly shader: CompiledShader | null;
}

export class ShaderMaker {
  private readonly kept = new Map<string, Kept>();
  private translate: Promise<Translate> | null = null;

  /** Make every one that changed. */
  async make(files: Readonly<Record<string, string>>): Promise<CompiledShaders> {
    for (const path of this.kept.keys()) if (files[path] === undefined) this.kept.delete(path);
    const changed = Object.entries(files).filter(
      ([path, text]) => this.kept.get(path)?.text !== text,
    );
    if (changed.length > 0) {
      const translate = await (this.translate ??= loadTranslator());
      for (const [path, text] of changed) {
        const { shader, problems } = compileShader(path, text, translate);
        /* What is wrong in the words themselves is said once, and not again by two compilers. */
        const all = shader === null ? problems : [...askWebgl2(path, text), ...problems];
        this.kept.set(path, {
          text,
          problems: all,
          shader:
            shader !== null && all.length === 0 ? shader : (this.kept.get(path)?.shader ?? null),
        });
      }
    }
    const shaders: CompiledShader[] = [];
    const problems: ShaderProblem[] = [];
    for (const path of Object.keys(files).sort()) {
      const one = this.kept.get(path);
      problems.push(...(one?.problems ?? []));
      const same = shaders.find((each) => each.type === one?.shader?.type);
      if (same !== undefined)
        problems.push({
          path,
          line: 1,
          message: `It is called the same as ${same.path}. Call the file something else.`,
        });
      else if (one?.shader != null) shaders.push(one.shader);
    }
    return { shaders, problems };
  }
}
