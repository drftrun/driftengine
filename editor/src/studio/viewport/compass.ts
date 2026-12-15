/**
 * Which way the view faces, in a corner of it: three axes that turn as it does.
 *
 * A press on an end goes round to that side, and a drag on it goes round by hand. What an end is called is said as a
 * side and not as a letter only, since a person placing a door thinks of its front.
 */
import { h } from '../ui/dom.ts';
import type { Eye } from './eye.ts';

const { PI } = Math;
/** Straight down or up has no front of its own, so it stops a hair short. */
const STEEP = PI / 2 - 0.01;

export interface Side {
  readonly axis: readonly [number, number, number];
  readonly name: string;
  readonly letter: string;
  readonly ink: 'x' | 'y' | 'z';
  /** Where the eye turns to, to stand on that side. The front and the back keep no turn of their own. */
  readonly yaw: number | null;
  readonly pitch: number;
}

export const SIDES: readonly Side[] = [
  { axis: [0, 0, 1], name: 'front', letter: 'Z', ink: 'z', yaw: 0, pitch: 0 },
  { axis: [1, 0, 0], name: 'right', letter: 'X', ink: 'x', yaw: -PI / 2, pitch: 0 },
  { axis: [0, 1, 0], name: 'above', letter: 'Y', ink: 'y', yaw: null, pitch: -STEEP },
  { axis: [-1, 0, 0], name: 'left', letter: '', ink: 'x', yaw: PI / 2, pitch: 0 },
  { axis: [0, -1, 0], name: 'below', letter: '', ink: 'y', yaw: null, pitch: STEEP },
  { axis: [0, 0, -1], name: 'back', letter: '', ink: 'z', yaw: PI, pitch: 0 },
];

/** An axis as it is seen: right, up and towards whoever looks. */
export function seen(
  axis: readonly [number, number, number],
  yaw: number,
  pitch: number,
): [number, number, number] {
  const [c, s] = [Math.cos(yaw), Math.sin(yaw)];
  const [cp, sp] = [Math.cos(pitch), Math.sin(pitch)];
  const [x, y, z] = axis;
  return [x * c + z * s, -x * s * sp + y * cp + z * c * sp, -(x * s * cp + y * sp - z * c * cp)];
}

const REACH = 30;
const SVG = 'http://www.w3.org/2000/svg';

export function compass(eye: Eye): { readonly element: HTMLElement; draw(): void } {
  const svg = document.createElementNS(SVG, 'svg');
  svg.setAttribute('viewBox', '-44 -44 88 88');
  svg.setAttribute('aria-hidden', 'true');
  const ends = SIDES.map((side) => {
    const line = side.letter === '' ? null : document.createElementNS(SVG, 'line');
    line?.setAttribute('class', `is-${side.ink}`);
    if (line !== null) svg.append(line);
    const button = h(
      'button',
      {
        class: `compass-end is-${side.ink}${side.letter === '' ? ' is-far' : ''}`,
        title: `Look from ${side.name === 'above' || side.name === 'below' ? '' : 'the '}${side.name}`,
        data: { side: side.name },
      },
      side.letter,
    );
    return { side, line, button };
  });
  const go = (side: Side): void => eye.swingTo(side.yaw ?? eye.yaw, side.pitch);
  const element = h(
    'div',
    { class: 'compass', role: 'group', attrs: { 'aria-label': 'Which way the view faces' } },
    svg,
    ends.map((one) => one.button),
  );

  let held: { moved: number; readonly side: Side | undefined } | null = null;
  element.addEventListener('pointerdown', (event) => {
    if (event.button !== 0) return;
    const at = event.target as Element;
    held = { moved: 0, side: ends.find((one) => one.button === at)?.side };
    element.setPointerCapture(event.pointerId);
    event.preventDefault();
  });
  element.addEventListener('pointermove', (event) => {
    if (held === null) return;
    held.moved += Math.abs(event.movementX) + Math.abs(event.movementY);
    if (held.moved > 4) eye.orbit(event.movementX * 1.6, event.movementY * 1.6);
  });
  const up = (): void => {
    if (held !== null && held.moved <= 4 && held.side !== undefined) go(held.side);
    held = null;
  };
  element.addEventListener('pointerup', up);
  element.addEventListener('pointercancel', () => (held = null));
  /* A press of a key on an end is a click without a pointer. */
  for (const { side, button } of ends)
    button.addEventListener('click', (event) => event.detail === 0 && go(side));

  let [yaw, pitch] = [Number.NaN, Number.NaN];
  return {
    element,
    draw: () => {
      if (eye.yaw === yaw && eye.pitch === pitch) return;
      [yaw, pitch] = [eye.yaw, eye.pitch];
      for (const { side, line, button } of ends) {
        const [x, y, near] = seen(side.axis, yaw, pitch);
        line?.setAttribute('x2', String(x * REACH));
        line?.setAttribute('y2', String(-y * REACH));
        button.style.transform = `translate(${x * REACH}px, ${-y * REACH}px)`;
        button.style.zIndex = String(Math.round(near * 10) + 20);
        button.style.opacity = String(0.72 + near * 0.28);
      }
    },
  };
}
