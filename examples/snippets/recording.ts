/**
 * The parts of recording the example does not show: a game's own loop filmed with its sound, a running page filmed from outside, which buttons a browser can offer, handing a
 * clip to a phone's share sheet, a frame size chosen from what the device is managing, and the
 * pacer on its own.
 *
 * A snippet, typechecked with the examples and quoted by the manual's recording chapter.
 */
import { AudioGraph } from '@driftengine/audio';
import {
  FramePacer,
  clipBitrate,
  describeClipMime,
  exportSizeFor,
  offerClip,
  startLoop,
  stillFrame,
  supportedClipMimeType,
} from '@driftengine/core';
import type { LoopHooks, RendererApi } from '@driftengine/core';
import { film as filmPage } from '@driftengine/media/scripts/film.mjs';
import {
  ClipEncoder,
  FilmFrames,
  clipEncodingSupported,
  framesReachEncoder,
  offlineEncodingSupported,
} from '@driftengine/media';

// #region film
/**
 * A film of a game: its own loop, drawn picture after picture however long each takes, with the sound of the same run.
 * `begin` starts the game on the graph it is given, which plays nothing and is rendered once every picture is drawn.
 */
export async function film(
  canvas: HTMLCanvasElement,
  renderer: RendererApi,
  live: AudioGraph,
  begin: (sound: AudioGraph) => LoopHooks,
  { width, height, fps, seconds }: { width: number; height: number; fps: number; seconds: number },
): Promise<Blob | null> {
  const { sampleRate } = live.context;
  const context = new OfflineAudioContext(2, Math.ceil(seconds * sampleRate), sampleRate);
  const sound = await AudioGraph.create({ stemCount: 4, context, levels: live.levels });
  if (sound === null) return null;
  /* What the game has loaded already, as it is. */
  sound.registry.adopt(live.registry);

  const bitrate = clipBitrate(width, height, fps);
  const encoder = await ClipEncoder.open({ width, height, fps, bitrate, sampleRate });
  const frames = new FilmFrames(fps);
  const stop = startLoop(begin(sound), { frameSource: frames });
  renderer.lockDrawingBuffer(width, height);
  try {
    for (let i = 0; i < Math.round(seconds * fps); i += 1) {
      /* A moment for the page, which is also when the picture before this one is let go. */
      await new Promise(requestAnimationFrame);
      /* Whatever the game plays, moves or fades as this picture is made belongs to this moment of the film. */
      sound.at(i / fps);
      frames.next();
      const picture = stillFrame(canvas);
      if (picture !== null) await encoder.addFrame(picture, i);
    }
  } finally {
    stop();
    renderer.unlockDrawingBuffer();
  }
  await encoder.addAudio(await context.startRendering());
  return encoder.finish();
}
// #endregion

// #region page
/** Six seconds of the running game, from a script of your own in Node: two keys and a tap, at their seconds of the film. */
export const shot = () =>
  filmPage({
    url: 'http://localhost:5173/',
    ready: 'globalThis.game',
    seconds: 6,
    fps: 60,
    width: 1920,
    height: 1080,
    out: 'shots/walk.mp4',
    script: [
      { at: 0.5, hold: ['KeyW'] },
      { at: 2, tap: 'Space' },
      { at: 4, hold: [] },
    ],
  });
// #endregion

// #region offer
/**
 * What to offer, asked once before anything is built: a still always, a recording where the
 * browser has a recorder, and a render where it can encode a clip of this size and hands its
 * encoder real pictures.
 */
export async function whatToOffer(width: number, height: number, fps: number) {
  const recordable = supportedClipMimeType();
  const renderable =
    offlineEncodingSupported() &&
    (await clipEncodingSupported({
      width,
      height,
      fps,
      bitrate: clipBitrate(width, height, fps),
    })) &&
    (await framesReachEncoder()) !== 'empty';
  return {
    still: true,
    record: recordable !== null,
    /* MP4 with AAC is the one file every phone's share targets take as it is. */
    recordShareable: recordable !== null && describeClipMime(recordable).shareable,
    render: renderable,
  };
}
// #endregion

// #region share
/** A finished clip to the share sheet where there is one, and a download where there is not. */
export async function share(clip: Blob): Promise<void> {
  await offerClip(clip, clip.type.includes('mp4') ? 'clip.mp4' : 'clip.webm');
}
// #endregion

// #region size
/**
 * The frame to record at, from what the renderer is managing in the window. A device below the
 * clip's rate records at two thirds the size, which keeps its rate: a slightly softer clip that
 * holds 30 fps reads better than a sharp one that judders.
 */
export function recordingSize(window: HTMLCanvasElement, measuredFps: number) {
  return exportSizeFor(1080, 1920, measuredFps, 30, window.width * window.height);
}
// #endregion

// #region pacer
/**
 * The pacer alone, for a page that captures frames some other way. It keeps every n-th animation
 * frame, n chosen from the loop's measured rate, so the frames kept are evenly spaced and so is
 * what they show; `report` says what it managed.
 */
const pacer = new FramePacer(30);

export function onAnimationFrame(nowMs: number, capture: () => void): void {
  if (!pacer.due(nowMs)) return;
  capture();
  pacer.offer(nowMs);
}

export function howItWent(): string {
  const { capturedFps, worstGapMs, slipped } = pacer.report;
  return `${capturedFps.toFixed(1)} fps, worst gap ${worstGapMs.toFixed(0)} ms, ${slipped} slipped`;
}
// #endregion
