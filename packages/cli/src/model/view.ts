/**
 * A model on a stage of its own: lit from one side with a floor under it, turned round, taken apart by how it is shown, and moving where
 * it has movements. The workshop's window and the pictures of `driftengine view` are both this.
 *
 * It is drawn by what draws it in a game, `DrftLoader`, from a file written on the spot. So what is seen here is what a player gets, and
 * what this gives up for that is a moment after every change; the last one stays on screen until the next is whole.
 */
import type { ClayDrawn } from './clay/drawn.ts';
import { Skeleton, bindPose, createPose, sampleHeld } from '@driftengine/animation';
import type { Pose } from '@driftengine/animation';
import { DrftLoader, writePartMaterial } from '@driftengine/assets';
import type { DrftPart } from '@driftengine/assets';
import {
  MeshBuilder,
  computeLightMatrixForBounds,
  createEnvironment,
  createLineSegments,
  createPointLightBuffer,
  selectPointLights,
} from '@driftengine/core';
import type {
  Camera,
  Environment,
  LineHandle,
  LineSegments,
  MeshHandle,
  PointLightSource,
  RendererApi,
  ShadowCasters,
  SurfaceMaterial,
  SurfaceTextureHandle,
  Vec3,
} from '@driftengine/core';
import { writeDrft } from '@driftengine/drft';
import { boxOf } from './place.ts';
import { type Shown, edgesOf, shownAs } from './shown.ts';
import type { Model } from './step.ts';

const IDENTITY = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
const MOST_LINES = 60_000;

interface Standing {
  readonly loader: DrftLoader;
  readonly model: Model;
  readonly how: Shown;
  readonly skeleton: Skeleton | null;
  readonly rest: Pose | null;
  readonly pose: Pose | null;
}

/** What is drawn over the model: its edges, what is chosen, what it collides as, its lamps. */
interface Drawn {
  readonly data: LineSegments;
  readonly handle: LineHandle;
}

export interface ViewSettings {
  /** From where the light comes, in degrees round. */
  light: number;
  /** How strong it is: 0 leaves the model to its own lamps and its baked light. */
  strength: number;
  floor: boolean;
  edges: boolean;
  bodies: boolean;
}

/** A model on a stage of its own, turned and lit, drawn by what draws it in a game. */
export class ModelView {
  readonly settings: ViewSettings = {
    light: 40,
    strength: 1,
    floor: true,
    edges: false,
    bodies: false,
  };
  /** What moves, by its name, and where in it, in seconds. */
  clip: string | null = null;
  time = 0;
  /** How much of each of its shapes is on it, by name. */
  shapes: Readonly<Record<string, number>> = {};
  readonly env: Environment;
  private now: Standing | null = null;
  private coming: Promise<void> | null = null;
  private wanted: { readonly model: Model; readonly how: Shown } | null = null;
  private floor: MeshHandle | null = null;
  private floorAt = '';
  private readonly lines: Record<'edges' | 'chosen' | 'bodies' | 'lamps', Drawn>;
  private readonly lightMatrix = new Float32Array(16);
  private readonly nearer = new Float32Array(16);
  private readonly material: SurfaceMaterial<SurfaceTextureHandle> = {};
  private readonly casters: ShadowCasters;
  private readonly lamps: PointLightSource[] = [];
  private readonly chosen = createPointLightBuffer();
  private box: { low: Vec3; high: Vec3 } = { low: [-0.5, 0, -0.5], high: [0.5, 1, 0.5] };
  private gone = false;

  constructor(
    private readonly renderer: RendererApi,
    /** Told why a model cannot be shown. */
    private readonly report: (text: string) => void = () => {},
  ) {
    this.env = createEnvironment({
      ambient: [0.42, 0.45, 0.52],
      ambientGround: [0.2, 0.19, 0.18],
      nightFactor: 1,
      emissiveGain: 1,
    });
    this.env.lightViewProj = this.lightMatrix;
    const pen = (capacity: number, label: string): Drawn => ({
      data: createLineSegments(capacity),
      handle: renderer.createLines(capacity, label),
    });
    this.lines = {
      edges: pen(MOST_LINES, 'model edges'),
      chosen: pen(MOST_LINES, 'model chosen'),
      bodies: pen(20_000, 'model bodies'),
      lamps: pen(4000, 'model lamps'),
    };
    this.casters = (sink) => {
      this.clay?.cast(sink);
      const { now } = this;
      if (now === null) return;
      if (now.skeleton === null) now.loader.casters(sink);
      else
        for (const part of now.loader.parts)
          sink.skinnedMesh(
            part.mesh,
            IDENTITY,
            now.skeleton.palette,
            writePartMaterial(part, now.loader.textures, this.material),
          );
      if (this.floor !== null && this.settings.floor) sink.mesh(this.floor, IDENTITY);
    };
  }

