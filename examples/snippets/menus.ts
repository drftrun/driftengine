/**
 * A title, settings and credits out of rows, with the button for whatever is in somebody's hands.
 *
 * A snippet, typechecked with the examples and quoted by the manual's page about the interface.
 */
import type { ActionMap, InputSource, RendererApi } from '@driftengine/core';
import { PromptFinder } from '@driftengine/core';
import {
  Menu,
  PromptSigns,
  creditsPage,
  keyRows,
  pictureRows,
  soundRows,
} from '@driftengine/ui2d/interface';
import type { GlyphAtlas, UiBatch } from '@driftengine/ui2d/interface';
import type { MixConsole } from '@driftengine/audio';
import type { AutoLevel } from '@driftengine/core';

declare const atlas: GlyphAtlas;
declare const batch: UiBatch;
declare const input: InputSource;
declare const actions: ActionMap;
declare const mix: MixConsole;
declare const auto: AutoLevel;
declare const renderer: RendererApi;
declare const begin: () => void;

// #region menu
const signs = new PromptSigns(atlas, new PromptFinder(actions, input));
const menu = new Menu(atlas, {
  actions,
  signs,
  look: { accent: [0.9, 0.6, 0.2, 1] },
  pages: {
    title: {
      title: 'The Harbour',
      rows: [
        { kind: 'do', label: 'Begin', does: begin },
        { kind: 'go', label: 'Settings', to: 'settings' },
        { kind: 'go', label: 'Credits', to: 'credits' },
      ],
    },
    settings: {
      title: 'Settings',
      rows: [
        ...pictureRows('Picture', ['Light', 'Middle', 'Full'], {
          get: () => auto.level,
          set: (level) => auto.choose(level),
        }),
        ...soundRows(mix, { music: 'Music', effects: 'Effects', voice: 'Voices' }),
        ...keyRows(actions, { jump: 'Jump', use: 'Open' }, 'As they were'),
        { kind: 'back', label: 'Back' },
      ],
    },
    credits: creditsPage({ 'A game by': ['You'] }, 'Back'),
  },
});
menu.open('title');
// #endregion

// #region frame
/** Once a picture. `read` takes keys, pads and what is bound, and the pointer is told by `point`. */
export function drawMenu(dt: number): void {
  if (!menu.isOpen) return;
  menu.read(input, dt);
  menu.step(dt);
  menu.draw(batch, renderer.cssWidth, renderer.cssHeight, devicePixelRatio);
}
addEventListener('pointermove', ({ clientX, clientY, buttons }) =>
  menu.point(clientX, clientY, buttons === 1),
);
// #endregion

// #region sign
/** Beside a door: the key they chose for it, or the button on the pad they hold. */
export const beside = (x: number, y: number) => signs.draw(batch, 'use', x, y, 28);
// #endregion
