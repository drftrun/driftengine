/** Allocation-free selection and packing of point lights for a fixed shader budget. */

import {
  POINT_LIGHT_COS_INNER,
  POINT_LIGHT_COS_OUTER,
  BAKED_LIGHT_CHANNEL,
  DEFAULT_LIGHT_CHANNELS,
  lightChannelsOf,
  lightFalloffExponentOf,
} from './clusteredLights.ts';
import { MAX_POINT_LIGHTS, POINT_SHADOW_POOL } from './lightBudget.ts';
import { gatherLights } from './lightGrid.ts';
import type { LightGrid } from './lightGrid.ts';

export const DEFAULT_POINT_LIGHT_VIEW_RANGE = 180;

/**
 * How far out a light fades to nothing, in metres before its cull distance.
 *
 * One of the two boundaries a light can cross. The range is deliberately vast, so that
 * a light never surprises the player by switching on in front of them — and a vaster
 * range only helps if arriving at it is a ramp.
 */
const FADE_BAND_M = 40;

/**
 * How near the first excluded light has to be before the last chosen ones dim.
 *
 * The other boundary, and the one that actually flickers. A world carries more lights
 * than `MAX_POINT_LIGHTS`, so somebody is always last, and membership used to be a
 * step: the light holding the final slot contributed everything and the one behind it
 * nothing. Ordinary camera drift traded them, and both the light and its shadow
 * switched — reported, plainly, as lights that behave like on/off switches.
 *
 * Measured in a lamp-lit courtyard: six lamps and a brazier sit inside 8.7 m
 * against a budget of eight, and a gate's two lights are 12.52 m away *each*,
 * equidistant by construction. They straddle the cut, so exactly one of them was ever
 * rendered and which one flipped as the camera orbited: one post shadowed, the
 * identical one beside it bare.
 *
 * Hysteresis was tried here first and cannot fix this. A slower swap is still a swap
 * and the loser is still hard off, and worse, an incumbent's advantage puts the
 * newcomer's arrival *inside* the band rather than at its edge, so the crossfade it
 * was paired with reintroduced the pop it exists to remove. Fading against the
 * boundary subsumes it: at the tie both contenders are at nothing, so the trade is
 * free, and nothing is sticky because nothing visible is at stake.
 *
 * Three metres dims only what is genuinely contested. A row of lamps every twelve
 * metres never notices; two lights the same distance away always do. It is also long
 * enough at running pace to cover a six-face bake, so a light finishes its shadow map
 * while it is still too dim to show one.
 */
const CONTENTION_BAND_M = 3;

/**
 * Sort keys for the shadow list, which is ordered independently of the shaded one.
 *
 * **Float64, and ties broken by source index**, the shaded list's rule. These were single precision
 * compared against a double, so which of two lamps exactly as far away came first depended on
 * which way the distance happened to round — and on the order the lamps were met, which is what a
 * grid changes. Now the list is the same whatever order its candidates arrive in.
 */
const shadowRank = new Float64Array(POINT_SHADOW_POOL);

/**
 * Every light in range this frame, by source index and squared distance, before the nearest are
 * chosen. Grown when a world offers more than it has held, and never shrunk, so a frame allocates
 * only when the world has grown. Float64, so two lights a hair apart are ordered by their real
 * distances rather than by what survives a float's rounding.
 */
let candidateIndex = new Int32Array(64);
let candidateDistance = new Float64Array(64);

function growCandidates(needed: number): void {
  if (needed <= candidateIndex.length) return;
  const size = Math.max(needed, candidateIndex.length * 2);
  const index = new Int32Array(size);
  const distance = new Float64Array(size);
  index.set(candidateIndex);
  distance.set(candidateDistance);
  candidateIndex = index;
  candidateDistance = distance;
}

/** Whether candidate `a` goes before candidate `b`: nearer, or as near and offered first. */
function before(a: number, b: number): boolean {
  const da = candidateDistance[a] ?? 0;
  const db = candidateDistance[b] ?? 0;
  return da < db || (da === db && (candidateIndex[a] ?? 0) < (candidateIndex[b] ?? 0));
}

function swap(a: number, b: number): void {
  const index = candidateIndex[a] ?? 0;
  const distance = candidateDistance[a] ?? 0;
  candidateIndex[a] = candidateIndex[b] ?? 0;
  candidateDistance[a] = candidateDistance[b] ?? 0;
  candidateIndex[b] = index;
  candidateDistance[b] = distance;
}

