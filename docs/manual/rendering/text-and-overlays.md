---
title: Text and overlays
description: A built-in pixel font for heads-up displays, panels and keycaps, a portrait in a box of its own, and text in the world, flat or in solid letters.
packages: ['@driftengine/core']
---

# Text and overlays

The engine draws text three ways. A 5×7 pixel font is built into the code from bitmasks, so a heads-up
display downloads nothing and carries nothing to license. Signed-distance-field text draws a font you
supply, crisp at any size, in the world. And [solid letters](#solid-letters) are cut from a font's own
outlines, for a title with a body to it. Menus, buttons and layout are the job of the
`@driftengine/ui2d` package, in the Input and interface section.

<!-- run: overlay-text -->

## The pixel font

```ts sample=overlay-text/main.ts#text
/** One handle per message, laid out once and again only when its string changes. */
const title = renderer.createText();
const timer = renderer.createText();
const prompt = renderer.createText();
const keycap = renderer.createText();
renderer.setText(title, 'DRIFTENGINE');
renderer.setText(prompt, 'TO JUMP');
renderer.setText(timer, '0 S');
/** A solid plate of cells behind the key: SPACE is 29 cells wide, and two of margin all round. */
renderer.setPlate(keycap, 33, 11, -2);
const keyLabel = renderer.createText();
renderer.setText(keyLabel, 'SPACE');
```

`createText()` makes a handle for one message. `setText(handle, string)` lays it out, and does
nothing when the string is the one already laid out, so calling it every frame with an unchanged
string is free; the example rebuilds the timer's string only when the second changes. Make one handle
per message slot and keep it.

```ts sample=overlay-text/main.ts#styles
/** Styles are rebuilt only when the screen's size changes the cell size, never per frame. */
let cell = 0;
let titleStyle: TextStyle = DEFAULT_TEXT_STYLE;
let bodyStyle: TextStyle = DEFAULT_TEXT_STYLE;
let plateStyle: TextStyle = DEFAULT_TEXT_STYLE;
let keyStyle: TextStyle = DEFAULT_TEXT_STYLE;
function restyle(size: number): void {
  cell = size;
  titleStyle = { ...DEFAULT_TEXT_STYLE, cellSize: size, color: srgbColor(1, 0.85, 0.35), glow: 1 };
  bodyStyle = { ...DEFAULT_TEXT_STYLE, cellSize: size, color: srgbColor(0.8, 0.84, 0.92) };
  plateStyle = { ...DEFAULT_TEXT_STYLE, cellSize: size, color: srgbColor(0.9, 0.9, 0.95) };
  keyStyle = { ...plateStyle, color: srgbColor(0.08, 0.09, 0.12) };
}
```

A `TextStyle` sets `cellSize`, the pixels per cell of a glyph, the `color`, `glow` for text that reads
as lit, and `alpha`. The rest animates text in: `reveal` from 0 to 1 runs the arrival, `spin` and
`punch` tumble and pop each character as it lands, and `bob` keeps it moving gently while it idles.
Build styles when the screen size changes, not every frame.

## Panels and text over the scene

```ts sample=overlay-text/main.ts#hud
/* A backing panel first, then the glyphs over it, in CSS pixels from the top left. */
const left = Math.round(width * 0.06);
const baseline = Math.round(height * 0.18);
renderer.fillPanel(
  { left: left - cell * 3, top: baseline - cell * 10, width: cell * 72, height: cell * 22 },
  PANEL,
  0.8,
);
renderer.drawText(title, width, height, left, baseline, titleStyle, seconds);
renderer.drawText(timer, width, height, left, baseline + cell * 10, bodyStyle, seconds);
```

`drawText(handle, width, height, x, baseline, style, time)` draws in CSS pixels from the top left of
the viewport you pass, with `baseline` measured down from the top. `fillPanel(rect, color, alpha)`
fills a rectangle behind it. `textWidth(handle, cellSize)` measures a string for centring or
right-aligning.

```ts sample=overlay-text/main.ts#keycap
/* A key drawn as a plate with its letters over it, then the words after it. */
const keyX = left;
const keyY = Math.round(height * 0.86);
renderer.drawText(keycap, width, height, keyX, keyY, plateStyle, seconds);
renderer.drawText(keyLabel, width, height, keyX + cell * 2, keyY, keyStyle, seconds);
renderer.drawText(prompt, width, height, keyX + cell * 36, keyY, bodyStyle, seconds);
```

`setPlate(handle, widthCells, heightCells, bottomCell)` turns a handle into a solid rectangle of
cells, for a keycap or a backing plate; `bottomCell` is where it starts, in the same
baseline-relative cells the glyphs use. A row of block glyphs would come out striped and sized in
whole glyph widths. Draw the plate first and the word over it.

Overlays may be drawn before `endFrame`, as here, or after it, over the presented frame, on both
backends. Text and panels are encoded for the screen and never put through a tone curve or an
exposure, so a colour picked by eye goes through `srgbColor` and comes out exactly as picked under
any `outputTransform`. Under `hdrScene` an overlay drawn before `endFrame` is part of the picture the
resolve tone maps; draw it after `endFrame` to keep it as picked.

## A portrait in a box

```ts sample=overlay-text/main.ts#inset
/* A box in the corner with its own camera and its own backdrop, drawn into the same frame. */
const box = { left: width - 220, top: 24, width: 196, height: 196 };
const aspect = renderer.beginInset(box, INSET_CLEAR);
gemNode.setRotationAxisAngle(0, 1, 0, seconds);
gemNode.updateWorld();
portrait.updateMatrices(aspect);
renderer.bindMeshPass(portrait, DAYLIGHT);
renderer.drawMesh(gem, gemNode.worldMatrix);
renderer.endInset();
```

`beginInset(rect, clear)` draws into a rectangle of the canvas on its own terms: a character preview
on a menu, an item in an inventory slot, a minimap. It takes the rectangle in CSS pixels, returns its
aspect ratio for the camera that fills it, and clears only inside it, so the frame around survives.
Bind a pass, draw, and `endInset()`. A `clear` of `null` clears only depth, for an object drawn into
the live frame instead of onto a backdrop.

## A view model

```ts sample=snippets/viewModel.ts#view-model
/** The world first, then the view model over it, through the same camera. */
export function drawWithViewModel(
  renderer: RendererApi,
  camera: Camera,
  env: Environment,
  world: () => void,
  weapon: MeshHandle,
  weaponModel: Float32Array,
): void {
  renderer.bindMeshPass(camera, env);
  world();
  renderer.beginViewModel();
  renderer.drawMesh(weapon, weaponModel);
  renderer.endViewModel();
}
```

`beginViewModel(share)` draws what follows in the nearest `share` of the depth range, 1% by default,
until `endViewModel()`: a first person's arms and weapon land in front of anything past the near
plane, so they never go into the wall they are pushed against. The world's depth is kept, so ambient
occlusion, depth of field and fog still see the world behind the weapon. Draw the view model with
the frame's camera, or bind one with its own field of view first. Its pixels take no motion of their
own under temporal reconstruction, so draw a view model with multisampling, and not inside an inset,
which has a depth of its own. `endFrame` closes one left open.

## Text in the world

```ts sample=snippets/text.ts#sdf
/** Load a font's metrics and atlas, which the engine never fetches itself, and lay a sign out. */
export async function shopSign(renderer: RendererApi, base: string): Promise<SdfTextHandle> {
  const font = parseSdfFont(await (await fetch(`${base}/metrics.json`)).json());
  const image = await createImageBitmap(await (await fetch(`${base}/atlas.png`)).blob());
  const atlas = renderer.createSurfaceTexture(image);
  const sign = renderer.createSdfText();
  renderer.setSdfText(sign, font, atlas, 'OPEN LATE', {
    ...DEFAULT_SDF_TEXT_STYLE,
    size: 0.4,
    anchorX: 'center',
  });
  return sign;
}

const NEON: Vec3 = [1, 0.4, 0.7];

/** Drawn inside the mesh pass, at a model matrix, like any mesh. */
export function drawSign(renderer: RendererApi, sign: SdfTextHandle, model: Float32Array): void {
  renderer.drawSdfText(sign, model, NEON, 1);
}
```

Signed-distance-field text is opt-in, and the engine fetches nothing for it: you parse the font's
metrics with `parseSdfFont` and upload its atlas with `createSurfaceTexture`, both from files you
ship. `setSdfText(handle, font, atlas, string, style)` lays a string out, with a `size` in metres per
em, horizontal and vertical anchors, letter spacing and line height. `drawSdfText(handle, model,
color, opacity)` draws it inside the mesh pass at a model matrix, with the frame's camera, so a sign
on a wall or a name over a character is part of the scene. It stays sharp close up, where the pixel
font would show its cells.

With [`@driftengine/cli`](../content/cli.md) installed, `npx driftengine font` makes a font's atlas and metrics from a TTF or OTF file,
and can bake pre-shaped runs of a script that joins or reorders its letters, since the engine itself
does no shaping. Whoever runs it is responsible for that font's licence.

## Solid letters

<!-- run: letters -->

```ts sample=letters/main.ts#font
const file = await fetch(new URL('./RobotoSlab-Bold-latin.ttf', import.meta.url));
let font = readFont(await file.arrayBuffer());
```

`readFont(bytes)` opens a `.ttf`, an `.otf`, or the first font of a `.ttc`, as they are: nothing is baked
and nothing else is installed. A web font, `.woff` or `.woff2`, is one of those packed for a download,
so use the file it was packed from. The whole of Latin in one weight is ten or twenty kilobytes once a
tool such as `pyftsubset` has cut the rest of a font away.

`buildFontMesh(font, text, style)` is a line of text as one `MeshData`, to draw, light and shadow like any
other: x along the line, y up it, its face toward +z. For letters that move by themselves, `layOutText`
says where each goes and `buildGlyphMesh` makes one:

```ts sample=letters/main.ts#letters
/** Lay the words out, and make each letter a mesh of its own that can move by itself. */
function write(): void {
  for (const mesh of new Set(letters.map((letter) => letter.mesh))) renderer.disposeMesh(mesh);
  const laid = layOutText(font, WORDS, { size: 1.5, lineHeight: 1.05, baseline: 'bottom' });
  const style: LetterStyle = {
    size: 1.5,
    depth: 0.22,
    ...CUTS[cut],
    color: srgbColor(0.96, 0.93, 0.86),
    sideColor: srgbColor(0.82, 0.22, 0.12),
  };
  /* One mesh for each glyph, however many times it comes. */
  const cutOnce = new Map<number, MeshHandle>();
  letters = laid.letters.map(({ glyph, x, y }) => {
    const mesh = cutOnce.get(glyph) ?? renderer.createMesh(buildGlyphMesh(font, glyph, style));
    cutOnce.set(glyph, mesh);
    return { mesh, x, y, model: new Float32Array(16) };
  });
  width = laid.width;
  height = laid.height;
}
```

Where the letters go is in ems, except `size`, the em in metres, of which a capital is about seven tenths:
`align`, `baseline`, `letterSpacing` and `lineHeight`. Letters are kerned as the font says. How they are
cut:

- `depth`, how thick, 0.2 of an em unless stated.
- `bevel`, how far the edge between face and side is cut back, 0.02 unless stated, and `bevelSteps`, 3 for
  a round one and 1 for a straight one. It is cut into the letter, so a word is as wide with it as without,
  and a stroke too thin for the whole of it takes what it can.
- `color` for the faces, `sideColor` for the sides and the bevel, and `emissive`.
- `tolerance`, how far a curve may stray from the font's. Smaller is rounder, and more triangles.

Faces and sides carry texture coordinates, an em to the unit, so brushed metal or a lacquer with
a clear coat, [one of the shading models](materials.md#shading-models), goes on as it would on anything else. Letters are laid side
by side in the order they come: a script that joins or reorders its letters needs a shaper, which this is
not. For letters of cubes and no font file, `buildTextMesh` makes the pixel font solid.
