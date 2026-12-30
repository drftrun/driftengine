/*! DriftEngine | Copyright 2026 Drift Technologies | Apache-2.0 | https://github.com/drftrun/driftengine */
/**
 * `@driftengine/hair` — hair that is drawn hair by hair, for what is seen near by.
 *
 * **The barrel is the contract.** Anything not exported here is private to this package, whatever its file permissions suggest.
 *
 * It reaches the frame through `registerPass`, owns its shaders and its buffers, and a game that never imports it carries none of it. It asks
 * for WebGPU, and says so in words where there is none.
 */
export type { HairLocks, HairShape } from './locks.ts';
export type { GrowOptions, Hairs } from './grow.ts';
export { growHairs, placeOfHair } from './grow.ts';
export type { HairMotionOptions, HairSolids } from './motion.ts';
export { HairMotion } from './motion.ts';
export type { HairSheetOptions } from './sheet.ts';
export { tieLocks, tiedJoints } from './tied.ts';
export type { HairEye, HairLook } from './frame.ts';
export { ORDINARY_HAIR } from './frame.ts';
export type { HairDetail } from './detail.ts';
export { detailOf } from './detail.ts';
export { hairShell, moveShell } from './shell.ts';
export type { DeepCards, DeepOptions } from './deep.ts';
export { hairDepth, withHairDepth } from './deep.ts';
export type { CardMesh } from './cards.ts';
export { HairCards } from './cards.ts';
export type { HairOptions } from './hair.ts';
export { Hair, hairRefusal } from './hair.ts';
export type { Haircut, HeadToGrow } from './cut.ts';
export { growCut, hairlineAt } from './cut.ts';
export type { CombOptions } from './combed.ts';
export { combed } from './combed.ts';
export type { HairFollowers, HairMoves } from './led.ts';
export { ledBy } from './led.ts';
