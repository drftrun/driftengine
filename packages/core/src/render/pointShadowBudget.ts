/**
 * Which point-shadow maps get to bake this frame, and in what order.
 *
 * Baking is six full passes over the static world per light, and the renderer used to
 * do every stale one in the frame it noticed. That is fine in the steady state, where
 * nothing is stale, and catastrophic on the frame it stops being true: walking into a
 * courtyard makes eight lights stale at once, which is 48 passes in one frame. Measured on
 * a fast machine at boot, that was two consecutive frames of 89 ms and 99 ms against an
 * 8.3 ms budget — the hitch about a second after a page load, and a smaller one each
 * time a new cluster of lamps comes into range.
 *
 * Spreading the same work over more frames costs nothing anybody can see. Eight lights
 * at two faces a frame is 24 frames, a fifth of a second at 120 Hz, during which
 * shadows resolve progressively instead of the whole game stopping.
 *
 * This module only decides the *order*. The renderer spends a face budget walking it,
 * because lights need different numbers of faces depending on how far through a bake
 * they already are.
 */

/**
 * Order the stale maps so the ones with nothing to show go first.
 *
 * A light whose map has never been baked contributes no shadow at all until it has one
 * (see `PointShadowSystem.bind`), so every frame it waits is a frame with a visibly
 * unlit lamp. A light that has merely drifted past the rebake tolerance is still
 * sampling a perfectly reasonable map from a few centimetres away, and can wait.
 * Serving the second kind first would hold a missing shadow hostage to a nearly
 * invisible correction.
 *
 * Within each group the caller's order is preserved, which is the shading pass's own
 * light order and therefore already sorted by how much each light matters.
 *
 * Writes into `out` and returns how many entries it wrote; allocation-free because this
 * runs every frame.
 */
export function planPointShadowBakes(
  /** 1 where the map at that slot needs baking. */
  stale: Uint8Array,
  /** 1 where the map at that slot already holds a usable image. */
  ready: Uint8Array,
  count: number,
  out: Int32Array,
  /**
   * 1 where this slot's map has gone stale on every recent frame.
   *
   * Optional: a caller that omits it gets the two-group order this had before.
   */
  chronic?: Uint8Array,
): number {
  let written = 0;
  // Never baked: nothing to sample until this lands.
  for (let slot = 0; slot < count && written < out.length; slot++) {
    if (stale[slot] === 1 && ready[slot] !== 1) out[written++] = slot;
  }
  // Baked but drifted: correcting an image that is already close to right.
  for (let slot = 0; slot < count && written < out.length; slot++) {
    if (stale[slot] === 1 && ready[slot] === 1 && chronic?.[slot] !== 1) out[written++] = slot;
  }
  /*
   * Last: the maps that will be stale again next frame whatever is done for them.
   *
   * A light that moves, or breathes its radius, invalidates its own map every frame — so
   * a bake buys it one frame and is owed again immediately. Ordered by the caller's
   * importance alone, which is all the drifted group above uses, such a light sits
   * permanently ahead of a static one that drifted once and would then stay correct for
   * an hour; it takes the spread budget forever and the static one never gets its
   * correction. Importance is the right tie-break between two maps that will *keep* what
   * they are given, and the wrong one when only one of them will.
   *
   * They are still served, and served in full when budget is left over, so a light that
   * settles catches up on the next frame. They simply cannot hold a settling light
   * hostage any more.
   *
   * This is the scheduling half of the problem only. Whether a light is *worth* a cubemap
   * at all — a floor-level marker, a lamp riding a camera, a creature standing inside
   * its own glow — is a question about the content, and `castsShadow` is where a consumer
   * answers it. No ordering can.
   */
  if (chronic !== undefined) {
    for (let slot = 0; slot < count && written < out.length; slot++) {
      if (stale[slot] === 1 && ready[slot] === 1 && chronic[slot] === 1) out[written++] = slot;
    }
  }
  return written;
}

