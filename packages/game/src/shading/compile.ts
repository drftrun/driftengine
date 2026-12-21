/** Every shader of a project made ready to draw with, and what is wrong with those that are not. */
import { component, field } from '../code/component.ts';
import type { ComponentKind } from '../project/componentTable.ts';
import type { OwnField } from '../code/component.ts';
import { readShader } from './read.ts';
import type { Setting, ShaderKind, ShaderProblem } from './read.ts';
import { partOf } from './part.ts';
import { surfaceAlone, surfaceText, wholeText } from './write.ts';

/** One that can be drawn with. All of it is data, so that a game carries what was made and not what makes it. */
export interface CompiledShader {
  readonly path: string;
  readonly type: string;
  readonly name: string;
  readonly about: string;
  readonly kind: ShaderKind;
  readonly settings: readonly Setting[];
  /** Whether it says how much of what is behind it is seen: it is drawn after everything that hides something. */
  readonly clear: boolean;
  readonly glsl: string;
  /** Null where nobody has translated it: it is then drawn on WebGL2 alone. */
  readonly wgsl: string | null;
}

/** Every shader of a project that could be made, and what is wrong with the rest. */
export interface CompiledShaders {
  readonly shaders: readonly CompiledShader[];
  readonly problems: readonly ShaderProblem[];
}

/** naga says where by a line and what by the line before it. */
function nagaSaid(path: string, error: unknown, before: number, lines: number): ShaderProblem {
  const text = error instanceof Error ? error.message : String(error);
  const at = /glsl:(\d+):\d+/.exec(text);
  const line = at === null ? 1 : Number(at[1]) - before;
  const message = (text.split('\n').find((one) => one.trim() !== '') ?? text)
    .replace(/^\s*error:\s*/i, '')
    /* Names are given a beginning of their own on the way, which nobody wrote. */
    .replace(/\bown_(\w+)/g, '$1');
  return { path, line: Math.max(1, Math.min(lines, line)), message, by: 'webgpu' };
}

/** A whole fragment shader in GLSL 4.50, as WGSL. It throws what is wrong with it. `loadTranslator` has one. */
export type Translate = (glsl: string) => string;

/** Make one. Without a translator it is made for WebGL2 alone. */
export function compileShader(
  path: string,
  text: string,
  translate: Translate | null,
): { readonly shader: CompiledShader | null; readonly problems: readonly ShaderProblem[] } {
  const read = readShader(path, text);
  if (!('kind' in read)) return { shader: null, problems: read };
  const { type, name, about, kind, settings } = read;
  const glsl = kind === 'surface' ? surfaceText(read).text : wholeText(read, 'webgl2').text;
  const said = read.body.replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*/g, ' ');
  const clear = kind === 'surface' && /\.alpha\s*[-+*/]?=[^=]/.test(said);
  const made = { path, type, name, about, kind, settings, clear, glsl };
  if (translate === null) return { shader: { ...made, wgsl: null }, problems: [] };
  const whole = kind === 'surface' ? surfaceAlone(read, 'webgpu') : wholeText(read, 'webgpu');
  try {
    const wgsl = translate(whole.text);
    return {
      shader: {
        ...made,
        wgsl:
          kind === 'surface'
            ? partOf(wgsl, 'surfaceCode', [
                'customPicture',
                'customPictureOf',
                'customPictureLod',
                'customPictureGrad',
              ])
            : wgsl,
      },
      problems: [],
    };
  } catch (error) {
    const problem = nagaSaid(path, error, whole.before, text.split('\n').length);
    /* It may still draw on WebGL2, whose compiler has its own say. */
    return { shader: { ...made, wgsl: null }, problems: [problem] };
  }
}

/** Every shader of a project. Two that would be the same component are said, and the second is left out. */
export function compileShaders(
  files: Readonly<Record<string, string>>,
  translate: Translate | null,
): CompiledShaders {
  const shaders: CompiledShader[] = [];
  const problems: ShaderProblem[] = [];
  for (const path of Object.keys(files).sort()) {
    const made = compileShader(path, files[path] as string, translate);
    problems.push(...made.problems);
    if (made.shader === null) continue;
    const same = shaders.find((one) => one.type === made.shader?.type);
    if (same !== undefined)
      problems.push({
        path,
        line: 1,
        message: `It is called the same as ${same.path}: ${same.type}.`,
      });
    else shaders.push(made.shader);
  }
  return { shaders, problems };
}

/** The program WebGL2 is to be asked about, for whoever has a context to ask. */
export function askedOfWebgl2(
  path: string,
  text: string,
): { readonly text: string; readonly before: number } | null {
  const read = readShader(path, text);
  if (!('kind' in read)) return null;
  return read.kind === 'surface' ? surfaceAlone(read, 'webgl2') : wholeText(read, 'webgl2');
}

const DOES: Readonly<Record<ShaderKind, string>> = {
  surface: 'What this thing is made of, drawn by a shader of this game.',
  picture:
    'Drawn over the whole screen by a shader of this game, for as long as this thing is shown.',
  sky: 'The sky, drawn by a shader of this game for as long as this thing is shown.',
};

const fieldFor = (one: Setting): OwnField => {
  const within = {
    ...(one.min === undefined ? {} : { min: one.min }),
    ...(one.max === undefined ? {} : { max: one.max }),
    ...(one.min !== undefined && one.max !== undefined && one.type === 'number'
      ? { step: Math.max(0.001, Number(((one.max - one.min) / 200).toPrecision(1))) }
      : {}),
  };
  switch (one.type) {
    case 'number':
      return field.number(Number(one.value), one.help, within);
    case 'integer':
      return field.integer(Number(one.value), one.help, within);
    case 'toggle':
      return field.toggle(one.value === true, one.help);
    case 'color':
      return field.color(String(one.value), one.help);
    case 'vector':
      return field.vector(
        one.value as unknown as readonly [number, number, number],
        one.help,
        within,
      );
    case 'picture':
      return field.asset(null, one.help, { asset: 'image' });
  }
};

/** Each shader as the component a thing wears it by, with its settings for fields. */
export const shaderKinds = (
  shaders: readonly Pick<CompiledShader, 'type' | 'name' | 'about' | 'kind' | 'settings'>[],
): ComponentKind[] =>
  shaders.map((one) =>
    component(one.type, {
      label: one.name,
      help: one.about === '' ? DOES[one.kind] : `${one.about} ${DOES[one.kind]}`,
      fields: {
        ...Object.fromEntries(one.settings.map((each) => [each.name, fieldFor(each)])),
        ...(one.kind === 'picture'
          ? {
              amount: field.number(1, 'How much of it there is: 0 is the picture as it was.', {
                min: 0,
                max: 1,
                step: 0.01,
              }),
            }
          : {}),
      },
    }),
  );

/** The components of a project's shaders as their files say them, for whoever only checks or runs a game and draws nothing. */
export const kindsOfShaders = (files: Readonly<Record<string, string>>): ComponentKind[] =>
  shaderKinds(
    Object.entries(files).flatMap(([path, text]) => {
      const read = readShader(path, text);
      return 'kind' in read ? [read] : [];
    }),
  );
