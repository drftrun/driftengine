import type { GamepadFamily } from './gamepadIdentity.ts';
import { BUTTON_INDEX, type GamepadButton } from './gamepadMapping.ts';

/**
 * Where a Linux driver puts each position, for a pad the browser passes through in its driver's own
 * numbering.
 *
 * **A browser names a pad's layout by its vendor and product, and a pad can arrive without either.**
 * An Xbox pad on Bluetooth reaches Chrome on Linux as `Vendor: 0000 Product: 0000`, so Chrome leaves
 * `mapping` empty and hands over the kernel's numbers. Under the standard names those are wrong: X
 * answers as Y, Y as a shoulder, and the D-pad, which the driver reports as two axes, not at all.
 *
 * **Told apart by shape, how many buttons and how many axes, and not by name**, because the order
 * belongs to the driver: every pad a driver serves has that driver's order, whoever made it. Each
 * driver here numbers its buttons in the order of the kernel's codes and reports eight axes, so a
 * pad with any other count of either is not recognised. What it gives up: a pad of one of these
 * shapes in another order would be read wrongly and nothing would say so. One such is expected, from
 * its own description and not from a pad in hand: a DualSense through the kernel's general HID
 * driver has fifteen buttons with square first. It is refused by the one thing that tells it apart,
 * its name. What would make this wrong is a second.
 *
 * **What was read off a pad and what was not.** The fifteen-button count, its four face buttons, its
 * eight axes and the D-pad on the last two were. The rest agrees, number for number, with the
 * mappings Chromium and SDL carry for the same drivers under the vendors they do know.
 *
 * **Three drivers and no device database**, for the reason `gamepadIdentity.ts` gives.
 */
export interface DriverLayout {
  /** The bit of the standard position each raw button answers, and 0 for one that has no name. */
  readonly bits: Int32Array;
  /** The axes the right stick is on. The left is on 0 and 1 in all of them, as in the standard. */
  readonly rightX: number;
  readonly rightY: number;
  /** The axes the triggers are on, resting at -1 and pulled to 1. */
  readonly l2: number;
  readonly r2: number;
}

/** A stick, a stick, two triggers and the D-pad. */
const AXES = 8;
/** The D-pad: left and up are -1, right and down are 1, in every one of these drivers. */
export const HAT_X = 6;
export const HAT_Y = 7;

/**
 * How far a trigger is pulled before it is down: Chromium's own number for a trigger it reads off
 * an axis, so a pad answers alike whether or not the browser recognised it.
 */
export const AXIS_PRESSED = 30 / 255;

function driver(
  order: readonly (GamepadButton | null)[],
  axes: Omit<DriverLayout, 'bits'>,
): DriverLayout {
  return {
    bits: Int32Array.from(order, (name) => (name === null ? 0 : 1 << BUTTON_INDEX[name])),
    ...axes,
  };
}

/**
 * Xbox on Bluetooth, through the kernel's HID driver. The unnamed ones are codes it declares and no
 * button sends; the triggers' two are among them, so the triggers are read off their axes.
 */
const XBOX_HID = driver(
  // prettier-ignore
  [
    'faceDown', 'faceRight', null, 'faceLeft', 'faceUp', null, 'l1', 'r1', null, null,
    'select', 'start', 'guide', 'l3', 'r3',
  ],
  { rightX: 2, rightY: 3, l2: 5, r2: 4 },
);

/** Xbox on a cable or its wireless adapter, through xpad, and on Bluetooth through xpadneo. */
const XPAD = driver(
  // prettier-ignore
  [
    'faceDown', 'faceRight', 'faceLeft', 'faceUp', 'l1', 'r1', 'select', 'start', 'guide',
    'l3', 'r3',
  ],
  { rightX: 3, rightY: 4, l2: 2, r2: 5 },
);

/**
 * PlayStation, through hid-playstation. Its triggers are buttons 6 and 7 as well, and unnamed here:
 * the axis is how far, and one answer for whether a trigger is down is better than two.
 */
const PLAYSTATION = driver(
  // prettier-ignore
  [
    'faceDown', 'faceRight', 'faceUp', 'faceLeft', 'l1', 'r1', null, null, 'select', 'start',
    'guide', 'l3', 'r3',
  ],
  { rightX: 3, rightY: 4, l2: 2, r2: 5 },
);

/** The driver a pad's numbering is, or null where nothing here says. Allocates nothing. */
export function recogniseLayout(
  family: GamepadFamily,
  buttons: number,
  axes: number,
): DriverLayout | null {
  if (axes !== AXES) return null;
  if (buttons === 11) return XPAD;
  if (buttons === 13) return PLAYSTATION;
  if (buttons === 15 && family !== 'playstation') return XBOX_HID;
  return null;
}
