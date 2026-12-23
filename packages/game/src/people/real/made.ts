/** A real person, made out of the person file, with what makes one loaded beside it: in a worker of its own, or by `make.ts`. */
import type { Figure } from '../figure.ts';
import type { Look } from '../look.ts';
import { realFigureOf } from './figure.ts';
import { readPerson } from './file.ts';
import type { PersonFile } from './file.ts';
import type { Fineness } from './hair.ts';

/** Read once by each thread that makes anybody. */
let file: PersonFile | null = null;

export function madeReal(
  look: Look,
  fineness: Fineness,
  person: Uint8Array<ArrayBuffer>,
  combed = false,
): Figure {
  file ??= readPerson(person);
  return realFigureOf(file, look, fineness, combed);
}
