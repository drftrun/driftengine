/**
 * What a player did in one step, as plain data.
 *
 * **The simulation reads this and nothing else of the outside**, so a run is its first scene and a list of these:
 * kept, it plays again exactly, and a test is a list somebody wrote. Sticks read right and up as positive.
 */
export interface InputFrame {
  readonly sticks: Readonly<Record<string, readonly [number, number]>>;
  /** Actions that are down. */
  readonly held: ReadonlySet<string>;
  /** Actions that went down since the last step. */
  readonly pressed: ReadonlySet<string>;
  /** How far the view was turned since the last step, in radians: right, and up. */
  readonly look: readonly [number, number];
  /** Ids of things clicked or tapped since the last step. */
  readonly clicked: readonly string[];
  /** Words said by buttons on the screen. */
  readonly said: readonly string[];
}

/** What several people do, as one: for a rule that waits for a button and does not mind whose. */
export function allOf(seats: readonly { readonly input: InputFrame }[]): InputFrame {
  const all = seats.map((one) => one.input);
  const first = all[0] ?? NO_INPUT;
  return {
    sticks: first.sticks,
    held: new Set(all.flatMap((one) => [...one.held])),
    pressed: new Set(all.flatMap((one) => [...one.pressed])),
    look: first.look,
    clicked: all.flatMap((one) => one.clicked),
    said: all.flatMap((one) => one.said),
  };
}

/** Nobody is touching anything. */
export const NO_INPUT: InputFrame = {
  sticks: {},
  held: new Set(),
  pressed: new Set(),
  look: [0, 0],
  clicked: [],
  said: [],
};
