/** A stick under the left thumb, a button for each input that asks for one, and a surface to look around with. */
import type { InputAction } from '../project/types.ts';
import type { TouchState } from './controls.ts';

/** How far the nub goes from the middle, as a part of the stick's width: 50 of 132 as it is drawn. */
const REACH = 50 / 132;

export function touchPad(
  root: HTMLElement,
  actions: Readonly<Record<string, InputAction>>,
  state: TouchState,
  looks: boolean,
): () => void {
  const made: HTMLElement[] = [];
  if (looks) {
    const surface = document.createElement('div');
    surface.className = 'turn';
    let last: readonly [number, number] | null = null;
    surface.addEventListener('pointerdown', (event) => {
      last = [event.clientX, event.clientY];
      surface.setPointerCapture(event.pointerId);
    });
    surface.addEventListener('pointermove', (event) => {
      if (last === null) return;
      state.look = [
        state.look[0] + (event.clientX - last[0]) * 0.005,
        state.look[1] - (event.clientY - last[1]) * 0.005,
      ];
      last = [event.clientX, event.clientY];
    });
    for (const end of ['pointerup', 'pointercancel'] as const)
      surface.addEventListener(end, () => (last = null));
    made.push(surface);
  }

  const buttons = document.createElement('div');
  buttons.className = 'pads';
  for (const [name, action] of Object.entries(actions)) {
    if (action.touch === 'stick' && action.kind === 'stick') {
      const base = document.createElement('div');
      base.className = 'stick';
      const nub = document.createElement('i');
      base.append(nub);
      /* As large as the game asked for it to be, and so is how far it goes. */
      let reach = 50;
      const set = (x: number, y: number): void => {
        const length = Math.hypot(x, y);
        const cut = length > reach ? reach / length : 1;
        nub.style.transform = `translate(${x * cut}px, ${y * cut}px)`;
        state.sticks[name] = [(x * cut) / reach, -(y * cut) / reach];
      };
      const follow = (event: PointerEvent): void => {
        const box = base.getBoundingClientRect();
        set(event.clientX - box.left - box.width / 2, event.clientY - box.top - box.height / 2);
      };
      base.addEventListener('pointerdown', (event) => {
        reach = base.offsetWidth * REACH || 50;
        base.setPointerCapture(event.pointerId);
        follow(event);
      });
      base.addEventListener('pointermove', (event) => {
        if (base.hasPointerCapture(event.pointerId)) follow(event);
      });
      for (const end of ['pointerup', 'pointercancel'] as const)
        base.addEventListener(end, () => set(0, 0));
      made.push(base);
    } else if (action.touch === 'button' && action.kind === 'button') {
      const button = document.createElement('button');
      button.className = 'pad';
      button.textContent = action.label ?? name;
      button.addEventListener('pointerdown', (event) => {
        event.preventDefault();
        button.setPointerCapture(event.pointerId);
        state.held.add(name);
        button.classList.add('down');
      });
      for (const end of ['pointerup', 'pointercancel'] as const)
        button.addEventListener(end, () => {
          state.held.delete(name);
          button.classList.remove('down');
        });
      buttons.append(button);
    }
  }
  if (buttons.childElementCount > 0) made.push(buttons);
  root.append(...made);
  return () => {
    for (const element of made) element.remove();
    state.held.clear();
  };
}
