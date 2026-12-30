/** What can be added to a drawing: everything a script of a game can say, each as the words it is. */
import { emptyOf, namesOf, pinType, said, throughOf } from './pins.ts';
import type { Callable, FlowComponent, NodeLook, Pin, PinType } from './types.ts';

export interface Offer {
  /** Which it is, the same one from day to day: what was used last is known by it. */
  readonly id: string;
  readonly group: string;
  readonly title: string;
  readonly help: string;
  readonly look: NodeLook;
  readonly kind: 'step' | 'value' | 'flow';
  readonly source: string;
  /** What its pins take, in their order, without the one it comes by. */
  readonly takes: readonly PinType[];
  readonly gives: PinType | null;
}

export interface PaletteOptions {
  readonly calls: readonly Callable[];
  readonly components: readonly FlowComponent[];
  /** The modules a script of this game may import. */
  readonly modules: readonly string[];
  /** The name the thing at hand goes by, where one is gone through: `e`. */
  readonly thing: string | null;
}

const step = (
  group: string,
  title: string,
  look: NodeLook,
  source: string,
  help: string,
  takes: readonly PinType[] = [],
): Offer => ({
  id: `${group}/${title}`,
  group,
  title,
  look,
  kind: 'step',
  source,
  help,
  takes,
  gives: null,
});
const value = (
  group: string,
  title: string,
  look: NodeLook,
  source: string,
  help: string,
  takes: readonly PinType[],
  gives: PinType,
): Offer => ({
  id: `${group}/${title}`,
  group,
  title,
  look,
  kind: 'value',
  source,
  help,
  takes,
  gives,
});

/** A first name for what is chosen from a list, so that what is dropped says what it wants. */
const EXAMPLE: Readonly<Record<string, string>> = {
  action: '"use"',
  variable: '"score"',
  tag: '"player"',
  message: '"ready"',
  thing: '"door"',
  sound: '"coin"',
  screen: '"menu"',
  timeline: '"opening"',
  scene: '"main"',
  prefab: '"coin"',
  burst: '"sparks"',
  property: '"speed"',
};

