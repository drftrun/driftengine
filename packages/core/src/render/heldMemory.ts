/**
 * How much a renderer holds on the graphics card, by kind, and word of it when the card had no more to give.
 *
 * Neither WebGPU nor WebGL2 says how much there is or how much is taken, and a card that is full does not only refuse whoever filled it: the desktop draws with it too. So everything that is made on the device or the
 * context is counted as it is made and let go of, by its size, its format and its levels.
 *
 * **Heard at the device and at the context**, like what is compiled (`compiledSince.ts`): a pass of this package, one of another package and a game's own all end there. What it gives up is what the browser and the driver
 * hold for themselves, the canvas's own pictures and how a driver rounds: a measure from outside is higher, by tens of megabytes for a small scene. What would make it wrong is a format that is not in the table here, which
 * is taken for four bytes.
 */

export interface HeldBytes {
  /** What is only read: pictures, light, probes that were filled from outside. */
  readonly textures: number;
  /** What is drawn into: the frame's own targets, shadow maps, mirrors. */
  readonly targets: number;
  readonly buffers: number;
  readonly total: number;
}
type Kind = 'textures' | 'targets' | 'buffers';

/** What one thing on the card takes, and of which life of its context it is. */
interface Entry {
  readonly kind: Kind;
  bytes: number;
  readonly life: number;
}

export class HeldMemory {
  private readonly held = { textures: 0, targets: 0, buffers: 0 };
  /** What nobody let go of and the page lost: its memory is given back when that is noticed. */
  private readonly lost =
    typeof FinalizationRegistry === 'undefined'
      ? null
      : new FinalizationRegistry<Entry>((entry) => this.free(entry));
  private readonly entries = new WeakMap<object, Entry>();
  private readonly listeners: (() => void)[] = [];
  private life = 0;
  /** Bytes asked for since somebody last looked whether they were there. */
  asked = 0;

  took(of: object, kind: Kind, bytes: number): void {
    const known = this.entries.get(of);
    /* The same one with another size: a buffer that is filled anew. */
    if (known !== undefined && known.kind === kind && known.life === this.life) {
      this.held[kind] += bytes - known.bytes;
      known.bytes = bytes;
    } else {
      if (known !== undefined) this.free(known);
      const entry = { kind, bytes, life: this.life };
      this.entries.set(of, entry);
      this.held[kind] += bytes;
      if (known === undefined) this.lost?.register(of, entry);
    }
    this.asked += bytes;
  }
  /** `more` of what it has already: another level of a picture, which some callers make one by one. */
  grew(of: object, kind: Kind, more: number): void {
    this.took(of, kind, (this.entries.get(of)?.bytes ?? 0) + more);
  }
  /** It takes so much now, whichever kind it is. */
  resized(of: object, bytes: number): void {
    const entry = this.entries.get(of);
    if (entry !== undefined) this.took(of, entry.kind, bytes);
  }
  /** It is of the other kind after all: a picture that is drawn into, or what could be drawn into and is filled from outside. */
  became(of: object, kind: 'textures' | 'targets'): void {
    const entry = this.entries.get(of);
    if (entry === undefined || entry.kind === kind) return;
    const { bytes } = entry;
    this.free(entry);
    const next = { kind, bytes, life: this.life };
    this.entries.set(of, next);
    this.held[kind] += bytes;
    this.lost?.register(of, next);
  }
  /** Everything went with the context it was on. What is let go of later and was of that one gives nothing back. */
  forget(): void {
    this.life += 1;
    for (const kind of Object.keys(this.held) as Kind[]) this.held[kind] = 0;
    this.asked = 0;
  }
  gave(of: object): void {
    const entry = this.entries.get(of);
    if (entry !== undefined) this.free(entry);
  }
  private free(entry: Entry): void {
    if (entry.life !== this.life) return;
    this.held[entry.kind] -= entry.bytes;
    entry.bytes = 0;
  }
  read(): HeldBytes {
    const { textures, targets, buffers } = this.held;
    return { textures, targets, buffers, total: textures + targets + buffers };
  }

