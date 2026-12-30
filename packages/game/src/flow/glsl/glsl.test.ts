import { expect, it } from 'vitest';
import { NotDrawn, begin, join, lay, part, put, remove, write } from '../change.ts';
import type { ChangeOptions, Drawn } from '../change.ts';
import type { Drawing, FlowNode } from '../types.ts';
import { SHADER_SAMPLES } from '../../shading/guide.ts';
import { readShader } from '../../shading/read.ts';
import { GLSL } from './language.ts';
import { shaderOffers } from './offers.ts';
import { readShaderFlows } from './read.ts';

const OPTIONS = { language: GLSL } as unknown as ChangeOptions;
const drawn = (source: string): Drawn => ({ source, loose: [] });
const nodes = (drawing: Drawing): readonly FlowNode[] =>
  drawing.flows.flatMap((flow) => flow.nodes);
const named = (drawing: Drawing, title: string): FlowNode => {
  const node = nodes(drawing).find((one) => one.title === title);
  if (node === undefined)
    throw new Error(
      `no ${title} among ${nodes(drawing)
        .map((one) => one.title)
        .join(', ')}`,
    );
  return node;
};
/** Every wire as `from.pin > to.pin`, by what the nodes are called. */
const wires = (drawing: Drawing): string[] =>
  drawing.flows.flatMap((flow) =>
    flow.wires.map((wire) => {
      const [from, to] = [wire.from, wire.to].map((id) => flow.nodes.find((one) => one.id === id)!);
      return `${from!.title}.${wire.fromPin} > ${to!.title}.${wire.toPin}`;
    }),
  );

const PLAIN = `// Rim
// Bright at its edge.

uniform vec3 tint;   // #35e0b0: its colour
uniform float speed; // 1.5, 0 to 8: how fast it moves

void surface(inout Surface s) {
  float rim = pow(1.0 - dot(s.normal, s.eye), 2.5);
  // Energy.
  s.glow += tint * (rim + 0.1);
}
`;

it('A SHADER IS SEEN AS WHAT IT DOES: a step for each line, its settings and its point by name, and what each is worked out from', () => {
  const drawing = readShaderFlows(PLAIN, []);
  expect(drawing.problem).toBeNull();
  expect(
    nodes(drawing)
      .filter((one) => one.isStep)
      .map(({ title }) => title),
  ).toEqual(['Surface', 'Set rim', 'Add to glow']);
  expect(wires(drawing)).toEqual(
    expect.arrayContaining([
      'Surface.0 > Set rim.0',
      'Set rim.0 > Add to glow.0',
      'Normal.0 > Dot product.0',
      'View direction.0 > Dot product.1',
      'Dot product.0 > −.1',
      '−.0 > Power.0',
      'Power.0 > Set rim.1',
      'Tint.0 > ×.0',
      'Set rim.1 > +.0',
    ]),
  );
  expect(named(drawing, 'Power').inputs[1]).toMatchObject({ name: 'by', text: '2.5' });
  expect([
    named(drawing, 'Tint').outputs[0]?.type,
    named(drawing, 'Dot product').outputs[0]?.type,
    named(drawing, '×').outputs[0]?.type,
  ]).toEqual(['three', 'number', 'three']);
  expect(named(drawing, 'Tint').help).toBe('its colour');
});

it('EVERY SHADER THE GUIDE SHOWS IS SEEN WHOLE, with nothing of it left in words', () => {
  for (const source of Object.values(SHADER_SAMPLES)) {
    const drawing = readShaderFlows(source, []);
    expect(drawing.problem).toBeNull();
    expect(nodes(drawing).filter(({ look }) => look === 'words')).toEqual([]);
  }
});

it('WHAT IT DOES NOT KNOW STAYS IN WORDS AND LOSES NOTHING, and what is after it goes on', () => {
  const drawing = readShaderFlows(
    'vec3 sky(vec3 direction) {\n  float a[2];\n  a[0] = 1.0;\n  do { a[0] += 1.0; } while (a[0] < 3.0);\n  return vec3(a[0]);\n}\n',
    [],
  );
  expect(
    nodes(drawing)
      .filter((one) => one.isStep)
      .map(({ title, sub }) => [title, sub]),
  ).toEqual([
    ['Sky', undefined],
    ['Code', 'float a[2];'],
    ['Set a[0]', undefined],
    ['Code', 'do { a[0] += 1.0; } while (a[0] < 3.0);'],
    ['Result', undefined],
  ]);
});