export function offers({ calls, components, modules, thing }: PaletteOptions): readonly Offer[] {
  const who = thing ?? 'e';
  /* What a script is for is what it goes through: its own component, or whatever has a place. */
  const whom = components.find((one) => !one.fromHost)?.name ?? 'Place';
  const all: Offer[] = [
    {
      ...step(
        'Happens',
        `In every step, each ${whom}`,
        'event',
        `system ${whom}Steps {\n    update {\n        for e in query<${whom}>() {\n        }\n    }\n}`,
        `Sixty times a second, for everything that has a ${whom}.`,
      ),
      kind: 'flow',
    },
    {
      ...step(
        'Happens',
        'In every step',
        'event',
        'system Steps {\n    update {\n    }\n}',
        'Sixty times a second, once.',
      ),
      kind: 'flow',
    },
    step(
      'Happens',
      'When pressed',
      'when',
      'if game.pressed("use") {\n}',
      'What is done in the step an input is pressed.',
      ['text'],
    ),
    step(
      'Happens',
      'While held',
      'when',
      'if game.held("use") {\n}',
      'What is done for as long as an input is held.',
      ['text'],
    ),
    step(
      'Happens',
      'When told',
      'when',
      'if game.heard("ready") {\n}',
      'What is done when a message is sent, by a rule or by a script.',
      ['text'],
    ),
    step(
      'Happens',
      'While touching',
      'when',
      `if game.touching(${who}, "player") {\n}`,
      'What is done while it touches something with a tag.',
      ['thing', 'text'],
    ),
    step(
      'Choose',
      'If',
      'choose',
      'if true {\n}',
      'One way where something is so, and another where it is not.',
      ['flag'],
    ),
    step(
      'Choose',
      'If there is',
      'choose',
      'if let one = game.find("door") {\n}',
      'Goes on with a thing where there is one.',
      ['thing'],
    ),
    step(
      'Choose',
      'For each',
      'again',
      'for other in query<Place>() {\n}',
      'The same for everything that has some components.',
    ),
    step(
      'Keep',
      'Keep a number',
      'keep',
      'var count = 0',
      'A number of its own that can be set again further on in the same step.',
      ['number'],
    ),
    step(
      'Keep',
      'Call it',
      'keep',
      'let it = 0',
      'A name for something that is used more than once.',
      ['any'],
    ),
    value(
      'Work out',
      'Plus',
      'work',
      '0 + 0',
      'Two numbers together.',
      ['number', 'number'],
      'number',
    ),
    value(
      'Work out',
      'Minus',
      'work',
      '0 - 0',
      'One number less another.',
      ['number', 'number'],
      'number',
    ),
    value(
      'Work out',
      'Times',
      'work',
      '0 * 1',
      'One number times another.',
      ['number', 'number'],
      'number',
    ),
    value(
      'Work out',
      'Divided by',
      'work',
      '0 / 1',
      'One number in so many parts.',
      ['number', 'number'],
      'number',
    ),
    value(
      'Work out',
      'Is more than',
      'work',
      '0 > 0',
      'Whether one number is more than another.',
      ['number', 'number'],
      'flag',
    ),
    value(
      'Work out',
      'Is less than',
      'work',
      '0 < 0',
      'Whether one number is less than another.',
      ['number', 'number'],
      'flag',
    ),
    value(
      'Work out',
      'Is the same',
      'work',
      '0 == 0',
      'Whether two are the same.',
      ['any', 'any'],
      'flag',
    ),
    value(
      'Work out',
      'And',
      'work',
      'true && true',
      'Whether both are so.',
      ['flag', 'flag'],
      'flag',
    ),
    value(
      'Work out',
      'Or',
      'work',
      'true || false',
      'Whether one of them is so.',
      ['flag', 'flag'],
      'flag',
    ),
    value('Work out', 'Not', 'work', '!false', 'The other way round.', ['flag'], 'flag'),
  ];
  for (const component of components)
    for (const field of component.fields) {
      const of = `${who}.${component.name}.${field.name}`;
      all.push(
        value(
          component.name,
          `${component.name} ${field.name}`,
          'know',
          of,
          `What ${field.name} of its ${component.name} is.`,
          ['thing'],
          field.type,
        ),
      );
      all.push(
        step(
          component.name,
          `Set ${component.name} ${field.name}`,
          'keep',
          `${of} = ${emptyOf(field.type)}`,
          `Makes ${field.name} of its ${component.name} something else.`,
          ['thing', field.type],
        ),
      );
      if (field.type === 'number')
        all.push(
          step(
            component.name,
            `Add to ${component.name} ${field.name}`,
            'keep',
            `${of} += 1`,
            `Makes ${field.name} of its ${component.name} more, or less by a number under nought.`,
            ['thing', 'number'],
          ),
        );
    }
  for (const call of calls) {
    if (!modules.includes(call.module) && !call.module.startsWith('std/')) continue;
    /* What wants a world or a queue in its hand is for whoever writes: nothing in a drawing gives one. */
    if (call.params.some((param) => pinType(param.type) === 'any')) continue;
    /* Those that are something happening are offered as that, and the ones the editor watches by are its own. */
    if (
      /^drift\/game$/.test(call.module) &&
      /^(pressed|held|heard|touching|came|seen|seenText|seenFlag)$/.test(call.name)
    )
      continue;
    const args = call.params.map((param) => {
      const type = pinType(param.type);
      if (type === 'thing') return who;
      const names = namesOf(call, param.name);
      return names === undefined ? emptyOf(type) : (EXAMPLE[names] ?? '""');
    });
    const source = `${throughOf(call.module)}.${call.name}(${args.join(', ')})`;
    const takes = call.params.map((param) => pinType(param.type));
    const group = call.module === 'drift/game' ? 'Game' : said(throughOf(call.module));
    const offer =
      call.returns === 'void'
        ? step(group, said(call.name), 'do', source, call.doc, takes)
        : value(group, said(call.name), 'know', source, call.doc, takes, pinType(call.returns));
    all.push({ ...offer, id: `${call.module}/${call.name}` });
  }
  return all;
}

/** Whether something fits a pin that a wire was pulled from: what takes what it gives, or gives what it takes. */
export function fits(offer: Offer, pin: Pin, side: 'in' | 'out'): boolean {
  const goes = (from: PinType, to: PinType): boolean =>
    from === to || from === 'any' || to === 'any';
  if (pin.type === 'flow') return offer.kind === 'step';
  return side === 'out'
    ? offer.takes.some((one) => goes(pin.type, one))
    : offer.gives !== null && goes(offer.gives, pin.type);
}

/** What was typed, looked for in the titles first and in what they do after, best first. */
export function sought(all: readonly Offer[], words: string): readonly Offer[] {
  const asked = words.trim().toLowerCase().split(/\s+/).filter(Boolean);
  if (asked.length === 0) return all;
  const rank = (offer: Offer): number => {
    const [title, more] = [
      offer.title.toLowerCase(),
      `${offer.group} ${offer.help} ${offer.source}`.toLowerCase(),
    ];
    let least = 4;
    for (const word of asked) {
      const now = title.startsWith(word)
        ? 4
        : new RegExp(`\\b${word.replace(/\W/g, '\\$&')}`).test(title)
          ? 3
          : title.includes(word)
            ? 2
            : more.includes(word)
              ? 1
              : 0;
      least = Math.min(least, now);
    }
    return least;
  };
  return all
    .map((offer, k) => ({ offer, k, is: rank(offer) }))
    .filter(({ is }) => is > 0)
    .sort((a, b) => b.is - a.is || a.offer.title.length - b.offer.title.length || a.k - b.k)
    .map(({ offer }) => offer);
}