  /** Called every time the card had no more to give. */
  onOutOfMemory(listener: () => void): void {
    this.listeners.push(listener);
  }
  /** It had not. Whether anybody was there to hear it. */
  ranOut(): boolean {
    for (const listener of this.listeners) listener();
    return this.listeners.length > 0;
  }
}

/** Bytes to a texel, or to a block of four by four where it is packed for the card. */
const PACKED = /^(bc|etc2|eac|astc)/;
function texelBytes(format: string): readonly [bytes: number, block: number] {
  if (PACKED.test(format)) {
    const block = Number(/^astc-(\d+)x/.exec(format)?.[1] ?? 4);
    return [/^(bc1|bc4|etc2-rgb8|eac-r11)/.test(format) ? 8 : 16, block];
  }
  if (format === 'stencil8') return [1, 1];
  if (format === 'depth16unorm') return [2, 1];
  if (format === 'depth32float-stencil8') return [8, 1];
  if (format.startsWith('depth')) return [4, 1];
  const channels =
    format.startsWith('rgba') || format.startsWith('bgra')
      ? 4
      : format.startsWith('rg11') || format.startsWith('rgb')
        ? 0
        : format.startsWith('rg')
          ? 2
          : 1;
  /* `rg11b10ufloat`, `rgb10a2unorm` and `rgb9e5ufloat` are four bytes whole. */
  if (channels === 0) return [4, 1];
  const bits = Number(/(8|16|32)/.exec(format)?.[1] ?? 8);
  return [(channels * bits) / 8, 1];
}

/** What a texture takes, with all its levels, layers and samples. */
export function textureBytes(
  format: string,
  width: number,
  height: number,
  layers = 1,
  levels = 1,
  samples = 1,
  isVolume = false,
): number {
  const [bytes, block] = texelBytes(format);
  let sum = 0;
  for (let level = 0; level < levels; level += 1) {
    const [w, h] = [Math.max(1, width >> level), Math.max(1, height >> level)];
    const deep = isVolume ? Math.max(1, layers >> level) : layers;
    sum += Math.ceil(w / block) * Math.ceil(h / block) * deep * bytes;
  }
  return sum * samples;
}

const HEARD = new WeakMap<object, HeldMemory>();
/** `GPUTextureUsage.RENDER_ATTACHMENT`, which is no global where there is no device. */
const DRAWN_INTO = 0x10;

/** The context has gone with everything on it. */
export function forgetHeld(context: object): void {
  HEARD.get(context)?.forget();
}

