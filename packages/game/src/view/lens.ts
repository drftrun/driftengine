/**
 * Where the camera stands for a frame: drawn from the game as often as the screen asks, and telling the game nothing.
 */
import type { Camera } from '@driftengine/core';
import { matchOf } from '../fight/match.ts';
import { pairOf } from '../fight/pair.ts';
import { activeCamera, cameraTarget, lookFrom, orbitFrom } from '../runtime/aim.ts';
import type { Play } from '../runtime/play.ts';
import { SOLID } from '../runtime/solids.ts';
import type { Thing } from '../runtime/thing.ts';
import type { Car } from '../runtime/vehicle.ts';

const look: [number, number, number] = [0, 0, -1];
const over: [number, number, number] = [0, 0.6, 0];
const follow = (from: number, to: number, rate: number, dt: number): number =>
  to + (from - to) * Math.exp(-rate * dt);

export class Lens {
  private last: Thing | null = null;
  private cuts = 0;
  private readonly held = [0, 0, 0];
  private readonly eye = [0, 0, 0];
  private tremble = 0;
  private wide = 0;

  /**
   * Put `camera` where this frame is seen from, and say whether that is a new shot rather than the next moment of the last.
   * `alpha` is how far the frame is between two steps.
   */
  aim(
    play: Play,
    camera: Camera,
    alpha: number,
    dt: number,
    seconds: number,
    aspect = 16 / 9,
  ): boolean {
    const thing = activeCamera(play);
    if (thing === undefined) {
      camera.position[0] = 8;
      camera.position[1] = 7;
      camera.position[2] = 12;
      camera.fovYDeg = 55;
      camera.lookAt(0, 0.5, 0);
      return false;
    }
    const cut = thing !== this.last || play.camera.cut !== this.cuts;
    this.last = thing;
    this.cuts = play.camera.cut;
    camera.fovYDeg = thing.number('camera', 'fov');
    const kind = thing.text('camera', 'kind');
    const target = kind === 'still' ? undefined : cameraTarget(play, thing);
    const at = (one: Thing, axis: number): number =>
      (one.before[12 + axis] as number) +
      ((one.node.worldMatrix[12 + axis] as number) - (one.before[12 + axis] as number)) * alpha;

    if (kind === 'versus' && this.versus(play, camera, thing, at, cut, dt, aspect)) {
      this.shake(play, camera, seconds, dt);
      return cut;
    }
    if (target === undefined) {
      const m = thing.node.worldMatrix;
      for (let i = 0; i < 3; i += 1) camera.position[i] = at(thing, i);
      camera.lookAt(
        at(thing, 0) - (m[8] as number),
        at(thing, 1) - (m[9] as number),
        at(thing, 2) - (m[10] as number),
      );
      this.shake(play, camera, seconds, dt);
      return cut;
    }

    const [tx, ty, tz] = [at(target, 0), at(target, 1), at(target, 2)];
    const car = target.memory.get('car') as Car | undefined;
    if (car !== undefined && kind !== 'still') {
      /* The faster, the wider: it is most of what speed looks like. */
      const going = Math.min(1.3, Math.abs(car.speed) / 55) * 13 + (car.boosting ? 7 : 0);
      this.wide = follow(this.wide, going, 4, dt);
      camera.fovYDeg += this.wide;
    }
    const distance = thing.number('camera', 'distance');
    const height = thing.number('camera', 'height');
    const rate = thing.number('camera', 'smooth');
    if (kind === 'first') {
      const standing = target.components.has('model') || target.components.has('picture');
      const feet = standing
        ? ty
        : ty - (target.components.has('character') ? target.number('character', 'height') / 2 : 0);
      lookFrom(play.camera.yaw, play.camera.pitch, look);
      camera.position[0] = tx;
      camera.position[1] = feet + (height > 0.2 && height < 3.9 ? height : 1.65);
      camera.position[2] = tz;
      camera.lookAt(tx + look[0], (camera.position[1] as number) + look[1], tz + look[2]);
      this.shake(play, camera, seconds, dt);
      return cut;
    }

    /* Whoever stands on their place is looked at by their middle, as whoever is placed by it is. */
    const middle = play.solids.outline(target)?.offset[1] ?? 0;
    /* What is looked at is eased, and the camera hangs from that, so the two never pull against each other. */
    for (const [i, to] of [tx, ty + middle, tz].entries())
      this.held[i] = cut
        ? to
        : follow(this.held[i] as number, to, rate * (i === 1 ? 0.8 : 1.6), dt);
    const [hx, hy, hz] = this.held as [number, number, number];
    const m = thing.node.worldMatrix;
    let [dx, dy, dz] = [0, 0, 0];
    over[0] = over[2] = 0;
    over[1] = 0.6;
    if (kind === 'orbit') {
      orbitFrom(thing, play.camera.yaw, play.camera.pitch, over, look);
      [dx, dy, dz] = look;
    } else if (kind === 'side') [dx, dy, dz] = [0, height * 0.5, distance];
    else if (kind === 'top') [dx, dy, dz] = [0, distance, 0.02 + distance * 0.18];
    else {
      const turned = thing.on('camera', 'behind');
      const yaw = turned ? play.camera.yaw : Math.atan2(m[8] as number, m[10] as number);
      [dx, dy, dz] = [Math.sin(yaw) * distance, height, Math.cos(yaw) * distance];
    }
    const wanted = [hx + dx, hy + dy, hz + dz] as const;
    const focus = [hx + over[0], hy + over[1], hz + over[2]] as const;
    let near = 1;
    if ((kind === 'follow' || kind === 'orbit') && thing.on('camera', 'walls')) {
      const hit = play.solids.along(focus, wanted, SOLID, target.body);
      if (hit !== null && hit.thing !== target) near = Math.max(0.12, hit.at - 0.06);
    }
    for (let i = 0; i < 3; i += 1) {
      const to = (focus[i] as number) + ((wanted[i] as number) - (focus[i] as number)) * near;
      this.eye[i] = cut ? to : follow(this.eye[i] as number, to, near < 1 ? 24 : 18, dt);
      camera.position[i] = this.eye[i] as number;
    }
    camera.lookAt(focus[0], focus[1], focus[2]);
    this.shake(play, camera, seconds, dt);
    return cut;
  }

