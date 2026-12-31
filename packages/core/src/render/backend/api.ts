import type { Precipitation } from '../falling.ts';
import type { Bounds } from '../../math/bounds.ts';
import type { CompiledShader } from '../compiledSince.ts';
import type { HeldBytes } from '../heldMemory.ts';
import type { LineStroke } from '../lineStroke.ts';
import type { Vec3 } from '../../math/color.ts';
import type { Camera } from '../camera.ts';
import type { ReadonlyMat4 } from 'gl-matrix';
import type { MeshData } from '../mesh.ts';
import type { ProbeBakeOptions } from '../reflectionProbe.ts';
import type { FrameLamps } from '../shaders/flat/switches.ts';
import type { Renderer, TranslucentMeshOptions } from './webgl2/renderer.ts';
import type { InstancedOptions, MeshInstances } from '../instances.ts';
import type { MirrorHandle, MirrorOptions, MirrorPlane } from '../surfaceMirror.ts';
import type { SurfaceMaterial } from '../surfaceTexture.ts';
import type { SurfaceCode } from '../surfaceCode.ts';
import type { SurfaceOverlay } from '../surfaceOverlay.ts';
import type { CompressedTextureSource, SurfaceSource } from '../compressedSource.ts';
import type { LightmapOptions, LightmapPage } from '../lightmap.ts';
import type { DeviceParticles } from '../particlePool.ts';
import type { ClothBindingData } from '../clothBindingData.ts';
import type { PointSkinData } from '../pointSkin.ts';
import type { TextStyle } from '../textLayout.ts';
import type { SdfFont } from '../sdfFont.ts';
import type { SdfTextStyle } from '../sdfTextLayout.ts';
import type { FrameTimer } from './timer.ts';
import type { Mover } from '../recon/mover.ts';

/**
 * Geometry on the device, as something a consumer holds and hands back.
 *
 * **Opaque on purpose, and the opacity is forced rather than chosen.** `Mesh` has private
 * fields, which makes it *nominal* in TypeScript: no other type can ever satisfy it, however
 * identical its shape, so a WebGPU mesh cannot be a `Mesh` and the shared surface cannot
 * name one. That is not a flaw in `Mesh` — the privacy is what keeps `WebGLBuffer`s out of
 * reach — it just means the surface has to describe the handle rather than the object.
 *
 * A consumer receives one from `createMesh` and passes it to `drawMesh`. There is nothing to
 * read on it, which is the point: the backend that made it is the only thing that can.
 */
/* eslint-disable-next-line @typescript-eslint/no-empty-object-type -- opaque by design */
export interface MeshHandle {
  /*
   * Otherwise empty. A *brand* property would make this a weak type, and TypeScript then rejects
   * every assignment that shares no property with it — including a real `Mesh`, which is
   * precisely what this has to accept.
   *
   * `bounds` is not a brand: both backends' meshes genuinely carry one, measured at upload, so
   * naming it here costs nothing and is what lets a consumer cull or pick a level of detail
   * without reaching past this surface for a backend-specific type.
   */
  readonly bounds: Bounds;
  /**
   * Whether all of this mesh's geometry has reached the device.
   *
   * True for every mesh `createMesh` returns; false between the steps of one from
   * `createMeshIncremental`, until its last. **Nothing incomplete is drawn** — see that method
   * for why, and for what a `done` upload with this still false means.
   *
   * Named here for the reason `bounds` is: both backends' meshes genuinely carry it, so a
   * consumer can ask without reaching past this surface for a backend-specific type.
   */
  readonly complete: boolean;
}

/**
 * A mesh's cloth binding on the device, from `createClothBinding`: which simulation triangle each
 * vertex follows. Opaque, for the reason `MeshHandle` gives.
 */
/* eslint-disable-next-line @typescript-eslint/no-empty-object-type -- opaque by design */
export interface ClothBindingHandle {
  /* Deliberately empty, for the weak-type reason `MeshHandle` explains. */
}

/**
 * A dynamic mesh's point skin on the device, from `createPointSkin`: its vertices as weighted points
 * in its joints' spaces. Opaque likewise.
 */
/* eslint-disable-next-line @typescript-eslint/no-empty-object-type -- opaque by design */
export interface PointSkinHandle {
  /* Deliberately empty, for the weak-type reason `MeshHandle` explains. */
}

/** One character's cloth particles on the device, from `createClothParticles`. Opaque likewise. */
/* eslint-disable-next-line @typescript-eslint/no-empty-object-type -- opaque by design */
export interface ClothParticlesHandle {
  /* Deliberately empty, for the weak-type reason `MeshHandle` explains. */
}

/** A mesh on its way to the device, and the iterator that gets it there. */
export interface IncrementalMeshHandle {
  /**
   * Usable at once — it can be held, measured against `bounds`, and disposed — but not drawn
   * until the upload finishes.
   */
  readonly mesh: MeshHandle;
  /**
   * Advance the upload by one bounded step. Done when it returns `done`.
   *
   * The call that returns `done` is the one that does the last step's work rather than an empty
   * call after it, so a mesh takes exactly as many calls as it has chunks and a caller counting
   * stops against a frame budget counts the right number.
   */
  readonly upload: Iterator<void, void>;
}

/**
 * An instanced batch on the device, held by a consumer and handed back.
 *
 * **The second nominal type this surface hit, and for the same reason as `MeshHandle`.**
 * `InstancedMesh` holds `WebGLBuffer`s in private fields, which makes it nominal: no WebGPU
 * object can ever satisfy it however identical its shape. The privacy is right — it is what
 * keeps a VAO out of a consumer's reach — so the surface describes the handle instead.
 *
 * A consumer gets one from `createScatter` and passes it to `drawScatter` and
 * `uploadScatter`. Passing one backend's handle to the other is a caller error.
 */
/* eslint-disable-next-line @typescript-eslint/no-empty-object-type -- opaque by design */
export interface ScatterHandle {
  /* Deliberately empty, for the weak-type reason `MeshHandle` explains. */
}

/**
 * A mesh made drawable many times over, held by a consumer and handed back.
 *
 * Opaque for the reason `ScatterHandle` is, and distinct from it because what it batches is
 * different: a scatter owns its own base geometry, and this one is *attached to a mesh the
 * consumer already uploaded*. A car body is tens of megabytes and a second copy of it to draw it
 * thirty times would defeat the point.
 *
 * A consumer gets one from `createInstanced` and passes it to `uploadInstanced`,
 * `drawInstanced` and `drawTranslucentInstanced`.
 */
/* eslint-disable-next-line @typescript-eslint/no-empty-object-type -- opaque by design */
export interface InstancedHandle {
  /* Deliberately empty, for the weak-type reason `MeshHandle` explains. */
}

/**
 * A body of water on the device: its meshes and the numbers its grid settled.
 *
 * Opaque for the reason `MeshHandle` and `ScatterHandle` are — `WaterRenderer` holds
 * `WebGLBuffer`s privately and is therefore nominal. The third of these, and the last one the
 * derivation could not carry without help.
 */
/* eslint-disable-next-line @typescript-eslint/no-empty-object-type -- opaque by design */
export interface WaterHandle {
  /* Deliberately empty, for the weak-type reason `MeshHandle` explains. */
}

/**
 * A plume batch on the device. Opaque for the reason `MeshHandle` explains.
 */
/* eslint-disable-next-line @typescript-eslint/no-empty-object-type -- opaque by design */
export interface PlumeHandle {
  /* Deliberately empty, for the weak-type reason `MeshHandle` explains. */
}

