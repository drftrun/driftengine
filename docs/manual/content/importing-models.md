---
title: Importing models
description: Reading glTF, OBJ, STL, USD, 3MF, FBX and Blender files, at build time with the baker or in a worker when a player brings a file.
packages: ['@driftengine/assets']
covers: ['Assets']
areas: ['assets']
---

# Importing models

`@driftengine/assets` reads models made elsewhere. There are two places to do it. A model you ship
is baked ahead of time into a `.drft` container, which loads fast and streams onto the screen. A
model someone brings at run time, a file dropped on a page or an asset a player picks, is read in
a worker, written into the same container in memory, and streamed by the same loader. Either way it
reaches the screen by one path.

The example is a turntable with three models made for it, a lantern as glTF, a vase as OBJ with its
material file, and a gear as STL, and it takes any model you drop on the page, with the files it
names dropped beside it. It is 28.7 KB gzipped on top of core.

<!-- run: models -->

## What it reads

Every format is read by a reader that runs anywhere, with no filesystem and no native code, and is
given what it needs as arguments. Support is tiered, and the tier is stated wherever the format is:

- **Supported**: glTF 2.0, `.gltf` and `.glb`, which is the one to export when you can choose, whether
  its geometry is plain, quantised, or compressed by Draco or meshoptimizer, and whether its pictures
  are PNG, JPEG, WebP or Basis in KTX2. Nothing has to be installed or hosted for any of them;
  Wavefront `.obj` with its `.mtl`; `.stl`; USD as `.usdz` or `.usda`; and `.3mf`.
- **Experimental**: `.fbx`, `.kn5`, and Blender's own `.blend`, from 2.79 to 5.x, read from the
  file's description of itself: meshes, normals, UVs, colour attributes, shape keys, Principled
  materials with their packed pictures, lights, cameras, the hierarchy and keyed animation. What only
  Blender can evaluate, a modifier other than the smoothing ones, a constraint, a rig or geometry
  nodes, is refused by name and never half imported.

`MODEL_FORMATS` lists every extension with its tier, `readerFor(extension)` answers whether one is
read, and `recognise(bytes)` identifies by its contents a file there is no reader for, a Maya `.mb`
or a 3ds Max `.max`, and says which export would work, so it is not fed to a reader that would fail
on it.

## Reading one

```ts sample=models/convert.ts#convert
async function convert({ name, bytes, folder, dropped }: ConvertRequest): Promise<ConvertReply> {
  const started = performance.now();
  const file = new Uint8Array(bytes);
  /* A file the model names, by the places it could be: the engine says what to look for. */
  const beside = async (named: string): Promise<Uint8Array | null> => {
    for (const candidate of assetCandidates(named)) {
      const own = dropped?.[basenameOf(candidate)];
      if (own !== undefined) return new Uint8Array(own);
      if (folder === undefined) continue;
      const found = await fetch(new URL(candidate, folder));
      if (found.ok) return new Uint8Array(await found.arrayBuffer());
    }
    return null;
  };
  /* The two zipped or deflated formats need their decompressor ready before the parse. */
  const ext = extensionOf(name);
  const inflate = ext === '.fbx' ? await prepareFbxInflate(bytes, browserInflate) : undefined;
  const inflateRaw = ext === '.3mf' ? await prepareZipInflate(bytes, browserInflateRaw) : undefined;
  const imported = await readModel({
    name,
    bytes: file,
    beside,
    ...(inflate === undefined ? {} : { inflate }),
    ...(inflateRaw === undefined ? {} : { inflateRaw }),
  });

  /* Y up, one vertex per distinct corner, and no attribute every vertex holds the same value of. */
  const up = imported.declaredUp;
  const oriented = up === undefined ? imported.meshes : orientMeshes(imported.meshes, up);
  const meshes = oriented.map((mesh) => dropDefaultAttributes(weldMesh(mesh)));

  /* The pictures the model carries or names, by what their own bytes say they are, a compressed one
     as blocks. One that cannot be found is a white texel in its place, so that the surfaces that
     wear it draw untextured and every other keeps its own. */
  const warnings: string[] = [];
  const textures: DrftTextureSource[] = [];
  for (const { name: picture, bytes: carried } of imported.textures ?? []) {
    const image = carried ?? (await beside(picture));
    textures.push(
      image === null ? placeholderTexture(picture) : identifyTexture(picture, image, warnings),
    );
  }

  /* A coarse outline of the whole model, drawn while the rest arrives, where one is worth it. */
  const outline = buildCoarseLevel(meshes, { cells: DEFAULT_COARSE_CELLS });
  const drft = writeDrft({
    meshes,
    ...(outline !== null && isOutlineWorthWriting(outline, meshes) ? { lods: [outline] } : {}),
    ...(imported.materials === undefined
      ? {}
      : { materials: imported.materials as DrftMaterial[] }),
    ...(textures.length === 0 ? {} : { textures }),
  });
  return { ok: true, drft, meshes: meshes.length, ms: performance.now() - started };
}
```

