/** A change of a text, as the compiler and the editor both say it. */
export interface TextEdit {
  readonly from: number;
  readonly to: number;
  readonly insert: string;
}

/** The text with the changes made, whose places are all of the text as it was. */
export function applyText(text: string, edits: readonly TextEdit[]): string {
  let made = '';
  let at = 0;
  for (const one of [...edits].sort((a, b) => a.from - b.from)) {
    made += text.slice(at, one.from) + one.insert;
    at = one.to;
  }
  return made + text.slice(at);
}
