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
export { sampleClip, sampleHeld } from './clip.ts';
export type { RootMotion } from './rootMotion.ts';
export { createRootMotion, extractRootMotion, stripRootMotion } from './rootMotion.ts';
export { RigidAnimation, applyPoseToNode } from './rigid.ts';
export { addPose, blendPoses, setJoint } from './blend.ts';
export { LimbBlend } from './limbBlend.ts';
export type { BlendedLimb } from './limbBlend.ts';
export { BlendTree } from './blendTree.ts';
export type { BlendNode } from './blendTree.ts';
export { AnimationStateMachine } from './stateMachine.ts';
export type { CutOptions, Standing } from './carryOver.ts';
export { CarryOver } from './carryOver.ts';
export type { MirrorOptions } from './mirrorClip.ts';
export { mirrorClip, otherSides } from './mirrorClip.ts';
export type { BuiltJoints, OtherBody } from './sameBody.ts';
export { otherBody } from './sameBody.ts';
export { Settling, overBy, settle } from './settling.ts';
export type { CarryGoalOptions, GoalNow } from './carryGoal.ts';
export { CarryGoal } from './carryGoal.ts';
export type { EvenOptions, StandsFrom } from './alive/evenAhead.ts';
export { EvenAhead } from './alive/evenAhead.ts';
export type { AnimationState, AnimationTransition } from './stateMachine.ts';
export type { ReachOptions } from './ik.ts';
export type { ReachLacks } from './ikKept.ts';
export { BendSide, readTwoBone, solveTwoBone } from './ik.ts';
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
export { freeAxes } from './freeAxes.ts';
export type { FreeAxis } from './freeAxes.ts';
export { checkClip, refuseClips } from './checkClip.ts';
export type {
  ShownBody,
  ShownChecking,
  ShownFault,
  ShownMove,
  ShownNow,
  ShownPlay,
  ShownRate,
} from './checkShown.ts';
export { SHOWN_RATES, checkShown, checkShownMoves, unevenPictures } from './checkShown.ts';
export { JointFollowers } from './followers.ts';
export type { Shrunk, SkinChecking, Weighted } from './checkSkin.ts';
export { checkSkin } from './checkSkin.ts';
export type { CharacterBodyOptions, LetGo, LimbJoints, Lying } from './characterBody.ts';
export { CharacterBody } from './characterBody.ts';
export type { InSightOptions } from './skinInSight.ts';
export { headHangs, skinInSight, withoutHidden } from './skinInSight.ts';
export type { CutSkin } from './cutSkin.ts';
export { cutSkin } from './cutSkin.ts';
export type { JointRef, PersonJoints, SideJoints } from './alive/standing.ts';
export type { FeetNow, PutBack } from './alive/steadyFeet.ts';
export { FreeArm } from './alive/freeArm.ts';
export { Stoop } from './alive/stoop.ts';
export { SteadyFeet } from './alive/steadyFeet.ts';
export type { ArmReachOptions, HowToReach } from './alive/armReach.ts';
export { ArmReach } from './alive/armReach.ts';
export type { GroundAt, UnevenNow } from './alive/unevenGround.ts';
export type { WallAt } from './alive/wallBefore.ts';
export { kneePole } from './alive/kneePole.ts';
export { UnevenGround } from './alive/unevenGround.ts';
export type { Bar, HangNow, HangOptions } from './alive/hangingChain.ts';
export { HangingChain } from './alive/hangingChain.ts';
export { personBars } from './alive/personBars.ts';
export { Jolt } from './alive/jolt.ts';
export type { EyeJoints, EyesNow, EyesOptions } from './alive/awakeEyes.ts';
export { AwakeEyes } from './alive/awakeEyes.ts';
export { EyeLife, eyeToward } from './alive/eyeLife.ts';
export type { LayerOptions } from './alive/poseLayer.ts';
export { PoseLayer } from './alive/poseLayer.ts';
export { StrideTurn } from './alive/strideTurn.ts';
export type { AimingNow, AimingOptions, Kick } from './alive/aiming.ts';
export { Aiming } from './alive/aiming.ts';
export type { MarkLimb, MarkOptions } from './alive/ontoMark.ts';
export { OntoMark } from './alive/ontoMark.ts';
export type { PersonRetargetOptions, RetargetPerson } from './personRetarget.ts';
export { PersonRetarget, retargetPersonClip } from './personRetarget.ts';
export type { HowToFree, HowToSend, PersonBodyOptions, PersonNow, Reaches } from './personBody.ts';
export { PersonBody } from './personBody.ts';
export type {
  FaultKind,
  FigureFault,
  FigureFound,
  Reaching,
  WatchNow,
  WatchOptions,
} from './alive/figureWatch.ts';
export type { Hold } from './alive/figureWatch.ts';
export { FigureWatch, watchClip } from './alive/figureWatch.ts';
export type { Aimed } from './alive/watchAim.ts';
export type { PartRarity, RareMoment, Rarity, RarityOptions, RarityPart } from './poseRarity.ts';
export { PoseRarity } from './poseRarity.ts';
export type { GripHand, GripOptions, Thing } from './alive/grip.ts';
export { Grip, barOf, gripOn } from './alive/grip.ts';
export { Holding } from './alive/holding.ts';
export type { HowToHold } from './alive/holding.ts';
export { Pinch, fleshOf, pinchOn } from './alive/pinch.ts';
export { Reading } from './alive/reading.ts';
export type { FleshMesh, PinchOptions } from './alive/pinch.ts';
export { HandTurn } from './alive/handTurn.ts';
export type { PoseShape } from './alive/poseShapes.ts';
export { PoseShapes } from './alive/poseShapes.ts';
export type { Edge, HangingNow } from './alive/onEdge.ts';
export { OnEdge } from './alive/onEdge.ts';
export type { Path } from './alive/pathKeys.ts';
export { alongPath, pathOf } from './alive/pathKeys.ts';
export type { HeldBy, LedJoints } from './alive/ledLimb.ts';
export { LedLimb } from './alive/ledLimb.ts';
export { OwnPace } from './alive/ownPace.ts';
export type { ApartBody } from './touch/keptApart.ts';
export { KeptApart } from './touch/keptApart.ts';
export type { Helped } from './helperJoints.ts';
export { helperJoints } from './helperJoints.ts';
export type { Outline, OutlineOptions } from './alive/overGround.ts';
export { OverGround, bodyOutline } from './alive/overGround.ts';
export type { WeightNow } from './alive/limbWeight.ts';
export { LIMBS, LimbWeight } from './alive/limbWeight.ts';
export { CalmHands } from './alive/calmHands.ts';
export { Momentum } from './alive/momentum.ts';
export type { MomentumOptions } from './alive/momentum.ts';
export type { FaceShape, Mood } from './alive/awakeFace.ts';
export { AwakeFace, FACE } from './alive/awakeFace.ts';
export type { MouthMove, SpeechTrack } from './alive/speechTrack.ts';
export { MOUTH, mouthAt, speechTrack } from './alive/speechTrack.ts';
export type { MouthShapes, SpeakingOptions } from './alive/speechMouth.ts';
export { SPEAKS, Speaking } from './alive/speechMouth.ts';
export type { Lips, LipsBy } from './alive/speechShapes.ts';
export { lipsOf, speechShapes } from './alive/speechShapes.ts';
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
export { carryCollars } from './fit/carryCollars.ts';
export type { CarriedCollars } from './fit/carryCollars.ts';
export { fitClip } from './fit/fitClip.ts';
export type { Fitted, Fitting, Kept } from './fit/fitClip.ts';
export type { Held } from './fit/measured.ts';
export { oneGrip } from './fit/oneGrip.ts';
export { restsOf } from './fit/restsOf.ts';
export type { RestsFrom } from './fit/restsOf.ts';
export type { BodySolid, ClipRest } from '@driftengine/drft';
export type { FarHit, SolidOptions } from './touch/solid.ts';
export { bakeSolid, farAt } from './touch/solid.ts';
export { wornThings } from './touch/wornThings.ts';
export type { WornThing } from './touch/wornThings.ts';
export { litresOf } from './touch/hollow.ts';
export type { Hollow } from './touch/hollow.ts';
export { personHands } from './touch/personHands.ts';
export type {
  FaceEye,
  FaceHead,
  FaceMark,
  FaceMarks,
  FaceTarget,
  MarkPair as FaceMarkPair,
  Place as FacePlace,
} from './face/head.ts';
export type { FaceWay } from './face/ways.ts';
export { faceWays } from './face/faceWays.ts';
export type { OnEyesOptions } from './face/lidsOnEyes.ts';
export { lidsOnEyes } from './face/lidsOnEyes.ts';
export type { CastOptions, MadeEye, MadeFace } from './face/faceMaker.ts';
export { FaceMaker } from './face/faceMaker.ts';
export type { Finger, JointName, Named } from './person/nameJoints.ts';
export { PERSON_JOINTS, nameJoints, personOf, readName } from './person/nameJoints.ts';
export { calmed, withoutBuilt } from './take/recorded.ts';
export type { Footfall, Side } from './take/footfalls.ts';
export type { Take, TakeNotes, TakeOptions } from './take/takeClip.ts';
export { takeClip } from './take/takeClip.ts';
export { metresAt, secondsAt } from './take/byDistance.ts';
export type { LegRoom, LegStands } from './alive/humanLegs.ts';
export { HumanLegs, LEG_ROOM } from './alive/humanLegs.ts';
export type { FootfallOptions, Step } from './alive/footfalls.ts';
export { Footfalls } from './alive/footfalls.ts';
export type { FarFrom } from './touch/thingOf.ts';
export { farFrom } from './touch/thingOf.ts';
export type { HandOn, HandOnOptions } from './touch/handOn.ts';
export { gripFrom, handOn } from './touch/handOn.ts';
export type { PairFitted, PairHold, PairOptions, PairSide } from './fit/fitPair.ts';
export type { PairLand } from './fit/pairLands.ts';
export type { PairLeg } from './fit/pairLegs.ts';
export { clipChanges, clipWithChanges } from './fit/clipChanges.ts';
export type { ClipChangeOptions } from './fit/clipChanges.ts';
export { fitPair } from './fit/fitPair.ts';