/** A particle pool on the device. Opaque for the reason `MeshHandle` explains. */
/* eslint-disable-next-line @typescript-eslint/no-empty-object-type -- opaque by design */
export interface ParticleHandle {
  /* Deliberately empty, for the weak-type reason `MeshHandle` explains. */
}

/**
 * A wind-streak lattice on the device. Opaque for the reason `MeshHandle` explains.
 *
 * **`strengthFor` does not survive the widening, and that is deliberate.** It is on
 * `WindStreakRenderer` so a caller can size its own budget against the same ramp the draw uses;
 * naming it here would oblige every backend to carry a method rather than a lattice. The ramp
 * itself is `windStreakStrength` in `windStreakDraw.ts`, which a consumer can call with the
 * thresholds it chose and which is the one both backends draw with.
 */
/* eslint-disable-next-line @typescript-eslint/no-empty-object-type -- opaque by design */
export interface WindStreakHandle {
  /* Deliberately empty, for the weak-type reason `MeshHandle` explains. */
}

/** A flock on the device. Opaque for the reason `MeshHandle` explains. */
/* eslint-disable-next-line @typescript-eslint/no-empty-object-type -- opaque by design */
export interface FlockHandle {
  /* Deliberately empty, for the weak-type reason `MeshHandle` explains. */
}

/** A water-lit surface on the device. Opaque for the reason `MeshHandle` explains. */
/* eslint-disable-next-line @typescript-eslint/no-empty-object-type -- opaque by design */
export interface CausticsHandle {
  /* Deliberately empty, for the weak-type reason `MeshHandle` explains. */
}

/** A batch of electrical arcs on the device. Opaque for the reason `MeshHandle` explains. */
/* eslint-disable-next-line @typescript-eslint/no-empty-object-type -- opaque by design */
export interface BoltHandle {
  /* Deliberately empty, for the weak-type reason `MeshHandle` explains. */
}

/** A batch of polyline segments on the device. Opaque for the reason `MeshHandle` explains. */
/* eslint-disable-next-line @typescript-eslint/no-empty-object-type -- opaque by design */
export interface LineHandle {
  /* Deliberately empty, for the weak-type reason `MeshHandle` explains. */
}

/**
 * One text object: a string laid out as instanced glyph cubes. Opaque for the reason
 * `MeshHandle` explains, and opaque *at all* for a reason the others did not have — it used to
 * be a class holding a `WebGL2RenderingContext`, which pinned every caller of it to WebGL2.
 */
/* eslint-disable-next-line @typescript-eslint/no-empty-object-type -- opaque by design */
export interface TextHandle {
  /* Deliberately empty, for the weak-type reason `MeshHandle` explains. */
}

/**
 * One SDF text label: a string laid out as flat, textured quads from a distance-field font.
 * Opaque for the reason `MeshHandle` explains, and for `TextHandle`'s own reason too — the
 * concrete class on each backend holds a `WebGL2RenderingContext` or a `GPUDevice`'s buffers
 * privately, so no shared type could name one without this.
 */
/* eslint-disable-next-line @typescript-eslint/no-empty-object-type -- opaque by design */
export interface SdfTextHandle {
  /* Deliberately empty, for the weak-type reason `MeshHandle` explains. */
}

/**
 * A caller's image on the device. Opaque for the reason `MeshHandle` explains.
 *
 * The boundary it guards is the interesting one: the engine ships no image assets and fetches
 * nothing, so what goes in is a `TexImageSource` the consumer already has and what comes back
 * is a GPU object with sane sampler state. Where the pixels came from stays theirs.
 */
/* eslint-disable-next-line @typescript-eslint/no-empty-object-type -- opaque by design */
export interface SurfaceTextureHandle {
  /* Deliberately empty, for the weak-type reason `MeshHandle` explains. */
}

/**
 * The public surface of the renderer, as a type a second backend can be checked against.
 *
 * **Derived rather than written.** `keyof` over a class yields its public members only — every
 * `private` field, and this class has ninety-four of them holding `WebGLProgram`s and
 * `WebGLUniformLocation`s, is excluded automatically. So this is exactly what a consumer can
 * reach and nothing else, without a list anybody has to maintain.
 *
 * The point is that it cannot drift. Add a method to `Renderer` and `WebGPURenderer` stops
 * compiling until it has one too, which is the compile-time form of the failure the
 * 2026-08-02 design spec named as the real risk: a fallback that rots because only the
 * developer's own backend is ever exercised. **That mechanism is free and it is the whole
 * reason this file exists.**
 *
 * Eighty members: up from seventy-five with the five instanced-draw methods, which are widened
 * for the reason the scatter ones are — a batch handle is nominal on WebGL2, holding a
 * `WebGLBuffer` in a private field, so no WebGPU object can satisfy it however identical its
 * shape. It is not meant to be read; it is meant to be enforced.
 */
/** What `ready` waits for beside every shader that a draw or a mesh has started. */
export interface ReadyOptions {
  /**
   * Also the lean shaders of what was drawn so far, for a loading screen that has drawn what its scene will show. False unless said, and nothing
   * where `RenderQuality.leanShaders` is off.
   *
   * **`true` waits for those that are made anyway**, a little after a thing is first drawn, and which would hold a picture in the middle of the game:
   * the exact one of every plain surface, and one for the rest where a frame has no lamp or bare ones only. What else a surface may be, a leaf with
   * holes or a wall with a second map, is drawn by the whole shader, which draws the same picture for more of the card's time. On an Intel card under
   * WebGPU it is one for every surface.
   *
   * **`'all'` makes the exact one of everything**, a few at a time. That takes seconds and holds pictures while it lasts, so it is for a menu, or for a
   * loading screen that has them to spare, and never comes by itself. What is first seen later waits for the next time a game asks.
   */
  readonly leanShaders?: boolean | 'all';
  /**
   * With `leanShaders`, begins one shader every so many milliseconds at the most, and one after another: for making the exact ones while somebody plays. A driver holds the picture
   * for some tens of milliseconds now and then as it takes one in; made all at once that is two dozen pictures in seven seconds, and with 1000 here one a second at the most, which nobody sees in
   * a scene that is not all movement. 0, as fast as the machine makes them, unless said, which is for a loading screen or a menu.
   */
  readonly everyMs?: number;
  /**
   * Stops the waiting, and with `leanShaders` the making: for a menu that is closed before all are made. Those under way are finished and kept, no
   * other is begun, and `ready` resolves at once. It never rejects.
   */
  readonly signal?: AbortSignal | undefined;
  /**
   * What else those scenes will be lit by, beside the lamps of what was drawn so far: no lamp (`'none'`), points and nothing more
   * (`'bare'`), or any that casts a shadow, has a cone, a profile or a cookie, or is a rectangle (`'all'`). With `leanShaders: true` each surface has
   * its shader for those as well, so it is enough to draw it once.
   */
  readonly lamps?: readonly FrameLamps[];
  /**
   * Told how many of what is waited for are made and of how many, once at the start and again as each lands: what a loading bar is
   * filled with, `(made, of) => bar.set('shaders', made / of)` with a `SplashProgress`. Neither number falls, `of` may grow while a
   * game waits, and the last call has them equal. Not called where there is nothing to make.
   */
  readonly onProgress?: (made: number, of: number) => void;
}

