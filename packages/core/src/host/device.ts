/**
 * What somebody plays on: a phone, a tablet or a computer, how much memory it says it has, and whether its card is known to draw better through WebGL2.
 *
 * **Not from the pointer.** A phone with a pen says it has a fine pointer and can hover, a tablet with a keyboard says so too, and an iPad gives a Mac's name since 2019; a page that asks `(pointer: coarse)` takes all three for a desk
 * and gives them a desk's picture. So the name is read first, and where an iPad hides behind a Mac's, the fingers it can feel give it away: no Mac has a screen that is touched.
 *
 * What it gives up is a device whose browser was told to ask for the desktop's page: an Android phone that does is taken for a computer unless its screen is touched first of all. What would make it wrong is a Mac with a touched
 * screen, on the day there is one.
 */
export type DeviceKind = 'phone' | 'tablet' | 'computer';

/** What a browser says of its device, as it says it. */
export interface DeviceFacts {
  readonly userAgent: string;
  readonly platform: string;
  /** Fingers it can feel at once. */
  readonly touchPoints: number;
  /** Whether its first pointer is a finger. */
  readonly isTouchedFirst: boolean;
  /** The screen's shorter side, in CSS pixels. */
  readonly shortSide: number;
  /** As it says itself, in GB: 8 is eight or more. Null where it does not. */
  readonly memoryGb: number | null;
}
/** What a game wants to know of the device it runs on. */
export interface Device {
  readonly kind: DeviceKind;
  readonly memoryGb: number | null;
}

/** Under this a screen is held in one hand. */
const TABLET_SIDE = 600;

/** A phone, a tablet or a computer, by what its browser says. */
export function deviceKindOf(facts: DeviceFacts): DeviceKind {
  const { userAgent: name, platform, touchPoints, isTouchedFirst, shortSide } = facts;
  if (/iPhone|iPod/.test(name)) return 'phone';
  if (/iPad/.test(name) || (/Mac/.test(platform || name) && touchPoints > 1)) return 'tablet';
  /* Android's own rule: a phone's browser says Mobile and a tablet's does not. */
  if (/Android/.test(name)) return /Mobile/.test(name) ? 'phone' : 'tablet';
  if (/Windows Phone|IEMobile|BlackBerry|webOS.+Mobile/.test(name)) return 'phone';
  /* One that asks for the desktop's page gives Linux as its name. A laptop with a touched screen has its trackpad first. */
  if (/Linux/.test(name) && touchPoints > 1 && isTouchedFirst)
    return shortSide < TABLET_SIDE ? 'phone' : 'tablet';
  return 'computer';
}

/** What this page is told of the device it is on. A runtime with no page is a computer. */
export function deviceFacts(): DeviceFacts {
  // platform: feature probe — a host with no navigator or screen is a computer that says nothing
  const told = globalThis.navigator as (Navigator & { readonly deviceMemory?: number }) | undefined;
  const { width = Infinity, height = Infinity } = (globalThis.screen as Screen | undefined) ?? {};
  return {
    userAgent: told?.userAgent ?? '',
    platform: told?.platform ?? '',
    touchPoints: told?.maxTouchPoints ?? 0,
    // platform: feature probe — as above
    isTouchedFirst: typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches,
    shortSide: Math.min(width, height),
    memoryGb: told?.deviceMemory ?? null,
  };
}

/** What kind of device this is, and what can be asked of it. */
export function describeDevice(facts: DeviceFacts = deviceFacts()): Device {
  return { kind: deviceKindOf(facts), memoryGb: facts.memoryGb };
}

/**
 * Cards that were measured to draw better through WebGL2 than through WebGPU, and what was measured. Not a reputation: each was reported with its numbers by somebody who had both on the same scene.
 *
 * What it gives up is everything only WebGPU has, traced light and reconstruction among it, for the sake of frames. What would take a line out again is the same measure on a newer driver.
 */
const MEASURED: readonly { readonly card: RegExp; readonly on: RegExp; readonly why: string }[] = [
  {
    card: /adreno[-\s]*(?:\(tm\)\s*)?7(?:xx|\d\d)/i,
    on: /Android/,
    why: 'a phone with this card drew 6 pictures a second through WebGPU and 25 through WebGL2',
  },
  {
    card: /intel/i,
    on: /Linux(?!.*Android)/,
    why: 'a laptop with this card under Linux drew a third more through WebGL2',
  },
];

/** Why a card is better drawn with through WebGL2, or null where nothing says so. `rendererName` as `describeGpu` gives it. */
export function betterOnWebGl2(
  rendererName: string,
  { userAgent }: Pick<DeviceFacts, 'userAgent'> = deviceFacts(),
): string | null {
  return (
    MEASURED.find(({ card, on }) => card.test(rendererName) && on.test(userAgent))?.why ?? null
  );
}
