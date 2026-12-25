/**
 * A fighter knocked out, who falls as a body falls: from the pose they were hit in, at the speed the fight threw them, within what their joints do.
 *
 * It is the picture's alone. Where they are for the fight, and when they have fallen, is as it always was and the same for every player, so this
 * is stepped with the run's own steps, slowed when it is slowed, and is seen by nobody but whoever watches.
 *
 * What it gives up is the world round them: they fall on the ground they stood on, and through whatever stands there.
 */
import { CharacterBody, Skeleton } from '@driftengine/animation';
import type { Pose } from '@driftengine/animation';
import { BODY_STATIC, PhysicsWorld, boxShape, ragdollFromBones } from '@driftengine/physics';
import type { Ragdoll } from '@driftengine/physics';
import { fighterOf } from '../fight/fighter.ts';
import { shapeOfDoll } from '../people/doll.ts';
import { limitsOfRig, restOfRig } from '../people/limits.ts';
import { PARENT, SKELETON_JOINTS } from '../people/rig.ts';
import type { Rig } from '../people/rig.ts';
import type { Play } from '../runtime/play.ts';
import type { Thing } from '../runtime/thing.ts';

const TICK = 1 / 60;
/** How hard they still try for the pose they were in as they go down. */
const TRIES = 0.06;
/** How much of the fight's push and of its lift a body is thrown by, and how fast a limb is at most as it lets go, in metres a second. */
const PUSHED = 0.3;
const LIFTED = 0.5;
const FASTEST = 1.6;
/** The most steps that are caught up with at once: more than this is a picture that was not drawn for a while. */
const MOST = 8;

export class KnockedOut {
  private readonly world = new PhysicsWorld({ allowSleep: false });
  private readonly body: CharacterBody;
  private readonly doll: Ragdoll;
  private readonly floor: number;
  private tick = -1;
  /** The world has them now, and not their motion. */
  isDown = false;

  constructor(rig: Rig) {
    this.floor = this.world.addBody({
      type: BODY_STATIC,
      shape: boxShape(30, 1, 30),
      y: -1,
      friction: 0.85,
    });
    const rest = restOfRig(rig);
    const built = new Skeleton(SKELETON_JOINTS, rig.inverseBind);
    built.applyPose(rest);
    this.doll = ragdollFromBones(this.world, PARENT, built.world, {
      density: 985,
      limits: limitsOfRig(rig),
      ...shapeOfDoll(rig),
    });
    this.body = new CharacterBody(new Skeleton(SKELETON_JOINTS, rig.inverseBind), {
      rest,
      doll: this.doll,
    });
  }

  /** The pose they are drawn in: the one they were given while they fight, and how they fall once they are out. */
  follow(play: Play, thing: Thing, pose: Pose, at: ArrayLike<number>): Pose {
    const { body, world } = this;
    const fighter = fighterOf(play, thing);
    body.pose.translation.set(pose.translation);
    body.pose.rotation.set(pose.rotation);
    body.pose.scale.set(pose.scale);
    const steps =
      this.tick < 0 || play.tick < this.tick ? 0 : Math.min(MOST, play.tick - this.tick);
    this.tick = play.tick;
    const isOut = fighter.health <= 0 && fighter.state !== 'held';
    if (!isOut && this.isDown) {
      body.rise(0);
      this.isDown = false;
    }
    body.show(at, Math.max(1, steps) * TICK);
    if (isOut && !this.isDown) {
      world.setPosition(this.floor, thing.x, fighter.floor - 1, thing.z);
      body.fall(world, { strength: TRIES });
      this.thrown(fighter);
      this.isDown = true;
    }
    for (let i = 0; i < steps; i += 1) {
      body.beforeStep(world, TICK);
      world.step(TICK);
      body.afterStep(world);
    }
    return body.shown;
  }

  /** What the blow gives them: most of it where it landed, which is what turns somebody over it. */
  private thrown({
    vx,
    vz,
    vy,
    floor,
    thing,
  }: {
    vx: number;
    vz: number;
    vy: number;
    floor: number;
    thing: Thing;
  }): void {
    const { posY, velX, velY, velZ } = this.world.bodies;
    const tall = thing.number('person', 'height') * 0.95;
    /* The fight's own push dies within a few steps and is a sixth of it in the first: a body keeps what it is given. */
    const [x, z, y] = [vx * PUSHED, vz * PUSHED, Math.max(0.5, vy * LIFTED)];
    for (const bone of this.doll.bodyOf) {
      if (bone < 0) continue;
      /* A limb that was on its way from one movement into the next when the blow came goes no faster than an arm that is swung. */
      const [bx, by, bz] = [velX[bone] ?? 0, velY[bone] ?? 0, velZ[bone] ?? 0];
      const kept = Math.min(1, FASTEST / Math.max(1e-6, Math.sqrt(bx * bx + by * by + bz * bz)));
      const high = Math.max(0, Math.min(1, ((posY[bone] ?? 0) - floor) / tall));
      const share = 0.35 + 1.1 * high;
      this.world.setVelocity(bone, bx * kept + x * share, by * kept + y, bz * kept + z * share);
    }
  }
}
