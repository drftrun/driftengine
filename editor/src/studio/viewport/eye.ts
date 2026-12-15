/**
 * The camera a person works with: round something, along, and free flight.
 *
 * The left button goes round what is looked at where it does not press on anything, and slides with the space bar held;
 * the right button looks around and WASD flies while it is down; the middle button goes round, and with Shift it
 * slides; the wheel comes nearer. Two fingers on a trackpad slide, and pinching comes nearer. The same hands that know
 * any other 3D editor know this one, and somebody with one button and no wheel has all of it too.
 */
import type { Camera } from '@driftengine/core';

const { PI } = Math;

export class Eye {
  /** What it looks at, and from how far. */
  readonly focus: [number, number, number] = [0, 0.5, 0];
  distance = 16;
  yaw = -0.55;
  pitch = -0.42;
  fov = 55;
  private readonly keys = new Set<string>();
  flying = false;
  private glide: {
    readonly from: [number, number, number];
    readonly to: readonly [number, number, number];
    readonly d0: number;
    readonly d1: number;
    t: number;
  } | null = null;
  private swing: {
    readonly yaw: number;
    readonly by: number;
    readonly pitch: number;
    readonly to: number;
    t: number;
  } | null = null;

  get forward(): [number, number, number] {
    const c = Math.cos(this.pitch);
    return [Math.sin(this.yaw) * c, Math.sin(this.pitch), -Math.cos(this.yaw) * c];
  }

  get position(): [number, number, number] {
    const f = this.forward;
    return [
      this.focus[0] - f[0] * this.distance,
      this.focus[1] - f[1] * this.distance,
      this.focus[2] - f[2] * this.distance,
    ];
  }

  /** Turn the head: the place stays and what is looked at swings round it. */
  look(dx: number, dy: number): void {
    this.stopAll();
    const at = this.position;
    this.yaw += dx * 0.0032;
    this.pitch = Math.max(-PI / 2 + 0.01, Math.min(PI / 2 - 0.01, this.pitch - dy * 0.0032));
    const f = this.forward;
    for (let i = 0; i < 3; i += 1)
      this.focus[i] = (at[i] as number) + (f[i] as number) * this.distance;
  }

  orbit(dx: number, dy: number): void {
    this.swing = null;
    this.yaw += dx * 0.0058;
    this.pitch = Math.max(-PI / 2 + 0.01, Math.min(PI / 2 - 0.01, this.pitch - dy * 0.0058));
  }

  /** Slide across the picture by this many pixels of a picture so high. */
  slide(dx: number, dy: number, height: number): void {
    this.glide = null;
    const per = (2 * this.distance * Math.tan((this.fov * PI) / 360)) / Math.max(1, height);
    const [c, s] = [Math.cos(this.yaw), Math.sin(this.yaw)];
    const [sp, cp] = [Math.sin(this.pitch), Math.cos(this.pitch)];
    this.focus[0] += -dx * per * c + dy * per * -s * sp;
    this.focus[1] += dy * per * cp;
    this.focus[2] += -dx * per * s + dy * per * c * sp;
  }

  zoom(by: number): void {
    this.glide = null;
    this.distance = Math.max(0.3, Math.min(4000, this.distance * Math.exp(by * 0.0012)));
  }

  /** Go to a thing and stand back far enough to see all of it. */
  goTo(at: readonly [number, number, number], radius: number): void {
    this.glide = {
      from: [...this.focus],
      to: at,
      d0: this.distance,
      d1: Math.max(4, radius * 3.6),
      t: 0,
    };
  }

  /** Look at the same thing from a side: 0, 0 is from the front of the world. */
  face(yaw: number, pitch: number): void {
    this.swing = null;
    this.yaw = yaw;
    this.pitch = pitch;
  }

  /** Go round to that side, the short way about. */
  swingTo(yaw: number, pitch: number): void {
    const apart = (yaw - this.yaw) % (2 * PI);
    const by = apart > PI ? apart - 2 * PI : apart < -PI ? apart + 2 * PI : apart;
    this.swing = { yaw: this.yaw, by, pitch: this.pitch, to: pitch, t: 0 };
  }

  /** A hand on the view ends whatever it was on its way to. */
  private stopAll(): void {
    this.glide = null;
    this.swing = null;
  }

  /** Stand where a camera stands, turned as it is, in the file's degrees. */
  standAt(at: readonly [number, number, number], degrees: readonly [number, number, number]): void {
    this.stopAll();
    this.pitch = (degrees[0] * PI) / 180;
    this.yaw = (-degrees[1] * PI) / 180;
    this.distance = 6;
    const f = this.forward;
    for (let i = 0; i < 3; i += 1)
      this.focus[i] = (at[i] as number) + (f[i] as number) * this.distance;
  }

  key(code: string, down: boolean): void {
    if (down) this.keys.add(code);
    else this.keys.delete(code);
  }

  letGo(): void {
    this.keys.clear();
    this.flying = false;
  }

  update(dt: number): void {
    const { glide, swing } = this;
    if (swing !== null) {
      swing.t = Math.min(1, swing.t + dt * 4);
      const t = 1 - (1 - swing.t) ** 3;
      this.yaw = swing.yaw + swing.by * t;
      this.pitch = swing.pitch + (swing.to - swing.pitch) * t;
      if (swing.t >= 1) this.swing = null;
    }
    if (glide !== null) {
      glide.t = Math.min(1, glide.t + dt * 4.5);
      const t = 1 - (1 - glide.t) ** 3;
      for (let i = 0; i < 3; i += 1)
        this.focus[i] =
          (glide.from[i] as number) + ((glide.to[i] as number) - (glide.from[i] as number)) * t;
      this.distance = glide.d0 + (glide.d1 - glide.d0) * t;
      if (glide.t >= 1) this.glide = null;
    }
    if (!this.flying || this.keys.size === 0) return;
    const on = (code: string): number => (this.keys.has(code) ? 1 : 0);
    const speed = (on('ShiftLeft') ? 32 : 9) * dt * Math.max(0.4, Math.min(6, this.distance / 12));
    const f = this.forward;
    const [c, s] = [Math.cos(this.yaw), Math.sin(this.yaw)];
    const ahead = (on('KeyW') - on('KeyS')) * speed;
    const right = (on('KeyD') - on('KeyA')) * speed;
    const up = (on('KeyE') - on('KeyQ')) * speed;
    this.focus[0] += f[0] * ahead + c * right;
    this.focus[1] += f[1] * ahead + up;
    this.focus[2] += f[2] * ahead + s * right;
  }

  apply(camera: Camera): void {
    const p = this.position;
    for (let i = 0; i < 3; i += 1) camera.position[i] = p[i] as number;
    camera.yaw = this.yaw;
    camera.pitch = this.pitch;
    camera.roll = 0;
    camera.fovYDeg = this.fov;
    camera.near = Math.max(0.03, Math.min(0.3, this.distance * 0.01));
    camera.far = 4000;
  }

  /** The camera's own say of its place, to make a camera in the scene that sees what is seen now. */
  get degrees(): [number, number, number] {
    const round = (value: number): number => Math.round(value * 100) / 100;
    return [round((this.pitch * 180) / PI), round((-this.yaw * 180) / PI), 0];
  }
}
