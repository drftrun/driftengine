import { expect, test, vi } from 'vitest';

import { InputSource } from './input.ts';
import { fakeBrowser } from './inputHarness.ts';
import type { GamepadButton } from './gamepadMapping.ts';

/**
 * Pads a browser passes through in their driver's own numbering, read through `InputSource`.
 *
 * The tables are written out by hand from what each Linux driver reports, in the order the kernel
 * numbers its buttons and axes. `gamepadLayouts.ts` says which of it was read off a real pad.
 */
interface Driver {
  readonly name: string;
  readonly id: string;
  readonly buttons: number;
  /** Where its axes rest: a trigger on an axis rests at -1. */
  readonly rest: readonly number[];
  readonly raw: Partial<Record<GamepadButton, number>>;
  readonly rightStick: readonly [x: number, y: number];
  readonly triggers: { readonly l2: number; readonly r2: number };
}

const DRIVERS: readonly Driver[] = [
  {
    name: 'an Xbox pad on Bluetooth, through hid',
    id: 'Xbox Wireless Controller (Vendor: 0000 Product: 0000)',
    buttons: 15,
    rest: [0, 0, 0, 0, -1, -1, 0, 0],
    raw: {
      faceDown: 0,
      faceRight: 1,
      faceLeft: 3,
      faceUp: 4,
      l1: 6,
      r1: 7,
      select: 10,
      start: 11,
      guide: 12,
      l3: 13,
      r3: 14,
    },
    rightStick: [2, 3],
    triggers: { l2: 5, r2: 4 },
  },
  {
    name: 'an Xbox pad, through xpad',
    id: 'Xbox Wireless Controller (Vendor: 0000 Product: 0000)',
    buttons: 11,
    rest: [0, 0, -1, 0, 0, -1, 0, 0],
    raw: {
      faceDown: 0,
      faceRight: 1,
      faceLeft: 2,
      faceUp: 3,
      l1: 4,
      r1: 5,
      select: 6,
      start: 7,
      guide: 8,
      l3: 9,
      r3: 10,
    },
    rightStick: [3, 4],
    triggers: { l2: 2, r2: 5 },
  },
  {
    name: 'a PlayStation pad, through hid-playstation',
    id: 'DualSense Wireless Controller (Vendor: 0000 Product: 0000)',
    buttons: 13,
    rest: [0, 0, -1, 0, 0, -1, 0, 0],
    raw: {
      faceDown: 0,
      faceRight: 1,
      faceUp: 2,
      faceLeft: 3,
      l1: 4,
      r1: 5,
      select: 8,
      start: 9,
      guide: 10,
      l3: 11,
      r3: 12,
    },
    rightStick: [3, 4],
    triggers: { l2: 2, r2: 5 },
  },
];

const DPAD: readonly (readonly [GamepadButton, axis: number, value: number])[] = [
  ['dpadLeft', 6, -1],
  ['dpadRight', 6, 1],
  ['dpadUp', 7, -1],
  ['dpadDown', 7, 1],
];

const EVERY: readonly GamepadButton[] = [
  'faceDown',
  'faceRight',
  'faceLeft',
  'faceUp',
  'l1',
  'r1',
  'l2',
  'r2',
  'select',
  'start',
  'l3',
  'r3',
  'dpadUp',
  'dpadDown',
  'dpadLeft',
  'dpadRight',
  'guide',
];

function withPad(run: (browser: ReturnType<typeof fakeBrowser>, input: InputSource) => void): void {
  const browser = fakeBrowser();
  const said = vi.spyOn(console, 'warn').mockImplementation(() => {});
  try {
    run(browser, new InputSource(browser.target, [], { autoPoll: false }));
  } finally {
    said.mockRestore();
    browser.restore();
  }
}

const held = (input: InputSource): GamepadButton[] =>
  EVERY.filter((button) => input.pad(0)?.down(button) === true);

