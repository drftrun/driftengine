/*! DriftEngine | Copyright 2026 Drift Technologies | Apache-2.0 | https://github.com/drftrun/driftengine */
/**
 * Animation: skeletons, clips, poses, and the graphs over them.
 *
 * **Nothing here touches a GPU, and that is the boundary rather than an omission.**
 * `RendererApi` is a fixed surface a package cannot extend, so the palette upload and the skinned
 * draw live in core; this package produces a `Float32Array` and knows nothing about how it reaches
 * a shader. That line is also the determinism boundary `docs/ARCHITECTURE.md` §5 names: everything
 * in here is a pure function of a time the caller supplies, and nothing reads a clock.
 *
 * What it costs is that a consumer wanting skinned characters imports two packages rather than
 * one. What would make it wrong is a renderer surface a package could extend, which nothing
 * proposes and which `render/backend/api.ts` argues against at its own definition.
 */
export type { Joint } from './skeleton.ts';
export { Skeleton } from './skeleton.ts';
export type { Numbers, Pose } from './pose.ts';
export { createPose, restPose } from './pose.ts';
export { bindPose, invertedMatrix, matrixProduct, turnOfMatrix } from './bindPose.ts';
export { packPose, poseLanes, poseWidth, unpackPose } from './poseLanes.ts';
export type { AnimationClip, JointTrack, TrackPath } from './clip.ts';
export { sampleClip } from './clip.ts';
export type { RootMotion } from './rootMotion.ts';
export { createRootMotion, extractRootMotion, stripRootMotion } from './rootMotion.ts';
export { RigidAnimation, applyPoseToNode } from './rigid.ts';
export { addPose, blendPoses, setJoint } from './blend.ts';
export { BlendTree } from './blendTree.ts';
export type { BlendNode } from './blendTree.ts';
export { AnimationStateMachine } from './stateMachine.ts';
export type { AnimationState, AnimationTransition } from './stateMachine.ts';
export type { ReachOptions } from './ik.ts';
export { readTwoBone, solveTwoBone } from './ik.ts';
export type { AimOptions, ChainOptions } from './ikChain.ts';
export { solveAim, solveChain } from './ikChain.ts';
export type {
  BallLimit,
  HingeLimit,
  JointDirection,
  JointFollow,
  JointLimit,
  TwistGrid,
} from '@driftengine/drft';
export type { LimitMode } from './limits.ts';
export { JointLimits } from './limits.ts';
export type { PersonDegrees, PersonPart } from './personLimits.ts';
export { personLimits } from './personLimits.ts';
export type { ClipChecking, PastLimit } from './checkClip.ts';
export { checkClip, refuseClips } from './checkClip.ts';
export { JointFollowers } from './followers.ts';
export type { Shrunk, SkinChecking, Weighted } from './checkSkin.ts';
export { checkSkin } from './checkSkin.ts';
export type { CharacterBodyOptions, LetGo, LimbJoints, Lying } from './characterBody.ts';
export { CharacterBody } from './characterBody.ts';
export type { CutSkin } from './cutSkin.ts';
export { cutSkin } from './cutSkin.ts';
export type { JointRef, PersonJoints, SideJoints } from './alive/standing.ts';
export type { FeetNow, PutBack } from './alive/steadyFeet.ts';
export { SteadyFeet } from './alive/steadyFeet.ts';
export type { WeightNow } from './alive/limbWeight.ts';
export { LIMBS, LimbWeight } from './alive/limbWeight.ts';
export type { HeadNow } from './alive/awakeHead.ts';
export { AwakeHead } from './alive/awakeHead.ts';
export type { EaseAmounts, EaseNow, EaseSettings } from './alive/easyStance.ts';
export { EASE, EasyStance } from './alive/easyStance.ts';
export type { QuietNow, QuietSettings } from './alive/quietBody.ts';
export { QuietBody } from './alive/quietBody.ts';
export type { GripJoint } from './alive/quietArm.ts';
export type { QuietAmounts } from './alive/quietWaves.ts';
export { QUIET } from './alive/quietWaves.ts';
export { buildRetargetMap, retargetPose } from './retarget.ts';
export type { RetargetMap } from './retarget.ts';
export {
  sampleSpring,
  sampleSpringChain,
  springChainSettleSec,
  springSettleSec,
} from './spring.ts';
export type { SpringAnchor, SpringLink, SpringSettings } from './spring.ts';
export type { Another, Depth, Rest, TouchLimb, TouchOptions } from './touch/bodyTouch.ts';
export { BodyTouch, TOUCHES, TOUCHING_SHARE, restWeight } from './touch/bodyTouch.ts';
export type { TouchChecking, TouchFound } from './touch/checkTouch.ts';
export { checkTouch, settleClip } from './touch/checkTouch.ts';
export type { BodySolid, ClipRest } from '@driftengine/drft';
export type { FarHit, SolidOptions } from './touch/solid.ts';
export { bakeSolid, farAt } from './touch/solid.ts';
export { personHands } from './touch/personHands.ts';
