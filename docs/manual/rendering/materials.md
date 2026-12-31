---
title: Materials
description: Surfaces from vertex values or image maps, compressed blocks for every device, shading models for metal, hair, skin and eyes, lightmaps and surface dials.
packages: ['@driftengine/core']
plain: ['TexImageSource']
---

# Materials

A surface in DriftEngine can be described two ways, and they combine:

- **Per vertex**, in the mesh: colour, emissive, specular, roughness, grain and relief. A whole world
  can be made this way with no images at all, and a merged mesh of many colours is still one draw.
- **By image maps**, set as a material before the draws that use it: albedo, normal,
  occlusion-roughness-metalness, and emissive. This is the glTF model, so an imported model's
  materials arrive as exactly this.

<!-- run: materials -->

## Images

`renderer.createSurfaceTexture(source, options)` uploads anything the browser calls a
`TexImageSource`: an image element, an `ImageBitmap`, a canvas or a video frame. The engine ships no
images and fetches none, so loading the file is yours.

```ts sample=materials/main.ts#canvas
/** A small canvas of one colour: the whole of an ORM map whose value does not vary. */
function solid(r: number, g: number, b: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = 4;
  canvas.height = 4;
  const ctx = canvas.getContext('2d');
  if (ctx !== null) {
    ctx.fillStyle = `rgb(${r * 255}, ${g * 255}, ${b * 255})`;
    ctx.fillRect(0, 0, 4, 4);
  }
  return canvas;
}
```

The option that matters most is `colorSpace`. A picture, such as an albedo or emissive map, is
`'srgb'`. A map whose values are numbers, such as a normal map or an ORM map, is `'linear'`; uploaded
as sRGB, its values bend toward zero and every surface looks like glass. The other options are
`wrap` (`'repeat'` or `'clamp'`), `filter` for magnification, `mipmap`, on by default, and
`anisotropy` for textures seen at a grazing angle.

`updateSurfaceTexture` replaces the pixels and keeps the binding, and `disposeSurfaceTexture` frees
one. `createSurfaceTextureArray` uploads several images of one size as one texture whose layer each
face picks; see [Texture arrays](texture-arrays.md).

## Compressed images

`createSurfaceTexture` also takes compressed blocks as they are: a `CompressedTextureSource` names
its `format`, its size and its `levels`, the stored mip chain from level 0. BC (`'bc1'` to `'bc5'`,
and `'bc7'`) is what desktops sample; ETC2 (`'etc2-rgb8'`, `'etc2-rgb8a1'`, `'etc2-rgba8'`), EAC
(`'eac-r11'`, `'eac-rg11'`) and ASTC (`'astc-4x4'` to `'astc-12x12'`) are what phones sample. A
block texture costs a byte a texel or less on the GPU, against four for the same image decoded, and
keeps the chain its author built. `colorSpace` decides between a format and its sRGB twin, as it
does for an image; the one- and two-channel formats have none.

`renderer.compressedFormats` lists what this device samples, and
`uploadsCompressed(format, srgb, width, height, renderer.compressedFormats)` answers for one source.
A source the device cannot take is refused by name, because core ships no decoder.
`updateSurfaceTexture` takes blocks as well as an image: they replace the image behind the handle
every draw already holds.

The model loader in `@driftengine/assets` asks before it uploads. A BC texture goes up as its blocks
where the device samples BC, and is decoded at load where it does not, so an imported model's images
reach every device. Name a worker for that, `new DrftLoader(renderer, { bcWorker: spawnBcWorker })`
with `spawnBcWorker` from `@driftengine/assets/bcWorkers`; without one the decode runs on the main
thread and the loader says so once. **On a phone, the worker does more**: where the device samples
ETC2 and not BC, a second worker re-encodes each decoded texture as ETC2 or EAC and swaps it in
behind its handle, at half a byte a texel, or a byte with alpha, where the decoded image holds four.
The picture arrives when it did before; the encode follows on a core of its own, about 0.7 s
for a 2048² image on a desktop processor and several times that on a phone's.

Textures compressed for a phone ahead of time skip both steps. `readKtx2` from `@driftengine/assets`
reads a KTX2 file of ASTC, ETC2, EAC or BC as the blocks it carries, and says which
colour space its format names. A Basis Universal file is for every device, so it is turned into this
one's blocks as it is read: `readKtx2(bytes)` makes BC1, BC3 or BC7, and
`readKtx2(bytes, { target: 'etc2' })` makes ETC2 from the smaller of its two kinds, ETC1S. `encodeEtc2Chain` makes ETC2 or EAC blocks and their chain from
pixels you hold; run it in a worker. A two-channel BC5 or EAC normal map keeps its two channels and
the lit stage rebuilds the third.

## Metalness and roughness

```ts sample=materials/main.ts#orm
/**
 * Occlusion in red, roughness in green, metalness in blue. These are data, not colours, so they
 * are uploaded as linear: read as sRGB they would bend toward zero and every surface would look
 * like glass.
 */
function orm(roughness: number, metal: number): SurfaceTextureHandle {
  return renderer.createSurfaceTexture(solid(1, roughness, metal), { colorSpace: 'linear' });
}

const STEPS = 6;
/** Top row: metalness from 0 to 1 at middling roughness. Bottom row: roughness at full metal. */
const metals = Array.from({ length: STEPS }, (_, i) => orm(0.35, i / (STEPS - 1)));
const roughs = Array.from({ length: STEPS }, (_, i) => orm(0.05 + (i / (STEPS - 1)) * 0.9, 1));
```

An ORM map packs three values into one image: ambient occlusion in red, roughness in green and
metalness in blue. Metalness splits a surface into metal, which colours its reflection, and
everything else, which reflects white. Roughness widens and softens the highlight. A material can
scale each channel: `roughnessScale`, `metallicScale` and `occlusionStrength` are glTF's factors.

### A physical highlight

A lamp's highlight is normally a look control: it peaks at 1 times the specular value however rough
the surface, so strength and width can be set apart. A material that sets `physicalSpecular: true`
takes GGX's own term instead, `π · D · Vis · F · N·L`, as a physically based renderer shades and
as skin and the eye already do here. The peak is then `1 / (4 α²)` of the light head-on, where α is the roughness
squared, so a polished surface's highlight is several times the look's and a rough one's lower and
wider. The per-vertex `specular` value becomes the reflectance at normal incidence, F0: about
0.04 for most surfaces that are not metal. Fresnel then brightens every surface toward a grazing angle,
not only a metal. It reaches lamps and the sun, on the standard, lightmap and anisotropic models; a
rectangle's highlight is integrated over the rectangle with the same F0 already, so it does not
change. Without `hdrScene` an 8-bit frame clips the brighter peak. The code is compiled into the lit
programs the first time a material asks for it, so a scene that never does pays nothing.

## A material