  get model(): Model | null {
    return this.now?.model ?? null;
  }
  get bounds(): { readonly low: Vec3; readonly high: Vec3 } {
    return this.box;
  }
  get movements(): readonly { readonly name: string; readonly seconds: number }[] {
    return (this.now?.model.clips ?? []).map(({ name, durationSec }) => ({
      name,
      seconds: durationSec,
    }));
  }

  /** Show a model, one way or another. Asked again before it is there, only the last is. */
  async show(model: Model, how: Shown = 'look'): Promise<void> {
    this.wanted = { model, how };
    this.coming ??= (async () => {
      while (this.wanted !== null && !this.gone) {
        const next = this.wanted;
        this.wanted = null;
        await this.bring(next.model, next.how);
      }
    })().finally(() => {
      this.coming = null;
    });
    await this.coming;
  }

  private async bring(model: Model, how: Shown): Promise<void> {
    if (model.meshes.length === 0) {
      this.now?.loader.dispose();
      this.now = null;
      for (const one of Object.values(this.lines)) one.data.count = 0;
      return;
    }
    /* Without its lighter selves: a picture of one is asked for by showing it. */
    const { lods: _, levels: __, ...rest } = shownAs(model, how);
    const loader = new DrftLoader(this.renderer, { outline: false, named: true });
    try {
      await arrived(loader, writeDrft(rest));
      await loader.prepare();
    } catch (error) {
      loader.dispose();
      this.report(error instanceof Error ? error.message : String(error));
      return;
    }
    if (this.gone) return loader.dispose();
    const skin = model.skins?.[0];
    const skeleton = skin === undefined ? null : new Skeleton(skin.joints, skin.inverseBind);
    const rest_ =
      skeleton === null || skin === undefined ? null : bindPose(skin.joints, skin.inverseBind);
    this.now?.loader.dispose();
    this.now = {
      loader,
      model,
      how,
      skeleton,
      rest: rest_,
      pose: skeleton === null ? null : createPose(skeleton.jointCount),
    };
    if (this.clip !== null && model.clips?.some(({ name }) => name === this.clip) !== true)
      this.clip = null;
    const box = boxOf(
      model,
      model.meshes.flatMap((mesh, i) => ('positions' in mesh ? [i] : [])),
    );
    if (box !== null) this.box = { low: [...box.low], high: [...box.high] };
    this.stand();
    this.mark();
  }

  /** The floor where the model stands, as large as it needs to be for its shadow. */
  private stand(): void {
    const { low, high } = this.box;
    const wide = Math.max(high[0] - low[0], high[2] - low[2], (high[1] - low[1]) * 0.8);
    const at = [low, high].map((one) => one.map((x) => x.toFixed(2)).join()).join('|');
    if (at === this.floorAt) return;
    this.floorAt = at;
    if (this.floor !== null) this.renderer.disposeMesh(this.floor);
    const [x, z] = [(low[0] + high[0]) / 2, (low[2] + high[2]) / 2];
    const thick = wide * 0.01;
    this.floor = this.renderer.createMesh(
      new MeshBuilder()
        .addCylinder(
          [x, low[1] - thick * 1.05, z],
          wide * 2.2,
          thick,
          'y',
          [0.15, 0.155, 0.17],
          0,
          96,
        )
        .build(),
    );
  }

