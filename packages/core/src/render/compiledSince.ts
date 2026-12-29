/**
 * What a renderer has compiled since `ready` last answered, by name, with the mesh whose draw asked.
 *
 * Every shader compiled while a game is played can hold a picture: one built where a draw asks for it always does, and one compiled beside
 * the frames can, since the browser prepares it in the process that draws. A profiler shows a long frame and not whose it was, so a game that
 * was ready and still stutters has to guess. This is the list it reads after a minute of play, which is empty where nothing was left to make.
 *
 * It says nothing by itself. A warning would be right in a game that is finished and wrong in every one that brings something new on screen, which
 * is not a fault. What it gives up is that nobody is told who does not ask.
 *
 * **Heard at the device and at the context, and not told by whoever compiles**: a pass of this package, one of another package and a game's own all end
 * there, so none can be forgotten. The last renderer to listen on a device is the one that hears.
 */

/** One shader compiled after `ready` answered. See `RendererApi.compiledSinceReady`. */
export interface CompiledShader {
  /** What the engine calls it, such as `line.additive`. */
  readonly shader: string;
  /** The label of the mesh whose draw asked for it (`MeshOptions.label`), and null where that is not known. */
  readonly mesh: string | null;
  /** How many frames had been drawn since `ready` answered. */
  readonly frame: number;
  /** Whether the picture waited for it. One that was compiled beside the frames may have held one all the same, for less long. */
  readonly isWaitedFor: boolean;
}

/** How many are kept, the first ones: a game that compiles more than this in play has its answer. */
export const KEPT = 256;

export class CompiledSince {
  /** The mesh that is being drawn, or null between draws. Set by the renderer, and looked at only where something is compiled. */
  asking: object | null = null;
  private found: CompiledShader[] = [];
  private frame = 0;

  constructor(private readonly labelOf: (mesh: object) => string | undefined) {}

  /** Whose something is that is compiled now and was asked for earlier. See `onBehalfOf`. */
  behalf: string | null = null;

  /** The label of whoever is asking now, for what is compiled later on its behalf. */
  asked(): string | null {
    return this.asking === null ? this.behalf : (this.labelOf(this.asking) ?? null);
  }

  made(shader: string, isWaitedFor: boolean, mesh: string | null): void {
    if (this.found.length === KEPT) return;
    this.found.push({ shader, mesh, frame: this.frame, isWaitedFor });
  }

  endFrame(): void {
    this.frame += 1;
  }

  /** `ready` has answered: from here on. A list handed out before stays as it was. */
  begin(): void {
    this.found = [];
    this.frame = 0;
  }

  list(): readonly CompiledShader[] {
    return this.found;
  }
}

const LISTENING = new WeakMap<object, CompiledSince>();

/** Have everything compiled on this device or context told to `since`. */
export function listenCompiled(on: object, since: CompiledSince): void {
  LISTENING.set(on, since);
}

/** A label for `tellCompiled` later, of whoever is drawing on this device now. */
export function askedOn(on: object): string | null {
  return LISTENING.get(on)?.asked() ?? null;
}

/** Run `make`, whatever it compiles being for `mesh`, a label from `askedOn`. */
export function onBehalfOf<T>(on: object, mesh: string | null, make: () => T): T {
  const since = LISTENING.get(on);
  if (since === undefined) return make();
  since.behalf = mesh;
  try {
    return make();
  } finally {
    since.behalf = null;
  }
}

/** Something was compiled on this device or context: where a draw waited for it, or beside the frames. */
export function tellCompiled(on: object, shader: string, isWaitedFor: boolean): void {
  LISTENING.get(on)?.made(shader, isWaitedFor, askedOn(on));
}

const NO_NAME = 'one with no label';

const HEARD = new WeakSet<object>();

/** Have a device say what is compiled on it, from now on. Asking again changes nothing. */
export function hearDevice(device: GPUDevice): void {
  if (HEARD.has(device)) return;
  HEARD.add(device);
  const heard = <D extends { label?: string | undefined }, R>(
    make: (this: GPUDevice, descriptor: D) => R,
    isWaitedFor: boolean,
  ) =>
    function (this: GPUDevice, descriptor: D): R {
      tellCompiled(device, descriptor.label ?? NO_NAME, isWaitedFor);
      return make.call(device, descriptor);
    };
  device.createRenderPipeline = heard(device.createRenderPipeline, true);
  device.createComputePipeline = heard(device.createComputePipeline, true);
  /* An older device has neither of these, and whoever compiles looks whether it has. */
  if (typeof device.createRenderPipelineAsync === 'function')
    device.createRenderPipelineAsync = heard(device.createRenderPipelineAsync, false);
  if (typeof device.createComputePipelineAsync === 'function')
    device.createComputePipelineAsync = heard(device.createComputePipelineAsync, false);
}

const NAMES = new WeakMap<object, { readonly shader: string; readonly isWaitedFor: boolean }>();

/** What a WebGL2 program is called, said before it is linked, and whether somebody asks at once how that went, which waits for it. */
export function nameProgram(program: WebGLProgram, shader: string, isWaitedFor: boolean): void {
  NAMES.set(program, { shader, isWaitedFor });
}

/** `hearDevice` for a WebGL2 context, where what compiles is the link. */
export function hearContext(gl: WebGL2RenderingContext): void {
  if (HEARD.has(gl)) return;
  HEARD.add(gl);
  const link = gl.linkProgram;
  gl.linkProgram = function (program: WebGLProgram): void {
    const name = NAMES.get(program);
    tellCompiled(gl, name?.shader ?? NO_NAME, name?.isWaitedFor ?? true);
    link.call(gl, program);
  };
}
