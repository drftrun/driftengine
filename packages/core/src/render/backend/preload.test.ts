import { afterEach, expect, test, vi } from 'vitest';
import { preloadBackend } from './preload.ts';

afterEach(() => vi.unstubAllGlobals());

test('FETCHES THE BACKEND THE PAGE WILL DRAW WITH, and not the other', async () => {
  vi.stubGlobal('navigator', {});
  expect(await preloadBackend({ search: '' }), 'a browser without WebGPU').toBe('webgl2');
  vi.stubGlobal('navigator', { gpu: {} });
  expect(await preloadBackend({ search: '?backend=webgl2' })).toBe('webgl2');
  expect(await preloadBackend({ search: '', preferWebGpu: false })).toBe('webgl2');
  expect(await preloadBackend({ search: '' })).toBe('webgpu');
  expect(await preloadBackend({ search: '?backend=webgpu', preferWebGpu: false })).toBe('webgpu');
});
