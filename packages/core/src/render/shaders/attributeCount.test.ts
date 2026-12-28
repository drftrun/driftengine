import { expect, it } from 'vitest';
import { clothBound } from './clothBinding.ts';
import * as depth from './depth.ts';
import { stripShaderComments } from '../../build/shaderComments.ts';
import { flatVert } from './flat/index.ts';
import { fourJoints } from './jointPairs.ts';
import { skinEight } from './skinning.ts';

/**
 * Sixteen is all WebGL2 promises a vertex shader, and **some drivers count the numbers a shader is given for nothing as
 * one each**: `gl_InstanceID` and `gl_VertexID`. A program with all sixteen of its own and one of those links on every
 * computer this engine is made on, and on such a phone does not: `Too many attributes (gl_InstanceID)`.
 *
 * **What is only declared counts as well.** The rules of the language have every input looked at before those nobody reads
 * are left out, so one behind a switch that is off takes its place all the same.
 */
const MOST = 16;

/** Without what a switch that is off leaves out, which a driver counts nothing of. */
function compiled(source: string): string {
  let code = source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
  for (const [, name] of [...code.matchAll(/const bool (\w+) = false;/g)])
    for (let at = code.indexOf(`if (${name})`); at >= 0; at = code.indexOf(`if (${name})`)) {
      const open = code.indexOf('{', at);
      const ends = code.indexOf(';', at);
      let end = ends + 1;
      if (open >= 0 && open < ends) {
        let depth = 0;
        for (end = open; end < code.length; end += 1) {
          if (code[end] === '{') depth += 1;
          if (code[end] === '}') depth -= 1;
          if (depth === 0) break;
        }
        end += 1;
      }
      code = code.slice(0, at) + code.slice(end);
    }
  return code;
}

/** What a program takes from outside for each vertex: every input it declares, and those it is given and reads. */
function inputsOf(source: string): string[] {
  const code = compiled(source);
  const own = [...code.matchAll(/^\s*(?:layout\s*\([^)]*\)\s*)?in\s+\w+\s+(\w+)\s*;/gm)].map(
    (one) => one[1] as string,
  );
  /* A function nobody calls is not compiled: what is given is counted where the call is. */
  const calledOnly = code.replace(/[\w ]+clothPlace\([^)]*\)\s*\{[\s\S]*?\n\}/g, (body) =>
    /= clothPlace\(/.test(code) ? body : '',
  );
  return [...own, ...['gl_InstanceID', 'gl_VertexID'].filter((name) => calledOnly.includes(name))];
}

/* As `build/shaderComments.test.ts` declares it, for modules that are run and not read. */
declare global {
  interface ImportMeta {
    glob(
      patterns: readonly string[],
      options: { eager: true },
    ): Record<string, Record<string, unknown>>;
  }
}
const modules = import.meta.glob(['./**/*.ts', '!./**/*.test.ts', '!./generated/**'], {
  eager: true,
});

const programs = new Map<string, string>();
for (const [path, exported] of Object.entries(modules))
  for (const [name, value] of Object.entries(exported))
    if (typeof value === 'string' && value.includes('gl_Position') && value.includes('void main'))
      programs.set(`${path} ${name}`, value);
for (const morphed of [false, true])
  for (const eight of [false, true])
    for (const cloth of [false, true]) {
      const plain = flatVert({ skinned: true, morphed, instanced: false });
      const many = eight ? skinEight(plain) : plain;
      programs.set(
        `skinned${eight ? ' by eight' : ''}${morphed ? ', morphed' : ''}${cloth ? ', in cloth' : ''}`,
        cloth ? clothBound(many) : many,
      );
    }
programs.set('cast by eight, in cloth', clothBound(skinEight(depth.DEPTH_SKINNED_VERT)));
programs.set('morphed', flatVert({ skinned: false, morphed: true, instanced: false }));
programs.set('instanced', flatVert({ skinned: false, morphed: false, instanced: true }));
programs.set(
  'instanced, animated',
  flatVert({ skinned: false, morphed: false, instanced: true, animated: true }),
);

it('NO VERTEX SHADER ASKS FOR MORE THAN A PHONE HAS, with the numbers it is given counted', () => {
  expect(programs.size).toBeGreaterThan(30);
  /* The counting itself: all sixteen, and one that reads the number of its vertex. */
  expect(inputsOf(programs.get('instanced') as string)).toHaveLength(16);
  expect(inputsOf(programs.get('skinned') as string)).toHaveLength(16);
  expect(inputsOf(fourJoints(programs.get('skinned') as string))).toHaveLength(14);
  expect(inputsOf(fourJoints(programs.get('skinned, in cloth') as string))).toHaveLength(15);
  /* As `shader.ts` compiles each, and as a build ships it, whose shaders have no comments left. */
  const over = [...programs]
    .flatMap(([name, source]) => [
      [name, source] as const,
      [`${name}, as it is shipped`, stripShaderComments(source)] as const,
    ])
    .map(([name, source]) => `${name}: ${inputsOf(fourJoints(source)).length}`)
    .filter((one) => Number(one.split(': ').at(-1)) > MOST);
  expect(over).toEqual([]);
});