/** The memory of a device, counted from now on. Asking again gives the same. */
export function countDevice(device: GPUDevice): HeldMemory {
  const known = HEARD.get(device);
  if (known !== undefined) return known;
  const memory = new HeldMemory();
  HEARD.set(device, memory);
  const gives = <T extends { destroy(): void }>(made: T): T => {
    const { destroy } = made;
    if (typeof destroy !== 'function') return made;
    made.destroy = function (this: T): void {
      memory.gave(made);
      destroy.call(made);
    };
    return made;
  };
  const { createTexture, createBuffer } = device;
  if (typeof createTexture === 'function')
    device.createTexture = (descriptor) => {
      const made = createTexture.call(device, descriptor);
      const { size, format, mipLevelCount = 1, sampleCount = 1, dimension, usage } = descriptor;
      const [w, h, d] =
        Symbol.iterator in Object(size)
          ? [...(size as Iterable<number>)]
          : [
              (size as GPUExtent3DDict).width,
              (size as GPUExtent3DDict).height,
              (size as GPUExtent3DDict).depthOrArrayLayers,
            ];
      memory.took(
        made,
        (usage & DRAWN_INTO) !== 0 ? 'targets' : 'textures',
        textureBytes(
          format,
          w ?? 1,
          h ?? 1,
          d ?? 1,
          mipLevelCount,
          sampleCount,
          dimension === '3d',
        ),
      );
      return gives(made);
    };
  /* A picture that makes its own levels is asked for as something to draw into, and so is one that a browser's image is copied to. What tells it from a target is that somebody fills it. */
  const { queue } = device;
  if (queue !== undefined && queue !== null) {
    const { copyExternalImageToTexture, writeTexture } = queue;
    if (typeof copyExternalImageToTexture === 'function')
      queue.copyExternalImageToTexture = (
        source: GPUCopyExternalImageSourceInfo,
        destination: GPUCopyExternalImageDestInfo,
        size: GPUExtent3D | Iterable<number>,
      ) => {
        memory.became(destination.texture, 'textures');
        copyExternalImageToTexture.call(queue, source, destination, size as Iterable<number>);
      };
    if (typeof writeTexture === 'function')
      queue.writeTexture = (
        destination: GPUTexelCopyTextureInfo,
        data: AllowSharedBufferSource,
        layout: GPUTexelCopyBufferLayout,
        size: GPUExtent3D | Iterable<number>,
      ) => {
        memory.became(destination.texture, 'textures');
        writeTexture.call(queue, destination, data, layout, size as Iterable<number>);
      };
  }
  if (typeof createBuffer === 'function')
    device.createBuffer = (descriptor) => {
      const made = createBuffer.call(device, descriptor);
      memory.took(made, 'buffers', descriptor.size);
      return gives(made);
    };
  return memory;
}

/** What a WebGL2 internal format is called by the other: enough of them to know how large each is. */
function glFormat(gl: WebGL2RenderingContext, format: number): string {
  GL_NAMES ??= new Map<number, string>([
    [gl.R8, 'r8unorm'],
    [gl.RED, 'r8unorm'],
    [gl.LUMINANCE, 'r8unorm'],
    [gl.R16F, 'r16float'],
    [gl.R16UI, 'r16uint'],
    [gl.R32F, 'r32float'],
    [gl.R32UI, 'r32uint'],
    [gl.R32I, 'r32sint'],
    [gl.R8UI, 'r8uint'],
    [gl.RG8, 'rg8unorm'],
    [gl.RG16F, 'rg16float'],
    [gl.RG32F, 'rg32float'],
    [gl.RG16UI, 'rg16uint'],
    [gl.RG32UI, 'rg32uint'],
    [gl.RG8UI, 'rg8uint'],
    [gl.RGB8, 'rgba8unorm'],
    [gl.SRGB8, 'rgba8unorm'],
    [gl.RGBA8, 'rgba8unorm'],
    [gl.RGBA, 'rgba8unorm'],
    [gl.RGB, 'rgba8unorm'],
    [gl.SRGB8_ALPHA8, 'rgba8unorm-srgb'],
    [gl.RGBA8UI, 'rgba8uint'],
    [gl.RGBA16F, 'rgba16float'],
    [gl.RGB16F, 'rgba16float'],
    [gl.RGBA16UI, 'rgba16uint'],
    [gl.RGBA32F, 'rgba32float'],
    [gl.RGB32F, 'rgba32float'],
    [gl.RGBA32UI, 'rgba32uint'],
    [gl.R11F_G11F_B10F, 'rg11b10ufloat'],
    [gl.RGB9_E5, 'rgb9e5ufloat'],
    [gl.RGB10_A2, 'rgb10a2unorm'],
    [gl.DEPTH_COMPONENT16, 'depth16unorm'],
    [gl.DEPTH_COMPONENT24, 'depth24plus'],
    [gl.DEPTH_COMPONENT32F, 'depth32float'],
    [gl.DEPTH24_STENCIL8, 'depth24plus-stencil8'],
    [gl.DEPTH32F_STENCIL8, 'depth32float-stencil8'],
  ]);
  return GL_NAMES.get(format) ?? 'rgba8unorm';
}
let GL_NAMES: Map<number, string> | null = null;
/** From how much on it is asked whether it was there, since the question waits for the card. */
const ASKS_AT = 4_000_000;

