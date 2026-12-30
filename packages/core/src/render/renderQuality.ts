/** The GPU quality profile every renderer resource is built from: chosen at construction, changed with `setQuality`. */

import type { FrameReflections } from './frameReflections.ts';
import { MAX_AREA_LIGHTS } from './areaLights.ts';
import { MAX_GLOBAL_MEDIUM_STEPS } from './globalMedium.ts';
import { MAX_RELIEF_STEPS } from './surfaceRelief.ts';
import { MAX_POINT_LIGHTS } from './lightBudget.ts';
import { PREFILTER_SAMPLE_COUNTS } from './prefilterEnvMap.ts';

/**
 * What happens to a shaded colour on its way to the framebuffer.
 *
 * `none` writes it unchanged, which is what this renderer has always done and what its
 * worlds are authored against.
 *
 * `srgb` applies the sRGB transfer function. This is not a stylistic choice: shading
 * maths is linear and a display is not, so writing linear values into an 8-bit
 * framebuffer crushes the midtones — a surface at 0.2 linear should read as 0.48 and
 * instead reads as 0.2. It is why an untransformed render looks dark and muddy in
 * exactly the places a lit one should look ordinary.
 *
 * `aces` adds filmic tone mapping before that, rolling highlights off instead of
 * clipping them flat. Together they are what three.js does by default, which is why a
 * world ported from it looks wrong until this exists.
 *
 * `shoulder` keeps sRGB's midtones exactly and eases only the highlights: past 0.8 the brightest
 * channel rolls toward 1 and the other two are scaled with it, so an overbright red spark stays
 * red where `srgb` clips each channel and turns its core pink and wide. It is the curve a ported
 * game's own resolve applied — for a port that has to match one — and it has none of ACES's toe or
 * desaturation. See `HIGHLIGHT_SHOULDER_GLSL` for the arithmetic.
 *
 * `filmic` is a film curve shaped by five numbers — a slope, a toe, a shoulder and how far black
 * and white clip — that holds a mid grey of 0.18 at 0.18 where `aces` gives about 0.11, so a look
 * graded against such a curve is matched by its numbers (`setFilmicCurve`) rather than by a lookup
 * table. Applied by the composite alone, so it needs `screenEffects` and `hdrScene`; without them
 * every pass grades with `aces` and the renderer says so once. See `filmicCurve.ts`.
 *
 * `agx` sends every saturated light to white through a paler version of its own hue as it brightens,
 * where `aces` turns a bright blue purple and a bright red orange, and costs contrast for it.
 * `neutral` leaves a colour as it was given until it nears white, for a product or a brand's colour
 * that has to come out as itself. Both are published curves, the ones other renderers and modelling
 * tools offer under these names, so a scene looked at there reads the same here: `toneCurves.ts`.
 */
export type OutputTransform = 'none' | 'srgb' | 'aces' | 'shoulder' | 'filmic' | 'agx' | 'neutral';

/**
 * The three settings whose accepted values are a closed set, written as one.
 *
 * Each of these already threw at construction with a message naming the allowed values, which is
 * the right refusal at the wrong moment: it survives `tsc` and lands as a blank page. A union moves
 * the same failure to the call site and costs nothing, because these are decisions rather than
 * quantities and a caller computing one is choosing between named tiers either way.
 *
 * Exported so a consumer building a quality profile can name the type of the field it is filling.
 */
export type ShadowFilterTaps = 4 | 8 | 12 | 16;
export type DirectionalShadowDepthLayers = 1 | 2;
export type WaterReflectionFilterTaps = 1 | 5 | 9;

/** What a draw does when its pipeline has not compiled yet: see `RenderQuality.pipelineCompile`. */
export type PipelineCompile = 'wait' | 'skip';

/** How light through glass is coloured: see `RenderQuality.glassShadows`. */
export type GlassShadows = 'full' | 'half' | 'off';

/** How the edge of water is drawn where it meets things: see `RenderQuality.waterEdges`. */
export type WaterEdges = 'off' | 'cheap' | 'full';

/** How light scattered beneath skin is drawn: see `RenderQuality.skinScattering`. */
export type SkinScattering = 'pre-integrated' | 'screen-space';