/** Which of a draw's pipelines `prepareMesh` and `prepareInstanced` compile beside the opaque ones. */
export interface PrepareOptions {
  /**
   * The blended ones too, for a draw made with `drawTranslucentMesh` or `drawTranslucentInstanced`.
   * Off by default: an opaque surface would pay a compile it never draws with.
   */
  readonly translucent?: boolean;
  /**
   * And as it is drawn while a cloth places it, for a mesh that has a `createClothBinding`: a garment that is skinned until somebody comes
   * near is otherwise left out of the first frames in which it hangs, under `pipelineCompile: 'skip'`. WebGL2 has its programs from the binding.
   */
  readonly cloth?: boolean;
  /**
   * And as it is drawn while it comes or goes (`setDitherFade`): the screen door is a part of its shader, and somebody who first fades in the middle of a game otherwise has
   * theirs made there. Its shadow is not cut and needs nothing.
   */
  readonly fades?: boolean;
}

/** What a mesh needs to be told at creation that its geometry cannot say. */
export interface MeshOptions {
  /**
   * What to call it when something is wrong with it: in WebGPU's own messages, which name the buffer
   * they refuse, and in the report of coincident surfaces (`scripts/surfaces.mjs`). A material or a
   * prop's name is enough, and two meshes may share one.
   */
  readonly label?: string;
  /**
   * Whether this mesh's positions will be rewritten with `updateMesh`.
   *
   * Costs a `DYNAMIC_DRAW` hint on WebGL2, and on WebGPU two buffers of its own for the positions
   * and the normals beside the rest of the vertex, bound with it on every draw, and floats for the
   * normals where they might have been sixteen bits. Paid only where a consumer asks.
   */
  readonly dynamic?: boolean;
  /**
   * Whether this mesh's colours will be rewritten with `updateMeshColors`.
   *
   * Costs the colours as floats in a buffer of their own, twelve bytes a vertex where they might
   * have been sixteen bits or, for one colour every vertex shares, nothing at all. Independent of
   * `dynamic`: a surface shaded again as a camera moves rewrites its colours every frame and its
   * positions never, and should pay for neither the positions' buffers nor their motion.
   */
  readonly dynamicColors?: boolean;
}

export type RendererApi = Omit<
  { [K in keyof Renderer]: Renderer[K] },
  | 'gpuTimer'
  | 'createMesh'
  | 'createMeshIncremental'
  | 'joinMeshes'
  | 'updateMesh'
  | 'updateMeshColors'
  | 'drawMesh'
  | 'disposeMesh'
  | 'drawTranslucentMesh'
  | 'drawLightVolume'
  | 'drawFilm'
  | 'createScatter'
  | 'drawScatter'
  | 'uploadScatter'
  | 'disposeScatter'
  | 'createInstanced'
  | 'uploadInstanced'
  | 'drawInstanced'
  | 'drawTranslucentInstanced'
  | 'disposeInstanced'
  | 'createWater'
  | 'drawWater'
  | 'disposeWater'
  | 'createPlumes'
  | 'drawPlumes'
  | 'disposePlumes'
  | 'setPlumeScale'
  | 'setPlumeWind'
  | 'createCaustics'
  | 'drawCaustics'
  | 'drawPrecipitation'
  | 'disposeCaustics'
  | 'createParticles'
  | 'drawParticles'
  | 'drawDeviceParticles'
  | 'disposeParticles'
  | 'createWindStreaks'
  | 'drawWindStreaks'
  | 'disposeWindStreaks'
  | 'createFlock'
  | 'drawFlock'
  | 'disposeFlock'
  | 'createBolts'
  | 'drawBolts'
  | 'disposeBolts'
  | 'createLines'
  | 'drawLines'
  | 'disposeLines'
  | 'createText'
  | 'setText'
  | 'setPlate'
  | 'drawText'
  | 'textWidth'
  | 'disposeText'
  | 'createSdfText'
  | 'setSdfText'
  | 'drawSdfText'
  | 'disposeSdfText'
  | 'createSurfaceTexture'
  | 'createSurfaceTextureArray'
  | 'createLightmap'
  | 'createSceneCapture'
  | 'captureScene'
  | 'createMirror'
  | 'drawMirror'
  | 'disposeMirror'
  | 'updateSurfaceTexture'
  | 'disposeSurfaceTexture'
  | 'setSurfaceTexture'
  | 'setMaterial'
  | 'prepareMesh'
  | 'prepareInstanced'
  | 'setSurfaceOverlay'
  | 'createClothBinding'
  | 'createClothParticles'
  | 'updateClothParticles'
  | 'setCloth'
  | 'disposeClothBinding'
  | 'disposeClothParticles'
  | 'createPointSkin'
  | 'posePointSkin'
  | 'updatePointSkin'
  | 'disposePointSkin'