/**
 * Move the `keep` nearest of the first `count` candidates into `[0, keep)`, in no order: a
 * quickselect, linear on average. The pivot is the median of three, which keeps a list that
 * arrives already sorted — a world laid out along the camera's path — away from the quadratic case.
 */
function chooseNearest(count: number, keep: number): void {
  let lo = 0;
  let hi = count - 1;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (before(mid, lo)) swap(mid, lo);
    if (before(hi, lo)) swap(hi, lo);
    if (before(hi, mid)) swap(hi, mid);
    swap(mid, hi);
    let store = lo;
    for (let at = lo; at < hi; at++) {
      if (before(at, hi)) {
        swap(at, store);
        store++;
      }
    }
    swap(store, hi);
    if (store === keep || store === keep - 1) return;
    if (store < keep) lo = store + 1;
    else hi = store - 1;
  }
}

/** Shell's gaps, after Ciura: what keeps a wide list from the square an insertion sort costs it. */
const GAPS = [132, 57, 23, 10, 4, 1];

/**
 * Sort the first `count` candidates nearest first. An insertion sort over gaps that close to one: a slot
 * budget is sixteen and the gaps do nothing for it, and a froxel table's is 320, where without them
 * this was the dearest part of choosing. `before` never calls two candidates equal, so the order is the
 * same whichever way it is reached.
 */
function sortCandidates(count: number): void {
  for (const gap of GAPS) {
    for (let at = gap; at < count; at++) {
      let back = at;
      while (back >= gap && before(back, back - gap)) {
        swap(back, back - gap);
        back -= gap;
      }
    }
  }
}

export interface PointLightSource {
  x: number;
  y: number;
  z: number;
  r: number;
  g: number;
  b: number;
  /** Distance in metres at which illumination falls to zero. */
  radius: number;
  /** Colour modulation amplitude; zero keeps a steady source. */
  flicker: number;
  /** Shadow cubemap near plane in metres. */
  shadowNear: number;
  /** Physical emitter radius in metres, used to derive penumbra width. */
  sourceRadius: number;
  /**
   * Where a spot points, as a world-space direction. Absent makes this a point light.
   *
   * Normalised here rather than trusted, because an un-normalised direction scales the cosine the
   * cone is compared against and shows as a cone of the wrong width — which reads as the angle
   * having been set wrong rather than as the vector.
   */
  dirX?: number;
  dirY?: number;
  dirZ?: number;
  /**
   * The cone's inner and outer half-angles in degrees. Full brightness inside the inner, nothing
   * outside the outer, a smooth edge between.
   *
   * **A narrow cone is not free**, and the cost is the shadow rather than the shading. A spot's
   * shadow takes a layer of the same octahedral array a point light's does, and that layer covers
   * the whole sphere — so a 45 degree cone uses about 15% of it, roughly 0.38 of the linear
   * resolution, and a 10 degree cone about 0.13. Comfortable for a lamp; visibly coarse for a
   * stage spotlight, which is the measurement that would justify giving spots a perspective map.
   */
  coneInnerDeg?: number;
  coneOuterDeg?: number;
  /**
   * Which photometric profile shapes this light, as a row of the atlas `setIesProfiles` uploaded.
   *
   * **Applies to a point light as well as a spot.** A bare bulb has a measured distribution too,
   * and a fixture's own profile is usually a better description of it than any cone. Absent, or
   * negative, is a light with no profile.
   */
  iesProfile?: number;
  /**
   * Whether this light is worth a shadow cubemap. Defaults to true.
   *
   * A light whose `radius` is animated invalidates its own map every frame —
   * `matchesSource` compares the range, because the range *is* the cube's far plane —
   * so it is perpetually stale and takes bake budget forever. With a fixed budget of a
   * couple of faces a frame, a handful of those starve every real lamp in the world,
   * and only the one nearest light ever finishes a bake.
   *
   * That is not hypothetical: pulsing floor markers animate a squared fade into
   * `radius` every frame, and a courtyard full of them left exactly one lamp casting.
   * They are floor lighting 35 cm off the deck and were never meant to cast at all.
   */
  castsShadow?: boolean;
  /**
   * Whether a DriftLight field also sums this light (`createLightField` sets it).
   *
   * Then the lit shader shades it exactly only where the choice is complete and lets the field's
   * summed light take over past it, so the light is never counted twice. Carried to the shader as
   * the sign of the light's weight, which both light paths already have: no new storage on a part
   * whose uniform budget has none to spare.
   */
  inLightField?: boolean;
  /**
   * Whether this light is in the baked pages. It then lights everything that has no page, a character and a door that swings,
   * and is left out on a surface whose page says that it holds lamps (`lightmapModel({ holds })`), so it is never counted twice.
   * Hand the choice's `channels` to `LitEnvironment.lightChannels` for it.
   */
  inLightmap?: boolean;
  /** The lighting channels it lights, a mask from 1 to 255: see `SurfaceMaterial.lightChannels`. 1 where absent. */
  channels?: number;
  /**
   * How the light fades with distance when it names its own way: `(1 - (d/R)^2)^n` with no distance
   * term, `R` its radius and `n` this. The usual falloff for a light without inverse-square
   * falloff, so a rig authored that way — a fill of brightness 160 across 164 m, a key at exponent
   * 8 — lights the space it was authored for rather than one that ends a few metres out. Absent or
   * 0, the frame's own falloff (`pointLightFalloff`), which is every light before 4.8.7.
   */
  falloffExponent?: number;
}