export interface RenderQuality {
  /**
   * The transfer curve applied at the end of every shaded pass. Chosen at construction and changed with
   * `setQuality`, like every other control here.
   *
   * **`srgb` by default since 4.13.0, the encoding a display expects**: the light the renderer
   * computes is linear, and a texture's colours are decoded to linear when they are read, so a
   * frame written without encoding them back is a frame of linear values read as display values —
   * every midtone far too dark. It is the encoding most renderers apply by default, so a model
   * drawn here with no options reads as it does elsewhere. **What it gives up** is a highlight's
   * colour: above 1 each channel clips on its own, so a bright saturated source goes to white
   * rather than rolling off, which a curve with a shoulder (`aces`, `shoulder`) is for.
   *
   * **`none` was the default until 4.13.0, and it is the frame that reads as dark**: values
   * written as they are computed, which is right only for a world whose colours were chosen by
   * eye as display values and lit to match. It was reported by eye as "dark", "flat" or "not
   * vivid", which sounds like a lighting problem, so that is where people looked; a consumer
   * built, tuned and shipped six worlds under it before anybody said the word, and a model drawn
   * from the manual came out darker than in any other engine. A world graded under it says
   * `outputTransform: 'none'` and draws exactly as it did. **What would make `srgb` the wrong
   * default** is a renderer whose colours are not linear, which this one's are not.
   *
   * **Every pass applies it where nothing after it will**, and the clear colour with them, so a
   * colour handed to the renderer is linear wherever it lands: a frame with `hdrScene` is graded
   * once at the resolve, and one without it is graded pass by pass to the same curve. A colour
   * picked by eye is a display value, so it is stated through `srgbColor` (or a mesh built with
   * `colorSpace: 'srgb'`), which gives back exactly the colour picked where a surface is lit at 1
   * under `srgb`, and through the curve under a tone curve. **An interface** (screen text, a panel,
   * the 2D layer) takes the screen encode and never the curve or the exposure, so its colours come
   * out as picked under every transform; inside an `hdrScene` frame it is part of the picture the
   * resolve grades, and is drawn after `endFrame` to stay out of the curve.
   */
  readonly outputTransform: OutputTransform;
  /**
   * How far the scene is scaled into the tone curve before it is applied. 1 is neutral.
   *
   * A tone curve is only meaningful relative to an exposure, and the reference ACES
   * transform is graded for a dark cinema. Renderers that ship it therefore scale their
   * input to suit the room the image will actually be seen in, and the factor each one
   * chooses is a look rather than a standard — three.js uses 1/0.6 and says so. This
   * engine holds no opinion and takes the number from whoever is authoring the world, so
   * that matching another renderer, or simply preferring a different grade, is a setting
   * rather than a patch. Scales into `aces` and into `shoulder`, the two curves; ignored by
   * `none` and `srgb`, which have none.
   */
  readonly outputExposure: number;
  /**
   * How a point light fades with distance.
   *
   * `smooth` shapes the curve to the light's own radius — zero exactly at the edge, gentle
   * near the source — which is what makes a light cullable without a seam and is what
   * every world built on this engine is authored against. `inverseSquare` is the physical
   * law, windowed by the radius so it still ends where it says it does; it is far brighter
   * close in, which matters when a source sits centimetres from a surface. Neither is more
   * correct than the other for a stylised world, so this engine ships both and holds no
   * opinion about which a game should want.
   */
  readonly pointLightFalloff: 'smooth' | 'inverseSquare';
  /** Drawing-buffer pixel density cap. */
  readonly maxDevicePixelRatio: number;
  /**
   * Drawing-buffer *area* cap, in pixels. Zero is uncapped.
   *
   * The companion to `maxDevicePixelRatio` and not a duplicate of it: density answers
   * "is this panel high-DPI", area answers "how much frame is this". With only the
   * density cap, the cost of a frame is whatever area the window happens to be, which
   * makes the size of somebody's window an uncontrolled multiplier on a renderer that is
   * roughly 90% fragment-bound. See `drawingBuffer.ts` for why vsync turns that into a
   * halved frame rate rather than a slightly slower one.
   */
  readonly maxDrawingBufferPixels: number;
  /**
   * How many times a frame may change material, on a backend that keeps a slot for each.
   *
   * **WebGPU spends a slot of a uniform ring per material change and skips every draw past it**,
   * because a buffer rewritten between two draws would hand both of them its last contents. So
   * this is a ceiling on what a frame can show, not a performance hint: a scene that needs more
   * loses whatever it asks for last — measured on a bought city of 1,139 materials, whose street
   * spends some nine hundred and whose river's planar mirror spends the rest twice over.
   *
   * **What it costs is memory, paid where a frame starts**: a slot is the fragment block twice over,
   * staging and buffer, so 7 to 13 KB depending on the permutation built — 1,024 is 7 to 13 MB
   * and 2,048 twice that. Hence a default that suits most scenes and an option for the one that
   * measures past it, rather than a number every consumer pays for. WebGL2 writes each uniform
   * into the command stream and keeps no ring, so there it is read and does nothing, and its
   * budget line reports no ceiling. What would make it wrong is a scene that switches material
   * every draw, which no ring answers: many copies of one mesh want one instanced draw.
   *
   * **Where a frame starts, and the ring grows past it on demand**: a frame that runs out skips what it
   * could not hold that frame and is whole from the next, the ring keeping the size it grew to.
   */
  readonly materialChangesPerFrame: number;
  /**
   * How many draws a frame may make, on a backend that keeps a uniform slot for each — the main
   * pass and the shadow passes each hold this many.
   *
   * **The same shape as `materialChangesPerFrame` and the same failure**: WebGPU skips every draw
   * past the ring. A frame that draws two hundred pays for two hundred whatever this says, so
   * raising it costs no bandwidth; it costs memory where a frame starts, 1,540 bytes a slot — 6 MB at
   * the default 4,096. A city whose street spends three and a half thousand and whose river
   * mirrors that street spends more than the default, and a scene in the ordinary band of two to
   * ten thousand draws can meet it. WebGL2 keeps no ring and reads this without effect. What would
   * make it wrong is a frame that approaches it on the CPU first, which four thousand draws can.
   */
  readonly drawsPerFrame: number;
  readonly directionalShadows: boolean;
  readonly pointShadows: boolean;
  /**
   * The most point lights the lit shader will be built to shade at once. A ceiling, not a promise.
   *
   * **What it is for is speed.** Every lamp near a pixel is a turn of the lit loop there: about 2.6 ms
   * each was measured on one phone at 343 by 705. A phone's WebGL2 used to be held to eight, or four, by
   * a limit on its uniforms, whether the game wanted that or not; the lamps are in a block since 4.30.0
   * (`lightBlock.ts`) and it shades what is asked for, so a game that relied on being held to fewer says
   * so here.
   *
   * **The renderer still lowers it by itself where a driver refuses the program**, and says so in the
   * console, so a consumer never has to set it to boot.
   *
   * Lowering it costs lights. `Renderer.shadedLights` reports what was actually resolved, and a
   * `PointLightBuffer` should be sized from that: the selection evicts the weakest when the buffer
   * is full, so a buffer wider than the shader leaves an arbitrary subset lit rather than the
   * nearest ones.
   *
   * **WebGL2 only.** The generated WGSL is built and committed at the full budget, and WebGPU has
   * no per-stage uniform-vector ceiling to be short of. A consumer that lowers this and lands on
   * WebGPU gets all sixteen, which is both the better picture and the one that device can afford.
   */
  readonly maxLights: number;
  /** The most rectangular emitters the lit shader will be built to shade at once. See `maxLights`. */
  readonly maxAreaLights: number;
  readonly directionalShadowMapSize: number;
  /** Side length of each of the six point-shadow cubemap faces. */
  readonly pointShadowFaceSize: number;
  /**
   * How much a shadow's edge is looked at to soften it, for the sun and for lamps.
   *
   * **For the sun, how many of the map's texels answer, each by how near it is**: the four about the point at 4, nine at 8 and at 12, and all sixteen
   * within two texels at 16. For a lamp that many places about the direction, and twelve at the most. 16 is for whoever wants all a shadow map has,
   * and costs seven reads more for each layer of the sun's map in every pixel the sun can reach. See `FULL_SHADOWS`.
   *
   * A closed set written as one, so a value outside it is a red squiggle rather than a blank
   * page. **Reported from outside**: `shadowFilterTaps: 9` type-checked and then threw at
   * construction, which is the right refusal arriving at the worst moment. The runtime check
   * stays for JavaScript consumers, which have no types to be helped by.
   */
  readonly shadowFilterTaps: ShadowFilterTaps;
  /**
   * How many samples a volume of light takes along each view ray. See `drawLightVolume`.
   *
   * The pass integrates the air rather than drawing sheets through it, so this is the dial
   * between banding and cost, and it is the only quality control the volume has. Thirty-two is
   * clean at the size a shaft usually occupies because the march is dithered per pixel, which
   * turns what would be concentric shells into grain the effect wants anyway. Below about
   * eight that grain becomes the picture; above thirty-two nothing here could see a change.
   *
   * **Fewer is cheaper and mostly the same**, measured on `demo/dev/volume.html` against thirty-two: sixteen moved a
   * thousand pixels of a million by at most two levels of 255, twelve three thousand by four, ten by six, and marched at
   * half size (`lightVolumeHalfResolution`) each about half that; sixty-four moved four pixels by one. So a game short of
   * time takes twelve or sixteen where its beams are soft, and what it gives up shows first along a shadow's edge in the air.
   *
   * It costs nothing when no volume is drawn, which is most frames in most worlds.
   */
  readonly lightVolumeSamples: number;
  /**
   * Whether light volumes are marched at half the frame's size and added back by a depth-aware upsample, as the global
   * medium is (`globalMediumHalfResolution`). A beam is soft by nature, so a quarter of the pixels carries nearly all of it,
   * for about a quarter of the cost: measured by a consumer at 27 ms of a laptop's frame for seven beams at full size. Off
   * by default, so a picture does not change unless asked. See `lightVolumeHalf.ts` for what it gives up. Read each frame,
   * so it changes live.
   */
  readonly lightVolumeHalfResolution: boolean;
  /**
   * How many steps the eye's line takes into a surface with relief (`SurfaceMaterial.relief`), at the
   * most. A walk is as long as it is on screen, so this is what a surface close by and seen from the
   * side takes, and one far away or seen square on takes a few whatever this says; a shadow takes a
   * third as many. **More is a thin bar that keeps its edge at a shallow angle**, and each is a read of
   * the heights in every pixel of the surface. 0 draws every relief flat.
   *
   * 24 by default, and 8 at most on the parts `capabilityClamp` knows are slow: on a phone 8 to 12.
   */
  readonly reliefSteps: number;
  /** Independently composited static sun depths; two preserves common overlaps. */
  readonly directionalShadowDepthLayers: DirectionalShadowDepthLayers;
  /**
   * Whether light through glass takes the glass's colour, and at what size.
   *
   * **`'full'`, the default**: every shadow a glass caster reaches gains a layer holding the depth of
   * the nearest pane and a tint layer holding what the panes let through, at the size of the depth
   * map beside it — 8 bytes a texel, so 32 MB for a 2048 sun map and 8 MB for a 1024 lamp layer.
   * **`'half'`** halves the tint layers only (the glass depth must match its array): 20 MB and 5 MB,
   * and a coloured patch softer than an opaque shadow's edge. **`'off'`** is glass before this
   * existed: a pane casts nothing at all.
   *
   * Nothing is allocated until a glass caster first reaches a shadow, so a scene with no glass pays
   * no memory and no pass whatever this says. **Nor any shader, since 4.8.2**: the lit shader is
   * built without the glass lookup and rebuilt with it when the first glass caster reaches a shadow.
   * A lookup that finds no glass still cost the lit pass its registers — measured on the courtyard at
   * night, 0.27 ms at 720p on WebGPU, 0.42 ms on WebGL2 and 1.2 ms at 4K — and from 4.5.0 to 4.8.1
   * every scene paid it, glass or none: about 30% of the lit shader's instructions, which on a phone
   * was the lit pass. `'off'` never rebuilds. What would make `'full'` wrong is a phone budget with a
   * lot of glass; that is what `'half'` is for. See `glassShadow.ts`.
   */
  readonly glassShadows: GlassShadows;
  /**
   * What a lit draw does when the pipeline it needs has not compiled: one first needed inside a
   * frame, by a material's own state — two-sided, cut out, a surface model — or a draw state a
   * mesh's creation did not warm.
   *
   * **`'wait'`, the default**: the pipeline is built where the draw asks for it, and on WebGPU the
   * browser compiles it on its GPU process's main thread, holding the frame — 130 to 400 ms a
   * pipeline was reported on a phone, for a material first drawn mid-scene. **`'skip'`** starts the
   * compile off that thread and leaves the draw out until it lands, a few frames to a few dozen,
   * and the draw then appears; nothing waits. On WebGPU a device is given four at a time, since thirty-two started
   * together held a page still for over three seconds (`compileQueue.ts`). Static draws always wait, since a recorded list keeps
   * what it recorded, and a compile that fails is built where it is next asked for, so the device
   * says why rather than the draw vanishing for good.
   *
   * **The way to have neither** is to draw what a scene will use once, behind a loading screen, and
   * await `ready()`, which waits for every compile started — whichever this says. What would make
   * `'skip'` wrong is a frame that must hold everything it was given, such as a capture of the first
   * frame of a scene not awaited.
   *
   * **Measured on a desktop GPU** (`demo/dev/pipelineCompile.html`, eight new variants at once): on
   * WebGPU the frame that met them took 700 to 3,700 ms waiting and 17 ms skipping, the draws
   * landing 21 to 26 frames later. WebGL2 compiles its lit programs when it is made, all but a
   * surface model's, which it compiles at the first draw that wants one: there `'skip'` asks the
   * driver through `KHR_parallel_shader_compile` and waits where a context does not offer it — which
   * ANGLE on Vulkan does not. Where it is offered, ANGLE on OpenGL, the longest frame went from 820 to
   * 1,120 ms to 630 to 700 ms: the driver still finishes its own compile at the program's first
   * draw, which nothing above it can move.
   */
  readonly pipelineCompile: PipelineCompile;
  /**
   * Whether each surface gets a lit shader cut down to what it uses, compiled once a game is under way: a
   * leaf's has its cutout and no glass, a plain wall's neither. **On by default**: it draws the same picture
   * for less of the GPU, which is what a phone has least of. A cutout under lamps that cast is a quarter
   * fewer instructions than the whole shader in a scene with a few features on.
   *
   * **What it costs is a compile for each, a little after something new is first drawn.** It is asked for
   * off the main thread, and a WebGL2 driver may still finish it at its first draw: ANGLE on OpenGL held
   * the page 250 to 400 ms for each, four of them for a car with a lamp beside it. So `false` is for a
   * view where things come and go all the time and nothing may hold the page, such as an editor's. What
   * would make that wrong is a phone, where the whole shader is drawn for good.
   *
   * **A part of the lit shader that comes on late throws every lean program away**, and they compile again one by one: on
   * WebGL2 without `KHR_parallel_shader_compile`, ANGLE on Vulkan among them, each is a frame held. A consumer measured lean
   * shaders starting slower there, with an overlay and a material's detail coming on after the first frame; the engine's
   * own measure (`demo/dev/pipelineCompile.html`, lean on and off, the shader cache off) found the two the same. Name what
   * the materials will ask for in `litFeatures`, and nothing is thrown away.
   */
  readonly leanShaders: boolean;
  /**
   * Whether every mesh has its lit pipelines compiled when it is made, each way it can be drawn: opaque, blended, with its rig and
   * without. **On by default**, so that none compiles inside the frame that first draws it.
   *
   * **What it costs is the ways nobody draws it**, and a phone compiles them one after another while it can draw nothing: measured on a
   * game of ten kinds of surface on a Galaxy S23 Ultra, 26 compiled and 8 drawn with, for five seconds. `false` compiles each when it
   * is first drawn, for a game that draws its scene once behind a loading screen. What would make that wrong is a thing first seen in
   * the middle of play: prepare it (`prepareMesh`), or let its first draws be left out (`pipelineCompile`).
   *
   * WebGPU only: WebGL2 compiles its lit programs when it is made.
   */
  readonly prepareMeshes: boolean;
  /**
   * Whether the sun's moving shadows are drawn through a matrix of their own in this scene, beside the still world's
   * (`movingSunMatrix`). The lit shader carries that only once a frame needs it, and is compiled again then: said here, it is
   * compiled once. **Off by default**, for a scene with one matrix does without it and pays nothing.
   */
  readonly movingSun: boolean;
  /**
   * The parts of the lit shader the scene's materials will ask for, said beforehand so it is compiled with them once. Each
   * comes on by itself the first time a material asks for it, and the lit pipelines are compiled again then: thirty of
   * them twice, nineteen seconds on a first visit with no shader cache, for a consumer whose overlay came on at the first
   * blow of a fight. **Empty by default**, for a part a scene never uses costs every pixel of every surface once compiled in.
   *
   * Each is named for the field that asks for it: `detail`, `layers`, `layerLooks` (a layer with looks, array layers or
   * repeats of its own), `relief`, `mirror`, `projection`, `physicalSpecular`, `iridescentOverlay` and `emissiveScroll` on
   * `SurfaceMaterial`, and `overlay` for `setSurfaceOverlay`. Named later with `setQuality`, one comes on at the next frame;
   * left out later, it stays, as it would have after its first use. On WebGL2 one the device has no room for is left to
   * come on where it is used, as there.
   */
  readonly litFeatures: readonly LitFeature[];
  /**
   * How light that scatters beneath skin is drawn, for a material whose model is `skinModel`.
   *
   * **`'pre-integrated'`, the default**: the lit stage's fit alone — a terminator softened and
   * reddened by the surface's curvature, light through thin parts, a penumbra each channel crosses
   * as far as it travels — at no cost beyond the skin pipeline itself. **`'screen-space'`** adds
   * Burley's blur in the picture as well: a skin draw writes the light its diffuse is made of to a
   * target of its own and its colour to another (it is drawn three times to do so), and the light is
   * spread across the pixels its scatter distance covers, multiplied by the colour and added back
   * before anything blended is drawn, so light crosses a shadow's edge and a nostril's rim in the
   * picture rather than in a fit. See `skinBlur.ts`.
   *
   * Three half-float targets the size of the frame, and two multisampled ones under multisampling, made at
   * the first skin draw and let go where this changes back to pre-integrated. It needs the composite (`screenEffects`), which is
   * where the frame is still linear light to add to; without one, skin is pre-integrated and the
   * renderer says so once. What would make the default wrong is a close-up face that reads as wax
   * at a shadow's edge — that is what the blur is for.
   */
  readonly skinScattering: SkinScattering;
  /**
   * How far a sun shadow may reach along the ground from its caster, in metres, before it
   * dissolves. **Not a distance from the camera**: a shadow's own length, from where it leaves its
   * caster to where it lands, fading from 35% of this to all of it.
   *
   * **1,000 since 4.13.0, so no building's shadow dissolves**: the fade starts at 350 m, past any
   * wall, tower or canyon a shadow map covers at a useful resolution, so what bounds a shadow is
   * its map, whose edge already fades. **What it gives up** is a way to hide a long shadow's
   * stair-stepping at a low sun, which is what a short reach was for. It was 6 until 4.13.0: a
   * tuning for short casters, which left a building's walls and arcades casting nothing on its
   * floor under a high sun — the shadows vanished silently and read as random lighting. **What
   * would make it wrong** is a scene whose shadows are too coarse to show at their full length;
   * there a reach of the length that looks right is the setting, and the map around the viewer
   * (`computeLightMatrix`) the better fix.
   */
  readonly directionalShadowMaxDistance: number;
  /**
   * How low the sun may stand before its shadows fade, as the ground a metre of height may shadow:
   * the sun's horizontal reach per vertical metre, so 1 is 45° of elevation and 60 about 1°. Every
   * sun shadow fades from 65% of this to all of it.
   *
   * **60 since 4.13.0: shadows hold until the sun is about a degree above the horizon**, the
   * stretch of a day when they are longest and most worth seeing. **What it gives up**: a sun on
   * the horizon throws shadows kilometres long that a map can hold only as stripes, and the
   * last degree is where they fade rather than show. It was 3 until 4.13.0, which dropped every
   * sun shadow below about 18° — an evening without shadows. **What would make it wrong** is a
   * scene whose low sun streaks; a smaller number here is the setting, at the cost of the
   * shadows going earlier in the evening.
   */
  readonly directionalShadowMaxSlope: number;
  /**
   * Metres a point light may drift from where its shadow was baked before re-baking.
   *
   * Zero is the old behaviour and it was the wrong default. See
   * `PointShadowMap.matchesSource`: a light that wanders to look alive invalidated
   * its map every frame, and a re-bake is six passes over the static world. Eight
   * sampled lights flickering at once accounted for 174 of the frame's 296 draw
   * calls, and for the game being unplayable exactly where lamps cluster.
   *
   * **It was 0.4 until 4.1.5, chosen to clear a flame's whole wander with room to spare** — so
   * a flame never re-baked at all, and its shadow of the static world stood still while the live
   * map under the same light, which is re-rendered every frame because it holds the movers, swung
   * with the flame. One light, two shadows, visibly disagreeing about where it was. Reported as
   * the runner's shadow following the fire and the brazier's not.
   *
   * **A millimetre instead, which is as near to "whenever it moved" as makes sense**, so a shadow
   * travels with its light rather than freezing between re-bakes. A centimetre was tried first and
   * left a visible vibration: a light wandering on a curve moves less than that in a frame near
   * the turning points of its travel, so the shadow ran smoothly through the fast part and stepped
   * through the slow part. What the tolerance is still for is not re-baking on arithmetic noise.
   *
   * A light that does not move never goes stale at any positive value, so the whole cost falls on
   * the lights that need it, and it is bounded rather than proportional: one such light takes a
   * whole cube in a frame and the rest dribble under the ordinary face budget.
   *
   * **What makes that affordable is not this number.** The 174-of-296 draw calls this paragraph
   * used to cite was measured before `pointShadowFacesPerFrame` capped the whole static bake, and
   * before `planPointShadowBakes` learned to put a chronically stale map behind every cold and
   * settling one. A flame now spends leftover budget and can never hold another light's first
   * image hostage. One such light also finishes its cube inside a single frame rather than
   * dribbling it over three, which is what makes the motion smooth instead of stepped; see
   * `pointShadowBudget.ts`.
   *
   * **What would make it wrong** is a caster set heavy enough that six passes over it does not
   * fit the frame, where a stepped shadow is the better trade and this should go back up.
   * `gpuTiming` is how to tell which, and it is a number rather than an opinion.
   */
  readonly pointShadowRebakeDistance: number;
  /**
   * Cubemap faces of point-shadow bake the renderer may spend in one frame.
   *
   * A face is a full pass over the static casters, so six of them is one light. Baking
   * every stale light in the frame it goes stale is fine in the steady state and ruinous
   * on the frame that stops being true: walking into a courtyard makes eight lights stale at
   * once, and 48 passes measured as two consecutive frames of 89 ms and 99 ms against an
   * 8.3 ms budget. That is the hitch a second after a page load.
   *
   * Two faces is about 6 ms of the same work, and the backlog drains over the next
   * handful of frames while shadows resolve progressively. Raising it trades that
   * smoothness for lamps that light sooner.
   */
  readonly pointShadowFacesPerFrame: number;
  /**
   * Cubemap faces of *live* point-shadow bake the renderer may spend in one frame.
   *
   * The companion to `pointShadowFacesPerFrame` and not a duplicate of it. That one budgets the
   * static maps, which go stale when a lamp drifts; this budgets the live maps, which hold the
   * movers and are stale every frame by definition — a character is somewhere new each frame, and
   * no `matchesSource` tolerance will ever say otherwise.
   *
   * **It defaults to a whole cubemap because that is what the renderer did before this existed,
   * and that default is wrong for a phone.** The live loop had no budget at all: it asked for
   * all six faces per live map per frame, outside the static budget. Measured as
   * `pointShadow.face` six times a frame in the consumer and in three of the engine's own
   * demos, in frames that were otherwise nine to fourteen passes. There are two live maps and
   * the second wakes during an ownership handoff, so running past a row of lamps costs twelve
   * full passes over the dynamic casters every frame.
   *
   * Lowering it spreads a mover's shadow across two or three frames instead of finishing it in
   * one. The shadow then trails a fast character slightly, which is a real cost and a smaller one
   * than the frame it was taking. Six keeps the old behaviour exactly.
   */
  readonly liveShadowFacesPerFrame: number;
  /**
   * How many lamps at once shade what moves: 1, or 2.
   *
   * The one that lights the mover most always does. A second is worth it between two lamps of a street or in a room with one in each corner, where whoever
   * walks has a shadow on either side. It costs six more faces a frame of what moves, and no memory: the map it takes is there for the hand-over from one
   * lamp to the next, which with two is a fade out and a fade in instead of both at once. A lamp that gives under a tenth of the first one's light gets none.
   */
  readonly movingLampShadows: number;
  readonly water: boolean;
  /** Cells per side; the vertex count is this value plus one, squared. */
  readonly waterResolution: number;
  /** Full planar scene reflection sampled by water; false keeps the sky fallback. */
  readonly waterReflections: boolean;
  /** Reflection-target dimensions relative to the drawing buffer. */
  readonly waterReflectionScale: number;
  /** Water-material samples used to broaden the otherwise sharp planar image. */
  readonly waterReflectionFilterTaps: WaterReflectionFilterTaps;
  /**
   * How the edge of a body of water that has one (`WaterBody.edge`) is drawn where it meets things.
   *
   * `'full'` reads the face of what stands in the water from the pixels round each one, and looks to both sides of a thing
   * as well as at it. `'cheap'` does with the pixel itself, so a post has foam before it and none beside it. `'off'` draws
   * the water as if its body had no edge. Either of the first two takes one copy of the frame's depth, in frames that show
   * such water and in no others; both need `screenEffects`, as everything that reads the depth does.
   */
  readonly waterEdges: WaterEdges;
  /**
   * Allocate the planar reflection target even where there is no water to sample it.
   *
   * **The reflection was a water feature by accident of its wiring rather than by design.** The
   * target existed only when `water` and `waterReflections` were both on, so a scene whose ground
   * is a mesh slab with wet film over it, which is what a street at night is, could not mirror
   * anything into it however it asked. A consumer attempted exactly that on the strength of
   * `beginPlanarReflection`'s name and had to do without.
   *
   * Off by default, because the target is a second colour buffer sized from the drawing one and
   * a scene that does not sample it should not pay for it. `water && waterReflections` still
   * turns it on by itself, so nothing that had a reflection loses one.
   */
  readonly planarReflections: boolean;
  /**
   * Whether the mirrors a game made with `createMirror` are drawn and shown. Off, `drawMirror` draws nothing and returns
   * false, and every surface that shows a mirror shows its environment's reflection instead, with the same shader: the
   * second drawing of the world a mirror is (measured at 13 ms a frame on a laptop) goes, and nothing has to be compiled.
   * Read each frame, so it changes live; on by default.
   */
  readonly surfaceMirrors: boolean;
  /**
   * Keep the scene's real brightness through the composite, and grade at the end instead of in
   * the mesh pass.
   *
   * **Off by default and it has to be, because it is not neutral.** With it on, the scene target
   * holds half floats, so a value above 1 survives to the composite instead of being clamped on
   * the way in, and every effect there works on what the scene actually emitted. Measured on the
   * gilded chamber, held: pixels the scene had already driven near white changed **19.4% of the
   * time with a mean delta of 3.21**, while every other band moved by 0.02 to 0.04, which is
   * rounding between eight bits and a half float. That is the change being correct rather than
   * the change being small, and it is still a change to a shipped picture.
   *
   * **What it is for.** Nothing downstream can tell a star at five times white from a sheet of
   * white paper once the buffer has clamped both to 1, so a brightness threshold cannot exist.
   * This is the prerequisite for one. It also moves the tone curve to the resolve, which fixes an
   * inconsistency that predates it: the mesh pass was the only pass that graded, so the sky, the
   * particles, the wet film and the water were composited ungraded beside a world that was.
   *
   * Needs `screenEffects`, since without a composite there is nothing at the end to grade in, and
   * `EXT_color_buffer_float`, which is asked for rather than assumed: without it the target stays
   * eight-bit and this buys only the consistent grading.
   */
  readonly hdrScene: boolean;
  /**
   * Ask for a high dynamic range display: a canvas whose highlights run past paper white to as
   * far as the display allows, where it reports one. Off by default.
   *
   * **Asked for, not assumed.** It needs WebGPU, a display reporting a high dynamic range, and a
   * composite that holds the light to give it (`screenEffects` and `hdrScene`); where any of those
   * is missing the frame goes out as it always did and the renderer says which in
   * `displayRangeReason`. `displayRange` is the answer a game reads to choose a look graded for the
   * output it got. `setDisplayLuminance` sets how far above paper white the highlights may reach.
   * WebGL2 has no extended-range canvas to draw into, so there it is always the standard range.
   */
  readonly highDynamicRange: boolean;
  /** Camera-depth water tint and scattering across every visible pass. */
  readonly underwaterAtmosphere: boolean;
  /** Procedural noise octaves evaluated by plume shaders. */
  readonly plumeNoiseOctaves: number;
  /**
   * Whether a GPU family known to struggle may have its pixel terms clamped at construction.
   *
   * True by default, because the overwhelming majority of players never open a settings
   * screen and a phone opening at a desktop profile is how `NFD6QQ` happened.
   *
   * **A caller passes false to mean "this person chose these numbers themselves."** A player
   * who has deliberately asked for the good profile on a part that cannot hold it is entitled
   * to have it, and to the frame rate that comes with it. Guessing over the top of an explicit
   * choice is worse than a slow game, because it is a setting that silently does not apply.
   */
  readonly capabilityClamp: boolean;
  /**
   * Throw away a multisampled attachment once it has been resolved, instead of writing it back.
   *
   * True is correct and is what the engine wants: the resolve happens either way, and no shader
   * can read the four-sample texture because it carries no `TEXTURE_BINDING` usage. It is worth
   * 115 MB a frame at a phone-sized frame with four samples.
   *
   * **It is a switch because it cannot be verified anywhere but on a tile-based GPU.** On an
   * immediate-mode desktop part `discard` costs nothing and changes nothing — the samples have
   * nowhere else to be — so a screenshot gate cannot tell a correct discard from a wrong one. A
   * tiler really drops them. If a device flashes black or shows a stale frame, turn this off
   * first: it is the one change in this area whose blast radius is a whole frame.
   */
  /**
   * Measure GPU time with timestamp queries. **Off by default, and that is the lesson.**
   *
   * A frame timer is a diagnostic, and a diagnostic must never be able to break the thing it
   * observes. This one could: enabling it attaches a `timestampWrites` block to **every render
   * pass in the frame**, so an implementation that disagrees about any part of it invalidates
   * the whole command buffer, and an invalid command buffer draws nothing at all. That is a
   * black canvas caused by a profiler.
   *
   * It shipped on by default and had only ever run against one implementation. Turning it on
   * costs two queries a pass and is worth it while measuring; paying that risk on every
   * consumer's frame for a number nobody is reading is not.
   *
   * Requires the adapter's `timestamp-query` feature, or WebGL2's `EXT_disjoint_timer_query_webgl2`.
   * Without it this reports `available: false`, says so once in the console and measures nothing,
   * which is the honest answer rather than a silent zero.
   *
   * **With it the renderer times its own frames**, and `gpuTimer.poll()` is all a caller needs. One
   * that brackets its frames with `beginFrame` and `endFrame` is left to it: see `FrameTimer`.
   */
  readonly gpuTiming: boolean;
  readonly discardResolvedAttachments: boolean;
  /**
   * Open the frame's render pass on the first draw that wants it, rather than in `beginFrame`.
   *
   * True avoids closing and reloading the frame's attachment around every planar reflection,
   * measured at 155 MB a frame on a scene with one mirror. False restores the eager open.
   *
   * A switch for the same reason as the one above: it moves *when* a pass is opened relative to
   * everything else a consumer does in a frame, and the failure it could cause is a frame that
   * does not present rather than a pixel that is wrong.
   */
  readonly deferFramePass: boolean;
  /**
   * Route the verbs that have been migrated through the frame graph rather than issuing them
   * directly.
   *
   * **On by default as of 2026-08-25.** The graph records a draw instead of executing it and
   * schedules what accumulated at each boundary. `graphVerbFlushes` is zero — no verb flushes to
   * issue its own calls any more — and the seven published scenes are **pixel-identical with it on
   * and with it off**, 0 of 921,600 each at delta 16, measured on an AMD RX 9070 XT with no device
   * errors on either setting.
   *
   * What kept it off was two defects that only recording could expose, both fixed the same day:
   * a draw took the pipeline of whichever pass happened to be open rather than the one it would
   * land in, and a probe bake never replayed its records, so it baked an empty cube and leaked six
   * draws into the next pass to open. `IMPROVEMENTS.md` carries both.
   *
   * It remains a switch on the same reasoning as the two above: it changes *when* work reaches the
   * GPU relative to everything else a consumer does, so a regression wants to be bisectable to this
   * rather than to a release. `?graph=0` turns it off in one reload.
   */
  readonly frameGraph: boolean;
  /**
   * Schedule each flush through the identifier graph rather than through masks. WebGPU only.
   *
   * **Off, and nothing a consumer can see changes with it on.** The graph `frameGraph` records is
   * the same either way; this chooses which scheduler groups it into passes and derives what each
   * attachment loads and stores. The mask scheduler is exactly right for a frame whose composition
   * is fixed, and the identifier graph is what can also express a frame whose composition is not —
   * the second pipeline's — so this is the switch that says the second is a generalisation of the
   * first: the eighteen scenes the harness walks are pixel-identical with it on, measured
   * 2026-09-17 — `showroom` in six captures a side, because it varies between runs of one build
   * whatever this says. `frame/flushGraph.ts` says where the two can part, and why no flush the
   * renderer makes reaches it.
   *
   * Ignored where `frameGraph` is off, which records nothing to schedule, and on WebGL2, which has no
   * verb-level graph. `?idgraph=1` turns it on in one reload.
   */
  readonly identifierGraph: boolean;
  /**
   * Light the world from a froxel table rather than from a fixed set of uniform-array slots.
   *
   * **Off, and off is what every published scene is gated at.** With it off the clustered lines
   * are not in the compiled shader at all — `resolveConditionals` cuts them — so a consumer that
   * does not ask for this compiles and runs exactly the shader it did before, which is what makes
   * the zero-pixel gate on the published scenes mean something.
   *
   * On, the point-light budget stops being `MAX_POINT_LIGHTS` and becomes `MAX_CLUSTERED_LIGHTS`,
   * and a fragment shades against the lights in its own froxel rather than against every light the
   * CPU chose for the whole scene.
   *
   * **What it gives up.** One texture unit on WebGL2, permanently, for the table. A per-frame
   * binning cost that is on the main thread on WebGL2 and on the GPU on WebGPU — measured in
   * `clusteredLights.ts`, 0.09 ms a frame at sixteen lights and 0.54 ms at 256. And the froxel
   * bounds are the AABB of a truncated pyramid, so a light is occasionally shaded against a
   * fragment it only nearly reaches.
   *
   * **What would make it wrong.** A scene whose lights are few and enormous: binning cost scales
   * with a light's screen area rather than with the light count, so sixteen lights each covering
   * the frame is the shape that pays most and gains least. The fixed path is still there and is
   * still the right answer for it.
   */
  readonly clusteredLights: boolean;
  /**
   * Skip a mesh draw whose bounds are outside the frame.
   *
   * **Off, and it is a behaviour change rather than a switch between two right answers.** A
   * correct cull is invisible: the pixels are identical and the work is not done. A cull with
   * wrong bounds is a missing object, and bounds come from vertex positions the renderer was
   * handed — so a mesh whose geometry is displaced in its vertex shader, as foliage under wind
   * is, occupies more space than its positions describe.
   *
   * A consumer that knows its own world is better placed to cull than this is: `visible` lets it
   * skip the model matrix, the animation update and the material switch as well, none of which
   * the renderer can avoid once it has been called. This flag exists to prove the test is right
   * and to serve a consumer for whom that restructuring is not worth it.
   */
  readonly cullDraws: boolean;
  /**
   * Resolve the scene through an off-screen target so screen-space effects can run.
   *
   * Off is not "no blur" — it is *no post-process stage at all*: the scene draws straight
   * to the canvas as it always did, and the extra colour target and full-viewport pass are
   * never allocated. That is the honest low-end setting, because the cost is one write and
   * one read of every pixel and it does not shrink with a smaller effect.
   */
  readonly screenEffects: boolean;
  /**
   * Let the page show through the canvas wherever nothing is drawn, and through whatever lets it.
   * Off by default, where the canvas is opaque and the browser composites it for nothing.
   *
   * For a model standing on a web page, or a picture laid over another one: edges are as smooth as
   * `sceneSamples` makes them, glass and smoke tint the page behind, and light added over nothing,
   * a spark or a bloom, is added to the page. The colour `beginFrame` is given is not drawn, since the
   * page is the background, and no sky should be either. The canvas is premultiplied, so a copy of
   * it into another canvas or a texture keeps all of this.
   *
   * Needs `screenEffects`, whose composite is what turns the frame's light into a colour and a
   * coverage; without it the canvas stays opaque, said once. What it gives up: ambient occlusion
   * darkens a blended surface by the corner behind it, motion blur and a lens's defocus do not soften
   * the outline against the page, and a reconstruction is not run.
   */
  readonly transparentCanvas: boolean;
  /**
   * Multisample the off-screen scene target: 1 is off, 4 is the usual asked-for figure.
   *
   * **This is the missing half of a decision that was only half made.** The renderer asks
   * the canvas for `antialias: !screenEffects`, and that reasoning is sound and measured:
   * with the scene drawn into an off-screen target, the only thing reaching the default
   * framebuffer is one fullscreen triangle, which has no interior edges to multisample.
   * Forcing it off moved `gl.SAMPLES` from 4 to 0 with identical screenshots and saved a
   * multisampled backbuffer and a resolve every frame. What never happened is anything
   * replacing it, so the default configuration — every screen effect on — has had no
   * anti-aliasing at all, and it shows on an imported model as hard-stepped edges along
   * anything seen at a shallow angle.
   *
   * True multisampling rather than a post filter, because it works on geometry edges and
   * does not touch texture detail: FXAA is cheaper and softens a 4K base colour map, which
   * is a real loss on exactly the assets this matters for. It costs memory bandwidth
   * proportional to the sample count and nothing else.
   *
   * **Defaults to 1, so nothing changes for anyone who does not ask.** Clamped to what the
   * driver reports through `MAX_SAMPLES`, since asking for more than a part supports is a
   * framebuffer that never completes.
   */
  readonly sceneSamples: number;
  /**
   * With several samples a pixel, whether each is weighed by how bright the eye finds it. WebGPU, with `screenEffects`.
   *
   * An edge between something dark and something much brighter is drawn too bright otherwise, and hair over lit skin in rows of bright pixels: `evenEdges.ts`
   * says why. It costs one pass over the frame that reads every sample, and the samples being kept until then, which is what a phone's memory is short of.
   * Off by default for that. WebGL2 cannot read a sample and keeps its plain average, whatever is said here.
   */
  readonly evenEdges: boolean;
  /**
   * Motion blur, 0 to 1. Off by default.
   *
   * By the camera's motion everywhere, and **by each drawn object's own motion where a
   * reconstruction draws one** (DriftTR, WebGPU): a mover's pixels smear along its path while a
   * still stage stays sharp. Elsewhere a velocity buffer would be every mesh writing its motion into
   * a second target — a structural change to a forward renderer — so those frames blur by the
   * camera alone, which needs only the previous view-projection, and say so once when a draw names
   * where it was. `setCameraMotionBlur` is the per-frame dial and the longest smear.
   *
   * Runs inside the composite pass, so it costs a depth sample and eight taps on the pixels
   * that are moving and nothing on a still frame. Needs `screenEffects`, since without the
   * off-screen target there is no finished image or depth to sample.
   */
  readonly cameraMotionBlur: number;
  /**
   * Temporal antialiasing: an edge stops crawling as the camera moves. Off by default.
   *
   * **Antialiasing across frames instead of inside one.** The projection is jittered a fraction of
   * a pixel each frame and the result is blended into where the last frame was, so an edge that
   * fell one side of a pixel centre falls the other side next frame. What MSAA buys per frame this
   * buys over eight of them, for one texture and one fullscreen pass instead of a multiplied fill
   * rate — which is the trade a browser target wants, where MSAA on a float target is not free.
   *
   * **Off by default, and that is not timidity.** Jittering the projection moves every pixel of
   * every frame by construction, so turning it on by default would change every capture in the
   * repository and every consumer's reference images with them.
   *
   * The motion is the camera's: reprojection is exact for a static world under a moving camera and
   * wrong for a moving object under a still one, which the neighbourhood clip rejects rather than
   * corrects. A velocity buffer is what fixes that, and the README carries it as its own gap.
   *
   * Needs `screenEffects`, since without the off-screen target there is no finished image to
   * resolve or depth to reproject through.
   */
  readonly temporalAa: boolean;
  /**
   * Order-independent transparency: two panes of glass stop depending on submission order. Off by
   * default.
   *
   * **Sorted alpha blending is order-dependent by construction** — `over` does not commute — so a
   * translucent set is drawn back to front and anything the sort cannot separate wins arbitrarily
   * or flickers: two panes that intersect, a pane containing another, a pane and the smoke inside
   * it. Sorting harder cannot fix an intersection at all.
   *
   * Weighted blending replaces the ordering with a sum and a product, both of which commute. It is
   * **exact for a single layer** and an approximation of the ordering for several, where near
   * layers count for more than far ones — which is what a pane of glass needs and what a
   * stained-glass window of eight overlapping leaves does not.
   *
   * The cost is two extra targets and a **second submission of the translucent geometry**: the
   * accumulation and the revealage are separate blend states, and this renderer draws immediately
   * rather than into a G-buffer. That was chosen over writing both from one pass, which would need
   * a second fragment output and therefore another `flatFrag` permutation — measured at about
   * 247 KB gzipped, paid by every consumer whether or not they enable this.
   *
   * Needs `screenEffects`, since the resolve composites over the finished scene.
   */
  readonly orderIndependent: boolean;
  /**
   * Every opaque lit surface reflects the frame by its own material: a ray marched against the
   * frame's depth swaps the probes' share of each pixel for what it finds, at the pixel's own
   * roughness and reflectance, and a surface past `maxRoughness` keeps the probes alone. Off by
   * default; `true` for the defaults, or the numbers. See `frameReflections.ts`.
   *
   * Needs `screenEffects` and `hdrScene`, since the swap is made in scene light, and a frame of one
   * sample; it says once where it cannot be drawn. What it costs on WebGPU is every opaque lit draw
   * a second time without its lamps, into two half-float targets, and a march per reflective pixel;
   * on WebGL2 the same two targets, written beside the colour by the opaque lit draws themselves.
   */
  readonly screenSpaceReflections: boolean | FrameReflections;
  /**
   * Depth of field: how wide the blur may reach, as a fraction of the frame's height. Off by
   * default.
   *
   * **A ceiling rather than the effect**, the same split `cameraMotionBlur` takes: this says how
   * far a defocused point may spread and therefore what the pass may cost, and
   * `setDepthOfField` says where this frame's lens is focused and how much of the ceiling it
   * takes. A camera focuses on a subject; a quality profile decides how expensive that is
   * allowed to be, and a device that cannot afford eight extra taps caps it in one place.
   *
   * Runs inside the composite pass, so it costs a depth sample and eight taps on the pixels that
   * are out of focus and one comparison on a frame that has not asked for it. Needs
   * `screenEffects`, since without the off-screen target there is no finished image or depth to
   * sample.
   *
   * **0.02 is a strong, visible defocus** — two per cent of the frame's height is about twenty
   * pixels at 1080 — and 1 is the top of the range rather than a value anybody wants.
   */
  readonly depthOfField: number;
  /**
   * Occlusion culling: how many texels wide the occlusion buffer is. **0 is off and is the
   * default.**
   *
   * A width rather than a boolean, because the only dial this has is its resolution and a second
   * option for it would be a second thing to keep in step. 256 is a reasonable frame's worth: at
   * 16:9 that is a buffer of 256 by 144, which rasterises a handful of occluder boxes in well under
   * a millisecond and answers a rectangle test in a few reads.
   *
   * **It culls nothing until a consumer declares an occluder**, which is what `addOccluder` is for.
   * Nothing is inferred from the scene: an occluder is the box you may safely be hidden by, and
   * only the consumer knows which of its objects that is true of. See `OcclusionBuffer`.
   *
   * Costs nothing on the GPU at all — the whole thing is arithmetic on the CPU, which is what lets
   * it be identical on both backends and asserted without one.
   */
  readonly occlusionCulling: number;
  /**
   * Reconstruction: how many output pixels the renderer draws for each render pixel, each axis.
   * **0 is off and is the default.**
   *
   * On, the scene and everything that reads it before the resolve are drawn at
   * `ceil(output / ratio)` and a compute dispatch reconstructs the output-size picture from this
   * frame and the accumulated history — DriftTR, `render/recon/`. What it saves is `1 - 1/r²` of
   * the scene's fragment work, which at 1.5 is 56%; what it costs is one motion target and one
   * previous depth at render size, two output-size histories and one dispatch.
   *
   * **Off is byte-for-byte what the renderer does today**, which is what the published scenes are
   * gated at. WebGPU only: WebGL2 has no compute stage, and it keeps the temporal resolve at native
   * size, which is what it does now.
   *
   * **Zero is off rather than one, because one is a thing somebody might mean** — the resolve at
   * the output size with no upscaling, which is a temporal antialiaser with a better neighbourhood
   * rule than `temporalAa`'s. A sentinel that collided with it would make that unaskable.
   *
   * The range is 1.3 to 2 and a positive value outside it is clamped to the end it is nearest.
   * Below 1.3 the render saves less than a third of the fragment work and the resolve's own cost
   * eats it; above 2 the render is a quarter of the output and no reconstruction holds an edge
   * through that. A negative number is off, not a clamp to the bottom: it cannot mean "a little".
   *
   * **What it needs from you.** A `createMover()` per moving object, passed with that object's
   * draws where `drawMesh` takes last frame's matrix — the renderer keeps last frame's model and,
   * for a skinned draw, last frame's pose. Instanced batches and meshes rewritten with
   * `updateMesh` need nothing: the batch and the mesh are their own identity. And `cameraCut()` at
   * every cut, because nothing detects one: without it a cut blends the previous shot into the
   * next. Blended draws — translucent meshes, particles, plumes, film, bolts, lines, world text —
   * are drawn after the upscale at the output size and need nothing either; light volumes stay in
   * the reconstructed picture, being a march that keeps its history.
   *
   * **What it cannot give back** is the resolution it draws at: an edge that never moves is softer
   * than a native frame's at any ratio, because two thirds of the pixels at 1.5 are a guess made
   * sharp. Measured on `demo/dev/ghost.html` against a native frame at four samples, still edges
   * err by about 8 levels where a native frame at one sample errs by 3.
   *
   * `?recon=` is how it gets A/B'd in one reload.
   */
  readonly reconstruction: number;
  /**
   * Light a scene from what bounces, rather than from what was baked: **DriftRay**, this engine's
   * ray tracing, rays marched through the declared distance fields in GPU compute rather than on
   * the dedicated ray-tracing units WebGPU does not expose. **Off by default.**
   *
   * On, the probe grid the shading already samples is filled by tracing `render/gi/`'s three-level
   * chain — the world distance field, and behind it the probes themselves, which is what makes the
   * solution converge on several bounces over a few refreshes. Off, the probes hold one bounce of
   * the rasterised scene, which is what this engine has always baked.
   *
   * **A switch rather than a strength.** Half an indirect bounce is not a thing to ask for: a probe
   * either holds what the chain traced or it holds what the cube held, and mixing them is two
   * solutions averaged rather than one at a lower quality. What is adjustable is how many probes
   * refresh a frame, and that belongs to the grid.
   *
   * **WebGPU only**, and refused in words elsewhere — `INDIRECT_LIGHT_WEBGL2_REFUSAL`. A probe is a
   * few hundred rays and that is a compute dispatch; WebGL2 has no stage for one, and the
   * alternative — the two backends lighting one scene differently — is the disagreement the
   * published pixel gate exists to prevent.
   *
   * `?indirect=1` turns it on in one reload.
   */
  readonly indirectLight: boolean;
  /**
   * Ambient occlusion, 0 to 1. Off by default.
   *
   * Contact shading where geometry meets: a wheel arch against a tyre, a plinth against a
   * floor, the inside of a panel gap. It is most of what makes an imported model sit in a
   * room rather than float in it, and its absence does not read as a missing feature — it
   * reads as the model being pasted over the picture.
   *
   * Depth compared against its neighbours, in the pass that already holds the depth, so it
   * costs no extra target and no second submission of the scene. Needs `screenEffects`,
   * since without the off-screen target there is no depth to sample; on a driver that
   * refuses to resolve multisampled depth it turns itself off rather than sampling a
   * texture holding whatever was there before.
   *
   * **1 is not the intended look.** It is the top of the range, and a value that dark is
   * useful mostly for seeing where the effect is landing while tuning it.
   */
  readonly ambientOcclusion: number;
  /**
   * Whether ambient occlusion is worked out at half the size each way, a quarter of the pixels, and brought up to the
   * picture's by what lies on each pixel's own surface. Off by default.
   *
   * On a large screen it is most of what the effect costs: about two thirds less at 4K. **What it gives up is the finest
   * of it**: the shade in a crease narrower than two pixels comes and goes, and what is left of the estimate's grain is twice
   * as large. It suits a picture of many pixels, where two of them are still small, and least a small one.
   */
  readonly ambientOcclusionHalfResolution: boolean;
  /**
   * Compile the night-side emissive term into the surface shader. Off by default.
   *
   * The amount is `Environment.nightEmissive` and is per frame; this decides whether the term
   * exists at all, and it belongs to the profile because it changes the shader that gets compiled
   * rather than a value uploaded to one: changed while the game runs, the lit pipelines are compiled
   * again while the old ones draw.
   *
   * **It is two options rather than one because the term is not free when it is switched off**,
   * and that was measured rather than assumed. It names `emissiveTint` and `vEmissive`, which
   * the ordinary emissive line also names, so its mere presence lets the compiler re-plan the
   * arithmetic they share: held on the gilded chamber with the amount at 0, **109 pixels of
   * 750,080 moved** against the build before the term existed, where a shadow tap sat exactly on
   * its boundary and flipped. Cut out of the source, the same scene is identical.
   *
   * So a consumer that wants city lights on a rotating planet asks for it and accepts that its
   * pictures move by that much, and every consumer that does not is charged nothing and sees
   * nothing. See `shaders/flat.ts` for the elimination that established which half cost what.
   */
  readonly nightEmissive: boolean;
  /**
   * Bloom, 0 to 1. Off by default.
   *
   * How far a bright thing spreads past its own pixels. Without it an emissive surface is
   * exactly as bright as the pixels it covers and not one wider, so anything meant to
   * overwhelm the eye — a lamp, a star, a neon strip, a shaft of daylight — has to be built
   * out of geometry that imitates a halo. A consumer asked for this after building one star
   * from a core sphere, a second sphere at 1.22 times the radius and fifty-four additive
   * particles, which is a hundred lines standing in for one pass.
   *
   * **Composed with `outputTransform` rather than replacing it.** The curve decides how a
   * bright pixel rolls off; this decides how far it spreads. The bloom is added in linear
   * scene units and the curve then rolls off the sum.
   *
   * **It wants `hdrScene`, and it says so at construction if it does not have it.** The
   * threshold below is in scene units, and with an eight-bit target the scene has already been
   * clipped to 0..1 by the time the composite sees it: a star and a sheet of white paper are
   * the same colour there, so a threshold can only mean whiteness. Needs `screenEffects` too,
   * since without the off-screen target there is no finished image to threshold.
   *
   * Deliberately absent, because they were asked against by name: lens dirt, anamorphic
   * streaks and ghosting. One threshold, one radius, one strength.
   */
  readonly bloom: number;
  /**
   * How bright a pixel has to be before it blooms, in scene units.
   *
   * 1.0 means "brighter than white" under a light of 1, which is the useful place to start:
   * everything a surface reflects sits below it and only sources of light climb past. Lower it to
   * bloom bright paint as well as lamps. **Under a brighter light it does not mean that**: a white
   * wall in a sun of 5 is 5, and a threshold of 1 gives it, the clouds and every pale stone the halo
   * of a lamp. It is read before the exposure, which cannot put that right. For such a scene pass
   * `setBloom` the threshold `bloomThresholdFor(env)` answers, each frame the light moves.
   *
   * **Subtracted rather than cut**, so there is no second knee knob and no visible edge where
   * a gradient crosses the threshold: a pixel just over it contributes almost nothing and one
   * far over contributes nearly all of itself.
   *
   * Only consulted while `bloom` is non-zero. It is not clamped to any range because a scene
   * is free to define its own units, though it must be positive: a threshold of zero blooms
   * the entire frame including the parts of it that are meant to be dark.
   */
  readonly bloomThreshold: number;
  /**
   * How far the occlusion sampling reaches, in metres.
   *
   * A world-space radius rather than a pixel one, because contact shading is a fact about
   * the geometry: a gap of two centimetres should darken by the same amount from across the
   * room as from a metre away, and a radius in pixels does the opposite. It is projected to
   * a screen radius per pixel from the depth there.
   *
   * The scale to match is the size of the gaps that matter. Half a metre suits a room and a
   * vehicle; a landscape wants more, a model of a watch wants very much less.
   */
  readonly ambientOcclusionRadius: number;
  /**
   * How many steps a global-medium march takes per pixel. **0 is off, and is the default.**
   *
   * A ceiling rather than the effect, in the shape `depthOfField` and `bloom` already use: this
   * says what the pass may cost and `setGlobalMedium` says how thick this frame's air is. At 0 no
   * target is allocated, no program is built and no composite runs, so a consumer who never asks
   * for weather pays nothing — which is the property `scripts/medium-check.mjs` asserts by
   * photographing a frame at density 0 against a frame with the ceiling at 0 and demanding they
   * be identical rather than close.
   *
   * **It is the only thing here that costs linearly.** Each step is a shadow lookup and an
   * exponential; the march is otherwise a fixed setup. 24 is a room, 48 is a landscape where the
   * sun is low enough to make the steps visible as banding at fewer, and above about 48 the
   * picture stops changing. Clamped to 64, which is the shader's own loop bound.
   *
   * What the medium *is* — a body of light inside a hull, or the air itself — is the distinction
   * `globalMedium.ts` opens with: `drawLightVolume` is a shaft somebody placed, and this is
   * everything between the camera and the wall.
   */
  readonly globalMediumSteps: number;
  /**
   * Whether the march runs at half the frame each way. On by default, and it should stay on.
   *
   * Half is a quarter of the march, and what pays for it is that a homogeneous medium is smooth
   * everywhere except at a silhouette — which is the one thing the depth-aware upsample is built
   * to handle. Full resolution is here for a capture that has to rule the upsample out as the
   * cause of something, and for a part with pixels to spare.
   */
  readonly globalMediumHalfResolution: boolean;
  /**
   * Cubemap face size for a baked reflection probe. Zero is off, and is the default.
   *
   * A probe is how a reflective surface shows the *room* rather than a sky-and-ground gradient:
   * a car body carrying the light panels above it and the walls around it. It is baked by the
   * caller through `bakeReflectionProbe`, once, so it costs six submissions of the scene at that
   * moment and one cubemap fetch per reflective pixel afterwards. Nothing per frame.
   *
   * **It needs a seventeenth texture unit**, and WebGL2 guarantees sixteen. On a device at the
   * guarantee the probe is declined with a warning and reflective surfaces keep the
   * approximation, rather than point shadows being dropped to make room. See
   * `ENVIRONMENT_TEXTURE_UNIT`.
   */
  readonly reflectionProbeSize: number;
  /**
   * Whether a surface may reflect its surroundings at all. On by default.
   *
   * **The switch beside the size, in the shape `water`/`waterReflections` and
   * `pointShadows`/`pointShadowFaceSize` already use.** `reflectionProbeSize` says how good the
   * reflection is and this says whether there is one, which is what a settings screen needs: a
   * player turning reflections off should not have to know that a cubemap of zero pixels is the
   * spelling for it, and a consumer scaling a quality preset should be able to drop the whole
   * feature in one field rather than remembering which number means absent.
   *
   * **What it costs to leave on**, since that is the question this answers: one cubemap fetch per
   * pixel of every surface that reflects anything, plus six submissions of the scene and a blur
   * chain each time a caller bakes. Nothing per frame beyond the fetch. What it costs to turn off
   * is the room: a metal has no diffuse term, so what it shows *is* its reflection.
   *
   * **Off is a defined picture rather than an absence**, which is the half worth stating. With no
   * probe the mesh shader keeps the sky-and-ground gradient it had before probes existed —
   * `uAmbient` above, `uAmbientGround` below, mixed by the mirror direction — so a reflective
   * surface still reads as reflective and still varies with the view, it just carries an
   * approximation of the sky instead of an image of the room. Nothing renders black and no caller
   * has to branch: `bakeReflectionProbe` answers false and may be issued unconditionally.
   *
   * What would make this wrong: image-based lighting. With a real irradiance term and a
   * prefiltered environment the gradient stops being the honest fallback, because there would be
   * a cheaper *correct* answer to fall back to.
   */
  readonly environmentReflections: boolean;
  /**
   * Samples per texel in the environment prefilter's GGX convolution.
   *
   * **A quality option because a phone and a workstation should not agree on it**, and it is
   * affordable at all only because a bake happens once per scene rather than once per frame. The
   * named tiers live in `prefilterEnvMap.ts`; this is the number one of them resolved to, so a
   * consumer can also state its own.
   *
   * **What it costs:** the convolution is this many cube fetches per texel per level, against the
   * single fetch the box-filtered chain it replaces cost. **What would make a low count wrong** is
   * a small very bright source in an otherwise dark environment, which is the worst case for
   * variance and is where a rough level shows the samples separately rather than as a lobe.
   *
   * Consulted only when a probe exists, so at the default `reflectionProbeSize` of zero this
   * changes nothing at all.
   */
  readonly environmentPrefilterSamples: number;
  /**
   * Whether the lit pass reads the **GGX-prefiltered** cube rather than the capture's box chain.
   *
   * **Off by default, and that default is a correction rather than a preference.** The prefilter
   * shipped in 3.2.0 wired straight into the lit pass, so it changed the picture of every consumer
   * that had a probe — which this file's own rule forbids: every feature's default reproduces
   * today's picture, and a scene that changes because a feature was added is a regression however
   * good it looks. It was reported as metals reading opaque, twice, before anybody connected it to
   * a feature nobody had asked for.
   *
   * **What the two chains are.** A box level is a smaller picture of the room; a prefiltered level
   * is the room convolved with the lobe for the roughness that level stands for. At the same
   * material roughness the prefiltered one is far blurrier — which is the physically correct
   * answer and is why it exists — so a surface authored against the box chain reads as a wash.
   *
   * **On is the better construction and costs a cube of memory plus the bake.** Turn it on when a
   * scene's materials were authored for it, and note that `envLod` changes meaning with it: the
   * texel-footprint floor is right for a box chain and a roughness combined in quadrature is right
   * for a lobe chain, and the shader picks by this flag rather than by a guess.
   */
  readonly environmentPrefilter: boolean;
}