```ts sample=materials/main.ts#ground
/** A tile pattern for the albedo, which is a picture and so is sRGB. */
function tiles(): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx !== null) {
    ctx.fillStyle = '#6b6560';
    ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = '#8a837b';
    ctx.fillRect(4, 4, 120, 120);
    ctx.fillRect(132, 132, 120, 120);
    ctx.fillStyle = '#7a736b';
    ctx.fillRect(132, 4, 120, 120);
    ctx.fillRect(4, 132, 120, 120);
  }
  return canvas;
}

/**
 * A normal map from the same tile layout: grooves between tiles, and a gentle bevel. Its alpha is how
 * high each place stands, from half up, so one image is the light on a groove and its depth.
 */
function tileNormals(): HTMLCanvasElement {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx === null) return canvas;
  const image = ctx.createImageData(size, size);
  const height = (x: number, y: number): number => {
    const u = ((x % 128) + 128) % 128;
    const v = ((y % 128) + 128) % 128;
    const edge = Math.min(u, 127 - u, v, 127 - v);
    return Math.min(1, edge / 6);
  };
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const dx = height(x + 1, y) - height(x - 1, y);
      const dy = height(x, y + 1) - height(x, y - 1);
      const length = Math.hypot(dx, dy, 1);
      const i = (y * size + x) * 4;
      image.data[i] = ((-dx / length) * 0.5 + 0.5) * 255;
      image.data[i + 1] = ((-dy / length) * 0.5 + 0.5) * 255;
      image.data[i + 2] = ((1 / length) * 0.5 + 0.5) * 255;
      image.data[i + 3] = 128 + 127 * height(x, y);
    }
  }
  ctx.putImageData(image, 0, 0);
  return canvas;
}

/** `planarUvs` gives the ground texture coordinates; a normal map also needs tangents. */
const groundData = new MeshBuilder()
  .addBox([0, -0.1, 0], [8, 0.1, 6], [1, 1, 1])
  .build({ planarUvs: true });
if (groundData.uvs !== undefined) {
  groundData.tangents = generateTangents(
    groundData.positions,
    groundData.normals,
    groundData.uvs,
    groundData.indices,
  );
}
const ground = renderer.createMesh(groundData);

const grooves = renderer.createSurfaceTexture(tileNormals(), { colorSpace: 'linear' });
const groundMaterial = {
  albedo: renderer.createSurfaceTexture(tiles(), { colorSpace: 'srgb' }),
  normal: grooves,
  orm: orm(0.75, 0),
  uScale: 0.5,
  vScale: 0.5,
  /* Grooves three centimetres deep, with the sun's shadow in them. Black would lie twice that far
     down, and nothing here is blacker than half. */
  relief: { heights: grooves, channel: 'a', depth: 0.06, shadow: 'sun' },
} as const;
```

A normal map turns the shading normal per pixel, through the mesh's tangent frame, so a mesh that
uses one needs texture coordinates and tangents. `build({ planarUvs: true })` projects texture
coordinates in metres, and `generateTangents` derives the tangents from them. `normalStrength`
scales the effect.

The rest of the fields:

- `uScale` and `vScale` repeat every map of the material across the mesh's coordinates.
- `uOffset` and `vOffset` move where the maps start, after the scale: a surface samples
  `uv * scale + offset`. That picks one cell of a flipbook or an atlas through the material, so one
  quad draws any cell. A strip of four frames is `uScale: 0.25` with `uOffset: frame * 0.25`. A
  cutout's shadow is cut from the same cell.
- `cutout` discards fragments whose albedo alpha is below it: leaves, grilles, fences. A cutout also
  shapes the shadow the surface casts. `cutoutMode: 'dithered'` keeps a pixel by the share of it the
  texture covers rather than by a line through it, so a strand of hair, a lash or a fringe of leaves
  has a soft edge instead of a stair of pixels. The frame decides how the dither becomes coverage:
  a temporal resolve averages it over time, a multisampled frame turns it into whole samples, and a frame
  with neither tests hard, because a dither nothing averages is grain. A translucent draw tests hard
  whatever this says.
- `doubleSided` draws both faces, for a curtain, a leaf card or a sleeve that is open at its end. Each side is lit as the one that faces
  the eye. Where the surface bends, which side that is comes from its triangle, and where all of its normals point one way, as a leaf card's may, from
  those.
- `emissive` and `emissiveScale` shape where a mesh glows and in what colour. A map modulates the
  mesh's own emission and never creates it, glTF's rule: what is emitted is the mesh's emissive
  times its emissive colour, or its albedo where it has none, times the map, times the scale. A mesh
  built with no emissive stays dark whatever map it is drawn with, and `emissiveScale` with no map
  bound does nothing.
