/**
 * The shaders of a game as they are worn: what each thing is made of, and what is laid over the screen or put in place of the
 * sky. Each is a component with its settings for fields, so what is read here every frame is what rules, timelines and code
 * have made of them.
 */
import { customModel, surfaceCode } from '@driftengine/core';
import type {
  Camera,
  CustomModel,
  Environment,
  RendererApi,
  SurfaceCode,
  SurfaceMaterial,
  SurfaceTextureHandle,
} from '@driftengine/core';
import type { Play } from '../runtime/play.ts';
import type { Thing } from '../runtime/thing.ts';
import type { CompiledShader } from '../shading/compile.ts';
import type { Setting } from '../shading/read.ts';
import { FRAME_AT } from '../shading/write.ts';
import type { During } from './doing.ts';
import { fileOf } from './doing.ts';
import type { AssetSource, Images } from './images.ts';
import { ScreenPass } from './screenPass.ts';

type Material = {
  -readonly [
    K in keyof SurfaceMaterial<SurfaceTextureHandle>
  ]: SurfaceMaterial<SurfaceTextureHandle>[K];
};

/** A surface's shader on one thing, with its settings as they are now. */
export interface Worn {
  readonly shader: CompiledShader;
  readonly model: CustomModel;
  readonly material: Material;
  /** The pictures its settings name, as many of them as are there by now. */
  readonly pictures: (SurfaceTextureHandle | null)[];
}

interface Surface {
  readonly shader: CompiledShader;
  readonly code: SurfaceCode;
}

/** What a material may have said before it was this one's turn. */
const UNSAID: Material = {
  albedo: undefined,
  normal: undefined,
  orm: undefined,
  emissive: undefined,
  uScale: undefined,
  vScale: undefined,
  uOffset: undefined,
  vOffset: undefined,
  cutout: undefined,
  cutoutMode: undefined,
  doubleSided: undefined,
  normalStrength: undefined,
  roughnessScale: undefined,
  metallicScale: undefined,
  reflectivity: undefined,
  emissiveScale: undefined,
  relief: undefined,
  mirror: undefined,
  weathered: undefined,
};

/** `#rrggbb` as one number, which is how a shader is given a colour. */
export const packed = (said: string): number => {
  const read = Number.parseInt(said.slice(1), 16);
  return Number.isFinite(read) ? read : 0xffffff;
};

/** What a thing says of each setting, where the shader looks for it. */
function settingsOf(
  thing: Thing,
  type: string,
  settings: readonly Setting[],
  out: Float32Array,
): void {
  for (const one of settings)
    switch (one.type) {
      case 'number':
      case 'integer':
        out[one.at] = thing.number(type, one.name);
        break;
      case 'toggle':
        out[one.at] = thing.on(type, one.name) ? 1 : 0;
        break;
      case 'color':
        out[one.at] = packed(thing.text(type, one.name));
        break;
      case 'vector': {
        const [x, y, z] = thing.triple(type, one.name);
        out[one.at] = x;
        out[one.at + 1] = y;
        out[one.at + 2] = z;
        break;
      }
      case 'picture':
        break;
    }
}

export class Shading {
  private surfaces = new Map<string, Surface>();
  private readonly screens = new Map<
    string,
    { readonly shader: CompiledShader; readonly pass: ScreenPass }
  >();
  private readonly worn = new WeakMap<Thing, Worn>();
  private readonly read = new Map<string, ImageBitmap | null>();
  private known: readonly CompiledShader[] = [];
  private readonly laid: ScreenPass[] = [];
  private sky: ScreenPass | null = null;
  private seconds = 0;
  /** Goes up whenever what things are made of may have changed without any of them having. */
  version = 0;

  constructor(
    private readonly renderer: RendererApi,
    private readonly images: Images,
    private readonly source: AssetSource,
    private readonly report: (message: string) => void,
    private readonly during: During,
  ) {}

  /** The shaders there are now. One that says what it said goes on as it was, and every other is let go. */
  use(shaders: readonly CompiledShader[]): void {
    if (shaders === this.known) return;
    this.known = shaders;
    const before = this.surfaces;
    this.surfaces = new Map();
    for (const shader of shaders) {
      if (shader.kind !== 'surface') continue;
      if (this.renderer.backend === 'webgpu' && shader.wgsl === null) {
        this.report(
          `${shader.path} is not made for WebGPU, so what wears it looks as it would without.`,
        );
        continue;
      }
      const code = surfaceCode({
        glsl: shader.glsl,
        /* WebGL2 reads the other one, and something has to stand here. */
        wgsl: shader.wgsl ?? 'fn surfaceCode() {}',
      });
      this.surfaces.set(shader.type, { shader, code });
    }
    for (const [type, { code }] of before)
      if (this.surfaces.get(type)?.code !== code) this.renderer.releaseSurfaceCode(code);
    for (const [type, { shader, pass }] of this.screens) {
      const now = shaders.find((one) => one.type === type);
      if (now?.glsl === shader.glsl && now.wgsl === shader.wgsl) continue;
      pass.dispose();
      this.screens.delete(type);
    }
    this.version += 1;
  }