/**
 * The shaded lights that also cast, each at its own place in the shaded list, and −1 at the place
 * of a light that does not.
 *
 * `castsShadow: false` says a light is not worth a cubemap. `selectPointLights` honours
 * that when it builds the *eligible* list, and that was taken for the whole promise — but
 * the shaded set is a different list, a caller hands it to `updatePointShadows` as the set
 * to bind, and a light in it was given a pool slot and baked whatever it had declared. So
 * the flag held for a lamp out of range and quietly failed for the one in front of you,
 * which is the only one whose bake is visible.
 *
 * It showed up as a shadow with nothing to throw it — a lamp that rides the camera
 * declines to cast for exactly that reason, and cast anyway.
 *
 * **The place is kept rather than the gap closed, because the place is the shader's index.** The
 * pool publishes each map under its light's position in this list, and the shader reads a light's
 * shadow at the light's position in the shaded one. Closing the gap made the two numberings
 * disagree after the first light that declined: every lamp shaded after it was published one
 * place down, the first on the declining light and each of the rest on its neighbour. A consumer
 * whose headlights decline, and are nearly always shaded first, could only keep its lamps honest by
 * dropping the shadows of every lamp ranked after them, and which lamps those were changed as the
 * car moved.
 *
 * Writes into `out` and returns how many places it wrote; allocation-free, because this runs
 * every frame.
 */
export function selectCastingLights(
  lights: readonly { castsShadow?: boolean }[],
  activeWorldIndices: Int32Array,
  activeCount: number,
  out: Int32Array,
): number {
  const count = Math.min(activeCount, out.length);
  for (let i = 0; i < count; i++) {
    const worldIndex = activeWorldIndices[i] ?? -1;
    out[i] = worldIndex >= 0 && lights[worldIndex]?.castsShadow !== false ? worldIndex : -1;
  }
  return count;
}

/**
 * How many consecutive frames a slot must be stale before it is treated as chronically so.
 *
 * A light that drifts past the rebake tolerance every frame — a wandering flame — would
 * otherwise take a bake every frame and starve everything else. Three frames is long enough
 * that a genuine move still rebakes promptly and short enough that a chronic one is demoted
 * before it has cost much.
 */
const CHRONIC_STALE_FRAMES = 3;

/**
 * How many faces a frame may draw: what the profile spreads them by, and in the first frame after a camera has cut as many as everything it shows can take.
 *
 * Spread over frames they arrive one lamp after another, which in a walk is a lamp coming into range and after a cut is the light in the picture changing.
 * What it gives up is one frame that costs what the profile was keeping from it, at the one moment when nobody is watching anything move. A game whose lamps are
 * too many for that hands the next shot's to `warmWorldIndices` before it cuts, and finds them drawn.
 */
export function facesFor(
  isCut: boolean,
  perFrame: number,
  mapCount: number,
  faceCount: number,
): number {
  return isCut ? Math.max(perFrame, mapCount * faceCount) : perFrame;
}

/** The per-slot scratch a bake round needs. Caller-owned; this runs every frame. */
export interface BakeScratch {
  readonly stale: Uint8Array;
  readonly ready: Uint8Array;
  readonly order: Int32Array;
  readonly chronic: Uint8Array;
  readonly staleRun: Uint8Array;
  readonly staleOwner: Int32Array;
}

export function createBakeScratch(pool: number): BakeScratch {
  return {
    stale: new Uint8Array(pool),
    ready: new Uint8Array(pool),
    order: new Int32Array(pool),
    chronic: new Uint8Array(pool),
    staleRun: new Uint8Array(pool),
    staleOwner: new Int32Array(pool).fill(-1),
  };
}

/** What a pool must expose for a bake round to be planned over it. */
export interface BakeablePool<M> {
  readonly pooledCount: number;
  readonly sampledCount: number;
  readonly liveMapCount: number;
  pooledLight(slot: number): number;
  mapForLight(lightIndex: number): M | undefined;
  liveOwner(slot: number): number;
  liveMap(slot: number): M | undefined;
}

/** The one thing a bake round cannot do itself: put six faces of a world into a cubemap. */
export type BakeFaces<M, L> = (map: M, light: L, casters: unknown, maxFaces: number) => number;

/** What a map must answer for staleness to be decided. */
export interface StaleCheck {
  hasBaked: boolean;
  matchesSource(
    x: number,
    y: number,
    z: number,
    range: number,
    near: number,
    sourceRadius: number,
    tolerance: number,
  ): boolean;
}

/** The light fields a bake round reads. */
export interface BakeableLight {
  x: number;
  y: number;
  z: number;
  radius: number;
  shadowNear: number;
  sourceRadius: number;
}

