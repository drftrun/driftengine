/**
 * How thick somebody is and how far their knees fold, clothes and all, so that a limb goes round the rest of them and not
 * through. Told for legs of 0.8 metres from hip to ankle and carried to a rig by its own; `personRig` takes another body's own.
 *
 * One thickness for everybody is the cost of knowing nothing but a skeleton: a thin body keeps its limbs a little wide of itself
 * and a stout one lets them in by as much. Where that is seen, give the body its own.
 */
export interface Girth {
  /** From the hips, 0, to the neck, 1: how far the trunk goes to each side, ahead and behind. */
  readonly trunk: readonly (readonly [up: number, side: number, ahead: number, behind: number])[];
  /** What clothes add to an arm. */
  readonly sleeve: number;
  /** The middle of the head above its joint, and how far round it nothing goes. */
  readonly skullUp: number;
  readonly skull: number;
  /** From the middle of a leg to its outside, at the thigh, the knee, the shin and the foot. */
  readonly leg: readonly [thigh: number, knee: number, shin: number, foot: number];
  /** The same of a hand, at its wrist and its knuckles. */
  readonly hand: readonly [wrist: number, knuckles: number];
  /**
   * How far a knee folds, in degrees: with its foot in the air, and with the body's weight on it or lying down. The first is for
   * a leg in trousers, which stop it before the leg does; a bare one goes a good ten degrees farther.
   */
  readonly folds: readonly [free: number, borne: number];
}

/** The legs of whoever the numbers below were measured on, and of whoever a pose's places are told for. */
export const LEG = 0.8;
/** What two parts of a body may share of each other before anybody sees it, as cloth gives. For those legs too. */
export const GIVES = 0.012;

/** Somebody of ordinary build, so many times as large as one whose legs are 0.8 metres. */
export function girthOf(leg: number): Girth {
  const k = leg / LEG;
  const ordinary: Girth['trunk'] = [
    [0, 0.19, 0.17, 0.135],
    [0.2, 0.188, 0.172, 0.115],
    [0.4, 0.19, 0.176, 0.118],
    [0.6, 0.19, 0.188, 0.128],
    [0.8, 0.186, 0.174, 0.122],
    [1, 0.16, 0.124, 0.095],
  ];
  return {
    trunk: ordinary.map(([up, side, ahead, behind]) => [up, side * k, ahead * k, behind * k]),
    sleeve: 0.022 * k,
    skullUp: 0.085 * k,
    skull: 0.108 * k,
    leg: [0.085 * k, 0.066 * k, 0.06 * k, 0.05 * k],
    hand: [0.04 * k, 0.032 * k],
    folds: [122, 146],
  };
}