  /** The shader a thing wears, or null for one that is made of what it always was. */
  on(thing: Thing): Worn | null {
    if (this.surfaces.size === 0) return null;
    for (const [type, { shader, code }] of this.surfaces) {
      if (!thing.components.has(type)) continue;
      let worn = this.worn.get(thing);
      if (worn === undefined || worn.model.code !== code)
        this.worn.set(
          thing,
          (worn = {
            shader,
            model: customModel(code),
            material: {},
            pictures: [null, null, null, null],
          }),
        );
      return worn;
    }
    return null;
  }

  /** A material as a thing wears it: the same, and its shader over it. */
  over(
    material: SurfaceMaterial<SurfaceTextureHandle>,
    worn: Worn,
    thing: Thing,
  ): SurfaceMaterial<SurfaceTextureHandle> {
    const { shader, model } = worn;
    settingsOf(thing, shader.type, shader.settings, model.values);
    model.values[6] = this.seconds;
    const out = Object.assign(worn.material, UNSAID, material);
    out.model = model;
    const { pictures } = worn;
    pictures.fill(null);
    for (const one of shader.settings) {
      if (one.type !== 'picture') continue;
      const path = thing.text(shader.type, one.name);
      if (path !== '') pictures[one.at] = this.images.get(path).texture;
    }
    out.pictures = pictures;
    /* Its first picture is read where the heights of a relief are. */
    if (pictures[0] !== null) out.relief = undefined;
    return out;
  }

  /** Read what is laid over the screen and what the sky is. Before the frame begins. */
  update(
    play: Play,
    camera: Camera,
    env: Environment,
    seconds: number,
    width: number,
    height: number,
  ): void {
    this.seconds = seconds;
    this.laid.length = 0;
    this.sky = null;
    for (const shader of this.known) {
      if (shader.kind === 'surface') continue;
      for (const thing of play.having(shader.type)) {
        if (!thing.shown) continue;
        const pass = this.passOf(shader);
        const { numbers, pictures } = pass.held;
        settingsOf(thing, shader.type, shader.settings, numbers);
        for (const one of shader.settings)
          if (one.type === 'picture')
            pictures[one.at] = this.pictureOf(thing.text(shader.type, one.name));
        const at = FRAME_AT * 4;
        numbers[at] = seconds;
        numbers[at + 1] = shader.kind === 'picture' ? thing.number(shader.type, 'amount') : 1;
        numbers[at + 2] = width;
        numbers[at + 3] = height;
        if (shader.kind === 'picture') {
          numbers[at + 4] = camera.near;
          numbers[at + 5] = camera.far;
          if ((numbers[at + 1] as number) > 0) this.laid.push(pass);
        } else {
          numbers.set(env.directionalDir, at + 4);
          this.sky = pass;
        }
        /* One of each at a time: a second thing with the same one is the same one. */
        break;
      }
    }
  }

  private passOf(shader: CompiledShader): ScreenPass {
    let one = this.screens.get(shader.type);
    if (one === undefined)
      this.screens.set(
        shader.type,
        (one = { shader, pass: new ScreenPass(this.renderer, shader, this.report) }),
      );
    return one.pass;
  }

  private pictureOf(path: string): ImageBitmap | null {
    if (path === '') return null;
    const known = this.read.get(path);
    if (known !== undefined) return known;
    this.read.set(path, null);
    const reading = this.source
      .read(path)
      .then((blob) =>
        blob === null ? null : createImageBitmap(blob, { premultiplyAlpha: 'none' }),
      );
    void this.during(`Reading ${fileOf(path)}`, reading).then(
      (picture) => this.read.set(path, picture),
      () => this.report(`${path} cannot be shown.`),
    );
    return null;
  }

  /** A file has other contents now. */
  renew(path: string): void {
    this.read.delete(path);
  }

  /** Whether the sky is one of the game's own this frame. */
  get hasSky(): boolean {
    return this.sky?.drawable === true;
  }

  /** The sky, if one of the game's own is shown. Answers whether it was. */
  drawSky(eye: Camera): boolean {
    const { sky } = this;
    if (sky === null || !this.hasSky) return false;
    const { numbers } = sky.held;
    const at = FRAME_AT * 4 + 4;
    const tall = Math.tan((eye.fovYDeg * Math.PI) / 360);
    /* The rows of the view are the camera's own axes: to its right, upward, and behind it. */
    const { view, projection } = eye;
    const wide = tall * ((projection[5] as number) / (projection[0] as number));
    for (let i = 0; i < 3; i += 1) {
      numbers[at + 4 + i] = (view[i * 4] as number) * wide;
      numbers[at + 8 + i] = (view[i * 4 + 1] as number) * tall;
      numbers[at + 3 + i * 4] = -(view[i * 4 + 2] as number);
    }
    sky.draw();
    return true;
  }

  /** Whether something is laid over the whole picture in this frame. */
  get covers(): boolean {
    return this.laid.length > 0;
  }

  /** What is laid over the picture, in the order the shaders are in. The last of the world to be drawn. */
  drawPictures(): void {
    for (const pass of this.laid) pass.draw();
  }

  dispose(): void {
    for (const { pass } of this.screens.values()) pass.dispose();
    this.screens.clear();
    for (const { code } of this.surfaces.values()) this.renderer.releaseSurfaceCode(code);
    this.surfaces.clear();
    for (const one of this.read.values()) one?.close();
    this.read.clear();
  }
}