- `emissiveGain` is how strongly the material's draws shine by themselves, with a map or without: 1 by
  default, 0 is out, 2 is twice as bright. See [One lamp out, one sign flickering](#one-lamp-out-one-sign-flickering).
- `emissiveScroll` moves the emissive map alone, `[u, v]` in its own repeats a second by the
  environment's `surfaceTime`: lava drifting through cracks, a band of light running along a sign.
  `emissiveMaskLayer` names a layer of the emissive array whose alpha keeps the glow, read at the
  mesh's own first coordinates, before `uScale`, `uOffset`, the layers or a projection. So a glow
  repeated eight times across a rock is held to cracks a map spanning the rock once draws, where
  folding the mask into each vertex's emission spread it over whole faces of a coarse mesh. Alpha
  is never decoded as sRGB, so the mask is the number written, whatever the array's colour space;
  a layer is the array's size. Both are one switch, compiled in the first time a material asks.
- `iridescentOverlay` lays a hue that turns with the view over the base colour, before it is lit: a
  coat's sheen running through a spectrum as it turns. Per pixel, with `N` the mapped normal, `V`
  toward the eye and `u` the mesh's own first coordinate, `x = N·V + u + blend (h − N·V)`, where
  the sheen `h` is `N·H` raised to `contrast` for `H` halfway between `V` and the overlay's
  `direction`, and 0 where `N·H` is at or below zero. The `ramp`, linear colours three floats each,
  is read at `fract(x · tiling)`, and the base moves toward the overlay blend of itself and that
  colour by `x · mask · weight`. Defaults: `blend` 0.6, `contrast` 1, `tiling` 2, `weight` 0.25.
  The `mask` is a channel of a layer of the material's `orm`, `model`, `albedo` or `emissive` array,
  read at the material's coordinates, and absent the overlay is laid everywhere. The lit stage has
  no texture binding to spare, so the ramp is thirty-two colours of uniforms, resampled from any
  length; that is thirty-six vectors, which WebGL2 refuses, saying so once, on a part whose lit
  stage has no room for them.

## Depth you look into

```ts sample=snippets/relief.ts#relief
/** A gravel yard, its stones four centimetres deep. The heights are linear: they are no colour. */
export function gravel(
  albedo: SurfaceTextureHandle,
  heights: SurfaceTextureHandle,
  flooded: number,
): SurfaceMaterial<SurfaceTextureHandle> {
  return {
    albedo,
    roughnessScale: 0.9,
    relief: {
      heights,
      depth: 0.04,
      shadow: 'sun',
      /* 0 is the deepest place there is and 1 the top of the highest stone. */
      water: flooded > 0 ? { level: flooded, clarity: 0.06 } : null,
    },
  };
}

/** As the yard dries its water goes down. Only numbers change, so nothing is compiled again. */
export function drawYard(
  renderer: RendererApi,
  yard: SurfaceMaterial<SurfaceTextureHandle>,
  drawGround: () => void,
): void {
  renderer.setMaterial(yard);
  drawGround();
  renderer.setMaterial(null);
}
```

A normal map changes the light on a flat sheet. `relief` gives the sheet depth: a picture of heights,
white at the surface and black `depth` metres under it, and each pixel follows the eye's line down until
it meets something. A stone hides the gap behind it, a groove is as deep as it is, and every map of the
material is read where the line ended, so the colour, the normal map, the roughness, layers and a surface
of your own code all move together. The mesh stays as flat as it was.

- `channel` picks where the height is. `'a'` of the material's own `normal` map is the cheapest: name
  the same texture in both, as the ground above does for its grooves.
- `shadow` lets what stands up shade what lies low: `'sun'`, or `'all'` for every lamp too. It's
  `'none'` by default, because each light is a second walk.
- `water` fills the low parts up to `level`, from 0 to 1: flat, smooth, darker the deeper it is, and bent
  as you look into it. What's just above it is damp.
- `unit: 'repeats'` says `depth` as a share of one repeat of the maps, for a mesh whose size you don't
  know.
- `slide`, 4 by default, is the most it may shift sideways in its own depths. Past that it's drawn
  shallower than it is, which keeps a floor seen from its far end from swimming.

With no `normal` map the light follows the heights by themselves, and with no `orm` map the hollows are
darker. The heights are read from the binding a shading model's map has. So a material with a `modelMap`,
a layers' mask or a detail keeps its heights in a layer of that same array, and says which with `layer`.

`reliefSteps` is how finely it looks, 24 by default and 8 at most on the phones the renderer knows are
slow; 0 draws every relief flat. A step costs only where it's needed: a surface far away or seen square
on takes a few. Over a whole 1920 by 1080 frame on a desktop card it was about 0.3 ms, and 0.2 ms more with
the sun's shadow.

The outline stays the mesh's, and so does what meets it: an object stands on the sheet and not in the
groove. It's the depth of a tread, a joint or gravel. Something you could trip over wants geometry.

## Drawing with a material

```ts sample=materials/main.ts#draw
/** Everything there is, for whichever camera looks: the frame's, or the mirror's. */
function drawWorld(from: Camera): void {
  renderer.bindMeshPass(from, ENV);

  renderer.setMaterial(groundMaterial);
  renderer.drawMesh(ground, still.worldMatrix);
  renderer.setMaterial(polished);
  renderer.drawMesh(slab, still.worldMatrix);

  for (let i = 0; i < STEPS; i += 1) {
    const x = (i - (STEPS - 1) / 2) * 1.5;
    renderer.setMaterial({ orm: metals[i] });
    place.setPosition(x, 2.2, 0);
    place.updateWorld();
    renderer.drawMesh(sphere, place.worldMatrix);

    renderer.setMaterial({ orm: roughs[i] });
    place.setPosition(x, 0.7, 0);
    place.updateWorld();
    renderer.drawMesh(sphere, place.worldMatrix);
  }
  renderer.setMaterial(null);
}
```

`setMaterial` is pass state: it applies to every `drawMesh` after it until it changes, and
`bindMeshPass` clears it. Group draws by material where you can. Each change costs a slot in a
per-frame ring, and repeating one mesh many times under one material is what
[instancing](instancing.md) is for.

### A screen showing another camera

```ts sample=snippets/capture-screen.ts#screen
/** A 1024 by 576 capture, made once with the scene, and the camera that films it. */
export function createBroadcast(renderer: RendererApi) {
  const feed = renderer.createSceneCapture(1024, 576);
  const camera = new Camera();
  camera.fovYDeg = 35;
  return { feed, camera, screen: { emissive: feed } };
}

/** Each frame: film the world first, then draw the frame with the screen showing the film. */
export function drawWithScreen(
  renderer: RendererApi,
  broadcast: ReturnType<typeof createBroadcast>,
  viewer: Camera,
  env: Environment,
  clear: Vec3,
  drawWorld: () => void,
  screenMesh: MeshHandle,
  screenPlacement: Float32Array,
): void {
  renderer.beginFrame(clear);
  renderer.captureScene(broadcast.feed, broadcast.camera, clear, (filming) => {
    renderer.bindMeshPass(filming, env);
    drawWorld();
  });
  renderer.bindMeshPass(viewer, env);
  drawWorld();
  renderer.setMaterial(broadcast.screen);
  renderer.drawMesh(screenMesh, screenPlacement);
  renderer.setMaterial(null);
  renderer.endFrame();
}
```

`createSceneCapture(width, height)` makes a texture the scene can be drawn into, and
`captureScene` draws it from a camera of your own: the callback is handed the camera, its matrices
shaped to the capture, and draws the world exactly as it would to the screen. The texture then goes
wherever an image goes, most often as a material's `emissive`, for a stadium screen, a monitor or a
security feed. Capture before the frame binds its own camera, and bind it again afterwards.

A capture holds light rather than display pixels, at the colour format a reflection probe takes,
half floats under `hdrScene`. The output transform is held off while it is drawn, so the frame
grades the screen once, with everything around it. It is the world's mesh pass alone: the sky,
water and particles are in it only if the callback draws them, and no temporal resolve, bloom or
other effect runs on it. It has no mip chain, so a screen seen small and far can shimmer. An
emissive surface glows by the environment's `nightFactor`, so a screen meant to glow by day wants
the factor up, or the capture as its `albedo` on an unlit draw.

## Shading models

Most surfaces are the standard model: a diffuse term and one highlight whose width the roughness
sets. A few are made of something it cannot describe, and a material names one of five others with
`model`, made by a factory that checks the numbers and freezes them. Leave `model` out, or pass
`null`, for the standard model.

- `anisotropicModel({ strength, rotation, lift })`, for brushed metal, satin and grooved plastic:
  the highlight stretched along the mesh's tangent by `strength`, 0 to 1, its direction turned by
  `rotation` radians toward the bitangent. At strength 0 it is the standard highlight exactly. The
  environment is reflected about a normal bent toward the stretch, so a brushed disc shows a streak
  of sky. `lift` raises the highlight where it is bright, its distribution `D` becoming
  `D + min(3, D^1.5) · lift`, for a brushed finish that reads as polished along its streak; 0, the
  default, is none.
- `hairModel({ shift, scatter, backlit, directionOffset })`, for strands along the mesh's tangent, running from root
  to tip: a white highlight shifted toward the root, a coloured second one toward the tip, a glow
  when a light is behind (`backlit` scales it), and the light scattered through many strands
  (`scatter`, 0 to 1). `shift` is the tilt of the strand's cuticle in radians, 3° by default. A card
  authored tip to root swaps its two highlights' ends and takes a negative shift. Light from every
  side (the sky, a probe's irradiance, DriftLight) reaches hair through the same lobes, evaluated
  for the eye's own side of the strand, so a fibre keeps its colour in the shade. Hair reflects
  none of the environment, because the reflected lobe already holds that light.
- `skinModel({ scatterColor, radius, transmission, profile })`, for light that leaves skin a little
  way from where it entered: a softer, redder terminator on curved parts, a red edge to a shadow,
  and light through thin parts from a lamp behind them, as much as `transmission` lets through. Each
  colour travels `radius` metres times its share of `scatterColor` on average before it leaves, 1.2
  cm for red by default; Burley's profile does that at two fifths of the distance, with a tail of
  light reaching about three and a half times it. Until 4.8.7 the radius was the profile's own
  distance, so light went two and a half times as far: a skin authored then and looking right with
  `'pre-integrated'` keeps its look with `radius` raised by 2.5.
  Scale matters: at a person's size a cheek scatters; at a statue's ten times larger, almost nothing
  does. How much it scatters is a matter of how curved skin is, so say it: a `modelMap` does, and
  `withSkinCurvature(mesh)` works it out at the mesh's own points when it is made. With neither, it is told
  from the picture, one number a triangle, and along a lid or the rim of a nostril each triangle shows.
- `eyeModel({ irisRadius, irisDepth, ior, corneaRoughness, axis, joint })`, for an iris seen
  through a cornea: the cornea bends the eye's ray, so the iris moves under it as the eye turns and
  reads less foreshortened than a painted one. The iris is lit as the shallow cone it is, light
  pooling on the side away from the source, under the cornea's sharp highlight. `axis` is the eye's
  forward direction in the mesh and `joint` the bone it turns with.
- `finishModel({ coat, coatRoughness, coatNormal, sheen, sheenRoughness, map })`, for something over the
  standard surface: a clear coat, a sheen, or both. `coat`, 0 to 1, is a layer of lacquer with a
  highlight and a reflection of its own, as sharp as `coatRoughness` says whatever is beneath: car
  paint, varnished wood, glazed ceramic. It lies as smooth as the mesh, so a carbon weave shows through
  a flat lacquer; `coatNormal: 'surface'` makes it follow the material's normal map instead. `sheen` is
  the colour fibres return at a surface's edges, for satin, velvet and dusty cloth, and
  `sheenRoughness` how far in from the edge it reaches. Each takes from what is beneath it what it
  returns, so a finish never makes a surface brighter than the light on it.

`modelMap` is an image of a model's own channels, read at the albedo's coordinates and uploaded as
`'linear'`:

- anisotropic: red and green a direction in the surface, glTF's packing of −1 to 1, blue a scale
  on the strength, and alpha a scale on the lift, so a map storing a tenth of each region's lift
  takes `lift: 10`.
- hair: red is the strand's specular, scaling its white highlight by twice it (0.5, or 128, is the
  highlight as drawn; 0 is a strand that reflects nothing off its surface, as at a root), green
  varies each strand's tilt by up to half of it either way, and blue is occlusion. With
  `directionOffset: n`, the layer `n` past the texel's own holds each strand's direction in the
  surface's tangent frame (red along the tangent, green along the bitangent, blue out of the
  surface, each packed as a normal map packs it), so a card's strands can lean out of its plane.
