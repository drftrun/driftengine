/**
 * A script seen as nodes and wires.
 *
 * **The script is what there is, and this is how it looks.** Nothing here is kept beside it but where a node was put and what lies about unjoined; every change is a change of the words, so what is written by
 * hand, by an agent and by drawing is one program, and a comment in it stays where it is.
 */

/** What a pin carries. `flow` is what comes next, and the rest is what is known. */
export type PinType =
  | 'flow'
  | 'number'
  | 'flag'
  | 'text'
  | 'thing'
  | 'any'
  /** Of a shader: two numbers, three (a colour, a place, a direction), four, and a picture to look something up in. */
  | 'pair'
  | 'three'
  | 'four'
  | 'picture';

/** Where words are, in the script or in what lies loose. */
export interface Words {
  readonly start: number;
  readonly end: number;
}

/** Where the steps of a branch go: between its braces. */
export interface Room extends Words {
  /** There are no braces yet: an `if` with one side. The room is made by the first step that is put there. */
  readonly isNew?: boolean;
  /** Another `if` stands there with no braces of its own round it: `else if`. */
  readonly isBare?: boolean;
}

/** What names a pin's text is one of, for a list to choose from. */
export type NamesOf =
  | 'action'
  | 'variable'
  | 'tag'
  | 'thing'
  | 'sound'
  | 'screen'
  | 'timeline'
  | 'scene'
  | 'prefab'
  | 'message'
  | 'burst'
  | 'property';

export interface Pin {
  readonly name: string;
  readonly type: PinType;
  /** The words of what it is given where no wire comes in: `2.5`, `"score"`, `true`. */
  readonly text?: string;
  readonly at?: Words;
  readonly names?: NamesOf;
  readonly help?: string;
  /** The name of what comes in here, where that is said in its place and its wire kept quiet until somebody looks: what a shader has worked out further up. */
  readonly named?: string;
  /** What is written in it is a colour, `#rrggbb` as somebody picks one, and is shown as one. */
  readonly color?: string;
}

/** What a node is, which is what colour its head has. */
export type NodeLook =
  'event' | 'when' | 'do' | 'choose' | 'again' | 'keep' | 'know' | 'work' | 'words';

/** A step of a script as somebody sees it: a box with a title and pins. */
export interface FlowNode {
  /** Which it is: where it stands in the script, `0/2t.1`, so it is the same one for as long as nothing before it moves. */
  readonly id: string;
  readonly look: NodeLook;
  readonly title: string;
  /** Where a function is from, or what a node with words of its own says. */
  readonly sub?: string;
  readonly help?: string;
  readonly inputs: readonly Pin[];
  readonly outputs: readonly Pin[];
  /** Its words: a whole statement, or a part of one that something is worked out in. */
  readonly at: Words;
  /** Whether it is something that is done, and stands in a line of others, or something that is worked out for whoever asks. */
  readonly isStep: boolean;
  /** The words a wire from each output stands for: `e`, `count`, or its own. Empty for a flow. */
  readonly gives: readonly string[];
  /** By which output, where the steps after it go. One with none is what comes after the node itself. */
  readonly rooms?: Readonly<Record<number, Room>>;
  /** Of what lies loose, which: see `Loose`. */
  readonly loose?: number;
  /**
   * What comes next stands under it and not beside it. A script is read along, one thing after another; of a shader what matters is what each line is worked out from, which
   * is wide, and side by side those would be one long strip.
   */
  readonly isDown?: boolean;
}

/** What leads from one pin to another. */
export interface Wire {
  readonly from: string;
  readonly fromPin: number;
  readonly to: string;
  readonly toPin: number;
}

/** One thing a script does: a system, a handler, a function. */
export interface Flow {
  readonly name: string;
  readonly kind: 'system' | 'on' | 'fn' | 'loose';
  readonly nodes: readonly FlowNode[];
  readonly wires: readonly Wire[];
  readonly at: Words;
}

/** A component a script declares, or has of the game (`from host`). */
export interface FlowComponent {
  readonly name: string;
  readonly fromHost: boolean;
  readonly fields: readonly { readonly name: string; readonly type: PinType }[];
}

/** What lies about, joined to nothing: a line of steps, or something worked out. It is in no script until it is. */
export interface Loose {
  readonly id: number;
  readonly kind: 'steps' | 'value';
  readonly source: string;
}

export interface Drawing {
  readonly flows: readonly Flow[];
  readonly components: readonly FlowComponent[];
  /** What the language says is wrong with how it is written, or null. What is wrong with what it means is its compiler's to say. */
  readonly problem: string | null;
}

/** A function a script can call, as `capabilities.json` and `engineRegistry` tell it. */
export interface Callable {
  readonly module: string;
  readonly name: string;
  readonly params: readonly { readonly name: string; readonly type: string }[];
  readonly returns: string;
  readonly doc: string;
}
