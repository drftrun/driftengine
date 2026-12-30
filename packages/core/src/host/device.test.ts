import { expect, test } from 'vitest';
import { betterOnWebGl2, deviceKindOf } from './device.ts';
import type { DeviceFacts } from './device.ts';

const facts = (userAgent: string, more: Partial<DeviceFacts> = {}): DeviceFacts => ({
  userAgent,
  platform: '',
  touchPoints: 0,
  isTouchedFirst: false,
  shortSide: 1080,
  memoryGb: null,
  ...more,
});
const ANDROID =
  'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/144.0.0.0 Mobile Safari/537.36';
const TABLET = ANDROID.replace(' Mobile', '');
const MAC =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/19.0 Safari/605.1.15';
const LINUX =
  'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/144.0.0.0 Safari/537.36';

test('A PHONE WITH A PEN IS A PHONE AND AN IPAD IS A TABLET, whatever their pointers and their names say', () => {
  expect(deviceKindOf(facts(ANDROID, { touchPoints: 5 }))).toBe('phone');
  expect(deviceKindOf(facts(TABLET, { touchPoints: 10 }))).toBe('tablet');
  expect(deviceKindOf(facts(MAC, { platform: 'MacIntel', touchPoints: 5 }))).toBe('tablet');
  expect(
    deviceKindOf(
      facts('Mozilla/5.0 (iPhone; CPU iPhone OS 26_1 like Mac OS X)', {
        platform: 'iPhone',
        touchPoints: 5,
      }),
    ),
  ).toBe('phone');
});

test('a Mac, a laptop that is touched and a page with no device to ask are computers', () => {
  expect(deviceKindOf(facts(MAC, { platform: 'MacIntel' }))).toBe('computer');
  expect(
    deviceKindOf(
      facts('Mozilla/5.0 (Windows NT 10.0; Win64; x64)', {
        platform: 'Win32',
        touchPoints: 10,
        isTouchedFirst: true,
      }),
    ),
  ).toBe('computer');
  expect(deviceKindOf(facts(LINUX, { touchPoints: 10 }))).toBe('computer');
  expect(deviceKindOf(facts(''))).toBe('computer');
});

test('one that asks for the desktop’s page is told by its fingers and its screen', () => {
  expect(deviceKindOf(facts(LINUX, { touchPoints: 5, isTouchedFirst: true, shortSide: 412 }))).toBe(
    'phone',
  );
  expect(
    deviceKindOf(facts(LINUX, { touchPoints: 10, isTouchedFirst: true, shortSide: 800 })),
  ).toBe('tablet');
});

test('ONLY WHAT WAS MEASURED IS SENT TO WEBGL2: the card and the system it was measured on', () => {
  expect(betterOnWebGl2('qualcomm adreno-7xx', { userAgent: ANDROID })).toContain('25');
  expect(
    betterOnWebGl2('ANGLE (Qualcomm, Adreno (TM) 740, OpenGL ES 3.2)', { userAgent: ANDROID }),
  ).toContain('25');
  expect(
    betterOnWebGl2('qualcomm adreno-7xx', { userAgent: 'Mozilla/5.0 (Windows NT 10.0; ARM64)' }),
  ).toBeNull();
  expect(betterOnWebGl2('qualcomm adreno-8xx', { userAgent: ANDROID })).toBeNull();
  expect(betterOnWebGl2('intel xe-lpg', { userAgent: LINUX })).toContain('third');
  expect(
    betterOnWebGl2('intel xe-lpg', { userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)' }),
  ).toBeNull();
  expect(betterOnWebGl2('amd rdna-4', { userAgent: LINUX })).toBeNull();
});