/** Callers override only the levers selected by a future settings profile. */
export type RenderQualityOptions = Partial<RenderQuality>;

/** A part of the lit shader a material asks for, by the field that asks for it. See `RenderQuality.litFeatures`. */
export type LitFeature =
  | 'detail'
  | 'layers'
  | 'layerLooks'
  | 'relief'
  | 'mirror'
  | 'projection'
  | 'physicalSpecular'
  | 'iridescentOverlay'
  | 'emissiveScroll'
  | 'overlay';

/** Every `LitFeature`, for a check of what a script hands over. */
export const LIT_FEATURES: readonly LitFeature[] = [
  'detail',
  'layers',
  'layerLooks',
  'relief',
  'mirror',
  'projection',
  'physicalSpecular',
  'iridescentOverlay',
  'emissiveScroll',
  'overlay',
];

/** The most places about its direction a lamp's shadow, or a pane's colour, is looked for in: what `shadowFilterTaps` over it adds is the sun's alone. */
export const MAX_SHADOW_FILTER_TAPS = 12;

/**
 * Shadows at all the resolution there is, for whoever wants it over the frame time it takes: `renderer.setQuality(FULL_SHADOWS)`, while the game runs or before.
 *
 * A map of the sun with four times the default's texels and both of its layers, lamps' maps with four times theirs, every texel of an edge weighed, and
 * glass in full colour. **What it costs is memory first**, 64 MB for each layer of the sun's map and up to three of them, then casters drawn into maps
 * that large, and seven more reads for each layer in every pixel the sun can reach. A device whose textures stop at a smaller side refuses it, in words.
 */