/** `countDevice` for a WebGL2 context. */
export function countContext(gl: WebGL2RenderingContext): HeldMemory {
  const known = HEARD.get(gl);
  if (known !== undefined) return known;
  const memory = new HeldMemory();
  HEARD.set(gl, memory);
  const over = <K extends keyof WebGL2RenderingContext>(
    name: K,
    after: (args: number[] & unknown[]) => void,
  ): void => {
    const own = gl[name] as unknown;
    if (typeof own !== 'function') return;
    (gl as unknown as Record<string, unknown>)[name] = function (...args: unknown[]): unknown {
      const answer = own.apply(gl, args) as unknown;
      after(args as number[] & unknown[]);
      return answer;
    };
  };
  const bound = (target: number): object | null => {
    const is =
      target === gl.TEXTURE_2D
        ? gl.TEXTURE_BINDING_2D
        : target === gl.TEXTURE_3D
          ? gl.TEXTURE_BINDING_3D
          : target === gl.TEXTURE_2D_ARRAY
            ? gl.TEXTURE_BINDING_2D_ARRAY
            : gl.TEXTURE_BINDING_CUBE_MAP;
    return gl.getParameter(is) as object | null;
  };
  const isDepth = (format: string): Kind => (format.startsWith('depth') ? 'targets' : 'textures');
  over('texStorage2D', ([target, levels, format, w, h]) => {
    const texture = bound(target as number);
    const name = glFormat(gl, format as number);
    if (texture !== null)
      memory.took(
        texture,
        isDepth(name),
        textureBytes(
          name,
          w as number,
          h as number,
          target === gl.TEXTURE_CUBE_MAP ? 6 : 1,
          levels,
        ),
      );
  });
  over('texStorage3D', ([target, levels, format, w, h, d]) => {
    const texture = bound(target as number);
    const name = glFormat(gl, format as number);
    if (texture !== null)
      memory.took(
        texture,
        isDepth(name),
        textureBytes(name, w as number, h as number, d, levels, 1, target === gl.TEXTURE_3D),
      );
  });
  over('texImage2D', (args) => {
    const [target, level, format, w, h] = args;
    const texture = bound(target as number);
    if (texture === null) return;
    const last = args.at(-1) as { readonly width?: number; readonly height?: number } | null;
    const [wide, high] =
      args.length > 6 ? [w as number, h as number] : [last?.width ?? 1, last?.height ?? 1];
    const bytes = textureBytes(glFormat(gl, format as number), wide, high);
    const isFirst =
      level === 0 && (target === gl.TEXTURE_2D || target === gl.TEXTURE_CUBE_MAP_POSITIVE_X);
    if (isFirst && target === gl.TEXTURE_2D) firsts.set(texture, bytes);
    if (isFirst) memory.took(texture, 'textures', bytes);
    else memory.grew(texture, 'textures', bytes);
  });
  /** What the first level of one takes whose others the card makes itself. */
  const firsts = new WeakMap<object, number>();
  over('texImage3D', ([target, level, format, w, h, d]) => {
    const texture = bound(target as number);
    if (texture === null) return;
    const bytes = textureBytes(
      glFormat(gl, format as number),
      w as number,
      h as number,
      d as number,
    );
    if (level !== 0) return memory.grew(texture, 'textures', bytes);
    firsts.set(texture, bytes);
    memory.took(texture, 'textures', bytes);
  });
  const packed = ([target, level, , , , ...rest]: unknown[]): void => {
    const texture = bound(target as number);
    const data = rest.find((one) => ArrayBuffer.isView(one)) as ArrayBufferView | undefined;
    if (texture === null || data === undefined) return;
    if (level === 0) memory.took(texture, 'textures', data.byteLength);
    else memory.grew(texture, 'textures', data.byteLength);
  };
  over('compressedTexImage3D', packed);
  over('generateMipmap', ([target]) => {
    const texture = bound(target as number);
    const first = texture === null ? undefined : firsts.get(texture);
    if (texture !== null && first !== undefined)
      memory.resized(texture, Math.floor((first * 4) / 3));
  });
  const drawn = (format: number, w: number, h: number, samples = 1): void => {
    const buffer = gl.getParameter(gl.RENDERBUFFER_BINDING) as object | null;
    if (buffer !== null)
      memory.took(
        buffer,
        'targets',
        textureBytes(glFormat(gl, format), w, h, 1, 1, Math.max(1, samples)),
      );
  };
  over('renderbufferStorage', ([, format, w, h]) =>
    drawn(format as number, w as number, h as number),
  );
  over('renderbufferStorageMultisample', ([, samples, format, w, h]) =>
    drawn(format as number, w as number, h as number, samples),
  );
  /* A texture that something is drawn into is a target from then on. These two and the next are called in every frame, so nothing is made for them. */
  const { framebufferTexture2D, framebufferTextureLayer, bufferData } = gl;
  if (typeof framebufferTexture2D === 'function')
    gl.framebufferTexture2D = (target, attachment, face, texture, level) => {
      framebufferTexture2D.call(gl, target, attachment, face, texture, level);
      if (texture !== null) memory.became(texture, 'targets');
    };
  if (typeof framebufferTextureLayer === 'function')
    gl.framebufferTextureLayer = (target, attachment, texture, level, layer) => {
      framebufferTextureLayer.call(gl, target, attachment, texture, level, layer);
      if (texture !== null) memory.became(texture, 'targets');
    };
  const bindings = new Map<number, number>([
    [gl.ARRAY_BUFFER, gl.ARRAY_BUFFER_BINDING],
    [gl.ELEMENT_ARRAY_BUFFER, gl.ELEMENT_ARRAY_BUFFER_BINDING],
    [gl.UNIFORM_BUFFER, gl.UNIFORM_BUFFER_BINDING],
    [gl.PIXEL_PACK_BUFFER, gl.PIXEL_PACK_BUFFER_BINDING],
    [gl.PIXEL_UNPACK_BUFFER, gl.PIXEL_UNPACK_BUFFER_BINDING],
    [gl.COPY_WRITE_BUFFER, gl.COPY_WRITE_BUFFER_BINDING],
    [gl.TRANSFORM_FEEDBACK_BUFFER, gl.TRANSFORM_FEEDBACK_BUFFER_BINDING],
  ]);
  /* Which of its forms is meant goes by how many it is given, so they are handed on as they came. */
  const fill = bufferData as (this: WebGL2RenderingContext, ...args: unknown[]) => void;
  if (typeof bufferData === 'function')
    gl.bufferData = ((
      target: number,
      data: number | ArrayBufferView | null,
      usage: number,
      from?: number,
      many?: number,
    ) => {
      if (from === undefined) fill.call(gl, target, data, usage);
      else fill.call(gl, target, data, usage, from, many ?? 0);
      const is = bindings.get(target);
      const buffer = is === undefined ? null : (gl.getParameter(is) as object | null);
      if (buffer !== null)
        memory.took(buffer, 'buffers', typeof data === 'number' ? data : (data?.byteLength ?? 0));
    }) as typeof gl.bufferData;
  for (const name of ['deleteTexture', 'deleteBuffer', 'deleteRenderbuffer'] as const)
    over(name, ([of]) => void (of !== null && memory.gave(of as unknown as object)));
  return memory;
}

/** Once a frame: whether what was asked for since was there. WebGL2 says so only to who asks, and asking waits for the card, so only after a good deal was asked for. */
export function checkContext(gl: WebGL2RenderingContext, memory: HeldMemory): void {
  if (memory.asked < ASKS_AT) return;
  memory.asked = 0;
  if (gl.getError() === gl.OUT_OF_MEMORY) memory.ranOut();
}
