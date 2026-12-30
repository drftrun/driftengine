/** GLSL as the board of nodes needs to know it. */
import type { Drawn, FlowLanguage } from '../change.ts';
import { NotDrawn } from '../change.ts';
import type { PinType } from '../types.ts';
import { lightOf } from './color.ts';
import { EMPTY } from './known.ts';
import { readShaderFlows } from './read.ts';

const SEVERAL: Readonly<Partial<Record<PinType, string>>> = {
  pair: 'vec2',
  three: 'vec3',
  four: 'vec4',
};
/** A whole number as GLSL wants one that is not counted with. */
const number = (text: string): string => (/^-?\d+$/.test(text) ? `${text}.0` : text);
const NUMBER = /^-?(?:\d+\.?\d*|\.\d+)$/;

/** `5` where a number is wanted, `0.5` or `#ff8800` where a colour is, as GLSL has them. A colour is written as light, which is what a shader works with. */
function said(text: string, type: PinType): string {
  if (/^#[0-9a-f]{6}$/i.test(text)) {
    const parts = lightOf(text).map((one) => number(String(one)));
    return type === 'number'
      ? parts[0]!
      : `${type === 'four' ? 'vec4' : 'vec3'}(${parts.join(', ')}${type === 'four' ? ', 1.0' : ''})`;
  }
  const whole = SEVERAL[type];
  const all = text.split(',').map((one) => one.trim());
  if (whole !== undefined && all.every((one) => NUMBER.test(one)))
    return `${whole}(${all.map(number).join(', ')})`;
  return number(text);
}

/** A setting goes under the ones there are, by a name none of them has, and lies beside the shader until it is joined. */
function begin(drawn: Drawn, source: string): Drawn {
  const [, name] = /^uniform\s+\w+\s+(\w+)/.exec(source) ?? [];
  if (name === undefined) throw new NotDrawn('A shader is one function, and has settings.');
  const taken = new Set(drawn.source.match(/[A-Za-z_]\w*/g) ?? []);
  let own = name;
  for (let k = 2; taken.has(own); k += 1) own = `${name}${k}`;
  const line = source.replace(name, own);
  const last = [...drawn.source.matchAll(/^[ \t]*uniform\b[^\n]*(?:\n|$)/gm)].at(-1);
  const head = /^(?:[ \t]*\/\/[^\n]*\n|[ \t]*\n)*/.exec(drawn.source)?.[0].length ?? 0;
  const at = last === undefined ? head : last.index + last[0].length;
  const text = `${drawn.source.slice(0, at)}${line}\n${last === undefined ? '\n' : ''}${drawn.source.slice(at)}`;
  const id = Math.max(0, ...drawn.loose.map((one) => one.id)) + 1;
  const isPicture = /^uniform\s+sampler2D/.test(source);
  return {
    source: text,
    loose: [
      ...drawn.loose,
      { id, kind: 'value', source: isPicture ? `texture(${own}, vec2(0.0)).rgb` : own },
    ],
  };
}

export const GLSL: FlowLanguage = {
  read: readShaderFlows,
  empty: (type) => EMPTY[type] ?? '0.0',
  said,
  begin,
  needs: { picture: 'It has to be told which picture. Join it to another one instead.' },
};