export interface PointLightBuffer {
  readonly positions: Float32Array;
  readonly colors: Float32Array;
  readonly radii: Float32Array;
  /**
   * Each selected light's emitter radius, in metres, packed beside its falloff radius.
   *
   * **A light has a size, and a highlight has to know it.** The shading treated every source as
   * a mathematical point, so its reflection in a polished surface was a point too: smaller than
   * a fragment, landing in some pixels and not their neighbours. That is the bright speckle a
   * dark glossy model shows under a close lamp, and it cannot be filtered away afterwards
   * because the information was never sampled. A real emitter subtends an angle, and a headlight
   * a few centimetres from a wing subtends a very large one.
   *
   * `sourceRadius` already said this and only the shadow pass was listening, which is why the
   * penumbra was right and the highlight was not.
   */
  readonly sourceRadii: Float32Array;
  /**
   * How many sources were offered this frame, against the `count` that won a slot.
   *
   * **Reported from outside, and it turned an afternoon into a glance.** A scene was submitting
   * 63 lights against a budget of 10, so the whole budget went to static scenery between 7 and
   * 23 metres away and the rig that answered the music never got a slot. Nothing flickered and
   * nothing warned, because the selection did exactly what it documents; the symptom reported by
   * a person was "the lights are poor", which leads nobody to a light budget. The count had to be
   * recovered by walking the array in a console.
   *
   * Reading it costs nothing and it is the only figure that makes the ratio visible: 63 offered
   * and 10 bound is a scene to prune, 12 offered and 10 bound is a scene that is fine.
   */
  considered: number;
  count: number;
  readonly sourceIndex: Int32Array;
  /**
   * How present each chosen light is, 0 to 1, against the two boundaries it can be
   * crossing: the edge of view range, and the budget cut it shares with the nearest
   * light that missed the set.
   *
   * Deliberately not folded into `colors`. Most of the shading is a colour multiply
   * and would not care, but the emissive term is not — a lit inlay is dimmed by
   * *whichever* lamp shadows it hardest, regardless of that lamp's colour, so a light
   * arriving at zero brightness would still switch a shadow onto the start line. The
   * weight has to reach the shader as itself.
   */
  readonly weights: Float32Array;
  /**
   * Three per slot: where a spot points, normalised. Zeroes for a point light.
   *
   * Filled for every slot rather than only for spots, because a slot keeps whatever the last light
   * to hold it wrote — and a stale direction on a light that is now a point is a cone pointing
   * somewhere it was never aimed.
   */
  readonly directions: Float32Array;
  /** Two per slot: the cosine of the inner cone angle, then of the outer. */
  readonly coneCos: Float32Array;
  /**
   * One per slot: the light's own falloff exponent, or 0 for the frame's falloff. See
   * `PointLightSource.falloffExponent`.
   */
  readonly falloffExponents: Float32Array;
  /** One a light: the channels it lights and whether it is baked, for `LitEnvironment.lightChannels`. */
  readonly channels: Float32Array;
  /** One per slot: a row of the photometric atlas, or −1 for a light with no profile. */
  readonly iesProfiles: Float32Array;
  /** Internal insertion-sort storage; exposed only to keep one flat object. */
  readonly scratchDistance: Float32Array;
  /**
   * The nearest `POINT_SHADOW_POOL` lights, nearest first — a superset of the shaded
   * ones, and the reason a light no longer pops when it enters the sampled set.
   *
   * Before the shadow pool every light owned a permanent cubemap, so being chosen for
   * shading meant the shadow was already correct. Borrowed maps broke that: joining
   * the set meant evicting somebody and baking six faces at two a frame. The pool has
   * always had four slots more than the shader can bind; these are the lights they are
   * for, kept baked *before* they are wanted.
   */
  readonly shadowIndex: Int32Array;
  shadowCount: number;
  /**
   * How far from the selection's centre the choice is complete for DriftLight field lights: a
   * point nearer than this is reached only by field lights chosen at full strength. A field light
   * left out at distance d reaching r first reaches d - r; one dimmed at the cut counts as left
   * out. At most the view range, past which nothing is chosen.
   */
  complete: number;
}