- skin: red is thickness, 1 being two centimetres, and green curvature, 1 being a radius of a
  centimetre.
- eye: red is the iris, 1 inside it, and green the cornea's height above it as a share of
  `irisDepth`.
- finish: `map` says what it holds. With `'coat'`, red scales the coat and green its roughness, and blue
  and alpha are the coat's own normal under `coatNormal: 'map'`. With `'sheen'`, red, green and blue are
  the sheen's colour as an image is painted, and alpha scales its roughness. With `'both'`, the map is an
  array: the coat's layer, then the sheen's.

Without a map each model has its own answer: the anisotropic stretch follows the tangent, skin reads
its curvature from the screen and takes a part's thickness to be its curvature's diameter, and the
iris is a disc of `irisRadius` about the texture's centre.

Hair, skin and the eye ignore the per-vertex `specular` value: their highlights are physical, set by
their own index of refraction, and their width is the material's roughness, or the cornea's.
Anisotropic metal takes its colour and strength from the ORM map as any metal does. Beneath a finish is
the standard surface, so everything that shapes one still does.

A model from a file brings its own finish: glTF's `KHR_materials_clearcoat` and `KHR_materials_sheen`, and
the Coat and Sheen of Blender's Principled shader, are read into it, kept in a `.drft` and drawn by
`DrftLoader` with nothing to set.