> & {
  /**
   * A mesh's cloth binding: which simulation triangle each of its vertices follows, where on it and
   * by how much (`ClothBindingData`). The mesh must be skinned — a binding blends each vertex
   * between its skinning and the cloth — and is checked against the binding by name.
   */
  createClothBinding(mesh: MeshHandle, data: ClothBindingData): ClothBindingHandle;
  /** One character's particles, `count` of them, updated every frame with `updateClothParticles`. */
  createClothParticles(count: number): ClothParticlesHandle;
  /**
   * This frame's particles, three floats each, world space — a simulation's output as it is.
   * **Once a frame, before the character's draws**: a second update in one frame reaches every
   * draw of it on WebGPU, whose texture writes land ahead of the frame's commands. Last frame's
   * are kept for the motion a temporal resolve needs, and a frame with no update did not move.
   *
   * `folds` is how much each is squeezed, as `SkinnedCloth.folds` gives it, for a material whose detail has `wrinkles`; absent, nothing is.
   */
  updateClothParticles(
    particles: ClothParticlesHandle,
    positions: Float32Array,
    folds?: Float32Array,
  ): void;
  /**
   * Place the skinned draws that follow — lit and cast — by a cloth: the mesh's binding and the
   * character's particles. Null for none, which every draw is until this is called; per-draw state,
   * as `setSkinPalette` is.
   */
  setCloth(binding: ClothBindingHandle | null, particles?: ClothParticlesHandle | null): void;
  disposeClothBinding(binding: ClothBindingHandle): void;
  disposeClothParticles(particles: ClothParticlesHandle): void;
  /**
   * A dynamic mesh posed on the device from weighted points in its joints' own spaces
   * (`PointSkinData`): each vertex the weighted sum of up to four points, each moved by its joint,
   * and a normal turned by its first joint. Posed into the mesh's own positions and normals, so
   * every pass draws it as any dynamic mesh, motion vectors included. See `pointSkin.ts`.
   *
   * **For a rig whose vertices are stored that way**, which ordinary skinning cannot pose: it moves
   * one bind-pose position by a blend of joints. Such a rig was posed on the main thread and
   * uploaded every frame, reported at 38% of the main thread's drawing time.
   *
   * The mesh must be `{ dynamic: true }` and have the skin's vertex count; any other is refused in
   * words, as is a joint past 511.
   */
  createPointSkin(mesh: MeshHandle, data: PointSkinData): PointSkinHandle;
  /**
   * Pose a skin: `matrices` holds each joint's transform into the mesh's model space, sixteen floats
   * a joint, column-major, at least as many joints as the skin names. **Once a frame, before the
   * mesh's draws**: a second pose in a frame reaches every draw of it on WebGPU, as a second
   * `updateMesh` does. The mesh's bounds become a box around every joint's reach, so it is culled
   * as it moves without the posed vertices ever coming back to the CPU.
   */
  posePointSkin(skin: PointSkinHandle, matrices: Float32Array): void;
  /**
   * Rewrite part of a skin in place: vertices `first` onward, as many as `data` holds (its four
   * arrays a range's worth, as `createPointSkin` takes them whole), their joints, weights, points and
   * normals. **For a skin that changes shape a few hundred vertices at a time**, a hand closing or a
   * face's picture taken away, which was made again whole for each change: the largest part of a
   * character's drawing on the main thread in the report that asked for this.
   *
   * **The pose after it reads the rewrite, and a pose before it in the frame does not**, on both
   * backends: WebGPU submits a pose it has already recorded before it writes. The mesh's bounds take
   * in what the rewrite reaches and never shrink, since the vertices it replaced may have been the
   * farthest; `createPointSkin` measures a skin afresh. A range outside the mesh, arrays of
   * different lengths and a joint past 511 are refused in words, naming the mesh's own vertices.
   */
  updatePointSkin(skin: PointSkinHandle, first: number, data: PointSkinData): void;
  disposePointSkin(skin: PointSkinHandle): void;
  /**
   * What the following draws lay over their surfaces beyond their materials — a rim of light, a
   * dissolve with a glowing edge, wrinkle normals by region — or null for none, which every pass
   * starts with. Per draw, so one character's whole set of materials changes together. Its images
   * are regions of one atlas (`SurfaceOverlay.maps`). See `surfaceOverlay.ts`.
   */
  setSurfaceOverlay(overlay: SurfaceOverlay | null): void;
  /**
   * Upload a caller's image, or a BC image's blocks with their stored chain where
   * `compressedFormats` has the format. See `SurfaceTextureHandle` for the boundary this guards.
   */
  createSurfaceTexture(
    source: SurfaceSource,
    options?: Parameters<Renderer['createSurfaceTexture']>[1],
  ): SurfaceTextureHandle;

  /**
   * Upload several images of one size as the layers of one array texture.
   *
   * The same handle a single image returns — every surface texture is an array, and a plain image
   * is an array of one — so it goes wherever a texture goes: any map of `setMaterial`. A mesh picks
   * its image per vertex with `MeshData.layers`, and every map of the material is read at that
   * layer, so an albedo array and an emissive array built in one order pair image with glow by
   * index. **A merged mesh wearing many images is then one draw and one material change.**
   *
   * Every image must be the same size: the device allocates one size for every layer, and the
   * refusal names the first image that differs. A layer past the end reads the last one.
   * `updateSurfaceTexture` refuses an array.
   */
  createSurfaceTextureArray(
    sources: readonly SurfaceSource[],
    options?: Parameters<Renderer['createSurfaceTexture']>[1],
  ): SurfaceTextureHandle;

  /**
   * A baked lightmap page on the device, as the texture a `lightmapModel` material takes for its
   * `modelMap`: two layers of four bytes a texel, the irradiance as an rgb9e5 word and the
   * direction, which the lit stage decodes and filters itself, clamped at the page's edges, with no
   * mip chain. A page whose irradiance arrives packed uploads where it lies. Disposed as any texture is, with
   * `disposeSurfaceTexture`; `updateSurfaceTexture` refuses it, as it refuses any array. **Whoever lets
   * go of a page's arrays says with `again` how to come by it once more**, or a phone that loses it leaves the wall dark. See
   * `lightmap.ts` for what a surface does with it.
   */
  createLightmap(page: LightmapPage, options?: LightmapOptions): SurfaceTextureHandle;

  /**
   * A texture the scene can be drawn into from a camera of the caller's (`captureScene`), which a
   * material then shows like any image — most often as its `emissive`, for a screen in the world
   * showing what a camera elsewhere sees. `width` and `height` in pixels, 1 to 4096. It holds
   * radiance, at the colour format a probe takes: half floats under `hdrScene`, bytes otherwise.
   * Disposed as any texture is; `updateSurfaceTexture` refuses it. See `sceneCapture.ts`.
   */
  createSceneCapture(width: number, height: number): SurfaceTextureHandle;

  /**
   * Draw the scene into a capture from `camera`, at the moment a caller says, usually once a frame
   * before the frame's own world. `draw` is handed the camera, its matrices updated for the
   * capture's shape, and submits the scene exactly as it would to the screen — `bindMeshPass`,
   * `drawMesh` and the rest; `bindMeshPass` the frame's own camera again afterwards. The output
   * transform is held off, so a screen showing it is graded once, with the frame.
   *
   * **The mesh pass alone**, as a probe bake is: what a scene draws after its world is in the
   * capture only if `draw` draws it, and no temporal resolve or effect after the world runs on it.
   * Returns whether it drew: false for a texture that is not a capture.
   */
  captureScene(
    capture: SurfaceTextureHandle,
    camera: Camera,
    clearColor: Vec3,
    draw: (camera: Camera) => void,
  ): boolean;

  /**
   * A flat mirror that materials can show (`SurfaceMaterial.mirror`), blurred by their roughness. Its
   * size follows the frame's, at `resolution` of it. See `surfaceMirror.ts` for what it costs and what
   * it gives up, and which of the engine's three mirrors answers which question.
   */
  createMirror(options?: MirrorOptions): MirrorHandle;

  /**
   * Draw what a mirror lying in `plane` shows a viewer at `camera`: the world as that camera sees it
   * from the other side, with what is behind the plane left out. `camera` is the frame's own, its matrices
   * already updated. `draw` is handed the camera to draw with and submits the world as `captureScene`'s
   * does: `bindMeshPass` with the camera it is given, then the draws.
   *
   * **Once a frame, before the draws that show it**, and `bindMeshPass` the frame's camera again
   * afterwards. Two views in one frame want a mirror each. Returns whether it drew: false for a mirror
   * seen edge on, a plane that is none, or inside a capture, a probe or another mirror.
   */
  drawMirror(
    mirror: MirrorHandle,
    camera: Camera,
    plane: MirrorPlane,
    clearColor: Vec3,
    draw: (camera: Camera) => void,
  ): boolean;
  disposeMirror(mirror: MirrorHandle): void;

  /**
   * Replace a texture's pixels, keeping the handle and its sampler state.
   *
   * The binding a draw loop already holds stays valid, so the swap is a swap rather than a
   * rebuild. Not a hot path: it re-uploads the whole image and rebuilds the mip chain.
   *
   * **Blocks may replace an image**, at the format's own size and with the chain they carry: the
   * same picture at a fraction of the memory, which is how a loader that first showed a decoded
   * image hands the device the blocks it encoded afterwards. Read in the colour space the texture
   * was made with, and refused as `createSurfaceTexture` refuses them where the device does not take
   * that format (`compressedFormats`). **The way back is refused**: a texture holding blocks takes
   * no image, since nothing could say what its chain should become.
   */
  updateSurfaceTexture(
    texture: SurfaceTextureHandle,
    source: TexImageSource | CompressedTextureSource,
  ): void;

  disposeSurfaceTexture(texture: SurfaceTextureHandle): void;
  /**
   * Let go of every program compiled for a surface made by code (`surfaceCode`). For whoever writes one while it
   * is looked at, where each pause leaves a program behind that nobody will draw with again: on WebGL2 each of
   * them is told of every material, so a hundred old ones are a hundred times the work. Drawn again, it is
   * compiled again.
   */
  releaseSurfaceCode(code: SurfaceCode): void;

  /**
   * Choose the texture the following `drawMesh` calls sample, or null for none.
   *
   * Pass state, because a texture belongs to a material and a material covers many draws.
   * `bindMeshPass` resets it, so a pass cannot inherit a material from the one before it.
   */
  setSurfaceTexture(
    texture: SurfaceTextureHandle | null,
    uScale?: number,
    vScale?: number,
    cutout?: number,
  ): void;

  /**
   * Everything the following `drawMesh` calls sample, in one call. Null for none.
   *
   * Pass state, exactly as `setSurfaceTexture` is, and `bindMeshPass` resets it for the same
   * reason. This is the shape the maps of Phase 1.3 arrive through — a field each rather than a
   * setter each — and `setSurfaceTexture` is now a wrapper over it.
   */
  setMaterial(material: SurfaceMaterial<SurfaceTextureHandle> | null): void;
  /**
   * Compile, off the main thread, every pipeline a draw of `mesh` in `material` takes that making
   * the mesh did not — a two-sided, cut-out or shaded-by-a-model variant, a material's lit switches,
   * a skin's halves — so the first frame that draws it waits on none; `ready()` resolves once they
   * have. For `pipelineCompile: 'skip'` above all, where a draw whose pipeline is new is left out
   * until it lands: a figure brought on screen whole rather than without its face for a few frames.
   *
   * **The promise is this call's own**: it resolves once what this mesh takes in this material is there, whatever else is still compiling, which is when a new
   * look can be swapped in. It never rejects, since one that fails is built where it is drawn.
   *
   * A rigged mesh is prepared as drawn with a palette, and one with targets both with weights and
   * without. Call it between frames: it sets `material` to read it and leaves none set after.
   */
  prepareMesh(
    mesh: MeshHandle,
    material: SurfaceMaterial<SurfaceTextureHandle> | null,
    options?: PrepareOptions,
  ): Promise<void>;
  /**
   * Every shader compiled since `ready` last answered, or since the renderer was made where it was not asked: which, for which mesh, in which frame, and
   * whether the picture waited for it.
   *
   * For a test of a game: `await renderer.ready({ leanShaders: true })`, play a minute, and read it. Empty means that nothing was left to make. What
   * is in it held a picture, or may have, and says what was not drawn, not prepared (`prepareMesh`) or not made before the loading screen went. It keeps the first
   * 256, and costs nothing while nothing is compiled.
   */
  compiledSinceReady(): readonly CompiledShader[];
  /**
   * How many bytes everything that was made on the graphics card is, by kind: what this renderer made, what other packages did and what the game did itself. Less than a measure from outside, which has what the browser and
   * the driver hold for themselves as well. A new object each time: for a readout and not for every frame.
   */
  heldBytes(): HeldBytes;
  /**
   * Called every time the graphics card had no memory left for something that was asked for. What was asked for is not there then, and what draws with it draws nothing, so this is the moment to go on with less: a lower
   * quality (`setQuality`), a level let go of. **It is the browser that says so, and not every full card is told of**: one that is filled by everything together may only slow down, or lose the device (`onContextLost`).
   */
  onOutOfMemory(listener: () => void): void;

  /** `prepareMesh` for an instanced batch drawn in `material`, its own pipelines being its own. */
  prepareInstanced(
    batch: InstancedHandle,
    material: SurfaceMaterial<SurfaceTextureHandle> | null,
    options?: PrepareOptions,
  ): Promise<void>;

  /**
   * A 3D text object: one string, drawn as instanced glyph cubes over the scene.
   *
   * Create one per message slot and reuse it — `setText` is a no-op when the string has not
   * changed, and that skip is the difference between a free overlay and a per-frame upload.
   */
  createText(): TextHandle;

  /** Lay a string out. A no-op when it is the string already laid out. */
  setText(text: TextHandle, content: string): void;

  /**
   * A solid rectangle of cells, for a keycap or a backing plate — not a run of block glyphs,
   * which comes out striped and sized in whole glyph widths. See `TextLayout.setPlate`.
   */
  setPlate(text: TextHandle, widthCells: number, heightCells: number, bottomCell: number): void;

  /**
   * Draw a laid-out string over the scene.
   *
   * The viewport is the caller's rather than the drawing buffer's, because an overlay is
   * positioned in whatever box the caller is laying out in and that is not always the canvas.
   * `originY` is a baseline, measured from the top.
   */
  drawText(
    text: TextHandle,
    viewportWidth: number,
    viewportHeight: number,
    originX: number,
    originY: number,
    style: TextStyle,
    timeSec: number,
  ): void;

  /** Width of the string this handle currently holds. See `textWidthPx` for the static form. */
  textWidth(text: TextHandle, cellSize: number): number;

  /** Release a text object. Takes no context; see `Renderer.disposeScatter`. */
  disposeText(text: TextHandle): void;

  /**
   * A text label from an SDF font. Opt-in: a consumer that never calls this pays nothing,
   * which is what keeps `pixelFont.ts`'s no-asset promise true for everybody else.
   */
  createSdfText(): SdfTextHandle;

  /**
   * Lay a string out against a font, and retain the atlas `drawSdfText` will sample.
   *
   * The engine fetches nothing: `font` was parsed from a metrics document the caller already
   * had, and `atlas` is a texture the caller already uploaded through `createSurfaceTexture`.
   * A no-op, and no re-upload, when neither the text nor the style moved since the last call.
   */
  setSdfText(
    text: SdfTextHandle,
    font: SdfFont,
    atlas: SurfaceTextureHandle,
    content: string,
    style: SdfTextStyle,
  ): void;

  /**
   * Draw a laid-out SDF string into the scene, at `model`, against the frame's own
   * view-projection — the same one `drawMesh` uses. See `Renderer.drawSdfText`.
   */
  drawSdfText(text: SdfTextHandle, model: Float32Array, color: Vec3, opacity: number): void;

  /** Release an SDF text label. Takes no context; see `Renderer.disposeScatter`. */
  disposeSdfText(text: SdfTextHandle): void;

  /** Build a lattice of wind-borne debris. See `WindStreakHandle` for why it is opaque. */
  createWindStreaks(options?: Parameters<Renderer['createWindStreaks']>[0]): WindStreakHandle;

  /** Draw the wind, after the opaque scene. The engine decides whether the camera is under. */
  drawWindStreaks(
    streaks: WindStreakHandle,
    camera: Parameters<Renderer['drawWindStreaks']>[1],
    wind: Parameters<Renderer['drawWindStreaks']>[2],
    timeSeconds: number,
    tint: Vec3,
    env: Parameters<Renderer['drawWindStreaks']>[5],
  ): void;

  /** Release a lattice. Takes no context; see `Renderer.disposeScatter`. */
  disposeWindStreaks(streaks: WindStreakHandle): void;

  /** Scale one plume in a batch, 0 to hide it — a fire that is not always burning. */
  setPlumeScale(plumes: PlumeHandle, index: number, scale: number): void;

  /**
   * Lean one plume of a batch on a wind of its own, m/s along x and z beside the one `drawPlumes` is
   * given, as far as the batch's `windResponse` says; 0, 0 for none. Held until set again, and one
   * value a frame: a batch drawn twice in a frame leans the same way both times on WebGPU.
   */
  setPlumeWind(plumes: PlumeHandle, index: number, x: number, z: number): void;

  /**
   * A surface lit by nearby water. Null where the profile has water off or there are no sheets,
   * so a scene's own `drawCaustics(null, …)` guard reads the same on either backend.
   */
  createCaustics(sheets: Parameters<Renderer['createCaustics']>[0]): CausticsHandle | null;

  /** Add the water's light to an already-shaded scene. Draw after the opaque pass. */
  drawCaustics(
    caustics: CausticsHandle | null,
    camera: Parameters<Renderer['drawCaustics']>[1],
    timeSeconds: number,
    env: Parameters<Renderer['drawCaustics']>[3],
    windX?: number,
    windZ?: number,
    strength?: number,
  ): void;

  disposeCaustics(caustics: CausticsHandle | null): void;

  /**
   * Draw the rain, snow or hail of a `Precipitation`, and its splashes: after the opaque world and the sky, among what blends.
   * In as many views of a frame as are wanted, a mirror's too. It makes nothing and there is nothing to dispose of.
   */
  drawPrecipitation(
    what: Precipitation,
    camera: Parameters<Renderer['drawPrecipitation']>[1],
    env: Parameters<Renderer['drawPrecipitation']>[2],
  ): void;

  /** Build a flock of `count` birds. See `FlockHandle` for why it is opaque. */
  createFlock(count: number): FlockHandle;

  /** Draw a flock. Every bird's path comes from its index and the clock. */
  drawFlock(
    flock: FlockHandle,
    camera: Parameters<Renderer['drawFlock']>[1],
    timeSeconds: number,
    params: Parameters<Renderer['drawFlock']>[3],
    tint: Vec3,
    windX?: number,
    windZ?: number,
  ): void;

  /** Release a flock. Takes no context; see `Renderer.disposeScatter`. */
  disposeFlock(flock: FlockHandle): void;

  /** Build a batch for electrical arcs. `capacity` is in segments, not arcs. */
  createBolts(segmentCapacity: number, label?: string): BoltHandle;

  /** Draw a pool of arcs, after the opaque scene. */
  drawBolts(
    batch: BoltHandle,
    data: Parameters<Renderer['drawBolts']>[1],
    camera: Parameters<Renderer['drawBolts']>[2],
    env: Parameters<Renderer['drawBolts']>[3],
    timeSeconds: number,
    core: Vec3,
    edge: Vec3,
    widthM: number,
    coreGain: number,
    minWidthPerMetre?: number,
  ): void;

  /** Release a batch of arcs. Takes no context; see `Renderer.disposeScatter`. */
  disposeBolts(batch: BoltHandle): void;

  /**
   * Build a batch for a polyline. `capacity` is in segments, not points.
   *
   * There is no portable wide line: WebGL2 clamps `lineWidth` to one pixel on nearly every
   * driver and WebGPU has no line width at all, so a stroke is a triangle everywhere or it
   * is nowhere. See `Renderer.createLines`.
   *
   * **One handle, one polyline's geometry, for the frame it is drawn in.** Drawing a handle
   * more than once a frame with unchanged content is fine; drawing it more than once with
   * *different* content in the same frame is not — see `Renderer.createLines` for the reason,
   * which is backend-specific: WebGPU reads the last write only, WebGL2 reads whichever content
   * was current at each call. A consumer that wants several polylines whose geometry differs
   * within one frame needs several handles.
   */
  createLines(segmentCapacity: number, label?: string): LineHandle;

  /**
   * Draw a polyline, after the opaque scene.
   *
   * `widthM` is the stroke's own half-width and `minWidthPerMetre` the floor that keeps a
   * distant line above a pixel. `softness` widens the antialiased edge inward, as a fraction
   * of the half-width; zero is a clean edge. See `Renderer.drawLines`.
   *
   * **Segments that follow one another are drawn as one stroke**, each starting where the last ended,
   * which is what `setPolyline` writes: corners joined, round unless `stroke.join` says mitred or
   * bevelled; ends square at the last point unless `stroke.cap` says round, or square half a width
   * past it; and every pixel covered once, so a line at half opacity is one colour through its corners
   * and wherever it runs back over itself. `stroke.normal` lays it flat, a route on a floor.
   */
  drawLines(
    lines: LineHandle,
    data: Parameters<Renderer['drawLines']>[1],
    model: Parameters<Renderer['drawLines']>[2],
    camera: Parameters<Renderer['drawLines']>[3],
    env: Parameters<Renderer['drawLines']>[4],
    color: Vec3,
    widthM: number,
    opacity: number,
    softness?: number,
    minWidthPerMetre?: number,
    additive?: boolean,
    stroke?: LineStroke,
  ): void;

  /** Release a batch of line segments. Takes no context; see `Renderer.disposeScatter`. */
  disposeLines(lines: LineHandle): void;

  /** Base geometry plus placement in, handle out. See `ScatterHandle` for why it is opaque. */
  createScatter(base: MeshData, data: Parameters<Renderer['createScatter']>[1]): ScatterHandle;

  /** Draw every live instance of a batch this renderer made, in one call. */
  drawScatter(
    scatter: ScatterHandle,
    data: Parameters<Renderer['drawScatter']>[1],
    camera: Parameters<Renderer['drawScatter']>[2],
    env: Parameters<Renderer['drawScatter']>[3],
    windX: number,
    windZ: number,
    windGust: number,
    timeSeconds: number,
    trample?: Float32Array | null,
  ): void;

  /** Push changed instances. Only for batches that move; foliage is uploaded once. */
  uploadScatter(scatter: ScatterHandle, data: Parameters<Renderer['uploadScatter']>[1]): void;

  /** Release a batch this renderer made. Takes no context; see `Renderer.disposeScatter`. */
  disposeScatter(scatter: ScatterHandle): void;

  /**
   * Make a mesh drawable many times over, at up to `capacity` placements.
   *
   * **Takes a mesh already on the device**, unlike `createScatter`, which uploads its own base.
   * The geometry an instanced draw repeats is usually the expensive kind — a loaded model rather
   * than a blade of grass — and a second copy of it is the cost this exists to avoid.
   *
   * **One batch per mesh.** WebGL2 attaches the per-instance attributes to that mesh's own vertex
   * array, of which a mesh has one, so a second batch would rebind the attributes the first draws
   * through and place one batch's instances by the other's matrices. Refused, loudly.
   *
   * **What it gives up** is skinning and morphing on the instanced mesh: the joint attributes
   * want the two locations the matrix does, and a morph weight is per draw, so every instance
   * would wear one expression. Both are refused where the variant is built rather than dropped
   * quietly.
   */
  createInstanced(mesh: MeshHandle, capacity: number, options?: InstancedOptions): InstancedHandle;

  /**
   * Push placement and colour to the device. Only `data.count` instances are written.
   *
   * Called per frame for a batch that moves, exactly as `uploadScatter` is for one that does.
   * Allocates nothing: the staging array belongs to the batch.
   */
  uploadInstanced(batch: InstancedHandle, data: MeshInstances): void;

  /**
   * Draw every live instance of a batch, in one call and one material.
   *
   * The material is whatever `setMaterial` and the surface setters last established, exactly as
   * for `drawMesh` — which is the point: a batch spends **one** slot of the frame's material ring
   * where the same meshes drawn individually spend one each.
   */
  drawInstanced(batch: InstancedHandle, data: MeshInstances): void;

  /**
   * The blended twin, for an instanced mesh whose material is not opaque.
   *
   * Takes the same options as `drawTranslucentMesh` and for the same reasons — a set of blended
   * surfaces that all write depth rejects itself, so a model whose interior is glass wants
   * `depthWrite: false` here as much as it does there.
   */
  drawTranslucentInstanced(
    batch: InstancedHandle,
    data: MeshInstances,
    opacity: number,
    options?: TranslucentMeshOptions,
  ): void;

  /** Release a batch. The mesh it was attached to is the caller's and is not released. */
  disposeInstanced(batch: InstancedHandle): void;

  /** Build a body of water. See `WaterHandle` for why it is opaque. */
  createWater(resolution?: number, nearExtent?: number, farHalfExtent?: number): WaterHandle;

  /**
   * Draw a body of water this renderer made, after the opaque scene. It is seen through and leaves the depth as it was, so what
   * else is seen through, such as a beam, smoke or sparks, comes after it and is drawn over it, wherever that stands.
   */
  drawWater(
    water: WaterHandle,
    camera: Parameters<Renderer['drawWater']>[1],
    timeSeconds: number,
    settings: Parameters<Renderer['drawWater']>[3],
    env: Parameters<Renderer['drawWater']>[4],
    windX?: number,
    windZ?: number,
  ): void;

  /** Release a body of water. Takes no context; see `Renderer.disposeScatter`. */
  disposeWater(water: WaterHandle): void;

  /** Build a plume batch from placements and a named material. */
  createPlumes(
    plumes: Parameters<Renderer['createPlumes']>[0],
    options: Parameters<Renderer['createPlumes']>[1],
  ): PlumeHandle;

  /** Draw a plume batch, after the opaque scene. */
  drawPlumes(
    plumes: PlumeHandle,
    camera: Parameters<Renderer['drawPlumes']>[1],
    timeSeconds: number,
    env: Parameters<Renderer['drawPlumes']>[3],
    windX?: number,
    windZ?: number,
    originX?: number,
    originY?: number,
    originZ?: number,
  ): void;

  /** Release a plume batch. */
  disposePlumes(plumes: PlumeHandle): void;

  /**
   * Build a particle pool from a capacity and a named material.
   *
   * **`reuse` is re-typed here, and it has to be.** `ParticleBatchOptions.reuse` names the
   * concrete `ParticleBatch`, so the surface handed back a `ParticleHandle` from this very
   * method and then refused to accept it — a consumer that had done everything else right
   * could not share a program without holding the WebGL2 class it had just been moved off.
   * That is the same defect as the one that pinned callers to `Renderer` itself, arrived at
   * from the input side.
   *
   * **WebGPU ignores it, and that is correct rather than a gap.** Its pipelines are cached on
   * `particle:${material}:${blend}` — exactly what decides the program — so pools that would
   * have shared one already do. WebGL2 still needs telling, and still checks that the two
   * materials match.
   */
  createParticles(
    capacity: number,
    options: Omit<Parameters<Renderer['createParticles']>[1], 'reuse' | 'texture'> & {
      readonly reuse?: ParticleHandle;
      /** A `'sprite'`'s image. Re-typed to the handle for `reuse`'s reason. */
      readonly texture?: SurfaceTextureHandle;
    },
  ): ParticleHandle;

  /** Draw a pool's live particles, after the opaque scene. */
  drawParticles(
    batch: ParticleHandle,
    data: Parameters<Renderer['drawParticles']>[1],
    camera: Parameters<Renderer['drawParticles']>[2],
    env: Parameters<Renderer['drawParticles']>[3],
    timeSeconds: number,
  ): void;

  /**
   * Draw a pool's particles from a buffer a caller's own compute wrote (`registerCompute`), where
   * they lie: the pool's material, blend, flipbook and fades, its instance stream the caller's
   * buffer. WebGPU only; WebGL2 says so once and draws nothing. Not sorted. See `DeviceParticles`
   * for the layout.
   */
  drawDeviceParticles(
    batch: ParticleHandle,
    particles: DeviceParticles,
    camera: Parameters<Renderer['drawParticles']>[2],
    env: Parameters<Renderer['drawParticles']>[3],
    timeSeconds: number,
  ): void;

  /** Release a particle pool. */
  disposeParticles(batch: ParticleHandle): void;

  /** Draw a wet film over geometry, using a handle as the surface it lies on. */
  drawFilm(
    mesh: MeshHandle,
    camera: Parameters<Renderer['drawFilm']>[1],
    timeSeconds: number,
    env: Parameters<Renderer['drawFilm']>[3],
    sheen: number,
    options?: Parameters<Renderer['drawFilm']>[5],
  ): void;

  /**
   * Light the scene from an environment it did not photograph.
   *
   * Takes the equirectangular image rather than six faces, so the renderer converts at its own
   * probe size and a caller cannot hand it faces of the wrong dimension. Downstream of the cube
   * this is exactly a bake: the same prefilter, the same spherical-harmonic projection.
   *
   * Answers `false` and says why when the profile has no probe — `reflectionProbeSize` defaults to
   * zero, so a consumer that never asked for one gets a refusal in words rather than an
   * environment that silently did nothing.
   */
  setEnvironmentImage(
    image: {
      readonly width: number;
      readonly height: number;
      readonly data: Float32Array;
    },
    options?: ProbeBakeOptions,
  ): boolean;

  /** Draw a volume of light along the view ray, using a handle as its bounding geometry. */
  drawLightVolume(
    mesh: MeshHandle,
    model: ReadonlyMat4,
    camera: Parameters<Renderer['drawLightVolume']>[2],
    strength: number,
    reachM: number,
    spread: number,
    options?: Parameters<Renderer['drawLightVolume']>[6],
  ): void;

  /**
   * Geometry in, handle out. Widened for the reason `MeshHandle` explains: `Mesh` is nominal.
   *
   * The second member the derivation could not carry, and found the same way as the first —
   * by a second backend failing to compile against it rather than by anybody noticing.
   */
  createMesh(data: MeshData, options?: MeshOptions): MeshHandle;

  /**
   * Geometry in, handle out — but the geometry lands over as many frames as the caller gives it.
   *
   * **What this is for.** A game streaming a world in squares held a 4 ms frame budget and
   * honoured it exactly, for the half of the work it owned. The other half was one `createMesh`
   * per material group, about two dozen a square, all of them in whichever frame the build
   * happened to finish in and outside every budget. Attributed in the browser over a drive into
   * a town, every frame over 50 ms was `createMesh` and nothing else, and disposal and
   * bookkeeping never reached 2. Spreading a square across its groups would not have been
   * enough: one group was 248,928 of that square's 367,542 triangles, so the group itself had to
   * become divisible, and `createMesh` is where that is decided.
   *
   * Drive `upload` under a frame budget — `StepBudget` is the pump built for it — and the
   * geometry arrives over as many frames as that allows. A mesh of *n* chunks takes exactly *n*
   * calls, and the call that returns `done` is the one that does the last of the work.
   *
   * **A mesh that has not finished arriving is not drawn.** `complete` says so, and `drawMesh`,
   * `drawTranslucentMesh` and `drawLightVolume` skip it in silence. Drawing what had landed was
   * the alternative and is worse — a mesh whose triangle count grows over several frames is a
   * stranger artefact than a square that is briefly absent, and it is the direction a streaming
   * consumer already treats as safe. So a consumer that never drives the iterator gets a mesh
   * that never appears, not a fan of triangles through the origin.
   *
   * **A lost device or context ends the upload.** The iterator reports `done` and the mesh stays
   * incomplete, which is the pair that distinguishes an abandoned upload from a finished one.
   * There is no way to detect a half-uploaded mesh from the outside, so the engine says what it
   * does rather than leaving a consumer to guess.
   *
   * What is paid up front and not spread: validation, the bounds, the buffer allocations and the
   * pipeline warming. The bounds are the deliberate one — a streamer places and culls a region
   * from them before a byte of it has landed.
   */
  createMeshIncremental(data: MeshData, options?: MeshOptions): IncrementalMeshHandle;

  /**
   * Meshes this renderer already holds as one mesh, in order, their vertices copied on the device.
   *
   * What a loader wants that draws each part as it arrives and everything alike as one once they all
   * have: the vertices are packed and sent once rather than twice. `data` is what each was made from,
   * in the same order, for its indices and its bounds. The members are untouched and still the
   * caller's to dispose.
   *
   * **Null where they cannot be**: one carries an attribute another does not, or the same attribute
   * stored another way (`vertexPacking.ts`), or one is dynamic, morphed or still arriving. Join the data
   * then, with `concatMeshes`, which fills in what a member lacks.
   */
  joinMeshes(members: readonly MeshHandle[], data: readonly MeshData[]): MeshHandle | null;

  /**
   * Rewrite a mesh's positions, and its normals where the caller has them.
   *
   * **What this exists for is cloth**, and it is a gap the engine shipped with: `ClothBody` has
   * been in `@driftengine/physics` since 2.9 and nothing could draw its output. A mesh was
   * immutable, so a deforming surface could only be drawn by recreating it every frame — a GPU
   * buffer allocation per frame, which the frame rules forbid — or by splitting it into rigid
   * quads with a matrix each, which caps the resolution at the number of draw calls a consumer
   * can afford. A consumer found it by trying to hang a banner.
   *
   * **Only positions and normals.** Emissive and the rest describe what a surface *is* and do not
   * change because it bent; rewriting them every frame would be uploading unchanged bytes. Colour
   * is the exception a consumer found, a surface shaded again every frame without moving, and it
   * has `updateMeshColors` of its own rather than a place here, so a rewrite of either sends only
   * what changed. The vertex *count* is fixed: the index buffer, the pipeline and every other
   * attribute are sized against it, and an update of a different size is refused naming both.
   *
   * The mesh must have been created with `{ dynamic: true }`. That is not ceremony — it decides
   * the buffer hint on one backend and what has to be kept on the other, and a mesh that never
   * deforms should pay for neither.
   *
   * `bounds` is the box it is in now, for whoever knows it: it is what the mesh is culled by, and it is measured over all of the positions,
   * twice, where it is left out. One that is too small has the mesh culled while it is still seen.
   */
  updateMesh(
    mesh: MeshHandle,
    positions: Float32Array,
    normals?: Float32Array,
    bounds?: Bounds,
  ): void;

  /**
   * Rewrite a mesh's colours, three floats a vertex, linear as `MeshData.colors` is.
   *
   * **For a surface whose colour changes while it stays where it is**: ground shaded with its
   * distance from a moving camera, a heat map, a tile lit by a game's own rules. Without it such a
   * surface is made again as a new mesh every frame, which is a buffer allocated and let go each
   * frame on both backends and every pipeline it draws with looked up again.
   *
   * The mesh must have been created with `{ dynamicColors: true }`, which gives the colours a buffer
   * of their own; any other is refused in words. Nothing else moves: not the positions, not the
   * bounds, and no motion vector, since a colour does not move. A different vertex count is refused
   * naming both.
   */
  updateMeshColors(mesh: MeshHandle, colors: Float32Array): void;

  /** Draw a handle this renderer made. Passing one from the other backend is a caller error. */
  drawMesh(
    mesh: MeshHandle,
    model: ReadonlyMat4,
    depthLayer?: number,
    tint?: Vec3 | null,
    /**
     * Where this mesh's surface was last frame, for a reconstruction's motion target: a `Mover`,
     * or last frame's model matrix.
     *
     * **A `Mover` is the ordinary answer.** Make one per moving object with `createMover()` and pass
     * it with every draw of that object; the renderer keeps last frame's model and, for a skinned
     * draw, last frame's palette. A matrix still works exactly as it always has: the *model* matrix
     * this mesh was drawn with last frame, not a velocity, so a rotation and a scale are as correct
     * as a translation. Null and omitted mean the same thing: the camera's motion, derived from the
     * depth, which is exactly right for anything that did not move and wrong in proportion to how
     * far a mover moved.
     *
     * **Read by a reconstruction on WebGPU, and by `temporalAa` on WebGL2**, which draws the movers
     * again into a motion target at the end of the frame (`backend/webgl2/motionTarget.ts`). A mover
     * drawn twice in one frame is two objects wearing one identity: the second draw is warned about
     * once and records no motion.
     * Instanced batches and meshes rewritten with `updateMesh` need none — the batch and the mesh
     * are their own identity.
     */
    previousModel?: ReadonlyMat4 | Mover | null,
  ): void;

  /** Release the geometry behind a handle. */
  disposeMesh(mesh: MeshHandle): void;

  /**
   * Draw a handle with blending, back to front against what is already there.
   *
   * Lit and fogged by default; `options` can turn either off, independently — see
   * `TranslucentMeshOptions` and `Renderer.drawTranslucentMesh` for what each means and why
   * a caller might want one without the other. Both backends read the same defaults, so a
   * call with no fourth argument draws exactly as it did before this existed.
   *
   * `depthWrite` and `depthLayer` are the two that decide how a *set* of blended surfaces
   * resolves against itself: whether this draw claims the depth buffer, and which of two
   * coplanar surfaces wins where they coincide. Per-draw state on WebGL2 and pipeline state on
   * WebGPU, and the same depth either way — `depthOffsetForLayer` is the one decision both read.
   */
  drawTranslucentMesh(
    mesh: MeshHandle,
    model: ReadonlyMat4,
    opacity: number,
    options?: TranslucentMeshOptions,
  ): void;

  /**
   * Widened, because this is the one member that cannot cross as it stands.
   *
   * `GpuTimer` is a `WebGLQuery` pool. Left derived, it would oblige a WebGPU renderer to
   * produce one, which it cannot do and should not fake. Every other member of this surface
   * is already backend-neutral; the audit that established that is worth repeating before
   * anything else is overridden here, because each override is a place the two backends are
   * allowed to differ and therefore a place the compiler stops helping.
   */
  readonly gpuTimer: FrameTimer;
};