/**
 * A buffer for the selection to fill, sized to what the caller can actually bind.
 *
 * **`capacity` exists because clustered lighting can carry far more than the shader's uniform
 * arrays.** The froxel table takes up to `MAX_CLUSTERED_LIGHTS`, and this helper used to hand it
 * sixteen whatever a world offered — so the capability was real and unreachable through the one
 * path every consumer uses. A consumer with `RenderQuality.clusteredLights` on asks for a wider
 * buffer; everything else takes the default and is unchanged.
 *
 * **`scratchDistance` grows with it**, and that is not incidental: the shaded list is kept sorted
 * in it, so a buffer wider than the array holding its distances writes past the end. It was sized
 * from `POINT_SHADOW_POOL` because the pool happened to be the larger of the two.
 */
export function createPointLightBuffer(capacity: number = MAX_POINT_LIGHTS): PointLightBuffer {
  const shaded = Math.max(1, Math.floor(capacity));
  return {
    positions: new Float32Array(shaded * 3),
    colors: new Float32Array(shaded * 3),
    radii: new Float32Array(shaded),
    sourceRadii: new Float32Array(shaded),
    considered: 0,
    count: 0,
    sourceIndex: new Int32Array(shaded),
    weights: new Float32Array(shaded),
    directions: new Float32Array(shaded * 3),
    coneCos: new Float32Array(shaded * 2),
    falloffExponents: new Float32Array(shaded),
    channels: new Float32Array(shaded).fill(DEFAULT_LIGHT_CHANNELS),
    /* −1 rather than 0, because row 0 is a real fixture and a light that asked for none must not
       be shaped by whichever profile happened to load first. */
    iesProfiles: new Float32Array(shaded).fill(-1),
    scratchDistance: new Float32Array(Math.max(shaded, POINT_SHADOW_POOL)),
    shadowIndex: new Int32Array(POINT_SHADOW_POOL),
    shadowCount: 0,
    complete: 0,
  };
}

/**
 * Select nearest lights whose influence may still be visible and pack them in
 * shader order. The caller owns `out`; no sort arrays or temporary objects are
 * created in this per-frame path.
 *
 * **Two points, because the two lists answer two questions.** `x, y, z` is where the frame is
 * being *shaded* from — the camera — and it orders and culls the shaded list. `castX, castY,
 * castZ` is where whatever might *cast* is standing, and it orders and culls the shadow pool.
 * `AGENTS.md` had already decided which point the pool belongs to: *"a character's shadow only
 * has to exist near the light they are standing at"* — they, not the viewer.
 *
 * They were one argument until 2026-08-25, and a third-person camera is exactly where that
 * hurts: it sits behind its subject, so a fire the subject is standing next to got **no map at
 * all** whenever the camera was further from it than the fire's radius. The scene stayed
 * perfectly lit, which is why nobody could tell it from a bake that never ran.
 *
 * What it gives up: three more numbers on an already-long parameter list, spelled as numbers
 * rather than a vector to match the point above it. What would make it wrong: a consumer with
 * several casters far apart, which one point cannot describe — the pool would then want a set of
 * reference points and a rank over the nearest of them, which is a bigger change than this one
 * and is not what any consumer here has.
 *
 * The default is the shading point, so an existing caller selects bit-identically: `castX = x`
 * makes the distance the *same arithmetic on the same operands*, not merely a close number.
 */