A model costs a pipeline of its own, compiled the first time a draw asks for it, so a scene that names
none pays nothing. The models belong to the forward path; the [GPU-driven](gpu-driven.md)
pipeline's materials have none. One more kind goes in `model`, `lightmapModel`, which is not a way of
answering light but a page of light baked earlier; see [Baked lightmaps](#baked-lightmaps).

### Skin in the picture

The skin model's scattering is a fit evaluated per pixel, and it cannot see past the pixel it is
shading. `skinScattering: 'screen-space'`, a renderer quality option, adds Burley's blur in the
picture as well. Each skin draw writes the light its diffuse is made of, shaded as if the skin were
white, to a target of its own, which is spread across the pixels its scatter distance covers; the
skin's colour goes to a second target and multiplies the light once it has spread, and the sum is
added back before anything blended is drawn. So light crosses a shadow's edge and a nostril's rim on
screen, while a brow, a freckle or a lip line painted in the albedo stays where it is drawn rather
than smearing into the skin around it. Under it the fit steps back to Lambert's and the blur does
the scattering; light through thin parts stays with the fit, because the picture cannot see the far
side.

What it costs: every skin draw is drawn three times, there are three half-float targets the size of
the frame and two more under multisampling, and two full-screen passes run that leave at once
wherever no skin was drawn. It needs the composite (`screenEffects`) and, on WebGL2, the `EXT_color_buffer_float`
extension; without either, skin stays pre-integrated and the renderer says so once. `profile` picks
which of eight scatter distances the blur uses, and the last material to name a profile sets it. A
skin drawn after something blended in the same frame, or in an instanced batch, is drawn
pre-integrated.

### A model of your own

Where none of those is what a surface is, `customModel` takes a surface you write: one function that says
colour, roughness, metalness, normal, opacity and glow for a point, before any light reaches it. The lit
shader calls it, so shadows, lamps, the environment, decals and fog work on it as on any other material.

```ts sample=snippets/custom-surface.ts#rust
const RUST = surfaceFromGlsl(`
void surfaceCode(
  inout vec3 albedo, inout float roughness, inout float metal, inout vec3 normal, inout float alpha,
  inout vec3 glow, vec3 position, vec2 uv, vec3 toEye, vec4 values, vec4 more
) {
  float bands = 0.5 + 0.5 * sin(position.x * 9.0) * sin(position.y * 7.0) * sin(position.z * 8.0);
  float rust = smoothstep(1.0 - values.x, 1.1 - values.x, bands);
  albedo = mix(albedo, vec3(0.35, 0.11, 0.03), rust);
  roughness = mix(roughness, 0.95, rust);
  metal *= 1.0 - rust;
}`);

export function rusting(renderer: RendererApi): (howFar: number) => void {
  const model = customModel(RUST, [0.2]);
  const steel = { roughnessScale: 0.3, metallicScale: 1, model };
  return (howFar) => {
    model.values[0] = howFar;
    renderer.setMaterial(steel);
  };
}
```

`surfaceFromGlsl` takes it once, in GLSL, and says it again in WGSL, so it's one surface on both
backends. It knows what surfaces are written with: numbers, vectors and matrices, functions of your own,
`if`, `for` and `while`, and GLSL's functions over those. What it doesn't know, a structure, an array, a
`#define`, a type that doesn't fit, it refuses as the surface is made, naming the line:

```text
surfaceFromGlsl: line 6: int * float is nothing GLSL knows. An int and a float do not mix: write 2.0, or float(i).
  float bands = 2 * sin(position.x * 9.0);
```

`values` holds six numbers of yours and is read each time the material is set, so a setting that moves
every frame compiles nothing. `more.z` is the time in seconds: tell the renderer once a frame, with
`setAnimationTime(seconds)`, and every surface moves by it. One that keeps a time of its own writes it after its
six numbers, `model.values[CUSTOM_VALUES] = seconds`. `customPicture(uv)` reads the material's `modelMap`, and
`customPictureOf(which, uv, layer)` any of its pictures. `customPictureLod(which, uv, layer, level)` reads one
at a level of its chain, 0 the finest, and `customPictureGrad(which, uv, layer, ddx, ddy)` along gradients you
give: neither works its level out from the pixels around it, so they may be read in a loop that some points
leave before others, such as a relief traced step by step that stops where it is smaller than a pixel. `dFdy` goes up
the screen on both backends, which in the two languages by themselves it doesn't. Read the picture, and use
`dFdx` and `dFdy`, before an `if` that turns on where the point is, and not inside it: WebGPU refuses those
there. Call your functions and constants what you like: the engine keeps them apart from its own.

`surfaceCode({ glsl, wgsl })` takes the two texts from you, for a surface with something in it that isn't
translated. A game that writes no surface carries neither.

A surface that leaves out points with `discard` still casts the shadow of the whole, and the shape stays
the mesh's. Each code is a program of its own, compiled the first time something is drawn with it, and
`releaseSurfaceCode` lets go of one that will not be drawn again. In a [game made of
files](../games/shaders.md) a surface is a file of its own.

#### With several pictures

```ts sample=snippets/custom-surface.ts#pictures
const MOSS = surfaceFromGlsl(`
void surfaceCode(
  inout vec3 albedo, inout float roughness, inout float metal, inout vec3 normal, inout float alpha,
  inout vec3 glow, vec3 position, vec2 uv, vec3 toEye, vec4 values, vec4 more
) {
  vec4 stone = customPictureOf(0, uv, 0.0);
  vec4 moss = customPictureOf(1, uv * 3.0, 0.0);
  float where = customPictureOf(2, uv, 0.0).r;
  float grown = smoothstep(1.0 - values.x, 1.2 - values.x, where + 0.3 * normal.y);
  albedo = mix(stone.rgb, moss.rgb, grown);
  roughness = mix(stone.a, 0.95, grown);
}`);

/** Stone with its roughness in its alpha, moss laid three times finer, and a picture of where it grows. */
export function mossy(
  stone: SurfaceTextureHandle,
  moss: SurfaceTextureHandle,
  where: SurfaceTextureHandle,
): SurfaceMaterial<SurfaceTextureHandle> {
  return { model: customModel(MOSS, [0.5]), pictures: [stone, moss, where] };
}
```

`pictures` gives the code up to four, and `customPictureOf(which, uv, layer)` reads one by its number, 0
to 3. Each is a texture of its own, of any size, and `layer` picks one of an array's, so one number can
hold as many pictures of a size as an array does. One that is missing reads as white.
`customPicture(uv)` is `customPictureOf(0, uv, 0.0)`, and `modelMap` the first of `pictures`.

The lit shader has no texture to spare on either backend, so the second, third and fourth are read where
the normal, the ORM and the emissive map are. A surface with four pictures has none of those maps beside
them, and says its own normal, roughness and glow. `albedo` is the colour it's handed, as ever.

## Baked lightmaps

The engine bakes a level's light itself and draws it out of the level's file: [Baked
light](../content/baked-light.md) is that, and most games need nothing else. This is what lies under it, for
pages of your own.

A stage built in another tool often carries its static light baked: the light bounced off its
walls, the soft shadow in its corners, most of the colour a reference render shows. A lightmap
brings that bake in. Decode it into pages, each an image of irradiance and an image of the
direction the light arrives from, and give every lightmapped mesh a second set of texture
coordinates on its page. `examples/lightmaps/` bakes a room on the CPU, a lamp and the soft
shadow of a box, and draws it this way.

The same goes for occlusion baked into a model: bake what moves apart from what it sits in. A magazine that
was baked inside its grip is black when it comes out.

```ts sample=snippets/lightmaps.ts#page
/** A floor lit by the left half of a page: the page uploaded, the mesh given its coordinates. */
export function bakedFloor(
  renderer: RendererApi,
  page: LightmapPage,
  floor: MeshData,
  lightmapUvs: Float32Array,
  albedo: SurfaceTextureHandle,
) {
  const lightmap = renderer.createLightmap(page);
  const mesh = renderer.createMesh({ ...floor, lightmapUvs });
  /* Where the floor is on the page, as [scaleU, scaleV, biasU, biasV]. */
  const material: SurfaceMaterial<SurfaceTextureHandle> = {
    albedo,
    model: lightmapModel({ region: [0.5, 1, 0, 0] }),
    modelMap: lightmap,
  };
  return { mesh, material };
}
```

A `LightmapPage` is a `width` and `height`, `irradiance` as three linear floats a texel in the
units every other light here is in, and `direction` as four bytes a texel: a first-order spherical
harmonic in the engine's axes, each value stored as `v * 0.5 + 0.5`. `createLightmap` uploads it as
two layers of four bytes a texel: the irradiance packed as an rgb9e5 word, three 9-bit mantissas
over a shared exponent, and the direction. Hand `irradiance` over as three floats a texel, or as a
`Uint32Array` of words already packed, which is how a bake usually arrives and which uploads with
no copy. Let go of its arrays after that and say with `again` how to
come by them once more, for a phone whose card loses the page ([backends](../concepts/backends.md#pictures-a-phone-loses)). A material made with `lightmapModel({ region })` takes it as its `modelMap`,
and `region` says where the material's surfaces are on the page: `uv2 * scale + bias`, the whole
page by default. The surface adds `albedo * (1 - metal) * irradiance * max(0, dot(d, n) + w)` to
its diffuse, with `n` its shading normal, on top of the dynamic lights and the ambient. A bake that
already holds the sky's light wants the ambient taken out of those draws, which
`setAmbientSH` with nine zero coefficients does.

```ts sample=snippets/lightmaps.ts#instances
/** Pillars in one batch, each lit by its own column of one page. */
export function bakedPillars(count: number): MeshInstances {
  const instances = {
    ...createMeshInstances(count),
    lightmapRegions: new Float32Array(count * 4),
  };
  for (let i = 0; i < count; i += 1) {
    instances.lightmapRegions.set([1 / count, 1, i / count, 0], i * 4);
  }
  instances.count = count;
  return instances;
}
```

Copies of one mesh in one batch each sit in their own part of the page, so an instanced batch with a
lightmapped material carries `lightmapRegions`, four numbers an instance, applied before the
material's own region. A batch needs them: one drawn without reads its tints as regions, and the
renderer says so once.

What a lightmap gives up, because everything it would take was already spent:

- The second coordinates ride the grain and relief attributes, so a lightmapped surface has no
  procedural grain or relief, and a mesh naming both is refused. They are stored below zero, so the
  same mesh drawn without its page simply has neither.
- An instance's region rides its tint and opacity, so a lightmapped batch has no per-instance tint.
- A lightmapped material takes no other shading model, since the page is its model map, but for a clear coat:
  `lightmapModel({ region, coat: 1, coatRoughness: 0.05 })` is a lacquered floor in baked light, and
  `coatedPage(page, finish)` lays the coat of a finish you have over a page. A sheen, hair and skin do not go together with one.
- In the GPU-driven pipeline the pages of a scene are all of one size, a material names its own (`lightPage`, with `lightHolds` for what is in
  it) and a mesh has its `lightmapUvs`. Glass wears none there.

## Surface dials

A few properties apply to the draws that follow, without a map:

- `setSurfaceReflectivity(amount)`: how much of the environment a surface mirrors, 0 to 1. Metal
  reflects by itself; this is for a varnished or wet dielectric.
- `setEnvironmentGain(gain)`: how bright the reflected environment is, for a room too dim for its
  metal to read.
- `setEnvironmentMixing(weight, roughnessLow, roughnessHigh)`: what every surface reflects brought
  to the light where it stands, `weight` the place's indirect light over the probe's, mixed in by
  roughness. See [Reflections](reflections.md).
- `setSurfaceGrain(amount)` and `setSurfaceRelief(amount, cyclesPerMetre)`: procedural mineral
  texture and microscopic bumps, so stone reads as stone up close.
- `setSurfaceTextureRelief(scale)`: bumps from the bound albedo's own brightness, for a texture with
  no normal map.
- `setEmissiveGain(gain)`: the emissive gain of the next draws in place of the environment's, for a
  whole room that pulses. One thing's own is its material's `emissiveGain`, which multiplies this.
- `setSurfaceFog(enabled)`: take the next draws out of the fog and the global medium's haze, or put
  them back. For a medium that should darken one thing and not another: a floor receding into the
  distance under figures that keep their full value however far away they stand. A translucent
  draw's own `fog` option still decides for that draw.

Each resets with `bindMeshPass`, so a pass starts from the defaults.

A material can state the first two for its own draws: `reflectivity` and `environmentGain` on a
`SurfaceMaterial` override what the setters say for every draw under that material, and a material
stating neither leaves its draws to the setters. That is how a static list carries them, since a
list keeps each entry's material and none of the renderer's state between draws: a stage whose
batches each mirror their own share of a baked reflection gives each its own material.

## One lamp out, one sign flickering

```ts sample=snippets/glow.ts#signs
/** One sign of a street: where it hangs, and what becomes of its light. */
interface Sign {
  readonly model: Float32Array;
  readonly light: 'on' | 'out' | 'failing';
}

/** Every sign is the same mesh and the same picture. Only how strongly it shines is its own. */
export function drawSigns(
  renderer: RendererApi,
  sign: MeshHandle,
  picture: SurfaceTextureHandle,
  signs: readonly Sign[],
  tick: number,
): void {
  const glass: SurfaceMaterial<SurfaceTextureHandle> = { emissive: picture };
  for (const { model, light } of signs) {
    /* A failing tube is off for a few ticks now and then, from the tick, so a replay sees the same. */
    const failing = hashToUnit(Math.floor(tick / 4)) < 0.3 ? 0.1 : 1;
    glass.emissiveGain = light === 'on' ? 1 : light === 'out' ? 0 : failing;
    renderer.setMaterial(glass);
    renderer.drawMesh(sign, model);
  }
  renderer.setMaterial(null);
}
```

`emissiveGain` on a material multiplies everything its draws give off by themselves: the mesh's own
emissive, shaped by an emissive map or not, and the lit windows of a layer's effects. It lies on what
the pass has, the environment's `emissiveGain` or the last `setEmissiveGain`, so dusk still brings the
whole street up together while one lamp stays out. Set the material again with another number and
draw. The mesh is shared, and nothing is compiled or bound for it.

It is a number of the material, so a batch has one for all its copies: draw a sign that flickers by
itself, outside the batch. A static list is made again when a material in it changes, so keep such a
sign out of the list as well. An overlay's rim and a surface made by your own code have strengths of
their own and are not touched. If you declare what glows to DriftRay with `addDistanceField`, scale
the `emissive` you give it by the same number, or a dark lamp goes on lighting the room.

In the GPU-driven pipeline a `GpuDrivenMaterial` takes the same `emissiveGain`, and
`pass.setEmissiveGain(material, gain)` moves it while the game runs, by the material's place in the
list the pass was made with.

## Overlays: a rim, a dissolve, wrinkles

`setSurfaceOverlay(overlay)` lays something over the surfaces of the draws that follow, beyond their
materials: one character's whole set of materials changes together while another's does not. Like
the dials above it is per draw and resets with `bindMeshPass`; pass `null` to take it off.

```ts sample=snippets/overlays.ts#overlay
/** A character in its heat: an orange rim over all of it, and its edges burning away. */
export function drawInHeat(
  renderer: RendererApi,
  character: readonly Part[],
  atlas: SurfaceTextureHandle,
): void {
  const noise = { scale: [0.5, 0.5], offset: [0, 0] } as const;
  renderer.setSurfaceOverlay({
    maps: atlas,
    rim: {
      colour: [1, 0.45, 0.1],
      intensity: 2,
      noise: { region: noise, scroll: [0, 0.2], tiling: 3 },
      pulse: { rate: 1.257, low: 0.6, high: 1 },
    },
    dissolve: {
      noise: { region: noise },
      threshold: 0.4,
      edgeColour: [0.3, 0.8, 1],
      edgeIntensity: 4,
    },
  });
  for (const part of character) renderer.drawMesh(part.mesh, part.model);
  renderer.setSurfaceOverlay(null);
}
```

- **`rim`** (`SurfaceRim`) glows along the silhouette: an edge `(1 − N·V)^falloff`, leaning toward
  normals that face up, raised to a contrast, times a noise laid in screen space and scrolled, a slow
  pulse on the environment's `surfaceTime`, and a mask in the mesh's uv that erases it. It is added
  to what the surface emits and, unlike emission, is not gated on `nightFactor`. With
  `mode: 'blend'` it is a colour rather than a light: the base colour is pulled toward the rim's by
  that edge times `alpha`, before any light reads it, so the edge is lit as the surface is and stays
  dark where no light reaches. There `colour` times `intensity` is held at 1 a channel, as a base
  colour is, and an `alpha` above 1 saturates the edge sooner.
- **`dissolve`** (`SurfaceDissolve`) cuts the surface away where a noise in its uv falls under
  `threshold`, with a glowing band of width `edge` just above it, and can lay a colour over the
  surface through the same noise. 0 keeps everything and 1 cuts everything.
- **`wrinkle`** (`SurfaceWrinkle`) blends a second normal map into the surface's by six region
  weights, read through two masks: the first mask's red, green and blue carry regions 1 to 3, the
  second's regions 4 to 6. A face's expressions, or veins brought up all over.

**Every image is a region of one atlas**, `maps`, named by an `OverlayRegion`: its size and its
corner in the atlas's uv. The lit stage has no sampler to spare for images of their own, so the
atlas is read where the frame's refraction copy goes. Paint the noise, the masks and the wrinkle
normal into one image, uploaded `colorSpace: 'linear'` with `mipmap: false`. Without `maps`, no image
is read: a rim is smooth, and nothing dissolves or wrinkles.

What it gives up:

- **A draw that refracts or is glass reads none of the overlay's images**, because its own copy of
  the frame takes that slot. It keeps its refraction, and the engine says so once.
- **The dissolve cuts the lit pass only.** Shadows and depth-only passes still see the whole surface.
- **The GPU-driven pipeline draws no overlay**; a character wearing one is drawn with `drawMesh`.
- **WebGL2 cannot copy a compressed atlas into the 2D image the stage reads**, so upload the atlas from
  an image. The overlay takes fifteen fragment uniform vectors there, which every phone has.

## Maps placed by the world

A material can take its texture coordinates from where a point is in the world rather than from the
mesh. Ground imported with flat coordinates, or none worth reading, then shows its texture at the
size the material asks, and a wall or a rock wears one without the stretch a single projection
gives a steep face.

```ts sample=snippets/projection.ts#projection
/** Sand, two repeats a metre across the ground, whatever coordinates its mesh carries. */
export function sand(
  colour: SurfaceTextureHandle,
  normal: SurfaceTextureHandle,
): SurfaceMaterial<SurfaceTextureHandle> {
  return { albedo: colour, normal, projection: { kind: 'planar', scale: 2 } };
}

/** Rock, once a metre on all three planes, blended where the surface turns between them. */
export function rock(
  colour: SurfaceTextureHandle,
  orm: SurfaceTextureHandle,
): SurfaceMaterial<SurfaceTextureHandle> {
  return { albedo: colour, orm, projection: { kind: 'triplanar', scale: 1, sharpness: 6 } };
}
```

`projection: { kind: 'planar', scale }` lays every map across the two horizontal axes at `scale`
repeats a metre. `'triplanar'` reads each map on the three planes across x, y and z and blends them
by how squarely the surface faces each; `sharpness`, 4 unless given, is how quickly one plane gives
way to the next. A normal map follows either: on three planes it is blended so each keeps its own
detail. It is compiled into the lit stage the first time a material asks, so a scene that never asks
pays nothing for it.

What it gives up:

- **The world's coordinates do not move with a mesh**, so a moving mesh slides under its texture.
  Projection is for ground, walls and rock that stand still.
- **Triplanar reads every map three times**, and a texture is mirrored on the far side of each plane.
- **The material's `uScale`, `vScale` and offsets do not apply**: they scale the mesh's coordinates,
  which a projection does not read.
- **A cut-out projected material casts by its mesh's coordinates**, since shadow and depth passes
  read the cutout where the mesh lays it.

## Layers blended by a mask

Rock with moss on it, a path worn through grass, sand drifted against a wall: one surface made of
several, each with its own colour, normals and roughness at its own repeat. `layers` blends up to
five of them by a mask.

```ts sample=snippets/layers.ts#layers
/**
 * Three layers in three arrays — rock, moss, sand, the same order in each — and a mask whose red
 * lays the moss and green the sand. The rock repeats forty times across the mesh, the moss three.
 */
export function mossyRock(
  albedo: SurfaceTextureHandle,
  normal: SurfaceTextureHandle,
  orm: SurfaceTextureHandle,
  mask: SurfaceTextureHandle,
): SurfaceMaterial<SurfaceTextureHandle> {
  return { albedo, normal, orm, layers: { mask, repeats: [40, 3, 12] } };
}
```

Layer `i` is layer `i` of each array, so `albedo`, `normal` and `orm` are arrays whose layers are the
material's in the same order, each read at the mesh's coordinates times its own repeat. The mask is
read at the mesh's own coordinates and lays each layer over the ones before it: red lays layer 1 over
the base, green layer 2, blue layer 3, alpha layer 4. `emissiveLayer` gives the emissive map to one
layer, glowing where that layer shows; absent, it glows everywhere, as on any material. It is
compiled into the lit stage the first time a material asks.

Other families of layered surface blend differently, and `layers` takes them too:

- **`mask: 'orm'`** reads the mask from the ORM array's layer just past the material's layers, which
  leaves the model's slot to a lightmap's page, so a lightmapped surface blends its layers.
- **`mask: 'vertex'`** takes the weights from the vertex colour's red, green and blue, which then
  tints nothing.
- **`blend: 'sum'`** mixes the base toward the sum of each layer times its weight, by the weights'
  sum held to 1, where the default lays each over the ones before it.
- **Under a `projection`** the layers are placed by the world, each at its own repeats a metre, and
  `addMask: { layer, repeat, intensity }` adds a mask placed the same way, the ORM array's next
  layer, to one layer's weight: sand drifting into the gravel at a scale of its own.
- **`facing: { layer, bias, sharpness }`** weighs one layer by how much the surface faces up,
  `saturate(bias + sharpness × (up / 2 + 1/2))`, in place of its channel: snow on the tops of rocks.
- **`meshNormal: true`** lays a normal map read at the mesh's own coordinates, the normal array's
  layer just past the layers, under the layers' blended normal: a cliff's large shape beneath detail
  that repeats forty times across it.

### Layers shared between materials

A texture worn by many materials, in a different tint on each, is one texture. `arrayLayers` picks
which layer of the albedo, normal and ORM arrays each of a material's layers reads, so materials
share one array of each kind, and `looks` gives each layer what used to be baked into its pixels:

```ts sample=snippets/layers.ts#shared
/**
 * Two cliffs that share one array of each kind, every texture in it once. Each cliff picks its
 * layers by index and gives them a look of its own; its own mask and its occlusion sit past the
 * shared textures, at `extrasAt` in the ORM array.
 */
export function sharedCliffs(
  albedo: SurfaceTextureHandle,
  normal: SurfaceTextureHandle,
  orm: SurfaceTextureHandle,
): SurfaceMaterial<SurfaceTextureHandle>[] {
  const warm: SurfaceLayers<SurfaceTextureHandle> = {
    mask: 'orm',
    repeats: [8, 4, 16],
    /* Rock, moss and sand: textures 0, 5 and 2 of every array. */
    arrayLayers: [0, 5, 2],
    /* This cliff's mask is the ORM array's layer 30, and its occlusion the one after. */
    extrasAt: 30,
    meshOcclusion: 0.8,
    looks: [{ tint: [1.2, 1, 0.85], roughness: [0.6, 0.95] }, { normalStrength: 2 }],
  };
  /* The same rock, darker and smoother, under a different moss: nothing new uploaded. */
  const cold: SurfaceLayers<SurfaceTextureHandle> = {
    ...warm,
    arrayLayers: [0, 7, 2],
    extrasAt: 32,
    looks: [{ tint: [0.7, 0.75, 0.85], roughness: [0.3, 0.6] }],
  };
  return [
    { albedo, normal, orm, layers: warm },
    { albedo, normal, orm, layers: cold },
  ];
}
```

- **`arrayLayers`** names an array layer for each of the material's layers, base first. The same
  index reads all three arrays, so a texture's colour, normal and ORM sit at the same layer of each.
- **`extrasAt`** is where this material's own maps start: an ORM mask, an added mask and a mesh
  occlusion in that order in the ORM array, and a mesh normal in the normal array. Absent, they sit
  just past the layers, which is no place for them once arrays are shared.
- **`looks`**, one for each layer, base first: a `tint` multiplying its colour, linear and allowed
  above 1; the `roughness` and `metalness` ranges its ORM's green and blue are spread over, 0 to 1
  where absent; a `normalStrength` its normal map's slopes are scaled by, 0 lying flat; and a
  `specular` in the units a mesh's vertices carry theirs, blended as the colours are, the surface's
  own where absent.
- **A repeat may be a pair**, across and down apart: moss stretched along a trunk at `[4, 0.5]`.
- **`meshOcclusion`** darkens the surface by the red of the ORM layer after the masks, read at the
  mesh's own coordinates, by a strength from 0 to 1: the large shading of a cliff, as `meshNormal`
  carries its large shape. A number darkens the blended colour, and so every light on it. The
  object form, `{ strength, into, range }`, can send it `into: 'ambient'` instead, darkening the
  ambient light alone as an ambient occlusion does and leaving the sun and the lamps as they were,
  and spreads its red over a `range`.

These four are compiled into the lit stage the first time a material names one, as the layers are.
A layered material that names none of them draws as it did, whether or not another one has.

What it gives up:

- **Every layer present is read wherever any shows**: five layers are fifteen reads where one
  material is three.
- **A mask that is a map is read where a shading model's map goes**, so such a material carries no
  `modelMap`; given both, it is drawn as one layer, said once. A mask in the ORM array or the vertex
  colour leaves the slot free. Upload a mask as data, `colorSpace: 'linear'`.
- **A mask, an added mask or a mesh normal in an array shares its size and format**, so a
  four-channel mask wants an ORM array that stores four.
- **A triplanar projection lays layers on the horizontal plane**, said once: every layer read on three
  planes would be three times the reads.
- **Layers share an array**, so they share its size and format, and a cutout reads the base layer's
  alpha.
- **On WebGL2 it takes four fragment uniform vectors**, and shared arrays and looks fifteen more, which
  every phone has. Where a scene uses nearly every optional part of the lit stage at once and a part
  runs out, what does not fit is refused on its own, said once.

## Detail tiled over a surface

A surface's finest grain, leather, a weave, brushed metal, a face's pores, is a small map repeated
many times over it. Baked into the base maps it is lost: a 256-texel detail tiled forty times over a
2048-texel map would want some ten thousand texels a side. `detail` lays it on top of a material
instead, each region of the surface with its own grain at its own repeat:

```ts sample=snippets/layers.ts#detail
/**
 * A jacket: leather grain over most of it, a denim weave on the collar and a brushed buckle, each
 * at its own repeat. The detail maps are one array: leather's normal 0, the weave's normal 1 and its
 * occlusion 2, the brushing 3. The region map is the ORM array's layer 1.
 */
export function jacket(
  albedo: SurfaceTextureHandle,
  normal: SurfaceTextureHandle,
  orm: SurfaceTextureHandle,
  maps: SurfaceTextureHandle,
): SurfaceMaterial<SurfaceTextureHandle> {
  const detail: SurfaceDetail<SurfaceTextureHandle> = {
    maps,
    regionLayer: 1,
    regions: [
      { normalLayer: 0, repeat: 40, normalStrength: 0.8 },
      { normalLayer: 1, occlusionLayer: 2, repeat: [24, 30], occlusionStrength: 0.6 },
      { normalLayer: 3, repeat: 12, offset: [0.5, 0] },
    ],
  };
  return { albedo, normal, orm, detail };
}
```

- **`maps`** is an array whose layers the regions name: tangent-space normal maps, and occlusions
  in their red. It is read where a shading model's map goes, so a material with a `modelMap` puts
  its detail layers in that same array and names it here too.
- **`regionLayer`** is the layer of the material's ORM array holding the region map: each texel's
  region as an index from 0 in its red, stored as `index / 255`, read exactly at the base
  coordinates so a region's edge is sharp. Absent, every texel is region 0: one detail all over, a
  face's pores.
- **`regions`**, up to sixteen: each a `normalLayer`, an optional `occlusionLayer`, a `repeat` across
  the base coordinates, the same both ways or a pair, an `offset`, a `normalStrength` its slopes are
  scaled by and an `occlusionStrength` from 0 to 1. A texel naming a region past the last wears the
  last.

- **`wrinkles`** are the folds of cloth, on a mesh that a skinned cloth places. `u` is a map of folds that run down
  the picture, for cloth that is squeezed along its u, and `v` of folds that run across it, for cloth that is squeezed along v, as a
  sleeve that is pushed up. They come in from `from` on and are all there at `full`, as shares of the cloth's length: threads
  hardly give, so 0.02 and 0.12 are what they are unless said. The cloth's set-up has to say `strain`. `regions` may be
  empty.

```ts sample=snippets/layers.ts#wrinkles
/** A knitted sweater: its rib over all of it, and folds round the arm and down the front where it is squeezed. The maps are one array. */
export function knitted(
  maps: SurfaceTextureHandle,
  normal: SurfaceTextureHandle,
): SurfaceMaterial<SurfaceTextureHandle> {
  return {
    normal,
    detail: {
      maps,
      regions: [{ normalLayer: 0, repeat: 30 }],
      wrinkles: { u: { normalLayer: 1, repeat: 4 }, v: { normalLayer: 2, repeat: [2, 4] } },
    },
  };
}
```

Each texel reads its own region's detail alone, turned through a frame built on the normal the base
maps made, and multiplies its occlusion into the surface's, so the base maps carry the shape and the
detail rides on it. It is compiled into the lit stage the first time a material asks.

What it gives up:

- **The detail maps share the slot a shading model's map is read through.** A material whose
  `modelMap` is another array, or whose layers' mask is a map, is drawn without its detail, said
  once.
- **The region map shares the ORM array's size and format**, and an index has to survive it
  exactly, so the array must be uncompressed: a compressed block blends neighbouring indices.
- **A material placed by the world has no base coordinates** for its regions and repeats, so its
  detail is refused, said once.
- **Sixteen regions are thirty-three vectors of the material's numbers.** On WebGL2 they are
  refused, said once, on a part with no room for them; a lower `maxLights` makes the room. On
  WebGPU every material's block grows by them, from 1,024 bytes to 1,536.

## Light through a thin surface

A banner lit from behind, a leaf against the sun and a lampshade all show the light on their far side
through themselves. `diffuseTransmission`, 0 to 1, is how much of it a material lets through: the
sun, lamps, area lights and DriftLight falling on the far side reach the eye through the surface,
coloured by its own colour, and are added to what lights its near side. A metal lets none through.

```ts sample=snippets/transmission.ts#thin
/** Cloth seen from either side, letting most of the light behind it through. */
export function banner(cloth: SurfaceTextureHandle): SurfaceMaterial<SurfaceTextureHandle> {
  return { albedo: cloth, doubleSided: true, diffuseTransmission: 0.7 };
}
```

`transmissionColor` names the colour the light takes instead, linear: a printed banner whose cloth
glows a flat red behind the print, rather than lit through in the colours of the print.

The surface is treated as thin: a sheet, not a volume, so a thick object lets as much through as a
sheet would, and what passes is not blurred. A lamp's own shadow does not hide its light from the
surface it shines through. Glass has its own way through (see [Translucent and additive
meshes](translucency.md)) and ignores this.

## Reflections

A floor or a looking glass can show the world itself, blurred by its own roughness. That's `mirror`, and
[Reflections](reflections.md#a-flat-mirror) draws one.

A metal is only as convincing as what it reflects. With nothing else set up, it reflects a sky and
ground gradient. [Reflections](reflections.md) covers baked
probes, environment images, planar mirrors and screen-space reflections.

## Four things that look wrong

- **A material that does nothing on a sphere.** `MeshBuilder` shapes carry no texture coordinates
  unless you ask with `planarUvs`, and without them every pixel samples the same texel.
- **A normal map that shades oddly or not at all.** The mesh has no tangents. Add them with
  `generateTangents`.
- **Every surface looks like glass.** The ORM map was uploaded as sRGB, so its roughness collapsed
  toward zero.
- **Hair whose bright highlight sits toward the tips.** The cards' tangents run tip to root. Pass
  `hairModel` a negative `shift`.
