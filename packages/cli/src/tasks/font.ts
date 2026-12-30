import { FONT_OPTIONS, makeFont } from '../font/font.ts';
import { defineTask } from '../task.ts';

export const font = defineTask({
  name: 'font',
  about: "A font's letters as one picture that stays sharp at any size",
  takes: '',
  examples: ['driftengine font --font Display.ttf --glyphs glyphs.txt -o public/fonts'],
  notes: [
    'Whether that font may be shipped in a game is for its licence to say, and nothing here reads one.',
  ],
  options: FONT_OPTIONS,
  async run({ options, root }) {
    return { ...(await makeFont(options, root)) };
  },
});