/** Which backend is actually drawing. Reported, never inferred. */
export type RenderBackend = 'webgl2' | 'webgpu';

/**
 * Whether this backend can be driven from buffers the GPU itself wrote.
 *
 * **A fact about the backend, not a method on this surface, and that is the finding rather than
 * the shortcut.** Indirect execution needs a render or compute pass encoder, and both are already
 * in the hands of the code that would use them: `PassContext` hands a contributed pass the
 * `GPURenderPassEncoder`, and `ComputeDefinition.dispatch` hands a definition the
 * `GPUComputePassEncoder` while saying in as many words that the workgroup count is the
 * definition's and does not cross this surface. A `drawIndexedIndirect` here would be a second
 * way to reach an encoder a caller already holds.
 *
 * So what is missing is not a verb. It is an answer to *may I*, which a GPU-driven pipeline has
 * to ask before it builds an argument buffer nothing can consume.
 *
 * **WebGL2 is a refusal rather than an omission.** It has no compute stage to write an argument
 * buffer and no indirect draw to read one. Emulating it means reading the buffer back to the
 * processor and issuing the draws from there, which is slower than the ordinary path it would be
 * pretending to replace — so this reports false and the GPU-driven pipeline is WebGPU-only.
 */
export function indirectSupport(backend: 'webgl2' | 'webgpu'): boolean {
  return backend === 'webgpu';
}
