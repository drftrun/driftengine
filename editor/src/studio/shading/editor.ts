/** A shader open: its words on one side, and on the other what it looks like, with its settings to try. */
import { shaderKinds } from '@driftengine/game';
import type { ComponentData, CompiledShader } from '@driftengine/game';
import type { CodeEditor } from '../panels/code.ts';
import { controlFor } from '../panels/fieldControl.ts';
import type { ControlContext } from '../panels/fieldControl.ts';
import type { Session } from '../session.ts';
import { fill, h } from '../ui/dom.ts';
import { icon } from '../ui/icons.ts';
import { row } from '../ui/controls.ts';
import { tell } from '../ui/popover.ts';
import { ON } from './preview.ts';
import type { On, ShaderPreview } from './preview.ts';

const KIND = { surface: 'a surface', picture: 'a picture over the screen', sky: 'a sky' } as const;

/** `editor` is the words, which is the same one scripts and code are written in. */
export function shaderEditor(
  session: Session,
  editor: CodeEditor,
  preview: () => ShaderPreview,
  context: ControlContext,
  /** Put the component on something in the scene, or in the scene by itself. */
  use: (shader: CompiledShader, settings: ComponentData) => void,
): CodeEditor {
  const { path } = editor;
  let on: On = 'ball';
  const settings: Record<string, ComponentData[string]> = {};
  const side = h('aside', { class: 'shade-side', attrs: { 'aria-label': 'How it looks' } });
  const stage = h('div', { class: 'shade-stage' });
  const fields = h('div', { class: 'rows' });
  const ways = h('div', { class: 'shade-on', role: 'group', attrs: { 'aria-label': 'Shown on' } });
  const status = h('p', { class: 'empty shade-said', role: 'status' });
  const put = h('button', { class: 'button is-main' });
  const now = (): CompiledShader | undefined =>
    session.shaders.shaders.find((one) => one.path === path);

  const drawFields = (shader: CompiledShader): void => {
    const [kind] = shaderKinds([shader]);
    fill(
      fields,
      (kind?.fields ?? []).map((field) => {
        const value = settings[field.name] ?? field.default;
        return row(
          { label: field.label, help: field.help },
          controlFor(field, value, context, (next) => {
            settings[field.name] = next;
            preview().set({ ...settings });
          }),
          field.kind === 'vector',
        );
      }),
    );
  };
  let shown: CompiledShader | undefined;
  const draw = (): void => {
    const shader = now();
    const wrong = session.shaders.problems.filter((one) => one.path === path);
    status.classList.toggle('is-bad', wrong.length > 0);
    status.textContent =
      wrong.length > 0
        ? `Line ${wrong[0]?.line}: ${wrong[0]?.message}${shader === undefined ? '' : ' What you see is the last that was right.'}`
        : shader === undefined
          ? ''
          : `${shader.name} is ${KIND[shader.kind]}. Both WebGPU and WebGL2 take it.`;
    put.disabled = shader === undefined;
    ways.hidden = shader?.kind !== 'surface';
    if (shader === undefined || (shader === shown && preview().element.parentElement === stage))
      return;
    shown = shader;
    put.replaceChildren(
      icon('add', 14),
      shader.kind === 'surface' && session.selection.length > 0
        ? 'Put it on what is picked'
        : 'Put it in the scene',
    );
    stage.replaceChildren(preview().element);
    void preview()
      .show(shader, on, { ...settings })
      .catch((error: unknown) =>
        tell(error instanceof Error ? error.message : String(error), 'bad'),
      );
    drawFields(shader);
  };
  fill(
    ways,
    (Object.keys(ON) as On[]).map((one) => {
      const button: HTMLButtonElement = h(
        'button',
        {
          class: 'chip',
          attrs: { 'aria-pressed': String(one === on) },
          on: {
            click: () => {
              on = one;
              for (const each of ways.children)
                each.setAttribute('aria-pressed', String(each === button));
              shown = undefined;
              draw();
            },
          },
        },
        ON[one],
      );
      return button;
    }),
  );
  put.addEventListener('click', () => {
    const shader = now();
    if (shader !== undefined) use(shader, { ...settings });
  });
  fill(
    side,
    stage,
    h('div', { class: 'shade-about' }, ways, status, fields),
    h('div', { class: 'shade-do' }, put),
  );
  const drops = [
    session.on('shaders', draw),
    session.on('select', () => ((shown = undefined), draw())),
  ];
  /* The outer one is what the inner one is measured by: beside one another where there is room, and under one another on a phone. */
  const element = h(
    'div',
    { class: 'shade-room' },
    h('div', { class: 'shade' }, editor.element, side),
  );
  /* It comes into the window a moment after it is made, and takes the picture from whichever had it. */
  const seen = new IntersectionObserver((all) => all.some((one) => one.isIntersecting) && draw());
  seen.observe(element);
  void session.shade().then(draw);
  return {
    ...editor,
    element,
    dispose: () => {
      for (const drop of drops) drop();
      seen.disconnect();
      editor.dispose();
    },
  };
}
