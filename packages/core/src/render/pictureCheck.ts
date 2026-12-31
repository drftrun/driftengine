/**
 * Whether what lies on the card is still what was put there. One responsibility: to ask, a picture at a time, and to say which is not.
 *
 * A phone gave back single stones of a floor without their light after an hour of play, and drew the same place right when it was opened anew. Nothing says so: the texture is there, no call
 * fails, and what is read from it is something else. So a few thousand texels of each picture, spread over all of it and its smaller levels (of one in blocks over the largest), are mixed into 256 numbers where they lie, once
 * right after it was put there and then again, one picture every half a second and all of them when the page comes back to the front, which is when a phone has had its memory for others.
 *
 * What is wrong is put there again where what it was made of is still somewhere (`WeakRef`, so nothing is kept for it), and where that is gone and whoever made it said how to come by it once more
 * (`again`), it is fetched and put there then. Whoever listens is told when it is right again, or that it is not. **Where one was lost others were as well**, so all of them are asked at once from there on,
 * those that are drawn before those that are not.
 *
 * What it gives up is what lies between the texels it looks at: a fault smaller than some twenty by twenty of a page of two thousand may be missed. **It costs a draw of 256 pixels, and nobody
 * waits for the answer**, which is read some pictures later. What would make it wrong is a card that answers the same question with two answers, so one that differs is asked a second time before a word is said.
 *
 * WebGL2 alone. No WebGPU device has been found at fault, and there the pictures are the device's own to look after.
 */
import { compileProgram } from './shader.ts';
import type { SurfaceTexture } from './surfaceTexture.ts';
import { setViewport, viewportOf } from './glViewport.ts';

/** A picture whose numbers are not what they were. */
export interface LostPicture {
  /** What `createSurfaceTexture`, `createSurfaceTextureArray` or `createLightmap` answered. */
  readonly texture: object;
  readonly kind: 'picture' | 'light page';
  readonly width: number;
  readonly height: number;
  /** Put there again already. Where not, whoever made it has to make it again. */
  readonly isPutBack: boolean;
  /** Where `again` was asked and did not bring it: what it said. */
  readonly why?: string;
}

/** So many cells to a side, each mixing so many texels. */
const SIDE = 16;
const EACH = 16;
const BYTES = SIDE * SIDE * 4;
/** Between one picture and the next, in milliseconds. */
const PAUSE = 500;
/** So long without a picture, in milliseconds, and the page was away. */
const AWAY = 4000;
/** So many pictures are drawn after one was put there before it is looked at: where it lies is the driver's to settle first. */
const RESTS = 4;
/** Of those that are asked in turn, every so-manieth is one that nobody draws. */
const UNSEEN = 4;

const VERTEX = `#version 300 es
void main() {
  gl_Position = vec4(vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4.0 - 1.0, 0.0, 1.0);
}`;
const FRAGMENT = `#version 300 es
precision highp float;
precision highp int;
precision highp sampler2DArray;
uniform sampler2DArray uPicture;
uniform int uLevels;
out vec4 outNumbers;
uint mixed(uint a, uint b) {
  uint h = (a ^ b) * 0x9e3779b1u;
  return h ^ (h >> 15);
}
void main() {
  ivec2 cell = ivec2(gl_FragCoord.xy);
  uint seed = uint(cell.y * ${SIDE} + cell.x) + 1u;
  uint all = seed;
  for (int i = 0; i < ${EACH}; i++) {
    /* The last quarter of them look at the smaller levels, which a floor seen from the side is read from. */
    int level = i < ${(EACH * 3) / 4} ? 0 : 1 + (i % max(1, uLevels - 1));
    if (level >= uLevels) level = 0;
    ivec3 size = textureSize(uPicture, level);
    uint r = mixed(seed, uint(i) * 7919u);
    /* One from each part of it: a cell of the picture for each cell here, and any texel in that. */
    ivec2 at = (cell * size.xy + ivec2(int(r & 1023u), int((r >> 10) & 1023u)) * size.xy / 1024) / ${SIDE};
    vec4 texel = texelFetch(uPicture, ivec3(min(at, size.xy - 1), int(r >> 20) % size.z), level);
    uvec4 told = uvec4(texel * 255.0 + 0.5);
    all = mixed(all, told.r | (told.g << 8) | (told.b << 16) | (told.a << 24));
  }
  outNumbers = vec4(uvec4(all, all >> 8, all >> 16, all >> 24) & 255u) / 255.0;
}`;

