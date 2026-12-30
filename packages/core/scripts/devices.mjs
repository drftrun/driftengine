/**
 * A machine worse than this one, for a page: what a cheap phone does not have, what an old one refuses, and what goes wrong on some.
 *
 * Most of what breaks on players' phones comes from a limit nobody asked about, and nobody asks because the machine a game is made on
 * has none of them. Each of these takes one thing away before the page's own scripts run, so the game meets it as it would out there.
 *
 *     const { beforeLoad, prepare } = deviceNamed('weak-webgl2');
 *     const page = await client.page(url, w, h, { beforeLoad });
 *     await prepare?.(page);
 */

const WEBGL = (body) => `(() => {
  const get = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (kind, ...rest) {
    const gl = get.call(this, kind, ...rest);
    if (gl === null || kind !== 'webgl2' || gl.__weakened) return gl;
    gl.__weakened = true;
    ${body}
    return gl;
  };
})();`;

const NO_WEBGPU = `Object.defineProperty(Navigator.prototype, 'gpu', { get: () => undefined, configurable: true });`;

/** What there is to be, each with a line on who has it. */
export const DEVICES = Object.freeze({
  'weak-webgl2': {
    about: 'No WebGPU, pictures up to 4,096, 16 texture units and nothing extra: a phone from 2018',
    beforeLoad: `${NO_WEBGPU}\n${WEBGL(`
    const parameter = gl.getParameter.bind(gl);
    const least = new Map([[0x0d33, 4096], [0x851c, 4096], [0x84e8, 4096], [0x8872, 16], [0x8b4c, 16], [0x8b4d, 32], [0x88ff, 256], [0x8a2b, 12], [0x8a2d, 12], [0x8a30, 16384], [0x8dfb, 256], [0x8dfd, 224], [0x8d57, 4]]);
    gl.getParameter = (name) => { const value = parameter(name); const most = least.get(name); return most === undefined || typeof value !== 'number' ? value : Math.min(value, most); };
    const extension = gl.getExtension.bind(gl);
    const has = new Set(['EXT_color_buffer_float', 'EXT_color_buffer_half_float', 'WEBGL_lose_context', 'WEBGL_compressed_texture_etc', 'WEBGL_compressed_texture_astc', 'KHR_parallel_shader_compile']);
    gl.getExtension = (name) => (has.has(name) ? extension(name) : null);
    gl.getSupportedExtensions = () => [...has];`)}`,
  },
  'no-float-linear': {
    about: 'Pictures of floating point numbers cannot be read smoothly: most phones',
    beforeLoad: `${WEBGL(`
    const extension = gl.getExtension.bind(gl);
    gl.getExtension = (name) => (/float_linear/.test(name) ? null : extension(name));
    const names = gl.getSupportedExtensions.bind(gl);
    gl.getSupportedExtensions = () => names().filter((name) => !/float_linear/.test(name));`)}
(() => {
  if (typeof GPUAdapter === 'undefined') return;
  const features = Object.getOwnPropertyDescriptor(GPUAdapter.prototype, 'features').get;
  Object.defineProperty(GPUAdapter.prototype, 'features', { configurable: true, get() { return new Set([...features.call(this)].filter((name) => name !== 'float32-filterable')); } });
})();`,
  },
  'pipeline-refused': {
    about: 'Every ninth shader is refused, as some drivers do with one they cannot compile',
    beforeLoad: `(() => {
  if (typeof GPUDevice === 'undefined') return;
  let made = 0;
  for (const name of ['createRenderPipelineAsync', 'createComputePipelineAsync']) {
    const make = GPUDevice.prototype[name];
    GPUDevice.prototype[name] = function (descriptor) {
      made += 1;
      if (made % 9 !== 0) return make.call(this, descriptor);
      return Promise.reject(new GPUPipelineError('refused on purpose: ' + (descriptor.label ?? ''), { reason: 'internal' }));
    };
  }
})();`,
  },
  'device-lost': {
    about:
      'The graphics card is taken away after five seconds, as when a phone runs short of memory',
    beforeLoad: `(() => {
  if (typeof GPUAdapter !== 'undefined') {
    const request = GPUAdapter.prototype.requestDevice;
    GPUAdapter.prototype.requestDevice = async function (...told) {
      const device = await request.apply(this, told);
      if (!window.__deviceTaken) { window.__deviceTaken = true; setTimeout(() => device.destroy(), 5000); }
      return device;
    };
  }
  const get = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (kind, ...rest) {
    const gl = get.call(this, kind, ...rest);
    if (gl !== null && kind === 'webgl2' && !window.__deviceTaken) {
      window.__deviceTaken = true;
      const lose = gl.getExtension('WEBGL_lose_context');
      setTimeout(() => { lose?.loseContext(); setTimeout(() => lose?.restoreContext(), 500); }, 5000);
    }
    return gl;
  };
})();`,
  },
  'slow-cpu': {
    about: 'A processor six times slower than this one: a phone for a hundred euros',
    beforeLoad: '',
    prepare: (page) => page.call('Emulation.setCPUThrottlingRate', { rate: 6 }),
  },
  'file-missing': {
    about: 'Every fifth picture, sound and model does not arrive',
    beforeLoad: `(() => {
  let asked = 0;
  const wanted = /\\.(png|jpe?g|webp|ktx2|drft|glb|bin|ogg|opus|mp3|wav|m4a)(\\?|$)/i;
  const real = window.fetch.bind(window);
  window.fetch = (input, init) => {
    const url = typeof input === 'string' ? input : (input.url ?? String(input));
    if (wanted.test(url) && ++asked % 5 === 0) return Promise.resolve(new Response('not found', { status: 404, statusText: 'Not Found' }));
    return real(input, init);
  };
})();`,
  },
  'no-storage': {
    about: 'Nothing can be saved: a private window, or a full disk',
    beforeLoad: `(() => {
  const refuse = () => { throw new DOMException('refused on purpose', 'QuotaExceededError'); };
  Storage.prototype.setItem = refuse;
  Object.defineProperty(window, 'indexedDB', { configurable: true, get: () => undefined });
})();`,
  },
});

/** The device of this name, or an error naming those there are. */
export function deviceNamed(name) {
  const device = DEVICES[name];
  if (device === undefined)
    throw new Error(`there is no device "${name}". There are ${Object.keys(DEVICES).join(', ')}`);
  return device;
}