/**
 * Spend a frame's face budget across the pool, then refresh the live maps.
 *
 * **Every rule in here was bought with a measured frame and none of it is about a device.**
 * Bakes are spread rather than done the instant they are noticed, because walking into a courtyard
 * makes eight lights go stale at once — 48 passes over the static world in one frame, measured
 * at 89 ms and 99 ms in two consecutive frames against an 8.3 ms budget. A slot that has never
 * baked and is being *sampled* jumps the queue with the whole six, because a light with no
 * image contributes nothing and a partial cubemap is worse than none; one such jump a frame, so
 * a cluster coming into range cannot spend the whole budget at once. A slot that is stale every
 * frame is demoted after three, because a wandering flame would otherwise starve the queue.
 *
 * A second implementation of any of that is a backend whose shadows arrive at different moments
 * — which is not something a parity capture would attribute, because both frames look plausible.
 * Hence one function, and `bake` as the only thing either backend supplies.
 */
export function runPointShadowBakes<M extends StaleCheck, L extends BakeableLight>(
  pool: BakeablePool<M>,
  lights: readonly L[],
  facesPerFrame: number,
  liveFacesPerFrame: number,
  rebakeDistance: number,
  faceCount: number,
  scratch: BakeScratch,
  staticCasters: unknown,
  dynamicCasters: unknown,
  bake: BakeFaces<M, L>,
): void {
  /*
   * Across everything holding a slot, not only what is being shaded. A warm light baked now is
   * a light that joins the sampled set without a six-face bill — which is the on/off a lamp
   * used to make as it came into range.
   */
  const count = Math.min(pool.pooledCount, scratch.stale.length);
  for (let slot = 0; slot < count; slot++) {
    const lightIndex = pool.pooledLight(slot);
    const light = lightIndex >= 0 ? lights[lightIndex] : undefined;
    const map = lightIndex >= 0 ? pool.mapForLight(lightIndex) : undefined;
    const stale =
      light !== undefined &&
      map !== undefined &&
      !map.matchesSource(
        light.x,
        light.y,
        light.z,
        light.radius,
        light.shadowNear,
        light.sourceRadius,
        rebakeDistance,
      );
    scratch.stale[slot] = stale ? 1 : 0;
    scratch.ready[slot] = map !== undefined && map.hasBaked ? 1 : 0;

    /* The run is per borrower: a slot changing hands starts its patience over. */
    if (scratch.staleOwner[slot] !== lightIndex) {
      scratch.staleOwner[slot] = lightIndex;
      scratch.staleRun[slot] = 0;
    }
    /*
     * **The run decays rather than resetting, and it climbs past the threshold before it stops.**
     *
     * A light that wanders on a curve is not stale on *every* frame — near the turning points of
     * its travel it moves less in a frame than the rebake tolerance. When the run decided whether a
     * wanderer got its whole cube, a run that reset to zero dropped it back to two faces a frame
     * there, and the shadow stepped through the slow part of the wander: reported as a vibration
     * against a brazier. Every image-holding map is re-baked whole now, so the run only orders the
     * queue, and the hysteresis keeps a wanderer behind the lights that settle instead of letting
     * it jump ahead at every turning point.
     *
     * It climbs to twice the threshold, which keeps a light chronic for three quiet frames, and
     * decays one frame at a time so a light that genuinely settles rejoins the ordinary order.
     */
    const previous = scratch.staleRun[slot] ?? 0;
    const run = stale
      ? Math.min(previous + 1, CHRONIC_STALE_FRAMES * 2)
      : Math.max(previous - 1, 0);
    scratch.staleRun[slot] = run;
    scratch.chronic[slot] = run >= CHRONIC_STALE_FRAMES ? 1 : 0;
  }

  const planned = planPointShadowBakes(
    scratch.stale,
    scratch.ready,
    count,
    scratch.order,
    scratch.chronic,
  );

  let faces = facesPerFrame;
  let urgentSpent = false;
  /*
   * **A map that holds an image is re-baked whole or not at all**, and one being shaded may take a
   * whole cube a frame outside the budget to make that possible.
   *
   * Faces land in the layer the shader samples as they are drawn, and `planBake` publishes the
   * origin they were drawn from only with the last one. So a re-bake spread over frames is a cube
   * the shader reads from the old origin with part of it drawn from the new one — and a face is a
   * 90 degree frustum, so the part drawn from somewhere else is a straight-edged quadrilateral of
   * wrong shadow on the ground under the lamp. With the budget spent elsewhere it could hold for a
   * second and more. Reported under a brazier as a dark shape that came and went.
   *
   * A map with no image yet is not sampled until its sixth face lands (see
   * `PointShadowSystem.bind`), so it still fills a few faces a frame, and a cold one being shaded
   * still jumps the queue with all six.
   *
   * The allowance used to be for a *chronically* stale light only — a wandering flame — whose
   * dribbled cube published a new origin once every third frame, so its shadow stepped at 20 Hz
   * where the flame wanders about once a second: reported as motion that was "really fast, not
   * smooth, snappy, and unrealistic". Any shaded light is owed the same now, because a cube read
   * part-way is wrong in the same place for the same reason whether or not it will be stale again.
   *
   * **Bounded to one light, and it has to be.** Eight braziers each taking six passes is the 48
   * passes and 89 ms `pointShadowFacesPerFrame` exists to prevent. The first in the plan's order
   * takes it, and `planPointShadowBakes` puts the lights that settled ahead of the ones that never
   * do, so a flame refining its image cannot hold a correction hostage. The rest keep sampling a
   * complete image from a few centimetres away until their turn, which is the trade
   * `pointShadowRebakeDistance` already makes. A warm map, held but not shaded, is re-baked when a
   * whole cube fits the budget or once it is shaded, and not before.
   *
   * **What would make it wrong** is a caster set heavy enough that six passes over it does not fit
   * the frame. Measured against a game whose whole static world is about 8,500 triangles in a
   * handful of draws; a world an order of magnitude heavier wants `pointShadowFacesPerFrame`
   * raised or this given up, and `gpuTiming` is how to tell which.
   */
  let refreshSpent = false;
  for (let i = 0; i < planned && faces > 0; i++) {
    const slot = scratch.order[i] ?? -1;
    /*
     * `pooledLight`, matching the loop that filled `stale`: resolving through the sampled list
     * here would bake the wrong light for every warm slot.
     */
    const lightIndex = slot >= 0 ? pool.pooledLight(slot) : -1;
    const light = lightIndex >= 0 ? lights[lightIndex] : undefined;
    const map = lightIndex >= 0 ? pool.mapForLight(lightIndex) : undefined;
    if (light === undefined || map === undefined) continue;

    const sampled = slot < pool.sampledCount;
    if (scratch.ready[slot] !== 1) {
      /* No image to spoil: a few faces a frame, or all six at once for one being shaded. */
      const urgent = sampled && !urgentSpent;
      if (urgent) urgentSpent = true;
      faces -= bake(map, light, staticCasters, urgent ? faceCount : faces);
      continue;
    }
    if (faces >= faceCount) {
      faces -= bake(map, light, staticCasters, faceCount);
      continue;
    }
    if (!sampled || refreshSpent) continue;
    refreshSpent = true;
    faces -= bake(map, light, staticCasters, faceCount);
  }

  /*
   * Live maps contain movers only and are composed with the static maps in the shader. A second
   * map exists only during an ownership crossfade.
   *
   * **Unlike a static map there is no staleness test to make** — the caster moved, that is what
   * makes it live — **but there does have to be a ceiling, and there was not one.** This loop
   * asked for the whole cubemap, per live map, every frame, outside `facesPerFrame` entirely.
   * Measured on the consumer and on three of the engine's seven demos: `pointShadow.face`
   * six times a frame, for ever, in scenes that were otherwise nine to fourteen passes. And
   * `LIVE_POINT_SHADOW_MAPS` is two with the second waking up during an ownership handoff, which
   * is precisely what running past a row of lamps is — so a courtyard paid twelve full passes over
   * the dynamic casters a frame, which is where "it is only slow in the courtyard" came from.
   *
   * The faces round-robin under the budget instead, so a mover's shadow finishes over two or
   * three frames rather than all inside one. What that costs is a shadow a frame or two behind
   * a character. What it bought back was the frame rate to see it at all.
   */
  let liveFaces = Math.max(1, liveFacesPerFrame);
  for (let slot = 0; slot < pool.liveMapCount && liveFaces > 0; slot++) {
    const owner = pool.liveOwner(slot);
    const light = owner >= 0 ? lights[owner] : undefined;
    const map = pool.liveMap(slot);
    if (light === undefined || map === undefined) continue;
    /* Never wider than the cube itself: asking for more is asking for faces that do not exist. */
    liveFaces -= bake(map, light, dynamicCasters, Math.min(liveFaces, faceCount));
  }
}