interface Known {
  readonly texture: WeakRef<SurfaceTexture>;
  /** Which filling of it the numbers are of. */
  filling: number;
  numbers: Uint8Array | null;
  /** It answered otherwise once: asked again before anything is said. */
  isDoubted: boolean;
  /** How many pictures have been drawn since it was put there. */
  age: number;
  /** It was lost and is on its way again: not asked until it is there. */
  isComing: boolean;
}

export class PictureCheck {
  private readonly known: Known[] = [];
  private readonly listeners: ((lost: LostPicture) => void)[] = [];
  private asking: {
    readonly of: Known;
    readonly fence: WebGLSync;
    readonly answer: WebGLBuffer;
    readonly filling: number;
  } | null = null;
  private tools: {
    readonly program: WebGLProgram;
    readonly levels: WebGLUniformLocation | null;
    readonly target: WebGLFramebuffer;
    readonly cells: WebGLRenderbuffer;
    readonly corners: WebGLVertexArrayObject;
  } | null = null;
  private next = 0;
  private turns = 0;
  private asked = -Infinity;
  private stepped = -Infinity;
  /** Those that are to be asked one a picture, without a pause, and who waits for which of them. */
  private readonly owed = new Set<Known>();
  private readonly waiting: {
    readonly left: Set<Known>;
    readonly found: LostPicture[];
    readonly done: (found: readonly LostPicture[]) => void;
  }[] = [];

  constructor(private readonly gl: WebGL2RenderingContext) {}

  onLost(listener: (lost: LostPicture) => void): void {
    this.listeners.push(listener);
  }

  watch(texture: SurfaceTexture): void {
    this.known.push({
      texture: new WeakRef(texture),
      filling: -1,
      numbers: null,
      isDoubted: false,
      age: 0,
      isComing: false,
    });
  }

  /** Ask all of them, one a picture, `first` before the rest. Resolves with those that were not what they had been, once each is there again or is known not to come. */
  all(first: readonly object[] = []): Promise<readonly LostPicture[]> {
    this.forget();
    if (this.known.length === 0) return Promise.resolve([]);
    this.owesAll(new Set(first));
    return new Promise((done) => this.waiting.push({ left: new Set(this.known), found: [], done }));
  }

  /** Once a picture of the game's, when it is drawn: take the answer that is there, and ask the next question where it is time to. */
  step(now: number): void {
    if (now - this.stepped > AWAY && this.stepped > 0) this.owesAll();
    this.stepped = now;
    if (this.asking !== null) {
      this.answered();
      return;
    }
    /* What was put there last first: its numbers are to be those of what was put there. */
    let of: Known | undefined;
    for (const one of this.known) if (one.numbers === null && (one.age += 1) > RESTS) of = one;
    const isTime = now - this.asked >= PAUSE;
    if (of === undefined && this.owed.size === 0 && !isTime) return;
    this.asked = now;
    this.forget();
    if (of === undefined)
      for (const one of this.owed) if (one.age > RESTS && !one.isComing) of ??= one;
    if (of === undefined && isTime) of = this.nextInTurn();
    if (of === undefined || of.age <= RESTS || of.isComing) return;
    const texture = of.texture.deref();
    if (texture === undefined) return;
    this.ask(of, texture);
    /* Its own look at it counts for nothing. */
    texture.isSeen = false;
  }

  /** The one that is asked next where nothing presses: of those that are drawn, and now and then of the others. */
  private nextInTurn(): Known | undefined {
    const { known } = this;
    this.turns += 1;
    const wants = this.turns % UNSEEN !== 0;
    for (let i = 1; i <= known.length; i++) {
      const at = (this.next + i) % known.length;
      if (known[at]?.texture.deref()?.isSeen !== wants) continue;
      this.next = at;
      return known[at];
    }
    this.next = (this.next + 1) % Math.max(1, known.length);
    return known[this.next];
  }