  /** Lines over the model: its edges, its bodies and its lamps. */
  private mark(): void {
    const { model } = this.now!;
    const flat = model.meshes.map((_, i) => i);
    fill(this.lines.edges.data, edgesOf(model, flat, MOST_LINES).lines);
    const bodies: number[] = [];
    for (const points of model.colliders ?? []) bodies.push(...hullLines(points));
    fill(this.lines.bodies.data, Float32Array.from(bodies));
    const lamps: number[] = [];
    this.lamps.length = 0;
    const large = Math.max(...this.box.high.map((x, c) => x - this.box.low[c]!));
    for (const {
      kind,
      position: [x, y, z],
      direction,
      color,
      intensity,
      range,
    } of model.lights ?? []) {
      const r = large * 0.02;
      for (const [a, b] of [
        [
          [r, 0, 0],
          [-r, 0, 0],
        ],
        [
          [0, r, 0],
          [0, -r, 0],
        ],
        [
          [0, 0, r],
          [0, 0, -r],
        ],
      ] as const)
        lamps.push(x + a[0], y + a[1], z + a[2], x + b[0], y + b[1], z + b[2]);
      if (kind !== 'point')
        lamps.push(
          x,
          y,
          z,
          x + direction[0] * r * 6,
          y + direction[1] * r * 6,
          z + direction[2] * r * 6,
        );
      if (kind === 'directional') continue;
      /* A candela is one over pi of what lights a wall a metre away, as `LiteLights` has it. */
      const strong = intensity / Math.PI;
      this.lamps.push({
        x,
        y,
        z,
        r: color[0] * strong,
        g: color[1] * strong,
        b: color[2] * strong,
        radius: range > 0 ? range : 10,
        sourceRadius: 0.05,
      } as PointLightSource);
    }
    fill(this.lines.lamps.data, Float32Array.from(lamps));
  }

  /** What a hand is working on, drawn beside the rest of the model: whoever began that takes it away again. */
  clay: ClayDrawn | null = null;
  /** Lines of whoever works on it, drawn within the picture so that what is before them hides them: with the place that puts them a hair nearer than what they lie on. */
  within: ((camera: Camera, nearer: Float32Array) => void) | null = null;

  /** Where what is chosen is on its way to while a hand drags it, before the model itself is changed. */
  dragged: Float32Array | null = null;

  /** Parts that are chosen, drawn round with their edges. */
  choose(parts: readonly number[]): void {
    const { model } = this;
    if (model === null) return;
    fill(
      this.lines.chosen.data,
      edgesOf(
        model,
        parts.filter((part) => part < model.meshes.length),
        MOST_LINES,
        20,
      ).lines,
    );
  }

  /** One picture of it, from where this camera is. */
  draw(
    camera: Camera,
    aspect: number,
    over: () => void = () => {},
    clear: Vec3 = [0.07, 0.075, 0.085],
  ): void {
    camera.updateMatrices(aspect);
    const { renderer, env, settings, now } = this;
    const turn = (settings.light * Math.PI) / 180;
    env.directionalDir = [Math.sin(turn) * 0.62, 0.66, Math.cos(turn) * 0.62];
    const isPlain = now?.how === 'normals' || now?.how === 'triangles' || now?.how === 'light';
    const strength = isPlain ? 0 : settings.strength;
    env.directionalColor = [1.75 * strength, 1.68 * strength, 1.58 * strength];
    const soft = isPlain ? (now?.how === 'light' ? 0.02 : 0) : 0.25 + 0.75 * strength;
    env.ambient = [0.3 * soft, 0.33 * soft, 0.39 * soft];
    env.ambientGround = [0.15 * soft, 0.145 * soft, 0.14 * soft];
    env.shadowStrength = strength > 0 ? 0.75 : 0;
    this.light(camera, isPlain);
    this.pose();
    const { low, high } = this.box;
    env.shadowDepthSpan = computeLightMatrixForBounds(
      env.directionalDir,
      low,
      high,
      renderer.shadowMapSize,
      this.lightMatrix,
    );
    renderer.beginShadowPass(this.lightMatrix);
    renderer.drawShadowCasters(this.casters);
    renderer.endShadowPass();
    renderer.beginFrame(clear);
    renderer.bindMeshPass(camera, env);
    /* Under colours that no light changes a floor is a black hole. */
    if (this.floor !== null && settings.floor && !isPlain) renderer.drawMesh(this.floor, IDENTITY);
    if (now !== null) this.parts(now);
    this.clay?.draw();
    /* A hair nearer to the eye than what they lie on, along the line of sight: they cover the same pixels, and nothing of the surface comes through them. */
    const [ex, ey, ez] = camera.position as unknown as [number, number, number];
    const near = 0.997;
    const sightOf = (at: Float32Array): Float32Array => {
      for (let i = 0; i < 16; i++) this.nearer[i] = at[i]! * (i % 4 < 3 ? near : 1);
      this.nearer[12]! += ex * (1 - near);
      this.nearer[13]! += ey * (1 - near);
      this.nearer[14]! += ez * (1 - near);
      return this.nearer.slice();
    };
    const line = (
      { data, handle }: Drawn,
      colour: Vec3,
      opacity: number,
      wide = 1,
      at: Float32Array = IDENTITY,
    ): void => {
      if (data.count > 0)
        renderer.drawLines(handle, data, at, camera, env, colour, 0, opacity, 0, 0.0009 * wide);
    };
    this.within?.(camera, sightOf(IDENTITY));
    if (settings.edges) line(this.lines.edges, [0.02, 0.03, 0.04], 0.75);
    if (settings.bodies) line(this.lines.bodies, [0.15, 0.9, 0.45], 0.9, 1.4);
    line(this.lines.lamps, [1, 0.75, 0.2], 0.9, 1.4);
    line(this.lines.chosen, [1, 0.5, 0.08], 0.95, 1.6, this.dragged ?? IDENTITY);
    renderer.endFrame();
    /* What is taken hold of is seen through everything: it has a pass of its own over the finished picture. */
    over();
  }

