/**
 * What the manual's page about talk quotes: a line said in its turn, with its subtitle beside it. Compiled and not run.
 */
import { Dialogue } from '@driftengine/core';
import type { DialogueFile, Said } from '@driftengine/core';
import { Voices } from '@driftengine/audio';
import type { MixConsole } from '@driftengine/audio';
import { Subtitles } from '@driftengine/ui2d/interface';
import type { GlyphAtlas, ScreenInsets, UiBatch } from '@driftengine/ui2d/interface';

declare const atlas: GlyphAtlas;
declare const batch: UiBatch;
declare const mix: MixConsole;
declare const fetchSound: (recording: string) => Promise<AudioBuffer>;
declare const file: DialogueFile;

const dialogue = new Dialogue(file);

// #region subtitles
const subtitles = new Subtitles(atlas, { size: 1, box: 0.4 });

/** Each frame, on a screen of so many units. `insets` are the edges it keeps for itself. */
export function drawSubtitles(dt: number, width: number, height: number, insets: ScreenInsets) {
  subtitles.step(dt);
  subtitles.draw(batch, width, height, devicePixelRatio, insets);
}
// #endregion

// #region voices
const voices = new Voices<Said>(mix, {
  load: (recording) => fetchSound(recording),
  onBegin: ({ said, seconds }) => subtitles.say(said, seconds),
  onEnd: ({ said }) => subtitles.hush(said.who),
});

/** It may cut off a lesser line, and is not said at all once three seconds have gone by. */
export const someoneKnocks = () => voices.say(dialogue.said('door'), { rank: 2, waits: 3 });
/** Each frame: whose turn it is, and how loud the music is. */
export const speak = () => voices.step();
// #endregion