  /** All of them are to be asked at once: `first`, then those that are drawn, then the rest. What was owed already stays before them. */
  private owesAll(first: ReadonlySet<object> = new Set()): void {
    const rank = ({ texture }: Known): number => {
      const it = texture.deref();
      return it !== undefined && first.has(it) ? 0 : it?.isSeen === true ? 1 : 2;
    };
    const before = first.size > 0 ? [...this.owed] : [];
    if (first.size > 0) this.owed.clear();
    for (const wanted of [0, 1, 2])
      for (const one of this.known) if (rank(one) === wanted) this.owed.add(one);
    for (const one of before) this.owed.add(one);
  }

  dispose(): void {
    const { gl, tools } = this;
    if (this.asking !== null) {
      gl.deleteSync(this.asking.fence);
      gl.deleteBuffer(this.asking.answer);
    }
    this.asking = null;
    for (const { done, found } of this.waiting.splice(0)) done(found);
    if (tools === null) return;
    gl.deleteProgram(tools.program);
    gl.deleteFramebuffer(tools.target);
    gl.deleteRenderbuffer(tools.cells);
    gl.deleteVertexArray(tools.corners);
    this.tools = null;
  }

  private forget(): void {
    for (let i = this.known.length - 1; i >= 0; i--) {
      const texture = (this.known[i] as Known).texture.deref();
      if (texture !== undefined && !texture.isDisposed) continue;
      const [gone] = this.known.splice(i, 1);
      this.settled(gone as Known, null);
    }
  }

  private make(): NonNullable<PictureCheck['tools']> | null {
    if (this.tools !== null) return this.tools;
    const { gl } = this;
    const program = compileProgram(gl, VERTEX, FRAGMENT, 'pictureCheck');
    const [target, cells, corners] = [
      gl.createFramebuffer(),
      gl.createRenderbuffer(),
      gl.createVertexArray(),
    ];
    if (target === null || cells === null || corners === null) return null;
    gl.bindRenderbuffer(gl.RENDERBUFFER, cells);
    gl.renderbufferStorage(gl.RENDERBUFFER, gl.RGBA8, SIDE, SIDE);
    gl.bindRenderbuffer(gl.RENDERBUFFER, null);
    const levels = gl.getUniformLocation(program, 'uLevels');
    this.tools = { program, levels, target, cells, corners };
    return this.tools;
  }