  private light({ position: [x, y, z] }: Camera, none: boolean): void {
    const { env, chosen } = this;
    selectPointLights(none ? [] : this.lamps, x, y, z, chosen, 0, 1e5);
    env.lightCount = chosen.count;
    env.lightPositions = chosen.positions;
    env.lightColors = chosen.colors;
    env.lightRadii = chosen.radii;
    env.lightSourceRadii = chosen.sourceRadii;
    env.lightWeights = chosen.weights;
    env.lightDirections = chosen.directions;
    env.lightConeCos = chosen.coneCos;
    env.lightFalloffExponents = chosen.falloffExponents;
  }

  private pose(): void {
    const { now } = this;
    if (now?.skeleton == null || now.rest === null || now.pose === null) return;
    const clip = now.model.clips?.find(({ name }) => name === this.clip);
    for (const path of ['translation', 'rotation', 'scale'] as const)
      now.pose[path].set(now.rest[path]);
    if (clip !== undefined) sampleHeld(clip, clip.durationSec <= 0 ? 0 : this.time, now.pose);
    now.skeleton.applyPose(now.pose);
  }

  private parts({ loader, skeleton }: Standing): void {
    if (skeleton === null) {
      loader.draw();
      return;
    }
    const { renderer } = this;
    renderer.setSkinPalette(skeleton.palette);
    const shaped = Object.keys(this.shapes);
    const isClear = (part: DrftPart): boolean => part.blend || part.opacity < 1;
    for (const clear of [false, true])
      for (const part of loader.parts) {
        if (isClear(part) !== clear) continue;
        renderer.setMaterial(writePartMaterial(part, loader.textures, this.material));
        renderer.setSurfaceReflectivity(part.reflectivity);
        const weights =
          part.morph === undefined || shaped.length === 0
            ? null
            : Float32Array.from(part.morph.names, (name) => this.shapes[name] ?? 0);
        if (weights !== null) renderer.setMorphWeights(weights);
        if (clear)
          renderer.drawTranslucentMesh(part.mesh, IDENTITY, part.opacity, {
            depthWrite: false,
            ...(part.glass === null ? {} : { glass: part.glass }),
          });
        else renderer.drawMesh(part.mesh, IDENTITY);
        if (weights !== null) renderer.setMorphWeights(null);
      }
    renderer.setSkinPalette(null);
    renderer.setMaterial(null);
    renderer.setSurfaceReflectivity(0);
  }

  dispose(): void {
    this.gone = true;
    this.now?.loader.dispose();
    this.now = null;
    if (this.floor !== null) this.renderer.disposeMesh(this.floor);
    for (const { handle } of Object.values(this.lines)) this.renderer.disposeLines(handle);
  }
}

