/**
 * What is printed on a key, for a prompt: `KeyW` is W on one keyboard and Z on another, and the arrow that goes up is an arrow.
 *
 * A game asks for keys by where they are, so that walking is under the same fingers everywhere, and has to call them by what is on them. Only the browser knows which keyboard that is, and only some do: elsewhere the names are those
 * of the keyboard the codes were named after, which is right for most and one letter off for the rest.
 */
const PRINTED: Readonly<Record<string, string>> = {
  ArrowUp: '↑',
  ArrowDown: '↓',
  ArrowLeft: '←',
  ArrowRight: '→',
  Space: 'Space',
  Enter: 'Enter',
  NumpadEnter: 'Enter',
  Escape: 'Esc',
  Tab: 'Tab',
  Backspace: '⌫',
  Delete: 'Del',
  Insert: 'Ins',
  Home: 'Home',
  End: 'End',
  PageUp: 'PgUp',
  PageDown: 'PgDn',
  ShiftLeft: 'Shift',
  ShiftRight: 'Shift',
  ControlLeft: 'Ctrl',
  ControlRight: 'Ctrl',
  AltLeft: 'Alt',
  AltRight: 'Alt Gr',
  MetaLeft: '⌘',
  MetaRight: '⌘',
  CapsLock: 'Caps',
  ContextMenu: '☰',
  Backquote: '`',
  Minus: '-',
  Equal: '=',
  BracketLeft: '[',
  BracketRight: ']',
  Backslash: '\\',
  Semicolon: ';',
  Quote: "'",
  Comma: ',',
  Period: '.',
  Slash: '/',
  IntlBackslash: '<',
  NumpadAdd: 'Num +',
  NumpadSubtract: 'Num -',
  NumpadMultiply: 'Num *',
  NumpadDivide: 'Num /',
  NumpadDecimal: 'Num .',
};

/** What a key is called by its code, on this keyboard where `layout` says and on the usual one where it does not. */
export function keyName(code: string, layout?: ReadonlyMap<string, string> | null): string {
  const own = layout?.get(code);
  /* A letter as it is printed: large, and what has no large one as it is. A blank is the long key and not nothing. */
  if (own !== undefined && own.trim() !== '')
    return own.length === 1 ? own.toLocaleUpperCase() : own;
  const known = PRINTED[code];
  if (known !== undefined) return known;
  return code.replace(/^(Key|Digit)/, '').replace(/^Numpad(?=\d)/, 'Num ');
}

/** What is printed on this player's keys, where the browser says, and null where it does not. */
export async function keyboardLayout(): Promise<ReadonlyMap<string, string> | null> {
  // platform: browser default — what a layout is comes from the page alone, and `keyName` takes one from anywhere
  const keyboard = (
    globalThis.navigator as
      { readonly keyboard?: { getLayoutMap(): Promise<ReadonlyMap<string, string>> } } | undefined
  )?.keyboard;
  try {
    return (await keyboard?.getLayoutMap()) ?? null;
  } catch {
    /* A page in a frame that may not ask. */
    return null;
  }
}