export function selectPointLights(
  sources: readonly PointLightSource[],
  x: number,
  y: number,
  z: number,
  out: PointLightBuffer,
  timeSeconds = 0,
  viewRange = DEFAULT_POINT_LIGHT_VIEW_RANGE,
  castX = x,
  castY = y,
  castZ = z,
): void {
  choose(sources, null, sources.length, x, y, z, out, timeSeconds, viewRange, castX, castY, castZ);
}

/**
 * `selectPointLights` over a grid's sources, looking only at the lights near the eye: the same
 * choice, tie for tie, for a world of thousands of fixed lights that the plain scan would visit
 * every frame. See `lightGrid.ts` for why the result is the scan's exactly.
 */
export function selectGridLights(
  grid: LightGrid,
  x: number,
  y: number,
  z: number,
  out: PointLightBuffer,
  timeSeconds = 0,
  viewRange = DEFAULT_POINT_LIGHT_VIEW_RANGE,
  castX = x,
  castY = y,
  castZ = z,
): void {
  const count = gatherLights(grid, x, y, z, viewRange + grid.maxRadius);
  choose(
    grid.sources,
    grid.gathered,
    count,
    x,
    y,
    z,
    out,
    timeSeconds,
    viewRange,
    castX,
    castY,
    castZ,
  );
}

