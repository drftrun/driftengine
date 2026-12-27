/**
 * A tree of nodes drawn with round corners and the page's own letters, and what a screen reader is told of it.
 *
 * A snippet, typechecked with the examples and quoted by the manual's interfaces chapter.
 */
import { srgbColor } from '@driftengine/core';
import type { RendererApi } from '@driftengine/core';
import { a11yTree } from '@driftengine/ui2d';
import type { A11yHost, A11yNode, UiInput, UiNode } from '@driftengine/ui2d';
import {
  GlyphAtlas,
  TextLines,
  UiStore,
  createPagePainter,
  createPixelPainter,
  createUiPass,
  drawUiBox,
  drawUiText,
} from '@driftengine/ui2d/interface';

// #region draw
const FACE = { family: 'system-ui, sans-serif', weight: 600 };
const SIZE = 18;
const INK = { size: SIZE, color: srgbColor(0.93, 0.94, 0.97), opacity: 1, soft: 0 };

/** Draws a tree that `layoutUiTree` has laid out, over the finished frame. Call `draw` after `endFrame`. */
export function letteredInterface(renderer: RendererApi): {
  draw(root: UiNode, width: number, height: number): void;
} {
  /* The page's own fonts, or the pixel font on a host with no page. No font file is fetched. */
  const atlas = new GlyphAtlas(createPagePainter() ?? createPixelPainter());
  const pass = createUiPass(new UiStore(atlas));
  const handle = renderer.registerPass(pass);
  const texts = new WeakMap<UiNode, TextLines>();
  const density = devicePixelRatio;
  const style = { face: FACE, size: SIZE, wrap: 0, density };
  const box = {
    x: 0,
    y: 0,
    w: 0,
    h: 0,
    tall: SIZE * 1.25,
    align: 0.5,
    density,
    swell: 1,
    down: 0,
  };

  function paint(node: UiNode): void {
    if (node.hidden) return;
    const { x, y, w, h } = node.rect;
    if (node.background !== null) drawUiBox(pass.batch, x, y, w, h, node.background, 1, 10);
    if (node.text !== '') {
      let lines = texts.get(node);
      if (lines === undefined) texts.set(node, (lines = new TextLines()));
      /* Laid out again only when the words, the size or the width are others. */
      lines.set(atlas, node.text, style);
      box.x = x;
      box.y = y;
      box.w = w;
      box.h = h;
      drawUiText(pass.batch, lines, box, INK);
    }
    for (const child of node.children) paint(child);
  }

  return {
    draw(root, width, height) {
      pass.reset();
      pass.setScreen(width, height);
      paint(root);
      renderer.drawPass(handle);
    },
  };
}
// #endregion

// #region spoken
/** Kept and filled again, so telling it every frame makes nothing. */
const spoken: A11yNode[] = [];

/** What the tree says to whoever reads the screen aloud, with the button the keys are on marked as focused. */
export function speak(host: A11yHost, root: UiNode, input: UiInput): void {
  const count = a11yTree(root, spoken, input.focused);
  host.publish(spoken, count);
}
// #endregion