test.each(DRIVERS)('A PAD THE BROWSER PASSES THROUGH ANSWERS ITS NAMES: $name', (driver) => {
  withPad((browser, input) => {
    browser.connectRaw(driver.id, driver.buttons, driver.rest);
    input.poll();
    const pad = input.pad(0);
    if (pad === null) throw new Error('no pad');

    expect(held(input), 'nothing is held at rest').toEqual([]);
    expect([pad.trigger('l2'), pad.trigger('r2')], 'nor pulled').toEqual([0, 0]);
    expect(input.lastDevice, 'and a pad at rest takes no prompts').toBe('keyboard');
    expect([pad.mapping, pad.layout], "the browser's word, and the engine's").toEqual([
      'unknown',
      'recognised',
    ]);
    expect([pad.buttonCount, pad.axisCount]).toEqual([driver.buttons, 8]);
    expect(console.warn, 'a pad that is read right is not warned about').not.toHaveBeenCalled();

    for (const [button, index] of Object.entries(driver.raw)) {
      browser.rawButton(index, true);
      input.poll();
      expect(held(input), `raw ${index}`).toEqual([button]);
      expect(pad.pressed(button as GamepadButton)).toBe(true);
      expect(pad.button(index), 'and its own number still reaches it').toBe(true);
      browser.rawButton(index, false);
      input.poll();
    }

    for (const [button, axis, value] of DPAD) {
      browser.rawAxis(axis, value);
      input.poll();
      expect(held(input), `axis ${axis} at ${value}`).toEqual([button]);
      expect(pad.consumePress(button), 'the D-pad has edges as buttons do').toBe(true);
      browser.rawAxis(axis, 0);
      input.poll();
    }

    for (const button of ['l2', 'r2'] as const) {
      const axis = driver.triggers[button];
      browser.rawAxis(axis, 0.5);
      input.poll();
      expect(held(input)).toEqual([button]);
      expect(pad.trigger(button), 'three quarters of the way from -1 to 1').toBe(0.75);
      browser.rawAxis(axis, -1);
      input.poll();
    }

    const [rightX, rightY] = driver.rightStick;
    browser.rawAxis(rightX, 1);
    input.poll();
    expect([pad.axis('rightX'), pad.axis('rightY'), pad.axis('leftX')]).toEqual([1, 0, 0]);
    browser.rawAxis(rightX, 0);
    browser.rawAxis(rightY, -1);
    input.poll();
    expect([pad.axis('rightX'), pad.axis('rightY'), pad.axis('leftY')]).toEqual([0, -1, 0]);
  });
});

/**
 * The shape alone does not settle it for one pad: a DualSense through the kernel's general HID
 * driver has the Xbox driver's fifteen buttons and eight axes in an order of its own.
 */
test.each([
  ['a pad with fourteen buttons', 'Some Pad (Vendor: 0000 Product: 0000)', 14, 8],
  ['a pad with no D-pad on axes 6 and 7', 'Some Pad (Vendor: 0000 Product: 0000)', 11, 6],
  ['a DualSense', 'DualSense Wireless Controller (Vendor: 0000 Product: 0000)', 15, 8],
])('%s is not taken for one whose order is known', (_name, id, buttons, axes) => {
  withPad((browser, input) => {
    browser.connectRaw(id, buttons, new Array<number>(axes).fill(0));
    input.poll();
    expect(input.pad(0)?.layout).toBe('unknown');
    expect(console.warn, 'and is said so').toHaveBeenCalledTimes(1);
  });
});

/**
 * Where nothing says which axis is a trigger, where an axis rests says nothing about use: a trigger
 * rests at -1 and a throttle wherever it was left, and either read as a stick held over would keep
 * the prompts on a pad nobody is touching.
 */
test('AN AXIS RESTING AWAY FROM ITS CENTRE IS NOT SOMEBODY USING THE PAD', () => {
  withPad((browser, input) => {
    browser.connectRaw('Some Arcade Stick', 12, [0, 0, -1, 0.4, 0, -1]);
    input.poll();
    input.poll();
    expect(input.lastDevice).toBe('keyboard');

    browser.rawAxis(2, 0.2);
    input.poll();
    expect(input.lastDevice, 'moving it is').toBe('gamepad');

    browser.keyDown('KeyW');
    input.poll();
    expect(input.lastDevice, 'and leaving it there is not').toBe('keyboard');
  });
});

/** A switch panel has more buttons than a pad, and a hat on Windows is the tenth axis. */
test('every button and axis a browser passes on is reachable by its number', () => {
  withPad((browser, input) => {
    browser.connectRaw('Some Flight Stick', 32, new Array<number>(10).fill(0));
    browser.rawButton(31, true);
    browser.rawAxis(9, -1);
    input.poll();
    const pad = input.pad(0);
    expect([pad?.buttonCount, pad?.axisCount]).toEqual([32, 10]);
    expect([pad?.button(31), pad?.rawAxis(9)]).toEqual([true, -1]);
  });
});