/** The choice itself, over every source or over the ones `visit` names, in source order. */
function choose(
  sources: readonly PointLightSource[],
  visit: Int32Array | null,
  visitCount: number,
  x: number,
  y: number,
  z: number,
  out: PointLightBuffer,
  timeSeconds: number,
  viewRange: number,
  castX: number,
  castY: number,
  castZ: number,
): void {
  out.count = 0;
  out.shadowCount = 0;
  /*
   * How many the shaded list holds, read off the buffer rather than from the shader's budget.
   * A caller that asked for a wider one gets it; the default is `MAX_POINT_LIGHTS` exactly.
   */
  const shadedCapacity = out.radii.length;
  /* Everything offered, whether or not it wins a slot or is even in range. See `considered`. */
  out.considered = sources.length;
  /*
   * The nearest light that did not make the set: the boundary the last chosen ones
   * fade against. `Infinity` while the world has fewer lights in range than the
   * shader binds, which is the case where nothing is contested and nothing dims.
   */
  let cutSq = Infinity;
  let candidateCount = 0;

  for (let visited = 0; visited < visitCount; visited++) {
    const sourceIndex = visit === null ? visited : (visit[visited] as number);
    const light = sources[sourceIndex];
    if (light === undefined) continue;
    /*
     * A light with no radius illuminates nothing, and it must not take a slot from
     * one that does. Consumers switch sources on and off by their radius — an oil
     * slick is dark until it catches, a floor marker until it is stood on — so a world
     * carries far more sources than it ever lights at once, and without this a
     * character standing among forty dark markers would have the braziers around them
     * pushed out of the buffer by markers emitting nothing.
     */
    if (light.radius <= 0) continue;
    const dx = light.x - x;
    const dy = light.y - y;
    const dz = light.z - z;
    const distanceSq = dx * dx + dy * dy + dz * dz;
    const cullDistance = viewRange + light.radius;
    if (distanceSq > cullDistance * cullDistance) continue;

    /*
     * Two lists, kept apart on purpose.
     *
     * The **shaded** list is the shader's nearest `MAX_POINT_LIGHTS`, culled at
     * `viewRange + radius` so a light fades out rather than cutting at its own edge.
     *
     * The **shadow** list is who gets a cubemap, and it uses a different, stricter
     * test: a light only qualifies inside its own radius, where the falloff
     * `1 - dist / radius` means it is actually lighting anything. That is `decb3a2`'s
     * rule — *"Acquisition now uses the same range test as release"* — which the pool
     * rewrite lost by driving slots from the shaded list instead. A lamp a hundred
     * metres away then takes a pool slot, thrashes it, and starves the lamp overhead
     * of the map it needs: flashing squares when that bug first shipped, shadows that
     * exist only near an emitter now.
     *
     * Sharing one sorted list is what made them drift apart, so they do not share one.
     */
    /*
     * A candidate for the shaded list. Which of them win is decided once every source has been
     * seen, below, rather than by keeping a sorted list as they arrive: see `chooseNearest`.
     */
    growCandidates(candidateCount + 1);
    candidateIndex[candidateCount] = sourceIndex;
    candidateDistance[candidateCount] = distanceSq;
    candidateCount++;

    /*
     * Inside its own radius, so it is lighting something and therefore has something
     * to cast. Nearest first, capped at the pool, and independent of whether the
     * shader had a slot left for it.
     *
     * **Measured from the caster and not from the camera**, and the guard and the rank read the
     * same point on purpose: reading two would fill the pool nearest-to-camera and then evict
     * the very lamp the subject is standing under, which is the shape of every pool bug this
     * file already carries a paragraph about.
     *
     * Computed unconditionally rather than behind `castX === x`. At the default the operands are
     * identical, so this is the same product of the same subtractions and the result is bit
     * identical — a branch would buy a few flops per light and cost the guarantee that a caller
     * who says nothing gets exactly what it got before.
     */
    // A light that animates its radius, or is simply not meant to cast, never takes
    // a slot: it would be stale every frame and starve the lamps that do cast.
    if (light.castsShadow === false) continue;
    const cx = light.x - castX;
    const cy = light.y - castY;
    const cz = light.z - castZ;
    const castDistanceSq = cx * cx + cy * cy + cz * cz;
    if (castDistanceSq >= light.radius * light.radius) continue;
    let shadowSlot = out.shadowCount;
    while (
      shadowSlot > 0 &&
      ((shadowRank[shadowSlot - 1] ?? 0) > castDistanceSq ||
        ((shadowRank[shadowSlot - 1] ?? 0) === castDistanceSq &&
          (out.shadowIndex[shadowSlot - 1] ?? -1) > sourceIndex))
    )
      shadowSlot--;
    if (shadowSlot >= POINT_SHADOW_POOL) continue;
    const lastShadow = Math.min(out.shadowCount, POINT_SHADOW_POOL - 1);
    for (let index = lastShadow; index > shadowSlot; index--) {
      shadowRank[index] = shadowRank[index - 1] ?? 0;
      out.shadowIndex[index] = out.shadowIndex[index - 1] ?? -1;
    }
    shadowRank[shadowSlot] = castDistanceSq;
    out.shadowIndex[shadowSlot] = sourceIndex;
    if (out.shadowCount < POINT_SHADOW_POOL) out.shadowCount++;
  }

  /*
   * The nearest `shadedCapacity` candidates, nearest first, and the nearest one left out.
   *
   * **Partitioned, then only the winners sorted.** This kept a sorted list as the sources arrived,
   * shifting fourteen fields a slot to make room, which is O(sources × slots): 3.2 ms a frame to
   * choose 320 of a courtyard's 10,000 candles, most of it moving lights that were then displaced.
   * A quickselect finds the winners in time linear in the sources and the sort touches only them,
   * and each winner is packed once. Ties go to the earlier source, as they did.
   */
  const chosen = Math.min(candidateCount, shadedCapacity);
  let complete = viewRange;
  if (candidateCount > shadedCapacity) {
    chooseNearest(candidateCount, shadedCapacity);
    for (let at = shadedCapacity; at < candidateCount; at++) {
      const distanceSq = candidateDistance[at] ?? Infinity;
      if (distanceSq < cutSq) cutSq = distanceSq;
      const left = sources[candidateIndex[at] ?? 0];
      if (left?.inLightField === true) {
        complete = Math.min(complete, Math.sqrt(distanceSq) - left.radius);
      }
    }
  }
  sortCandidates(chosen);
  for (let slot = 0; slot < chosen; slot++) {
    const sourceIndex = candidateIndex[slot] ?? 0;
    const light = sources[sourceIndex];
    if (light === undefined) continue;
    const distanceSq = candidateDistance[slot] ?? 0;
    out.scratchDistance[slot] = distanceSq;
    out.sourceIndex[slot] = sourceIndex;
    out.radii[slot] = light.radius;
    out.sourceRadii[slot] = Math.max(light.sourceRadius, 0);
    out.positions[slot * 3] = light.x;
    out.positions[slot * 3 + 1] = light.y;
    out.positions[slot * 3 + 2] = light.z;
    const scale = flickerScale(light, timeSeconds);
    out.colors[slot * 3] = light.r * scale;
    out.colors[slot * 3 + 1] = light.g * scale;
    out.colors[slot * 3 + 2] = light.b * scale;

    /*
     * **Normalised here rather than trusted**, because the cone is a comparison against a cosine
     * and an un-normalised direction scales that cosine — so a vector of length 2 gives a cone of
     * the wrong width, which reads as the angle having been set wrong rather than the vector.
     * A zero-length direction is a light that declared no cone, and it takes the open pair.
     */
    const dx = light.dirX ?? 0;
    const dy = light.dirY ?? 0;
    const dz = light.dirZ ?? 0;
    const length = Math.sqrt(dx * dx + dy * dy + dz * dz);
    const aimed = length > 1e-6 && light.coneOuterDeg !== undefined;
    const inverse = aimed ? 1 / length : 0;
    out.directions[slot * 3] = dx * inverse;
    out.directions[slot * 3 + 1] = dy * inverse;
    out.directions[slot * 3 + 2] = dz * inverse;
    if (aimed) {
      /*
       * Clamped so the inner edge never passes the outer. A caller that swaps them would
       * otherwise get `smoothstep` with its edges inverted, which is a cone that is dark in the
       * middle and bright at the rim — a picture nobody would attribute to two numbers being the
       * wrong way round.
       */
      const outerDeg = Math.min(89.9, Math.max(0, light.coneOuterDeg ?? 45));
      const innerDeg = Math.min(outerDeg, Math.max(0, light.coneInnerDeg ?? outerDeg * 0.75));
      out.coneCos[slot * 2] = Math.cos((innerDeg * Math.PI) / 180);
      out.coneCos[slot * 2 + 1] = Math.cos((outerDeg * Math.PI) / 180);
    } else {
      out.coneCos[slot * 2] = POINT_LIGHT_COS_INNER;
      out.coneCos[slot * 2 + 1] = POINT_LIGHT_COS_OUTER;
    }
    /*
     * The profile applies to a point light as readily as to a spot: a bare bulb has a measured
     * distribution too, and the arithmetic does not care whether a cone is also being applied.
     * Restricting it to spots would be a smaller feature for no saving.
     */
    out.iesProfiles[slot] = light.iesProfile ?? -1;
    out.falloffExponents[slot] = lightFalloffExponentOf(light.falloffExponent);
    out.channels[slot] =
      (lightChannelsOf(light.channels) & 255) +
      (light.inLightmap === true ? BAKED_LIGHT_CHANNEL : 0);
  }
  out.count = chosen;

  /*
   * How present each of them is, now that the set — and with it the boundary — is
   * known. A second pass over at most eight entries, which is why the cut can be a
   * fact about the whole frame rather than a guess made light by light.
   *
   * The two boundaries are independent and a light can be near both, so it takes
   * whichever says it is fainter.
   */
  const cut = Math.sqrt(cutSq);
  for (let index = 0; index < out.count; index++) {
    const distance = Math.sqrt(out.scratchDistance[index] ?? 0);
    const cullDistance = viewRange + (out.radii[index] ?? 0);
    const arriving = (cullDistance - distance) / FADE_BAND_M;
    const contested = (cut - distance) / CONTENTION_BAND_M;
    const field = sources[out.sourceIndex[index] ?? 0]?.inLightField === true;
    /*
     * **A field light does not fade in at the edge of the view range**, because the field is what
     * stands in for it past the choice: the fade exists so a light does not switch on in front of
     * the player, and a light the field sums was never off. Kept, it dimmed every light across a
     * short range, and a dimmed light is an incomplete one, so the field took over at the camera.
     */
    const weight = Math.max(0, Math.min(1, field ? contested : Math.min(arriving, contested)));
    out.weights[index] = field ? -weight : weight;
    if (field && weight < 1) complete = Math.min(complete, distance - (out.radii[index] ?? 0));
  }
  out.complete = Math.max(0, complete);
}

function flickerScale(light: PointLightSource, timeSeconds: number): number {
  if (light.flicker <= 0) return 1;
  const phase = light.x * 0.7 + light.z * 1.3;
  const wobble =
    Math.sin(timeSeconds * 11.3 + phase) * 0.55 + Math.sin(timeSeconds * 27.7 + phase * 2.1) * 0.45;
  return 1 + light.flicker * wobble;
}