`readModel({ name, bytes, ... })` is the one entry point from a file to meshes. What a format needs
beyond its own bytes is passed in:

- `beside(name)`, for a file the model names: a `.gltf`'s buffers and pictures, an `.obj`'s `.mtl`.
  Models rarely state a path that is still true, so `assetCandidates(name)` lists where it could
  be, the stated path without its drive, the bare file name, and the usual texture folders, and you
  look in those places.
- `inflate` and `inflateRaw`, decompressors for `.fbx` and `.3mf`, which `prepareFbxInflate` and
  `prepareZipInflate` make ready from the browser's own, since the parse that uses them cannot wait.
- `decompress`, for a compressed `.blend`, and only if you have a faster one: both of the ways Blender
  compresses a file are undone without it.

A format that needs one of these and is not given it fails with the name of what to pass.
`readModel` answers with `meshes`, `materials` paired to them by position, the `textures` the model
carries or names, `warnings` and `notes` about what it met, and, where the format has them, `nodes`,
`lights`, `skins`, `clips`, a `unitScale`, and the up axis and handedness it was authored with. `orientMeshes` turns a model to y up, `weldMesh` merges the vertices
a reader emits one per triangle corner, about six times what the model has, and
`dropDefaultAttributes` removes an attribute every vertex holds the same value of.

Reading at run time has costs a bake does not. A large model takes seconds to parse and weld, so it
never runs on the page's own thread or inside a frame: the example posts the bytes to a worker and
gets back one transferred buffer. And the arrays it makes are fresh, so it holds more memory than a
baked file would. The container it writes is larger than a baked one too, since it neither quantises
vertices nor finds the meshes a model repeats: a 154 MB glTF scene comes to 197 MB this way and
bakes to 80 MB.

### A piece that shows its inside

A modelling tool that turns faces outward has no answer for a body that is not closed, and leaves the lining of a mouth or a pocket
the wrong way round. It draws both sides, so nobody sees it there; here the piece is dark, or gone. `woundAgainst(meshes)` finds it
by its neighbours: two triangles that meet along an edge go along it in opposite ways, unless one of them is inside out. It answers
with how many triangles that is, which mesh the largest piece belongs to and where it is, or `null`. The baker asks it for
every model whose materials have one side. An importer of your own can ask it once as a model comes in: it is a fifth of a second for
150,000 triangles, so not at every load.

### Two sheets that look at each other

A page, a leaf or the wall of a tent has two sides, and is often made as two sheets. Made right, they look away from each other. Made the
other way, light gets in at their edges and nowhere else, so the thing is dark with a bright rim and flickers in shadow. The baker says
so once a mesh, with how many square centimetres that is, how far apart they are and where the largest is. Turn both sheets round, or keep
one and draw it from both sides.

It looks for faces up to 5 mm apart, and less on something small. The pages of a book, the planks of a floor and the walls of a groove are
as near together and are not told of. Nor is a lining or a plate that lies on something, a cloth folded over itself, or leaves that cross. One mesh
is looked at at a time, so a thing whose outside is another mesh is told of though it is right, and two sheets that are two meshes are not found. `facingSheets(mesh, { unit })` is the same check for an importer of your own, and answers with `area`, `gap` and
`at`, or `null`. It takes about a second and a half for a million triangles.

## Onto the screen

```ts sample=models/main.ts#load
/** Every model is fitted to the turntable: this wide, this tall, standing on it. */
const FIT: DrftFit = { footprint: 1.8, height: 1.6, baseY: 0.1 };
const worker = new Worker(new URL('./convert.ts', import.meta.url), { type: 'module' });
let loader: DrftLoader | null = null;
/** The loader whose pipelines have been compiled, so each is prepared once. */
let prepared: DrftLoader | null = null;

/** Send a file's bytes to the worker, and stream the container it answers with. */
function open(request: ConvertRequest): void {
  status = { label: request.name, line: 'READING' };
  worker.postMessage(request, [request.bytes]);
}
worker.onmessage = (event: MessageEvent<ConvertReply>) => {
  const reply = event.data;
  if (!reply.ok) {
    status = { label: status.label, line: reply.reason };
    return;
  }
  loader?.dispose();
  loader = new DrftLoader(renderer, { uploadsPerFrame: 4 });
  status = {
    label: status.label,
    line: `${reply.meshes} ${reply.meshes === 1 ? 'MESH' : 'MESHES'} CONVERTED IN ${reply.ms.toFixed(0)} MS`,
  };
  /* The loader streams from a response; a container from a worker is wrapped in one. */
  void loader.consume(new Response(reply.drft), FIT);
};
```

