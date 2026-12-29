/**
 * A head that stays in the picture whatever the shot does, and how far out of it one was, for a test of the shot.
 *
 * A snippet, typechecked with the examples and quoted by the manual's cameras chapter.
 */
import { FrameKeeper, FrameMeasure } from '@driftengine/core';
import type { CinematicCamera, ShotParams, Vec3 } from '@driftengine/core';

// #region keep
/** A tenth of the picture is kept free at every edge, and the camera begins to give way another tenth before that. */
const keeper = new FrameKeeper({ margin: 0.1, ease: 0.1 });
/** How large a head is, in metres, with its hair. */
const HEAD = 0.15;

export function cut(rig: CinematicCamera, shot: ShotParams, atSec: number): void {
  rig.cut(shot, atSec);
  keeper.cut();
}

/** One picture of the shot: the rig places the camera, and then it is turned by the least that has the head in the picture. */
export function frame(
  rig: CinematicCamera,
  subject: Vec3,
  yaw: number,
  head: Vec3,
  aspect: number,
  dt: number,
) {
  rig.update(dt, ...subject, yaw);
  keeper.update(rig.camera, aspect, dt, ...head, HEAD);
  rig.camera.updateMatrices(aspect);
  return rig.camera;
}

/** The same shot with nobody looking: how much of the picture the head was past its margin by, at the worst, and when. */
export function checkShot(rig: CinematicCamera, headAt: (sec: number) => Vec3, seconds: number) {
  const measure = new FrameMeasure(0.1, HEAD);
  for (let i = 0; i <= seconds * 60; i += 1) {
    const head = headAt(i / 60);
    measure.add(frame(rig, [head[0], 0, head[2]], 0, head, 16 / 9, 1 / 60), 1 / 60, ...head);
  }
  return { worst: measure.worst, atSec: measure.worstAtSec, outsideSec: measure.outsideSec };
}
// #endregion
