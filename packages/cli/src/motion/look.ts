/** What somebody may be described as, and what is said of a description with something else in it. */
import type * as Game from '@driftengine/game';
import type { PersonLook } from '@driftengine/game';
import { Refusal } from '../task.ts';

/** What is chosen among and what is a number, for the help and for whoever writes one wrong. */
export const CHOICES = {
  body: ['simple', 'real'],
  hair: ['none', 'buzz', 'short', 'swept', 'curly', 'long', 'ponytail', 'bun', 'crest'],
  top: ['none', 'vest', 'tshirt', 'shirt', 'jacket', 'coat', 'plates'],
  bottoms: ['trousers', 'loose', 'shorts', 'skirt', 'none'],
  shoes: ['trainers', 'boots', 'none'],
  hands: ['bare', 'gloves', 'mitts'],
  headwear: ['none', 'cap', 'hat', 'helmet', 'band'],
} as const;

/** A look with nothing in it that is not one's, or a sentence of what is. */
export function lookIn(
  told: Readonly<Record<string, unknown>>,
  where: string,
  { personLook, FEATURES }: Pick<typeof Game, 'personLook' | 'FEATURES'>,
): Partial<PersonLook> {
  const known = personLook({});
  for (const [name, value] of Object.entries(told)) {
    if (name === 'features') {
      for (const [one, much] of Object.entries(value as Readonly<Record<string, unknown>>))
        if (!(FEATURES as readonly string[]).includes(one) || typeof much !== 'number')
          throw new Refusal(`${where}: a face has no "${one}": ${JSON.stringify(much)}`, {
            fix: `A number for any of ${FEATURES.join(', ')}`,
          });
      continue;
    }
    if (!(name in known))
      throw new Refusal(`${where}: nobody has a "${name}"`, {
        fix: `There are ${Object.keys(known).join(', ')}, features`,
      });
    const among = CHOICES[name as keyof typeof CHOICES] as readonly string[] | undefined;
    if (among !== undefined && !among.includes(value as string))
      throw new Refusal(`${where}: ${name} is ${JSON.stringify(value)}`, {
        fix: `One of ${among.join(', ')}`,
      });
    if (typeof value !== typeof known[name as keyof PersonLook])
      throw new Refusal(`${where}: ${name} is ${JSON.stringify(value)}`, {
        fix: `As ${JSON.stringify(known[name as keyof PersonLook])}`,
      });
  }
  return told as Partial<PersonLook>;
}