  /** Every state it needs is put back as it was: it runs between two pictures, and what a renderer believes to be set is set. */
  private ask(of: Known, texture: SurfaceTexture): void {
    const { gl } = this;
    const held = {
      program: gl.getParameter(gl.CURRENT_PROGRAM) as WebGLProgram | null,
      corners: gl.getParameter(gl.VERTEX_ARRAY_BINDING) as WebGLVertexArrayObject | null,
      read: gl.getParameter(gl.READ_FRAMEBUFFER_BINDING) as WebGLFramebuffer | null,
      draw: gl.getParameter(gl.DRAW_FRAMEBUFFER_BINDING) as WebGLFramebuffer | null,
      unit: gl.getParameter(gl.ACTIVE_TEXTURE) as number,
      mask: gl.getParameter(gl.COLOR_WRITEMASK) as boolean[],
      view: [...viewportOf(gl)] as [number, number, number, number],
      on: [gl.BLEND, gl.CULL_FACE, gl.DEPTH_TEST, gl.SCISSOR_TEST, gl.STENCIL_TEST].filter((one) =>
        gl.isEnabled(one),
      ),
    };
    const tools = this.make();
    if (tools === null) return;
    gl.activeTexture(gl.TEXTURE0);
    const picture = gl.getParameter(gl.TEXTURE_BINDING_2D_ARRAY) as WebGLTexture | null;
    const sampler = gl.getParameter(gl.SAMPLER_BINDING) as WebGLSampler | null;
    for (const one of held.on) gl.disable(one);
    gl.colorMask(true, true, true, true);
    gl.bindFramebuffer(gl.FRAMEBUFFER, tools.target);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, tools.cells);
    setViewport(gl, 0, 0, SIDE, SIDE);
    gl.useProgram(tools.program);
    gl.bindVertexArray(tools.corners);
    gl.bindSampler(0, null);
    texture.bind(gl, 0);
    gl.uniform1i(tools.levels, texture.levels);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    /* One of its own each time: a browser keeps a copy of what is read once, and warns where it is written again. */
    const answer = gl.createBuffer();
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER, answer);
    gl.bufferData(gl.PIXEL_PACK_BUFFER, BYTES, gl.STREAM_READ);
    gl.readPixels(0, 0, SIDE, SIDE, gl.RGBA, gl.UNSIGNED_BYTE, 0);
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
    const fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, picture);
    gl.bindSampler(0, sampler);
    gl.activeTexture(held.unit);
    gl.bindVertexArray(held.corners);
    gl.useProgram(held.program);
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, held.read);
    gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, held.draw);
    gl.colorMask(...(held.mask as [boolean, boolean, boolean, boolean]));
    setViewport(gl, ...held.view);
    for (const one of held.on) gl.enable(one);
    if (fence !== null && answer !== null)
      this.asking = { of, fence, answer, filling: texture.filling };
  }

  private answered(): void {
    const { gl, asking } = this;
    if (asking === null) return;
    const state = gl.clientWaitSync(asking.fence, 0, 0);
    if (state === gl.TIMEOUT_EXPIRED) return;
    gl.deleteSync(asking.fence);
    this.asking = null;
    const { of } = asking;
    const texture = of.texture.deref();
    if (state !== gl.WAIT_FAILED && texture !== undefined && !texture.isDisposed) {
      const numbers = new Uint8Array(BYTES);
      gl.bindBuffer(gl.PIXEL_PACK_BUFFER, asking.answer);
      gl.getBufferSubData(gl.PIXEL_PACK_BUFFER, 0, numbers);
      gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
      if (
        asking.filling !== texture.filling ||
        of.filling !== texture.filling ||
        of.numbers === null
      ) {
        /* The first look at what is in it now, or it was filled anew while it was looked at. */
        const isCurrent = asking.filling === texture.filling;
        of.numbers = isCurrent ? numbers : null;
        of.filling = isCurrent ? asking.filling : -1;
        of.isDoubted = false;
      } else if (!of.numbers.every((x, i) => x === numbers[i])) {
        if (of.isDoubted) {
          of.isDoubted = false;
          gl.deleteBuffer(asking.answer);
          this.lost(of, texture);
          return;
        } else {
          of.isDoubted = true;
          this.owed.add(of);
          gl.deleteBuffer(asking.answer);
          return;
        }
      } else of.isDoubted = false;
    }
    gl.deleteBuffer(asking.answer);
    this.settled(of, null);
  }

  /** Nothing more is to be asked of this one, and whoever waited for all of them has them where it was the last. */
  private settled(of: Known, lost: LostPicture | null): void {
    this.owed.delete(of);
    for (const one of this.waiting) if (one.left.delete(of) && lost !== null) one.found.push(lost);
    for (let i = this.waiting.length - 1; i >= 0; i--) {
      const { left, done, found } = this.waiting[i] as (typeof this.waiting)[0];
      if (left.size > 0) continue;
      this.waiting.splice(i, 1);
      done(found);
    }
  }

  /** It is not what it was: put it there again, now or when it has been fetched. */
  private lost(of: Known, texture: SurfaceTexture): void {
    /* A card that took this one took others in the same moment. */
    this.owesAll();
    if (texture.putBack(this.gl)) return this.tell(of, texture, true);
    const coming = texture.bringBack(this.gl);
    if (coming === null) return this.tell(of, texture, false);
    of.isComing = true;
    this.owed.delete(of);
    const arrives = (isPutBack: boolean, why?: string): void => {
      of.isComing = false;
      /* Let go of while it was on its way: nobody's any more. */
      if (texture.isDisposed) return this.forget();
      this.tell(of, texture, isPutBack, why);
    };
    coming.then(arrives, (error: unknown) =>
      arrives(false, error instanceof Error ? error.message : String(error)),
    );
  }

  private tell(of: Known, texture: SurfaceTexture, isPutBack: boolean, why?: string): void {
    /* Whatever is in it from here on is what it is held to: a fault is told once. */
    of.numbers = null;
    of.filling = -1;
    of.age = 0;
    const lost: LostPicture = {
      texture,
      kind: texture.isLightPage ? 'light page' : 'picture',
      width: texture.size[0],
      height: texture.size[1],
      isPutBack,
      ...(why === undefined ? {} : { why }),
    };
    for (const listener of this.listeners) listener(lost);
    this.settled(of, lost);
  }
}