it('A CHANGE IS A CHANGE OF THE WORDS, and everything beside it stays as it was written', () => {
  const drawing = readShaderFlows(PLAIN, []);
  const power = named(drawing, 'Power');
  expect(write(drawn(PLAIN), power.id, 1, '4', OPTIONS).source).toBe(
    PLAIN.replace('2.5);', '4.0);'),
  );
  /* A colour as it is picked, in the light a shader works with. */
  const glow = named(drawing, 'Add to glow');
  expect(write(drawn(PLAIN), glow.id, 1, '#ff0000', OPTIONS).source).toContain(
    's.glow += vec3(1.0, 0.0, 0.0);',
  );
  expect(() => write(drawn(PLAIN), power.id, 1, '4 +', OPTIONS)).toThrow(NotDrawn);
});

it('A WIRE THAT IS CUT LEAVES WHAT HUNG ON IT BESIDE THE SHADER, and one that is joined takes it in again, in brackets where it needs them', () => {
  const before = readShaderFlows(PLAIN, []);
  const times = named(before, '×');
  const sum = before.flows[0]!.wires.find((one) => one.to === times.id && one.toPin === 1)!;
  const cut = part(drawn(PLAIN), sum, OPTIONS);
  expect(cut.source).toContain('s.glow += tint * 0.0;');
  expect(cut.loose.map(({ source }) => source)).toEqual(['rim + 0.1']);
  const after = readShaderFlows(cut.source, cut.loose);
  const again = join(
    cut,
    { from: '~1/0', fromPin: 0, to: named(after, '×').id, toPin: 1 },
    OPTIONS,
  );
  expect(again).toEqual(drawn(PLAIN));
});

it('BRACKETS THAT ARE NOT ROUND ALL OF IT ARE NOT TAKEN OFF AS IF THEY WERE', () => {
  const source = 'vec3 sky(vec3 direction) {\n  return (direction + 1.0) * (direction + 2.0);\n}\n';
  const drawing = readShaderFlows(source, []);
  const back = named(drawing, 'Result').id;
  const wire = drawing.flows[0]!.wires.find((one) => one.to === back && one.toPin === 1)!;
  expect(part(drawn(source), wire, OPTIONS).loose[0]?.source).toBe(
    '(direction + 1.0) * (direction + 2.0)',
  );
});

it('A PART TAKEN OF SOMETHING WORKED OUT IS TAKEN OF ALL OF IT', () => {
  const source = 'vec3 sky(vec3 direction) {\n  return vec3(direction.y);\n}\n';
  const laid = lay(lay(drawn(source), 'value', 'direction + 1.0'), 'value', 'vec4(0.0).x');
  const drawing = readShaderFlows(laid.source, laid.loose);
  const next = join(
    laid,
    { from: '~1/0', fromPin: 0, to: named(drawing, 'x').id, toPin: 0 },
    OPTIONS,
  );
  expect(next.loose.map(({ source: own }) => own)).toEqual(['(direction + 1.0).x']);
});

it('STEPS ARE PUT IN AND TAKEN OUT, one that stood without braces among them', () => {
  const source =
    'void surface(inout Surface s) {\n  if (s.uv.x > 0.5) discard;\n  s.roughness = 0.2;\n}\n';
  const drawing = readShaderFlows(source, []);
  const put1 = put(
    drawn(source),
    's.metalness = 1.0;',
    { node: named(drawing, 'If').id, pin: 0 },
    OPTIONS,
  );
  expect(put1.source).toBe(
    'void surface(inout Surface s) {\n  if (s.uv.x > 0.5) {\n    s.metalness = 1.0;\n    discard;\n  }\n  s.roughness = 0.2;\n}\n',
  );
  expect(
    put(drawn(source), 's.metalness = 1.0;', { node: named(drawing, 'If').id, pin: 1 }, OPTIONS)
      .source,
  ).toContain('discard; else {\n    s.metalness = 1.0;\n  }');
  expect(remove(drawn(source), [named(drawing, 'Set roughness').id], OPTIONS).source).toBe(
    'void surface(inout Surface s) {\n  if (s.uv.x > 0.5) discard;\n}\n',
  );
  expect(remove(drawn(source), [named(drawing, 'Discard').id], OPTIONS).source).toBe(
    'void surface(inout Surface s) {\n  if (s.uv.x > 0.5) {}\n  s.roughness = 0.2;\n}\n',
  );
  expect(() => remove(drawn(source), [named(drawing, 'Surface').id], OPTIONS)).toThrow(
    'A shader is its one function',
  );
});