  private far = 0;

  /**
   * Two who fight, seen from the side and as near as both fit in the picture: wider apart is further away, and a narrow
   * screen is further away for the same two.
   */
  private versus(
    play: Play,
    camera: Camera,
    thing: Thing,
    at: (one: Thing, axis: number) => number,
    cut: boolean,
    dt: number,
    aspect: number,
  ): boolean {
    const pair = pairOf(play);
    if (pair === null) return false;
    const [match] = play.having('match');
    const told = match === undefined ? undefined : matchOf(match);
    const closest = thing.number('camera', 'closest');
    const [a, b] = pair;
    let [x, y, z] = [0, 1, 2].map((i) => (at(a, i) + at(b, i)) / 2) as [number, number, number];
    const gap = Math.hypot(at(a, 0) - at(b, 0), at(a, 2) - at(b, 2));
    const half = Math.tan((camera.fovYDeg * Math.PI) / 360);
    const wide = half * Math.max(0.4, aspect);
    /* A body and an arm on either side of the two, and somebody's height with room over it. */
    let far = Math.max(
      closest,
      (gap / 2 + 0.95) / wide,
      (1.42 + Math.max(at(a, 1), at(b, 1)) * 0.4) / half,
    );
    let look = y * 0.5 + 1.06;
    if (told?.stage === 'result' && told.winner !== null) {
      const winner = pair[told.winner];
      [x, y, z] = [at(winner, 0), at(winner, 1), at(winner, 2)];
      far = Math.max(closest * 0.78, 1.34 / half, 0.75 / wide);
      look = y + 1.14;
    } else if (told?.stage === 'opening') far *= 1.22;
    const rate = thing.number('camera', 'smooth');
    for (const [i, to] of [x, look, z].entries())
      this.held[i] = cut ? to : follow(this.held[i] as number, to, rate, dt);
    this.far = cut ? far : follow(this.far, far, rate * 0.7, dt);
    const { yaw } = play.camera;
    const [hx, hy, hz] = this.held as [number, number, number];
    camera.position[0] = hx + Math.sin(yaw) * this.far;
    camera.position[1] = hy + thing.number('camera', 'eyes') - 1.06;
    camera.position[2] = hz + Math.cos(yaw) * this.far;
    camera.lookAt(hx, hy, hz);
    return true;
  }

  private shake(play: Play, camera: Camera, seconds: number, dt: number): void {
    const wanted = play.camera.shakeLeft > 0 ? play.camera.shake : 0;
    this.tremble = follow(this.tremble, wanted, wanted > 0 ? 40 : 9, dt);
    if (this.tremble < 0.002) return;
    const t = seconds * 31;
    camera.yaw += Math.sin(t * 1.7) * Math.sin(t * 0.83) * this.tremble * 0.05;
    camera.pitch += Math.sin(t * 2.3 + 1) * Math.sin(t * 0.61) * this.tremble * 0.05;
  }

  /** The next frame jumps to where the camera belongs. */
  cut(): void {
    this.last = null;
  }
}
