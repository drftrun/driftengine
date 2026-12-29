/**
 * Render quality: a profile chosen when the renderer is built and changed while the game runs, a governor that changes
 * it by the frame's time, and the few dials that move per frame.
 *
 * A snippet, typechecked with the examples and quoted by the manual's quality chapter.
 */
import { DEFAULT_RENDER_QUALITY, LevelGovernor, createRenderer } from '@driftengine/core';
import type { RenderQualityOptions, RendererApi, SplashProgress } from '@driftengine/core';

// #region profiles
/** A desktop profile: a filmic tone curve, real brightness through the composite, and post effects. */
export const DESKTOP: RenderQualityOptions = {
  maxDevicePixelRatio: 2,
  outputTransform: 'aces',
  outputExposure: 1.4,
  screenEffects: true,
  hdrScene: true,
  sceneSamples: 4,
  bloom: 0.5,
  bloomThreshold: 1,
  ambientOcclusion: 0.6,
  directionalShadows: true,
  directionalShadowMapSize: 2048,
  pointShadows: true,
};

/** A phone profile: fewer pixels, a smaller shadow map, and no full-frame post pass. */
export const PHONE: RenderQualityOptions = {
  maxDevicePixelRatio: 1.25,
  maxDrawingBufferPixels: 1280 * 720,
  outputTransform: 'aces',
  outputExposure: 1.4,
  screenEffects: false,
  directionalShadows: true,
  directionalShadowMapSize: 1024,
  pointShadows: false,
};

export async function build(canvas: HTMLCanvasElement, phone: boolean) {
  return createRenderer(canvas, phone ? PHONE : DESKTOP);
}
// #endregion

// #region live
/**
 * A whole profile, from the renderer's own values: `setQuality` keeps what a call does not name, so without this,
 * going from the phone's profile back to the desk's would keep the phone's pixel limit, which the desk's never names.
 */
const whole = (profile: RenderQualityOptions): RenderQualityOptions => ({
  ...DEFAULT_RENDER_QUALITY,
  ...profile,
});

/** A settings screen applies a profile while the game runs: the same renderer, from the next frame. */
export async function applySettings(renderer: RendererApi, phone: boolean): Promise<void> {
  await renderer.setQuality(whole(phone ? PHONE : DESKTOP));
}

/** Levels from cheapest to finest, and a governor that moves between them as the frame time says. */
const LEVELS: readonly RenderQualityOptions[] = [PHONE, DESKTOP];

export function governLevels(renderer: RendererApi): (dtSec: number) => void {
  const governor = new LevelGovernor({
    levels: LEVELS.length,
    start: LEVELS.length - 1,
    apply: (level) => void renderer.setQuality(whole(LEVELS[level] ?? PHONE)),
  });
  /* Each frame, with what the GPU spent where the timer answers (`gpuTiming: true`) and null where it does not. */
  return (dtSec) => {
    const sample = renderer.gpuTimer.poll();
    governor.observe(
      dtSec,
      sample === null ? null : sample.shadows + sample.reflection + sample.rest,
    );
  };
}
// #endregion

// #region dials
/** The dials that may move within a frame, set as often as the frame wants them. */
export function cinematicMoment(renderer: RendererApi, intensity: number): void {
  renderer.setBloom(0.5 + intensity * 0.5);
  renderer.setOutputExposure(1.4 + intensity * 0.6);
  renderer.setCameraMotionBlur(intensity);
  renderer.setVignette(intensity * 0.4);
}
// #endregion

// #region shaders
/** Every place once, and then the shaders all of it needs, on the bar the files were on. */
export async function drawThenWait(
  renderer: RendererApi,
  places: readonly (() => void)[],
  bar: SplashProgress<'files' | 'shaders'>,
) {
  for (const draw of places) {
    await new Promise((next) => requestAnimationFrame(next));
    draw();
  }
  await renderer.ready({
    leanShaders: true,
    onProgress: (made, of) =>
      bar.set('shaders', made / of, `Preparing the picture, ${made} of ${of}`),
  });
}
// #endregion

// #region menu
/** While a menu is up, the shaders that are never made in the middle of a game. Closing it stops that, and what is made is kept. */
export function whileInMenu(renderer: RendererApi): () => void {
  const menu = new AbortController();
  void renderer.ready({ leanShaders: 'all', signal: menu.signal });
  return () => menu.abort();
}
// #endregion

// #region late
/** What a minute of play still compiled after the loading screen went, a line each. None is what a game wants to read here. */
export async function compiledInPlay(renderer: RendererApi, playAMinute: () => Promise<void>) {
  await renderer.ready({ leanShaders: true });
  await playAMinute();
  return renderer
    .compiledSinceReady()
    .map(({ shader, mesh, frame, isWaitedFor }) =>
      [`frame ${frame}`, shader, mesh ?? '', isWaitedFor ? 'the picture waited' : ''].join('  '),
    );
}
// #endregion
