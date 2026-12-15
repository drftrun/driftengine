/** A new shader: pick what it is to begin as, and it is in the project, ready to be changed. Answers its path. */
import { idFrom } from '@driftengine/game';
import type { Session } from '../session.ts';
import { h } from '../ui/dom.ts';
import { icon } from '../ui/icons.ts';
import type { IconName } from '../ui/icons.ts';
import { openDialog } from '../ui/popover.ts';
import { SHADER_STARTS } from './starts.ts';
import type { ShaderStart } from './starts.ts';

const GROUPS: readonly (readonly [ShaderStart['kind'], string, IconName])[] = [
  ['surface', 'What something is made of', 'shape'],
  ['picture', 'Over the whole screen', 'monitor'],
  ['sky', 'The sky', 'sun'],
];

export function newShader(session: Session): Promise<string | null> {
  return new Promise((resolve) => {
    let answer: string | null = null;
    const begin = (one: ShaderStart): void => {
      const taken = Object.fromEntries(
        Object.keys(session.project.shaders).map((path) => [path.slice(8, -5), true]),
      );
      const id = idFrom(one.id, taken);
      answer = `shaders/${id}.glsl`;
      /* A second of the same is called by its number, since its first line is its name everywhere. */
      const text =
        id === one.id
          ? one.text
          : one.text.replace(/^\/\/ (.*)/, `// $1 ${id.slice(one.id.length + 1)}`);
      session.change({
        label: `Add ${one.label}`,
        edits: [{ set: ['shaders', answer], to: text }],
      });
      open.close();
    };
    const open = openDialog(
      'New shader',
      [
        h(
          'p',
          null,
          'A few lines of GLSL that the graphics card runs for every point. The engine lights what they make, in both WebGPU and WebGL2. Begin with one that works and change it while you watch.',
        ),
        ...GROUPS.flatMap(([kind, title, face]) => [
          h('h3', null, title),
          h(
            'div',
            { class: 'starts is-two' },
            SHADER_STARTS.filter((one) => one.kind === kind).map((one) =>
              h(
                'button',
                { class: 'start', on: { click: () => begin(one) } },
                icon(face, 20),
                h('span', null, h('b', null, one.label), h('small', null, one.about)),
              ),
            ),
          ),
        ]),
      ],
      { wide: true, closed: () => resolve(answer) },
    );
  });
}
