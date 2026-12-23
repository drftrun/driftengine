/**
 * The sun's shadow in its three layers, and a caster list that carries every kind of draw.
 *
 * A snippet, typechecked with the examples and quoted by the manual's shadows chapter.
 */
import { FULL_SHADOWS, computeLightMatrix } from '@driftengine/core';
import type {
  Environment,
  InstancedHandle,
  MeshHandle,
  MeshInstances,
  RendererApi,
  ShadowCasters,
  SurfaceTextureHandle,
} from '@driftengine/core';

// #region layers
/**
 * The still world is drawn into its layers only when the light's matrix moves, which it does in
 * whole texels; whatever moves is drawn into the dynamic layer every frame.
 */
export function sunShadows(
  renderer: RendererApi,
  env: Environment,
  still: ShadowCasters,
  moving: ShadowCasters,
): (x: number, y: number, z: number) => void {
  const matrix = new Float32Array(16);
  const drawnWith = new Float32Array(16);
  env.lightViewProj = matrix;
  env.shadowStrength = 0.85;

  return (x, y, z) => {
    env.shadowDepthSpan = computeLightMatrix(
      env.directionalDir,
      x,
      y,
      z,
      40,
      renderer.shadowMapSize,
      matrix,
    );
    if (matrix.some((value, i) => value !== drawnWith[i])) {
      renderer.beginShadowPass(matrix, 'static');
      renderer.drawShadowCasters(still);
      renderer.endShadowPass();
      renderer.beginShadowPass(matrix, 'static-peel');
      renderer.drawShadowCasters(still);
      renderer.endShadowPass();
      drawnWith.set(matrix);
    }
    renderer.beginShadowPass(matrix, 'dynamic');
    renderer.drawShadowCasters(moving);
    renderer.endShadowPass();
  };
}
// #endregion

// #region sink
/** One list for every kind of caster: a mesh, a cutout, a skinned figure and an instanced batch. */
export function townCasters(
  town: { house: MeshHandle; houseModel: Float32Array },
  hedge: { mesh: MeshHandle; model: Float32Array; leaves: SurfaceTextureHandle },
  hero: { mesh: MeshHandle; model: Float32Array; palette: Float32Array },
  trees: { batch: InstancedHandle; data: MeshInstances },
): ShadowCasters {
  return (sink) => {
    sink.mesh(town.house, town.houseModel);
    /* A cutout casts the leaves, not the card they are painted on. */
    sink.mesh(hedge.mesh, hedge.model, { albedo: hedge.leaves, cutout: 0.5 });
    /* The same palette the visible draw uses, or the shadow is the bind pose. */
    sink.skinnedMesh(hero.mesh, hero.model, hero.palette);
    sink.instanced?.(trees.batch, trees.data);
  };
}
// #endregion

// #region moving
/**
 * Whatever moves on a square of its own, six metres around the character, so its shadow is as
 * sharp as the map allows while the still world keeps a square wide enough for distant roofs.
 */
export function tightMovers(
  renderer: RendererApi,
  env: Environment,
  moving: ShadowCasters,
  around: readonly [number, number, number],
): void {
  computeLightMatrix(
    env.directionalDir,
    around[0],
    around[1],
    around[2],
    3,
    renderer.shadowMapSize,
    movingMatrix,
  );
  /* A small phone under WebGL2 may have no room for a second matrix: there, the still world's. */
  const through = renderer.movingSunMatrix ? movingMatrix : env.lightViewProj;
  renderer.beginShadowPass(through, 'dynamic');
  renderer.drawShadowCasters(moving);
  renderer.endShadowPass();
}

const movingMatrix = new Float32Array(16);
// #endregion

// #region near
/**
 * The ground round the camera from a second map of the same size: nine metres of it, with texels of
 * a centimetre, drawn with everything that casts. Inside its square it is read in place of the wide
 * one, and towards its border the two are mixed.
 */
export function sharpNearby(
  renderer: RendererApi,
  env: Environment,
  everything: ShadowCasters,
  before: readonly [number, number, number],
): void {
  if (!renderer.movingSunMatrix) return;
  /* The depth of the wide map, because what casts here may stand a long way towards the sun. */
  const depth = env.shadowDepthSpan / 2;
  const [x, y, z] = before;
  computeLightMatrix(env.directionalDir, x, y, z, 9, renderer.shadowMapSize, nearMatrix, depth);
  renderer.beginShadowPass(nearMatrix, 'near');
  renderer.drawShadowCasters(everything);
  renderer.endShadowPass();
}

const nearMatrix = new Float32Array(16);
// #endregion

// #region full
/** Everything the shadows have, or what the game had before: at any time, and from the next frame. */
export function showFullShadows(renderer: RendererApi, isFull: boolean): Promise<void> {
  return renderer.setQuality(
    isFull ? FULL_SHADOWS : { shadowFilterTaps: 8, directionalShadowMapSize: 2048 },
  );
}
// #endregion
