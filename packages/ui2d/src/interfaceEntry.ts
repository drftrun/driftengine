/*! DriftEngine | Copyright 2026 Drift Technologies | Apache-2.0 | https://github.com/drftrun/driftengine */
/**
 * `@driftengine/ui2d/interface`: how an interface looks, as one batch of boxes with round corners, letters and pictures.
 *
 * The tree in `@driftengine/ui2d` lays it out and routes a pointer and the keys to it; what is here draws it, over a frame or
 * standing in its world, with letters made into distance fields as they are asked for. A door of its own, because a game
 * that draws sprites and tilemaps wants none of it, and a bundler that shares a file between two parts of a page shares all
 * that its index names.
 */
export { GLYPH_REACH, GlyphAtlas, GlyphPage } from './glyphAtlas.ts';
export type { AtlasGlyph, GlyphFace, GlyphPainter, PaintedGlyph } from './glyphAtlas.ts';
export { createPagePainter, createPixelPainter } from './glyphPainters.ts';
export { TextLines, piecesOf } from './textLines.ts';
export type { TextLinesStyle } from './textLines.ts';
export { distanceField } from './distanceField.ts';
export {
  UI_FLOATS,
  createUiBatch,
  drawUiBox,
  drawUiGlyph,
  drawUiPicture,
  drawUiText,
  resetUiBatch,
  setUiClip,
  setUiPlane,
} from './uiBatch.ts';
export type { UiBatch, UiTextBox, UiTextInk } from './uiBatch.ts';
export { UiStore } from './uiStore.ts';
export type { UiTexture } from './uiStore.ts';
export { createUiPass } from './uiPass.ts';
export type { UiPass, UiPassOptions } from './uiPass.ts';
export { Subtitles } from './subtitles.ts';
export type { ScreenInsets, SubtitleLook, SubtitleOptions } from './subtitles.ts';
export { PromptSigns } from './promptSigns.ts';
export type { PromptLook, PromptSignsOptions } from './promptSigns.ts';
export { Menu } from './menu.ts';
export type { MenuOptions } from './menu.ts';
export type { MenuLook } from './menuPaint.ts';
export { creditsPage, keyRows, pictureRows, soundRows } from './menuRows.ts';
export type { BusLevels, MenuPage, MenuRow, MenuText } from './menuRows.ts';
export { InterfaceCanvas } from './interfaceCanvas.ts';
export type { InterfaceCanvasOptions } from './interfaceCanvas.ts';