it('A NEW SETTING STANDS UNDER THE OTHERS, has a name of its own and lies there to be joined', () => {
  const next = begin(drawn(PLAIN), 'uniform vec3 tint; // #ffffff: its colour', OPTIONS);
  expect(next.source).toContain(
    'how fast it moves\nuniform vec3 tint2; // #ffffff: its colour\n\nvoid',
  );
  expect(next.loose).toEqual([{ id: 1, kind: 'value', source: 'tint2' }]);
  const file = readShader('shaders/rim.glsl', next.source);
  expect('settings' in file && file.settings.map(({ name }) => name)).toEqual([
    'tint',
    'speed',
    'tint2',
  ]);
  /* The first one goes under what the shader is called. */
  const none = '// Bare\n\nvoid surface(inout Surface s) {\n}\n';
  expect(begin(drawn(none), 'uniform float amount; // 0.5: how much', OPTIONS).source).toBe(
    '// Bare\n\nuniform float amount; // 0.5: how much\n\nvoid surface(inout Surface s) {\n}\n',
  );
});

it('WHATEVER IS OFFERED CAN BE READ WHERE IT IS PUT, in each kind of shader', () => {
  for (const source of [...Object.values(SHADER_SAMPLES), PLAIN]) {
    const offers = shaderOffers(source);
    expect(offers.length).toBeGreaterThan(40);
    expect(new Set(offers.map(({ id }) => id)).size).toBe(offers.length);
    const root = readShaderFlows(source, [])
      .flows.flatMap(({ nodes: all }) => all)
      .find(({ look }) => look === 'event')!;
    for (const offer of offers) {
      if (offer.kind === 'flow') {
        /* As a shader is read, which says what a setting may not be called. */
        const file = readShader(
          'shaders/one.glsl',
          begin(drawn(source), offer.source, OPTIONS).source,
        );
        expect(file, offer.title).toHaveProperty('settings');
      } else if (offer.kind === 'step') {
        const made = put(drawn(source), offer.source, { node: root.id, pin: 0 }, OPTIONS);
        expect(
          nodes(readShaderFlows(made.source, [])).some(({ look }) => look === 'words'),
          offer.title,
        ).toBe(false);
      } else {
        const laid = lay(drawn(source), 'value', offer.source);
        const flow = readShaderFlows(source, laid.loose).flows.at(-1)!;
        expect([flow.kind, flow.nodes.some(({ look }) => look === 'words')], offer.title).toEqual([
          'loose',
          false,
        ]);
        /* What takes something has a pin for it. */
        expect(
          flow.nodes.length > 1 || (flow.nodes[0]?.inputs.length ?? 0) >= offer.takes.length,
          offer.title,
        ).toBe(true);
      }
    }
  }
});

it('A COLOUR IS SHOWN AS ONE AND PICKED AS ONE, and light brighter than a screen has stays numbers', () => {
  const lit = (color: string) => `void surface(inout Surface s) {\n  s.color = ${color};\n}\n`;
  const pin = (color: string) => named(readShaderFlows(lit(color), []), 'Set color').inputs[1];
  expect([
    pin('vec3(0.0)')?.color,
    pin('vec3(1.0, 0.0, 0.0)')?.color,
    pin('vec3(0.2159, 0.2159, 0.2159)')?.color,
  ]).toEqual(['#000000', '#ff0000', '#808080']);
  expect([pin('vec3(4.0)')?.color, pin('vec3(4.0)')?.text]).toEqual([undefined, 'vec3(4.0)']);
  /* There and back, it is the same colour. */
  const source = write(
    drawn(lit('vec3(0.0)')),
    named(readShaderFlows(lit('vec3(0.0)'), []), 'Set color').id,
    1,
    '#35e0b0',
    OPTIONS,
  ).source;
  expect(named(readShaderFlows(source, []), 'Set color').inputs[1]?.color).toBe('#35e0b0');
  /* A direction is three numbers as well, and no colour. */
  expect(
    named(
      readShaderFlows('void surface(inout Surface s) {\n  s.normal = vec3(1.0);\n}\n', []),
      'Set normal',
    ).inputs[1]?.color,
  ).toBeUndefined();
});

it('WHAT CANNOT BE READ IS SAID BY ITS LINE', () => {
  expect(
    readShaderFlows('void surface(inout Surface s) {\n  s.color = vec3(1.0);\n', []).problem,
  ).toMatch(/^Line 3: .*missing at the end/);
  expect(readShaderFlows('float mine(float a) { return a; }\n', []).problem).toContain(
    'one function',
  );
});