export const FULL_SHADOWS = Object.freeze({
  directionalShadowMapSize: 4096,
  directionalShadowDepthLayers: 2,
  pointShadowFaceSize: 1024,
  shadowFilterTaps: 16,
  glassShadows: 'full',
} as const) satisfies RenderQualityOptions;
/** The most material changes a frame may be built to hold. See `materialChangesPerFrame`. */
export const MAX_MATERIAL_CHANGES_PER_FRAME = 8192;
/** The most draws a frame may be built to hold. See `drawsPerFrame`. */
export const MAX_DRAWS_PER_FRAME = 65536;
export const MAX_WATER_REFLECTION_FILTER_TAPS = 9;
export const POINT_SHADOW_FADE_START = 0.35;
export const DIRECTIONAL_SHADOW_FADE_START = 0.65;

/**
 * Current fidelity target. Different shadow projections use different texture
 * dimensions for comparable visible detail: a cubemap spends its allocation
 * six times, while the directional map spends all of it on one focused area.
 */
export const DEFAULT_RENDER_QUALITY: Readonly<RenderQuality> = Object.freeze({
  outputTransform: 'srgb',
  outputExposure: 1,
  pointLightFalloff: 'smooth',
  /**
   * Render at the display's own density, up to 2×.
   *
   * It was 1.75, which is a number that renders *nothing* at native resolution: every
   * retina panel reports 2, so the drawing buffer was 87% of the pixels the screen has and
   * the browser stretched the difference. It was found by comparing a small figure in a
   * box against the world behind it: both were blurred, and for the same reason.
   *
   * 2 is where the ceiling belongs. It is what the overwhelming majority of high-density
   * displays report, so it is the point at which a game stops being upscaled; past it the
   * cost is quadratic for detail almost nobody can resolve, which is why there is a cap at
   * all. A device that cannot hold its rate at 2 has the Low profile, which is a decision
   * about pixels rather than a blur applied to everyone.
   */
  maxDevicePixelRatio: 2,
  /**
   * 12 megapixels, which is a guard rail rather than a haircut.
   *
   * At a density cap of 2 the drawing buffer is the panel's own pixels, so this does
   * nothing at all up to and including 4K (8.3 MP) — the resolutions almost everybody is
   * on keep every pixel they have. It starts holding at 5K and above, and on the
   * high-density laptop panels whose logical size is large enough to ask for more than a
   * 4K frame, which are exactly the cases where the density cap has stopped meaning
   * anything about cost.
   *
   * A ceiling that never binds on common hardware is the point: the failure it exists to
   * prevent is a frame that quietly grew past a vsync slot, and a cap only prevents that
   * if it is above where people actually are. Consumers wanting the pixels set it to 0.
   */
  maxDrawingBufferPixels: 12_000_000,
  materialChangesPerFrame: 1024,
  drawsPerFrame: 4096,
  directionalShadows: true,
  pointShadows: true,
  /* The engine's own budgets, which the renderer lowers per device when it has to. */
  maxLights: MAX_POINT_LIGHTS,
  maxAreaLights: MAX_AREA_LIGHTS,
  directionalShadowMapSize: 2048,
  pointShadowFaceSize: 512,
  shadowFilterTaps: MAX_SHADOW_FILTER_TAPS,
  lightVolumeSamples: 32,
  lightVolumeHalfResolution: false,
  reliefSteps: 24,
  directionalShadowDepthLayers: 2,
  glassShadows: 'full',
  pipelineCompile: 'wait',
  leanShaders: true,
  prepareMeshes: true,
  movingSun: false,
  litFeatures: [],
  skinScattering: 'pre-integrated',
  directionalShadowMaxDistance: 1000,
  directionalShadowMaxSlope: 60,
  pointShadowRebakeDistance: 0.001,
  pointShadowFacesPerFrame: 2,
  /*
   * Twelve, which is `LIVE_POINT_SHADOW_MAPS` cubemaps of six faces: exactly what the live
   * loop took before it had a budget at all, so no existing consumer's shadows arrive at a
   * different moment.
   *
   * **Six would have been the wrong default and looked like the right one.** The budget is
   * shared across every live map rather than granted to each, so at six the first map takes
   * the whole cubemap and the second — the one that exists only during an ownership handoff —
   * gets nothing and never bakes. That is a mover's shadow vanishing exactly while a character
   * crosses between two lamps, which is the moment the handoff exists to smooth over.
   */
  liveShadowFacesPerFrame: 12,
  movingLampShadows: 1,
  water: true,
  screenEffects: true,
  transparentCanvas: false,
  sceneSamples: 1,
  planarReflections: false,
  surfaceMirrors: true,
  hdrScene: false,
  highDynamicRange: false,
  cameraMotionBlur: 0,
  temporalAa: false,
  orderIndependent: false,
  screenSpaceReflections: false,
  depthOfField: 0,
  reconstruction: 0,
  indirectLight: false,
  occlusionCulling: 0,
  ambientOcclusion: 0,
  ambientOcclusionHalfResolution: false,
  nightEmissive: false,
  bloom: 0,
  /* Brighter than white, which is where a source of light sits and a reflecting surface does
     not. Only consulted once the strength above is non-zero, and positive for the same reason
     the occlusion radius is: a zero left sitting here would look legal and bloom the whole
     frame the moment somebody turned the effect on. */
  bloomThreshold: 1,
  /* Off: a probe only exists once a caller bakes one, so nothing changes by default. */
  reflectionProbeSize: 0,
  /* On, because the cost of the feature is the probe and this only says whether one is allowed:
     with the size at its own default of zero, leaving this true changes nothing at all. */
  environmentReflections: true,
  /* The medium tier. Powers of two only; see PREFILTER_SAMPLE_COUNTS for why. */
  environmentPrefilterSamples: PREFILTER_SAMPLE_COUNTS.medium,
  /* Off: the shipped look is the box chain. See the field for why the default is this way round. */
  environmentPrefilter: false,
  /* Half a metre, which is the scale of the gaps in a room and around a vehicle. Only
     consulted when the strength above is non-zero, so it changes nothing by default. */
  ambientOcclusionRadius: 0.5,
  /* Off, so the medium costs nothing until a consumer asks for it. See the field. */
  globalMediumSteps: 0,
  /* Half, which is the resolution the upsample was designed against. */
  globalMediumHalfResolution: true,
  waterResolution: 128,
  waterReflections: true,
  /*
   * Full, and deliberately not the half the GPU-budget design proposed as a free win.
   *
   * It is not free. The reflection is a second full submission of the scene, but with the
   * GPU timer finally armed it measures **0.50 ms of an 18.00 ms frame** — the same 3%
   * category the 72% shadow claim collapsed into. Trading a visibly softer reflection on
   * every machine for 3% none of them needed is not a win. It was worse while this was fixed
   * at construction, when a clip export could not ask for full scale back; `setQuality` lets it
   * now, but a default an export has to undo is still the wrong default for the one frame
   * somebody keeps.
   *
   * The devices that genuinely cannot afford the target get it halved by the capability
   * clamp in `renderer.ts` instead, where the cost is paid by the parts that need it paid.
   */
  waterReflectionScale: 1,
  waterReflectionFilterTaps: MAX_WATER_REFLECTION_FILTER_TAPS,
  waterEdges: 'full',
  underwaterAtmosphere: true,
  plumeNoiseOctaves: 3,
  capabilityClamp: true,
  /*
   * **Both back ON in 1.1.2, because the black screen they were turned off for was not them.**
   *
   * These are the only two changes in this engine whose correctness an immediate-mode desktop
   * GPU physically cannot express: a discarded attachment costs nothing and changes nothing
   * where the samples have nowhere else to be, and taking the swap chain late is
   * indistinguishable from taking it early until a browser disagrees about when a frame is
   * presented. So when all three consumers came back completely black on an iPhone 16 Pro,
   * these two were the obvious suspects and both were defaulted off.
   *
   * They were not the cause and turning them off never lifted the black screen. It was a
   * uniform array striding by four bytes where WGSL requires sixteen, which WebKit enforces
   * and Dawn does not, so every shader that draws geometry failed to compile on iOS and
   * nowhere else. Fixed in 1.1.1; the iOS black-screen investigation is
   * the investigation, and the retreat here is the clearest thing it cost.
   *
   * **What leaving them off costs, measured on the gilded chamber at a phone viewport with
   * `npm run frame-audit`:** 75.6 MB a frame against 49.7, which is 4.43 GB/s against 2.91 at
   * 60 fps, and thirteen passes against twelve. Nearly all of it is the deferral — off it is
   * 51.2 MB on its own, because opening the frame's pass eagerly forces a load and a store of
   * the attachment for every mirror. The discard adds the last 1.5 MB and takes the frame's
   * unreadable writes to zero. That is the entire mobile bandwidth result of 1.1.0, and it was
   * being paid on exactly the devices it was measured for.
   *
   * **Still unverified on a tiler, and that has not changed.** What changed is that there is no
   * longer an observed failure to attribute to them. `?discard=0` and `?defer=0` turn them off
   * one at a time in all three consumers, so a device that misbehaves still names its own cause
   * in two reloads.
   */
  evenEdges: false,
  discardResolvedAttachments: true,
  deferFramePass: true,
  frameGraph: true,
  identifierGraph: false,
  clusteredLights: false,
  cullDraws: false,
  /*
   * The profiler stays off, and for its own reason rather than that one: it attaches a
   * timestamp block to every render pass in the frame, which is a cost nobody who did not ask
   * for a measurement should pay. `?gputiming=1` arms it.
   */
  gpuTiming: false,
});