/** Where a camera of this lens stands to have a whole model in its picture, and how much depth it needs for that. */
export function stands(
  camera: Camera,
  { low, high }: ModelView['bounds'],
  round: number,
  up: number,
  near: number,
  aspect: number,
): void {
  const middle = low.map((x, c) => (x + high[c]!) / 2) as [number, number, number];
  const half = Math.max(1e-4, Math.hypot(...low.map((x, c) => high[c]! - x)) / 2);
  const lens = Math.min(
    camera.fovYDeg,
    (2 * Math.atan(Math.tan((camera.fovYDeg * Math.PI) / 360) * aspect) * 180) / Math.PI,
  );
  const far = (half / Math.sin((lens * Math.PI) / 360) / near) * 0.92;
  const [yaw, pitch] = [round, up].map((degrees) => (degrees * Math.PI) / 180) as [number, number];
  camera.position[0] = middle[0] + Math.sin(yaw) * Math.cos(pitch) * far;
  camera.position[1] = middle[1] + Math.sin(pitch) * far;
  camera.position[2] = middle[2] + Math.cos(yaw) * Math.cos(pitch) * far;
  camera.lookAt(...middle);
  camera.near = Math.max(far * 0.002, 0.0005);
  camera.far = far + half * 12;
}

function fill(data: LineSegments, lines: Float32Array): void {
  data.count = Math.min(data.capacity, lines.length / 6);
  for (let i = 0; i < data.count; i++) {
    data.from.set(lines.subarray(i * 6, i * 6 + 3), i * 3);
    data.to.set(lines.subarray(i * 6 + 3, i * 6 + 6), i * 3);
  }
}

/** The edges of the tight body round some points: those between two faces that look different ways. */
export function hullLines(points: Float32Array): number[] {
  const count = points.length / 3;
  const at = (i: number): Vec3 => [points[i * 3]!, points[i * 3 + 1]!, points[i * 3 + 2]!];
  const seen = new Map<string, Vec3>();
  const out: number[] = [];
  const least = 1e-5 * Math.max(1, ...points.map(Math.abs));
  for (let a = 0; a < count; a++)
    for (let b = a + 1; b < count; b++)
      for (let c = b + 1; c < count; c++) {
        const [p, q, r] = [at(a), at(b), at(c)];
        const [u, v] = [q, r].map((one) => one.map((x, k) => x - p[k]!) as Vec3) as [Vec3, Vec3];
        const n: Vec3 = [
          u[1] * v[2] - u[2] * v[1],
          u[2] * v[0] - u[0] * v[2],
          u[0] * v[1] - u[1] * v[0],
        ];
        const long = Math.hypot(...n);
        if (long < 1e-12) continue;
        let [over, under] = [false, false];
        for (let i = 0; i < count && !(over && under); i++) {
          const far =
            (points[i * 3]! - p[0]) * n[0] +
            (points[i * 3 + 1]! - p[1]) * n[1] +
            (points[i * 3 + 2]! - p[2]) * n[2];
          if (far > least * long) over = true;
          if (far < -least * long) under = true;
        }
        if (over && under) continue;
        const face = n.map((x) => (x / long) * (over ? -1 : 1)) as Vec3;
        for (const [i, j] of [
          [a, b],
          [b, c],
          [c, a],
        ] as const) {
          const key = `${Math.min(i, j)},${Math.max(i, j)}`;
          const other = seen.get(key);
          if (other === undefined) seen.set(key, face);
          else if (other.reduce((sum, x, k) => sum + x * face[k]!, 0) < 0.9999 && other !== face) {
            out.push(...at(i), ...at(j));
            seen.set(key, face);
          }
        }
      }
  return out;
}

async function arrived(loader: DrftLoader, drft: ArrayBuffer): Promise<void> {
  const done = loader.consume(new Response(drft), { fit: 'none' });
  for (;;) {
    loader.update(1);
    const { phase, message } = loader.progress;
    if (phase === 'ready') break;
    if (phase === 'failed' || phase === 'absent') throw new Error(message);
    await new Promise((resolve) => setTimeout(resolve, 0));
  }
  await done;
}
