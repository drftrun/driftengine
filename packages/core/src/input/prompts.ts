/**
 * What to press for an action, as this player would press it now: the key they chose, on the keyboard they have, or the button of the pad in their hands.
 *
 * It is the action map read backwards. Which device was used last says which of an action's bindings is meant, and where that device has none for it the other hand's does: somebody with a pad who has to press a key is told the
 * key. A direction is a stick, or its four keys. What it answers is the same object until something is different, so it may be asked in every frame.
 *
 * What it gives up is an action nobody can do on a touch screen by a binding: those are a game's own buttons, and it says `touch`, with the name the game gave it.
 */
import type { ActionMap, Binding } from './actionMap.ts';
import { glyphFor, labelFor } from './gamepadIdentity.ts';
import type { GamepadFamily } from './gamepadIdentity.ts';
import type { GamepadButton } from './gamepadMapping.ts';
import type { InputSource, MouseButton } from './input.ts';
import { keyName } from './keyNames.ts';

/** What to show for an action: a key, a button of a mouse or a pad, a stick, a touch. */
export type Prompt =
  | { readonly kind: 'key'; readonly code: string; readonly label: string }
  | {
      readonly kind: 'keys';
      readonly labels: readonly [up: string, left: string, down: string, right: string];
    }
  | { readonly kind: 'mouse'; readonly button: MouseButton }
  /** `glyph` is `glyphFor`'s, for a game with pictures of its own. */
  | {
      readonly kind: 'pad';
      readonly family: GamepadFamily;
      readonly button: GamepadButton;
      readonly label: string;
      readonly glyph: string;
    }
  | { readonly kind: 'stick'; readonly family: GamepadFamily; readonly stick: 'left' | 'right' }
  | { readonly kind: 'touch'; readonly label: string };

/** What the player's keyboard calls its keys, and a game its own buttons on the screen. */
export interface PromptOptions {
  /** `keyboardLayout`'s, where the browser said. */
  readonly layout?: ReadonlyMap<string, string> | null;
  /** What a game calls its own buttons on the screen, by action. */
  readonly touch?: Readonly<Record<string, string>>;
}

/** Which prompt an action has, for the device last used and the keys a player chose. */
export class PromptFinder {
  /** What is printed on the keys: may be set once the browser has said. */
  layout: ReadonlyMap<string, string> | null;
  private readonly touch: Readonly<Record<string, string>>;
  private readonly known = new Map<
    string,
    { readonly from: Binding | null; readonly prompt: Prompt }
  >();

  constructor(
    private readonly actions: ActionMap,
    private readonly input: Pick<InputSource, 'lastDevice' | 'lastPad'>,
    { layout = null, touch = {} }: PromptOptions = {},
  ) {
    this.layout = layout;
    this.touch = touch;
  }

  /** What to press for an action, or null for one that nothing is bound to. */
  of(action: string): Prompt | null {
    const { lastDevice: device } = this.input;
    const family = this.input.lastPad?.identity.family ?? 'generic';
    const isPad = device === 'gamepad';
    const name = TOUCHED;
    if (device === 'touch')
      return this.kept(action, name, null, () => ({
        kind: 'touch',
        label: this.touch[action] ?? '',
      }));
    const way = this.actions.directionOf(action);
    if (way !== null)
      return this.kept(action, isPad ? STICKS[family] : KEYS, null, () =>
        isPad || way.up === null
          ? { kind: 'stick', family, stick: way.stick }
          : {
              kind: 'keys',
              labels: [way.up, way.left, way.down, way.right].map((code) =>
                code === null ? '' : keyName(code, this.layout),
              ) as [string, string, string, string],
            },
      );
    const all = this.actions.bindingsFor(action);
    let own: Binding | null = null;
    for (const one of all)
      if ((one.device === 'gamepad') === isPad) {
        own = one;
        break;
      }
    own ??= all[0] ?? null;
    if (own === null) return null;
    const from = own;
    return this.kept(action, own.device === 'gamepad' ? STICKS[family] : KEYS, from, () => {
      if (from.device === 'keyboard')
        return { kind: 'key', code: from.code, label: keyName(from.code, this.layout) };
      if (from.device === 'mouse') return { kind: 'mouse', button: from.button };
      return {
        kind: 'pad',
        family,
        button: from.button,
        label: labelFor(family, from.button),
        glyph: glyphFor(family, from.button),
      };
    });
  }

  /** The keys were found to be others than was thought. */
  relabel(layout: ReadonlyMap<string, string> | null): void {
    this.layout = layout;
    this.known.clear();
  }

  /** The one there was, until it comes from another binding or another hand. */
  private kept(action: string, hand: string, from: Binding | null, make: () => Prompt): Prompt {
    const key = KEPT.get(hand)?.get(action) ?? keyOf(hand, action);
    const known = this.known.get(key);
    if (known !== undefined && known.from === from) return known.prompt;
    const prompt = make();
    this.known.set(key, { from, prompt });
    return prompt;
  }
}
const [TOUCHED, KEYS] = ['touch', 'keys'];
const STICKS: Readonly<Record<GamepadFamily, string>> = {
  xbox: 'xbox',
  playstation: 'playstation',
  nintendo: 'nintendo',
  generic: 'generic',
};
/** The name of an action in a hand, made once: a text put together in every frame is something for the collector. */
const KEPT = new Map<string, Map<string, string>>();
function keyOf(hand: string, action: string): string {
  let own = KEPT.get(hand);
  if (own === undefined) KEPT.set(hand, (own = new Map()));
  const key = `${hand} ${action}`;
  own.set(action, key);
  return key;
}