/** Resolve and validate once at renderer construction, never in a hot path. */
/** The narrowest and widest ratio a reconstruction runs at; outside them a caller means the end. */
export const RECONSTRUCTION_RANGE = { least: 1.3, most: 2 } as const;

/**
 * Off, or a ratio inside the range.
 *
 * Anything that is not a positive number is off, which covers the default, a negative, and a
 * `NaN` arriving from a query string somebody spelled wrong — none of those can mean "a little
 * reconstruction", and a renderer that guessed one would be drawing at a size nobody asked for.
 */
function resolveReconstruction(asked: number | undefined): number {
  const value = asked ?? DEFAULT_RENDER_QUALITY.reconstruction;
  if (!(value > 0)) return 0;
  return Math.min(RECONSTRUCTION_RANGE.most, Math.max(RECONSTRUCTION_RANGE.least, value));
}

export function resolveRenderQuality(options: RenderQualityOptions = {}): Readonly<RenderQuality> {
  const quality: RenderQuality = {
    outputTransform: options.outputTransform ?? DEFAULT_RENDER_QUALITY.outputTransform,
    outputExposure: options.outputExposure ?? DEFAULT_RENDER_QUALITY.outputExposure,
    pointLightFalloff: options.pointLightFalloff ?? DEFAULT_RENDER_QUALITY.pointLightFalloff,
    maxDevicePixelRatio: options.maxDevicePixelRatio ?? DEFAULT_RENDER_QUALITY.maxDevicePixelRatio,
    maxDrawingBufferPixels:
      options.maxDrawingBufferPixels ?? DEFAULT_RENDER_QUALITY.maxDrawingBufferPixels,
    materialChangesPerFrame:
      options.materialChangesPerFrame ?? DEFAULT_RENDER_QUALITY.materialChangesPerFrame,
    drawsPerFrame: options.drawsPerFrame ?? DEFAULT_RENDER_QUALITY.drawsPerFrame,
    directionalShadows: options.directionalShadows ?? DEFAULT_RENDER_QUALITY.directionalShadows,
    pointShadows: options.pointShadows ?? DEFAULT_RENDER_QUALITY.pointShadows,
    /* Whole slots, at least one, never above what the shader is written for: these two are
       interpolated into the source as array sizes, so a fractional or zero one is a shader that
       does not compile and a larger one is arrays the uploads never fill. */
    maxLights: Math.min(
      MAX_POINT_LIGHTS,
      Math.max(1, Math.round(options.maxLights ?? DEFAULT_RENDER_QUALITY.maxLights)),
    ),
    maxAreaLights: Math.min(
      MAX_AREA_LIGHTS,
      Math.max(1, Math.round(options.maxAreaLights ?? DEFAULT_RENDER_QUALITY.maxAreaLights)),
    ),
    directionalShadowMapSize:
      options.directionalShadowMapSize ?? DEFAULT_RENDER_QUALITY.directionalShadowMapSize,
    pointShadowFaceSize: options.pointShadowFaceSize ?? DEFAULT_RENDER_QUALITY.pointShadowFaceSize,
    shadowFilterTaps: options.shadowFilterTaps ?? DEFAULT_RENDER_QUALITY.shadowFilterTaps,
    lightVolumeSamples: options.lightVolumeSamples ?? DEFAULT_RENDER_QUALITY.lightVolumeSamples,
    lightVolumeHalfResolution:
      options.lightVolumeHalfResolution ?? DEFAULT_RENDER_QUALITY.lightVolumeHalfResolution,
    /* Whole, and never past the shader's own loop, whose length of a step is reckoned from it. */
    reliefSteps: Math.min(
      MAX_RELIEF_STEPS,
      Math.max(0, Math.round(options.reliefSteps ?? DEFAULT_RENDER_QUALITY.reliefSteps)),
    ),
    directionalShadowDepthLayers:
      options.directionalShadowDepthLayers ?? DEFAULT_RENDER_QUALITY.directionalShadowDepthLayers,
    glassShadows: options.glassShadows ?? DEFAULT_RENDER_QUALITY.glassShadows,
    pipelineCompile: options.pipelineCompile ?? DEFAULT_RENDER_QUALITY.pipelineCompile,
    leanShaders: options.leanShaders ?? DEFAULT_RENDER_QUALITY.leanShaders,
    prepareMeshes: options.prepareMeshes ?? DEFAULT_RENDER_QUALITY.prepareMeshes,
    movingSun: options.movingSun ?? DEFAULT_RENDER_QUALITY.movingSun,
    litFeatures: [...(options.litFeatures ?? DEFAULT_RENDER_QUALITY.litFeatures)],
    skinScattering: options.skinScattering ?? DEFAULT_RENDER_QUALITY.skinScattering,
    directionalShadowMaxDistance:
      options.directionalShadowMaxDistance ?? DEFAULT_RENDER_QUALITY.directionalShadowMaxDistance,
    directionalShadowMaxSlope:
      options.directionalShadowMaxSlope ?? DEFAULT_RENDER_QUALITY.directionalShadowMaxSlope,
    pointShadowRebakeDistance:
      options.pointShadowRebakeDistance ?? DEFAULT_RENDER_QUALITY.pointShadowRebakeDistance,
    pointShadowFacesPerFrame:
      options.pointShadowFacesPerFrame ?? DEFAULT_RENDER_QUALITY.pointShadowFacesPerFrame,
    liveShadowFacesPerFrame:
      options.liveShadowFacesPerFrame ?? DEFAULT_RENDER_QUALITY.liveShadowFacesPerFrame,
    movingLampShadows: options.movingLampShadows ?? DEFAULT_RENDER_QUALITY.movingLampShadows,
    water: options.water ?? DEFAULT_RENDER_QUALITY.water,
    screenEffects: options.screenEffects ?? DEFAULT_RENDER_QUALITY.screenEffects,
    sceneSamples: Math.max(
      1,
      Math.round(options.sceneSamples ?? DEFAULT_RENDER_QUALITY.sceneSamples),
    ),
    planarReflections: options.planarReflections ?? DEFAULT_RENDER_QUALITY.planarReflections,
    surfaceMirrors: options.surfaceMirrors ?? DEFAULT_RENDER_QUALITY.surfaceMirrors,
    hdrScene: options.hdrScene ?? DEFAULT_RENDER_QUALITY.hdrScene,
    highDynamicRange: options.highDynamicRange ?? DEFAULT_RENDER_QUALITY.highDynamicRange,
    cameraMotionBlur: Math.min(
      1,
      Math.max(0, options.cameraMotionBlur ?? DEFAULT_RENDER_QUALITY.cameraMotionBlur),
    ),
    temporalAa: options.temporalAa ?? DEFAULT_RENDER_QUALITY.temporalAa,
    transparentCanvas: options.transparentCanvas ?? DEFAULT_RENDER_QUALITY.transparentCanvas,
    orderIndependent: options.orderIndependent ?? DEFAULT_RENDER_QUALITY.orderIndependent,
    screenSpaceReflections:
      options.screenSpaceReflections ?? DEFAULT_RENDER_QUALITY.screenSpaceReflections,
    /* Off, or a ratio at least 1.3 and at most 2 — never a number between zero and the range. */
    reconstruction: resolveReconstruction(options.reconstruction),
    indirectLight: options.indirectLight ?? DEFAULT_RENDER_QUALITY.indirectLight,
    depthOfField: Math.min(
      1,
      Math.max(0, options.depthOfField ?? DEFAULT_RENDER_QUALITY.depthOfField),
    ),
    occlusionCulling: Math.max(
      0,
      Math.round(options.occlusionCulling ?? DEFAULT_RENDER_QUALITY.occlusionCulling),
    ),
    ambientOcclusion: Math.min(
      1,
      Math.max(0, options.ambientOcclusion ?? DEFAULT_RENDER_QUALITY.ambientOcclusion),
    ),
    nightEmissive: options.nightEmissive ?? DEFAULT_RENDER_QUALITY.nightEmissive,
    bloom: Math.min(1, Math.max(0, options.bloom ?? DEFAULT_RENDER_QUALITY.bloom)),
    bloomThreshold: options.bloomThreshold ?? DEFAULT_RENDER_QUALITY.bloomThreshold,
    reflectionProbeSize: Math.max(
      0,
      Math.round(options.reflectionProbeSize ?? DEFAULT_RENDER_QUALITY.reflectionProbeSize),
    ),
    environmentReflections:
      options.environmentReflections ?? DEFAULT_RENDER_QUALITY.environmentReflections,
    /* At least one sample: zero would divide by an accumulated weight of zero and answer NaN,
       which a half-float target spreads across every rough level rather than reporting. */
    environmentPrefilterSamples: Math.max(
      1,
      Math.round(
        options.environmentPrefilterSamples ?? DEFAULT_RENDER_QUALITY.environmentPrefilterSamples,
      ),
    ),
    environmentPrefilter:
      options.environmentPrefilter ?? DEFAULT_RENDER_QUALITY.environmentPrefilter,
    ambientOcclusionHalfResolution:
      options.ambientOcclusionHalfResolution ??
      DEFAULT_RENDER_QUALITY.ambientOcclusionHalfResolution,
    ambientOcclusionRadius:
      options.ambientOcclusionRadius ?? DEFAULT_RENDER_QUALITY.ambientOcclusionRadius,
    /* Whole steps, and never past the shader's own loop bound: a uniform above it would make the
       clamp inside the shader disagree with the step length computed from it, which is a march
       that stops short of where it divided its distance. */
    globalMediumSteps: Math.min(
      MAX_GLOBAL_MEDIUM_STEPS,
      Math.max(
        0,
        Math.round(options.globalMediumSteps ?? DEFAULT_RENDER_QUALITY.globalMediumSteps),
      ),
    ),
    globalMediumHalfResolution:
      options.globalMediumHalfResolution ?? DEFAULT_RENDER_QUALITY.globalMediumHalfResolution,
    waterResolution: options.waterResolution ?? DEFAULT_RENDER_QUALITY.waterResolution,
    waterReflections: options.waterReflections ?? DEFAULT_RENDER_QUALITY.waterReflections,
    waterReflectionScale:
      options.waterReflectionScale ?? DEFAULT_RENDER_QUALITY.waterReflectionScale,
    capabilityClamp: options.capabilityClamp ?? DEFAULT_RENDER_QUALITY.capabilityClamp,
    gpuTiming: options.gpuTiming ?? DEFAULT_RENDER_QUALITY.gpuTiming,
    evenEdges: options.evenEdges ?? DEFAULT_RENDER_QUALITY.evenEdges,
    discardResolvedAttachments:
      options.discardResolvedAttachments ?? DEFAULT_RENDER_QUALITY.discardResolvedAttachments,
    deferFramePass: options.deferFramePass ?? DEFAULT_RENDER_QUALITY.deferFramePass,
    frameGraph: options.frameGraph ?? DEFAULT_RENDER_QUALITY.frameGraph,
    identifierGraph: options.identifierGraph ?? DEFAULT_RENDER_QUALITY.identifierGraph,
    clusteredLights: options.clusteredLights ?? DEFAULT_RENDER_QUALITY.clusteredLights,
    cullDraws: options.cullDraws ?? DEFAULT_RENDER_QUALITY.cullDraws,
    waterReflectionFilterTaps:
      options.waterReflectionFilterTaps ?? DEFAULT_RENDER_QUALITY.waterReflectionFilterTaps,
    waterEdges: options.waterEdges ?? DEFAULT_RENDER_QUALITY.waterEdges,
    underwaterAtmosphere:
      options.underwaterAtmosphere ?? DEFAULT_RENDER_QUALITY.underwaterAtmosphere,
    plumeNoiseOctaves: options.plumeNoiseOctaves ?? DEFAULT_RENDER_QUALITY.plumeNoiseOctaves,
  };

  positive('maxDevicePixelRatio', quality.maxDevicePixelRatio);
  // Zero is legal and means uncapped, so this is the non-negative check rather than
  // the positive one.
  nonNegative('maxDrawingBufferPixels', quality.maxDrawingBufferPixels);
  positiveInteger('materialChangesPerFrame', quality.materialChangesPerFrame);
  if (quality.materialChangesPerFrame > MAX_MATERIAL_CHANGES_PER_FRAME) {
    throw new Error(
      `materialChangesPerFrame is ${quality.materialChangesPerFrame}, and at most ` +
        `${MAX_MATERIAL_CHANGES_PER_FRAME} are kept: past that the ring is a hundred megabytes, ` +
        'and a frame changing material that often wants its draws batched instead.',
    );
  }
  positiveInteger('drawsPerFrame', quality.drawsPerFrame);
  if (quality.drawsPerFrame > MAX_DRAWS_PER_FRAME) {
    throw new Error(
      `drawsPerFrame is ${quality.drawsPerFrame}, and at most ${MAX_DRAWS_PER_FRAME} are kept: ` +
        'past that the rings are a hundred megabytes, and a frame drawing that often wants instancing.',
    );
  }
  positiveInteger('directionalShadowMapSize', quality.directionalShadowMapSize);
  positiveInteger('pointShadowFaceSize', quality.pointShadowFaceSize);
  positiveInteger('shadowFilterTaps', quality.shadowFilterTaps);
  positiveInteger('lightVolumeSamples', quality.lightVolumeSamples);
  for (const feature of quality.litFeatures)
    if (!LIT_FEATURES.includes(feature))
      throw new Error(
        `RenderQuality.litFeatures names ${String(feature)}, which is none of ${LIT_FEATURES.join(', ')}.`,
      );
  positiveInteger('directionalShadowDepthLayers', quality.directionalShadowDepthLayers);
  positive('directionalShadowMaxDistance', quality.directionalShadowMaxDistance);
  positive('directionalShadowMaxSlope', quality.directionalShadowMaxSlope);
  nonNegative('pointShadowRebakeDistance', quality.pointShadowRebakeDistance);
  positiveInteger('pointShadowFacesPerFrame', quality.pointShadowFacesPerFrame);
  positiveInteger('liveShadowFacesPerFrame', quality.liveShadowFacesPerFrame);
  positiveInteger('movingLampShadows', quality.movingLampShadows);
  positiveInteger('waterResolution', quality.waterResolution);
  positive('waterReflectionScale', quality.waterReflectionScale);
  positiveInteger('waterReflectionFilterTaps', quality.waterReflectionFilterTaps);
  positiveInteger('plumeNoiseOctaves', quality.plumeNoiseOctaves);
  /* A radius of zero would ask every tap to land on the pixel it started from, which is not
     "no occlusion" — it is a division by nothing in the estimator. Off is the strength. */
  positive('ambientOcclusionRadius', quality.ambientOcclusionRadius);
  /* Same shape as the radius above: a threshold of zero is not "bloom everything a little",
     it is every pixel in the frame contributing its whole self. Off is the strength. */
  positive('bloomThreshold', quality.bloomThreshold);
  if (
    quality.shadowFilterTaps !== 4 &&
    quality.shadowFilterTaps !== 8 &&
    quality.shadowFilterTaps !== MAX_SHADOW_FILTER_TAPS &&
    quality.shadowFilterTaps !== 16
  ) {
    throw new Error(
      `RenderQuality.shadowFilterTaps must be 4, 8, ${MAX_SHADOW_FILTER_TAPS} or 16, got ${quality.shadowFilterTaps}`,
    );
  }
  if (quality.directionalShadowDepthLayers !== 1 && quality.directionalShadowDepthLayers !== 2) {
    throw new Error(
      `RenderQuality.directionalShadowDepthLayers must be 1 or 2, got ${quality.directionalShadowDepthLayers}`,
    );
  }
  if (
    quality.glassShadows !== 'full' &&
    quality.glassShadows !== 'half' &&
    quality.glassShadows !== 'off'
  ) {
    throw new Error(
      `RenderQuality.glassShadows must be 'full', 'half' or 'off', got ${String(quality.glassShadows)}`,
    );
  }
  if (quality.pipelineCompile !== 'wait' && quality.pipelineCompile !== 'skip') {
    throw new Error(
      `RenderQuality.pipelineCompile must be 'wait' or 'skip', got ${String(quality.pipelineCompile)}`,
    );
  }
  if (quality.skinScattering !== 'pre-integrated' && quality.skinScattering !== 'screen-space') {
    throw new Error(
      `RenderQuality.skinScattering must be 'pre-integrated' or 'screen-space', got ${String(quality.skinScattering)}`,
    );
  }
  if (quality.plumeNoiseOctaves > 3) {
    throw new Error(
      `RenderQuality.plumeNoiseOctaves must be <= 3, got ${quality.plumeNoiseOctaves}`,
    );
  }
  if (
    quality.waterReflectionFilterTaps !== 1 &&
    quality.waterReflectionFilterTaps !== 5 &&
    quality.waterReflectionFilterTaps !== MAX_WATER_REFLECTION_FILTER_TAPS
  ) {
    throw new Error(
      `RenderQuality.waterReflectionFilterTaps must be 1, 5 or ${MAX_WATER_REFLECTION_FILTER_TAPS}, got ${quality.waterReflectionFilterTaps}`,
    );
  }
  if (
    quality.waterEdges !== 'off' &&
    quality.waterEdges !== 'cheap' &&
    quality.waterEdges !== 'full'
  ) {
    throw new Error(
      `RenderQuality.waterEdges must be 'off', 'cheap' or 'full', got ${String(quality.waterEdges)}`,
    );
  }
  return Object.freeze(quality);
}

function positive(name: string, value: number): void {
  if (!Number.isFinite(value) || value <= 0) {
    throw new Error(`RenderQuality.${name} must be a positive finite number, got ${value}`);
  }
}

/** Zero is meaningful for a tolerance: it asks for the exact comparison. */
function nonNegative(name: string, value: number): void {
  if (!Number.isFinite(value) || value < 0) {
    throw new Error(`RenderQuality.${name} must be a non-negative finite number, got ${value}`);
  }
}

function positiveInteger(name: string, value: number): void {
  positive(name, value);
  if (!Number.isInteger(value)) {
    throw new Error(`RenderQuality.${name} must be an integer, got ${value}`);
  }
}
