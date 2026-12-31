/**
 * Hair beyond the one head of `examples/hair`: short hair that swings as well, a head of thousands of wisps, and cards that swing by the locks.
 *
 * A snippet, typechecked with the examples and quoted by the manual's hair chapter.
 */
import { createBounds } from '@driftengine/core';
import type { MeshData, RendererApi } from '@driftengine/core';
import { Hair, HairCards, hairShell, moveShell, withHairDepth } from '@driftengine/hair';
import type { HairLocks, HairMotion, HairSolids } from '@driftengine/hair';

// #region swing
/** A crop that moves as its wearer does, and not only stands there. */
export function crop(locks: HairLocks): Hair {
  return new Hair(locks, { motion: { swing: 0.5 } });
}
// #endregion

// #region depth
/** Cards that are darker where other hair lies over them, whoever made them. */
export function headOfCards(renderer: RendererApi, cards: MeshData) {
  return renderer.createMesh(withHairDepth(cards), { label: 'hair' });
}
// #endregion

// #region guides
/** Thousands of wisps, of which a few hundred are worked out. The rest go after these, and only these cast a shadow. */
export function fullHead(renderer: RendererApi, wisps: HairLocks) {
  const hair = new Hair(wisps, { motion: { guides: 400 } });
  const { motion } = hair;
  const shade = hairShell(wisps, [0, 0, 0], motion.guides);
  const caster = renderer.createMesh(shade, { dynamic: true });
  const box = createBounds();
  return {
    hair,
    caster,
    /** In each frame, before it begins. */
    step(head: Float32Array, dtSec: number, solids: HairSolids): void {
      hair.move(head, dtSec, solids);
      if (!motion.hasMoved) return;
      moveShell(shade, wisps, motion, motion.guides, box);
      /* In shadow maps alone, which ask for no normals; and where it is was found on the way. */
      renderer.updateMesh(caster, shade.positions, undefined, box);
    },
  };
}
// #endregion

// #region cards
/** Cards that go where the locks go. `dynamic`, because their places are handed over again whenever they moved. */
export function swingingCards(renderer: RendererApi, locks: HairLocks, mesh: MeshData) {
  const cards = renderer.createMesh(mesh, { dynamic: true });
  const swinging = new HairCards(locks, mesh);
  return {
    cards,
    /** In each frame, before it begins. */
    step(motion: HairMotion, head: Float32Array, dtSec: number, solids: HairSolids): void {
      motion.step(head, dtSec, solids);
      if (swinging.move(motion, mesh)) renderer.updateMesh(cards, mesh.positions, mesh.normals);
    },
  };
}
// #endregion