```ts sample=models/main.ts#samples
/** Three formats: glTF with its pictures inside it, OBJ with a material beside it, and STL. */
const SAMPLES: Record<string, string> = {
  lantern: 'lantern.glb',
  vase: 'vase.obj',
  gear: 'gear.stl',
};
/* Beside this page: a bundler rewrites `new URL(..., import.meta.url)` for a file, not a folder. */
const folder = new URL('assets/', location.href).href;
async function sample(label: string): Promise<void> {
  const name = SAMPLES[label] ?? 'lantern.glb';
  const response = await fetch(new URL(name, folder));
  open({ name, bytes: await response.arrayBuffer(), folder });
}
/* Any model dropped on the page, and the files dropped with it, such as its `.mtl` or textures. */
addEventListener('dragover', (event) => event.preventDefault());
addEventListener('drop', (event) => {
  event.preventDefault();
  const files = [...(event.dataTransfer?.files ?? [])];
  const model = files.find((file) => readerFor(extensionOf(file.name)) !== undefined);
  if (model === undefined) return;
  void Promise.all(files.map(async (file) => [file.name, await file.arrayBuffer()] as const)).then(
    (read) => {
      const dropped = Object.fromEntries(read);
      const bytes = dropped[model.name] as ArrayBuffer;
      delete dropped[model.name];
      open({ name: model.name, bytes, dropped });
    },
  );
});
```

The worker writes a `.drft` with `writeDrft`, and `DrftLoader.consume(response, fit)` streams it
exactly as `load(url, fit)` streams one from a server. The fit is the one thing a loader cannot
guess, since a model arrives in its author's units: `footprint` and `height` are what its larger
side is scaled to, and `baseY` is where its lowest point sits; `{ fit: 'none' }` keeps it as it is.
Dropped files come with the files beside them, so dropping an `.obj` together with its `.mtl` and
pictures finds them by name.

```ts sample=models/main.ts#draw
/* Every part in its whole material: its copies through one instanced draw, a blended part
   translucent and writing no depth, glass as glass, each with its own reflectivity. */
loader?.draw();
```

`draw()` draws this frame's parts into the open mesh pass, each by every rule a container needs: its
whole material, so foliage keeps its alpha test and a one-sided card its faces; its copies through
one instanced draw, where a baked container found a mesh repeated; a blended part translucent and
writing no depth, since its alpha is in its texture; glass as glass; and each part's own
reflectivity. A rule missed is a wrong picture rather than an error, a repeated arch drawn once or a
decal drawn as a black patch, which is why the loader keeps them.

```ts sample=models/main.ts#shadow
/* The sun's map around the model as it was fitted, once its file has said how large it is. */
const span = loader?.shadowFit(env.directionalDir, renderer.shadowMapSize, lightMatrix) ?? null;
if (span !== null) env.shadowDepthSpan = span;
renderer.beginShadowPass(lightMatrix, 'static');
renderer.drawShadowCasters(casters);
renderer.endShadowPass();
```

`casters` offers a shadow pass every part that stands in the light: all but a decal, which would
shadow the surface it lies on, each with its material, so a cutout casts the shape in its texture.
The example's own `casters` adds the plinth, and is made once so a frame allocates nothing.
`shadowFit` fits the sun's map to the model as it was placed, from the bounds its file declares, and
returns the depth span the environment takes, or null until the file has said. For a scene of known
size that is not one model, `computeLightMatrixForBounds` takes a box; a world that follows a player
wants `computeLightMatrix` around the viewer, where the map's texels go furthest.

```ts sample=models/main.ts#prepare
/* Once the finished model is in, every pipeline its parts draw with is compiled off the frame,
   so no later frame waits on one. A game would hold its loading screen until this resolves. */
if (loader !== null && loader !== prepared && loader.progress.phase === 'ready') {
  prepared = loader;
  void loader.prepare();
}
```

`prepare()` compiles, off the frame, every pipeline the parts will draw with, and resolves when they
are ready; one frame drawn behind a loading screen as well compiles the shadow passes' own. A caller
who needs a part its own way, a map switched off or a part left out, draws `parts` itself: each is a
mesh and the indices of the images its material wears, or -1, with its scales, opacity,
reflectivity, cutout, blend, sidedness, glass and copies. `writePartMaterial` turns one into the
renderer's material, and `PartDraws` draws any list of them by the same rules as `draw()`. The
[`.drft` chapter](drft.md) covers what else a container holds and how a loader streams it.

## Baking for a release

What ships should be baked: a `.drft` is laid out to be uploaded as it arrives, carries a coarse
outline to draw while the rest streams, and needs none of the work above at load. The baker runs
from a checkout of the engine:

```sh
npm run bake -- path/to/model.glb -o public/model.drft
npm run bake -- ./a-bought-bundle -o public/model.drft
```

Given a folder, it takes the best-supported format in it and says what it passed over. It welds,
quantises, builds the outline and the levels of detail, and can cap or re-encode textures, build
colliders, and hand a `.blend` it cannot read to an installed Blender, saying which route each file
took. [Command-line tools](cli.md) lists its options.

A game that keeps a model as a `.glb`, because it dresses the meshes itself or swaps one character for
another, ships that file packed instead:

```sh
npx driftengine-pack person.glb -o public/person.glb
```

It says the same in a fifth of the bytes, with its names, joints, shape keys and clips where they were,
and `readModel` reads it as it read the other. [Command-line tools](cli.md) says what it rounds and by how
much.
