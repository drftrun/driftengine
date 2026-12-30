import { expect, test } from 'vitest';
import { checkContext, countContext, countDevice, textureBytes } from './heldMemory.ts';

test('A TEXTURE IS AS LARGE AS ITS FORMAT, its levels, its layers and its samples make it', () => {
  /* 1024 by 1024 by four bytes, and a third more for the levels down to one. */
  expect(textureBytes('rgba8unorm', 1024, 1024)).toBe(4_194_304);
  expect(textureBytes('rgba8unorm', 1024, 1024, 1, 11)).toBe(5_592_404);
  expect(textureBytes('rgba16float', 100, 10, 6)).toBe(48_000);
  expect(textureBytes('rg11b10ufloat', 100, 10, 1, 1, 4)).toBe(16_000);
  expect(textureBytes('depth32float', 2048, 2048, 2)).toBe(33_554_432);
  /* Packed: 8 bytes for sixteen texels, or 16; and a level of one texel is a block all the same. */
  expect(textureBytes('bc1-rgba-unorm', 256, 256)).toBe(32_768);
  expect(textureBytes('bc7-rgba-unorm', 256, 256, 1, 9)).toBe(87_408);
  expect(textureBytes('astc-8x8-unorm', 256, 256)).toBe(16_384);
  /* A volume has fewer layers in each level, and an array has as many. */
  expect(textureBytes('r8unorm', 4, 4, 4, 3, 1, true)).toBe(64 + 8 + 1);
  expect(textureBytes('r8unorm', 4, 4, 4, 3)).toBe(64 + 16 + 4);
});

test('WHAT A DEVICE IS ASKED FOR IS COUNTED BY KIND, and given back once however often it is let go of', () => {
  const made = (): { destroy(): void } => ({ destroy() {} });
  const device = { createTexture: made, createBuffer: made } as unknown as GPUDevice;
  const memory = countDevice(device);
  expect(countDevice(device)).toBe(memory);
  const picture = device.createTexture({ size: [64, 64], format: 'rgba8unorm', usage: 0x04 });
  device.createTexture({
    size: { width: 32, height: 32 },
    format: 'rgba16float',
    usage: 0x14,
    sampleCount: 4,
  });
  device.createBuffer({ size: 1000, usage: 0x20 });
  expect(memory.read()).toEqual({
    textures: 16_384,
    targets: 32_768,
    buffers: 1000,
    total: 50_152,
  });
  picture.destroy();
  picture.destroy();
  expect(memory.read()).toEqual({ textures: 0, targets: 32_768, buffers: 1000, total: 33_768 });
});

test('A PICTURE IS ONE THOUGH ITS LEVELS ARE DRAWN: what a queue fills from outside is no target', () => {
  const made = (): { destroy(): void } => ({ destroy() {} });
  const heard: unknown[] = [];
  const queue = {
    copyExternalImageToTexture: (...args: unknown[]) => heard.push(args),
    writeTexture: (...args: unknown[]) => heard.push(args),
  };
  const device = { createTexture: made, createBuffer: made, queue } as unknown as GPUDevice;
  const memory = countDevice(device);
  /* TEXTURE_BINDING | COPY_DST | RENDER_ATTACHMENT, as a picture has that makes its own levels, and as a shadow map that is copied into. */
  const asks: GPUTextureDescriptor = { size: [64, 64], format: 'rgba8unorm', usage: 0x16 };
  const [skin, words, shadows] = [1, 2, 3].map(() => device.createTexture(asks)) as [
    GPUTexture,
    GPUTexture,
    GPUTexture,
  ];
  expect(memory.read()).toMatchObject({ textures: 0, targets: 3 * 16_384 });
  device.queue.copyExternalImageToTexture(
    { source: {} as ImageBitmap },
    { texture: skin },
    [64, 64],
  );
  device.queue.writeTexture({ texture: words }, new Uint8Array(4), {}, [1, 1]);
  device.queue.writeTexture({ texture: words }, new Uint8Array(4), {}, [1, 1]);
  expect(heard).toHaveLength(3);
  expect(memory.read()).toMatchObject({ textures: 2 * 16_384, targets: 16_384, total: 3 * 16_384 });
  skin.destroy();
  shadows.destroy();
  expect(memory.read()).toMatchObject({ textures: 16_384, targets: 0 });
});

/** As much of a context as memory is asked of. */
function context() {
  const bound = new Map<number, object | null>();
  const calls: unknown[][] = [];
  let error = 0;
  const gl = {
    TEXTURE_2D: 1,
    TEXTURE_3D: 2,
    TEXTURE_2D_ARRAY: 3,
    TEXTURE_CUBE_MAP: 4,
    TEXTURE_CUBE_MAP_POSITIVE_X: 5,
    TEXTURE_BINDING_2D: 11,
    TEXTURE_BINDING_3D: 12,
    TEXTURE_BINDING_2D_ARRAY: 13,
    TEXTURE_BINDING_CUBE_MAP: 14,
    ARRAY_BUFFER: 21,
    ARRAY_BUFFER_BINDING: 31,
    RENDERBUFFER_BINDING: 40,
    RGBA8: 50,
    RGBA16F: 51,
    DEPTH_COMPONENT24: 52,
    OUT_OF_MEMORY: 0x505,
    getParameter: (what: number) => bound.get(what) ?? null,
    texStorage2D: () => {},
    texStorage3D: () => {},
    texImage2D: () => {},
    texImage3D: () => {},
    compressedTexImage3D: () => {},
    generateMipmap: () => {},
    renderbufferStorage: () => {},
    renderbufferStorageMultisample: () => {},
    framebufferTexture2D: () => {},
    framebufferTextureLayer: () => {},
    bufferData: (...args: unknown[]) => void calls.push(args),
    deleteTexture: () => {},
    deleteBuffer: () => {},
    deleteRenderbuffer: () => {},
    getError: () => error,
  };
  return {
    gl: gl as unknown as WebGL2RenderingContext,
    bound,
    calls,
    fails: () => void (error = 0x505),
  };
}

test('a context counts what is bound when it is made, a buffer filled anew once, and what is drawn into as a target', () => {
  const { gl, bound, calls } = context();
  const memory = countContext(gl);
  const [texture, buffer, depth] = [{}, {}, {}];
  bound.set(11, texture).set(31, buffer).set(40, depth);
  gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, 64, 64);
  gl.bufferData(gl.ARRAY_BUFFER, 4000, 7);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(100), 7);
  gl.renderbufferStorageMultisample(0, 4, gl.DEPTH_COMPONENT24, 10, 10);
  expect(memory.read()).toEqual({ textures: 16_384, targets: 1600, buffers: 400, total: 18_384 });
  /* What it was called with reached the context as it was. */
  expect(calls[0]).toEqual([21, 4000, 7]);
  gl.framebufferTexture2D(0, 0, gl.TEXTURE_2D, texture as WebGLTexture, 0);
  expect(memory.read()).toMatchObject({ textures: 0, targets: 17_984 });
  gl.deleteTexture(texture as WebGLTexture);
  gl.deleteTexture(null);
  expect(memory.read().targets).toBe(1600);
});

test('A PICTURE COUNTS HOWEVER IT CAME TO WEBGL2: in layers, packed, and with the levels it made itself', () => {
  const { gl, bound } = context();
  const memory = countContext(gl);
  const [whole, packed] = [{}, {}];
  bound.set(13, whole);
  gl.texImage3D(3, 0, 50, 64, 64, 1, 0, 0, 0, null);
  expect(memory.read().textures).toBe(16_384);
  /* A third more, and no more than that however often they are made again. */
  gl.generateMipmap(3);
  gl.generateMipmap(3);
  expect(memory.read().textures).toBe(21_845);
  gl.texImage3D(3, 0, 50, 32, 32, 1, 0, 0, 0, null);
  gl.generateMipmap(3);
  expect(memory.read().textures).toBe(5_461);
  bound.set(13, packed);
  gl.compressedTexImage3D(3, 0, 0x8e8c, 8, 8, 1, 0, new Uint8Array(64));
  gl.compressedTexImage3D(3, 1, 0x8e8c, 4, 4, 1, 0, new Uint8Array(16));
  expect(memory.read().textures).toBe(5_461 + 80);
});

test('WHEN A CONTEXT HAD NO MORE, who asked to hear it does; and it is asked only after a good deal was wanted', () => {
  const { gl, bound, fails } = context();
  const memory = countContext(gl);
  bound.set(31, {});
  let heard = 0;
  memory.onOutOfMemory(() => (heard += 1));
  fails();
  gl.bufferData(gl.ARRAY_BUFFER, 1000, 7);
  checkContext(gl, memory);
  expect(heard).toBe(0);
  gl.bufferData(gl.ARRAY_BUFFER, 50_000_000, 7);
  checkContext(gl, memory);
  checkContext(gl, memory);
  expect(heard).toBe(1);
});
