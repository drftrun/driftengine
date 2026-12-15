/** The part of the studio that is on a game's page, run as the browser gets it: from its source, with nothing around it. */
import { Camera } from '@driftengine/core';
import { beforeEach, describe, expect, it } from 'vitest';

import { inPage } from './frameProbe.ts';
import { liveProbe } from './liveProbe.ts';
import type { LiveAsk, LiveSaid } from './liveProtocol.ts';
import { STUDIOS, announce, livePlugin } from './studio.ts';

const STUDIO = 'https://studio.driftengine.dev';
type Said<K extends LiveSaid['say']> = Extract<LiveSaid, { say: K }>;

/** A page with a clock and a frame that go when they are told to, and a renderer that remembers what it was asked. */
function pageWith() {
  let now = 1000;
  let frame: ((time: number) => void) | null = null;
  const said: LiveSaid[] = [];
  const heard = new Map<string, ((event: unknown) => void)[]>();
  const parent = {
    postMessage: (one: LiveSaid, to: string) => (to === STUDIO ? said.push(one) : 0),
  };
  const clock = { now: () => now };
  const page: Record<string, unknown> = {
    parent,
    performance: clock,
    requestAnimationFrame: (act: (time: number) => void) => ((frame = act), 1),
    addEventListener: (name: string, act: (event: unknown) => void) =>
      heard.set(name, [...(heard.get(name) ?? []), act]),
  };
  const quiet = { log: () => 0, info: () => 0, warn: () => 0, error: () => 0 };
  const names = ['globalThis', 'window', 'performance', 'document', 'console', 'location'];
  const document = { title: 'A game', querySelector: () => null };
  new Function(...names, inPage(liveProbe, STUDIOS))(page, page, clock, document, quiet, {
    reload: () => 0,
  });

  const calls: [string, unknown[]][] = [];
  class Renderer {
    readonly backend = 'webgpu';
    readonly rendererName = 'A card';
    readonly cssWidth = 800;
    readonly cssHeight = 400;
    beginFrame(): void {}
    endFrame(): void {}
    bindMeshPass(...given: unknown[]): void {
      calls.push(['bindMeshPass', given]);
    }
    drawMesh(...given: unknown[]): void {
      calls.push(['drawMesh', given]);
    }
    drawTwice(of: object, at: Float32Array): void {
      this.drawMesh(of, at);
      this.drawMesh(of, at);
    }
    drawShadowCasters(casters: (sink: object) => void): void {
      casters({ mesh: (...given: unknown[]) => calls.push(['shadow', given]) });
    }
    drawSceneCasters(casters: (sink: object) => void): void {
      casters({ mesh: (...given: unknown[]) => calls.push(['scene', given]) });
    }
    setBloom(...given: unknown[]): void {
      calls.push(['setBloom', given]);
    }
  }
  const renderer = new Renderer();
  (page['__driftengineRenderer'] as (one: object) => void)(renderer);
  const ask = (one: LiveAsk, origin = STUDIO, source: unknown = parent): void => {
    for (const act of heard.get('message') ?? [])
      act({ data: { driftLive: 1, ...one }, origin, source });
  };
  const tick = (ms: number, act: () => void): void => {
    (page['requestAnimationFrame'] as (act: (time: number) => void) => void)(act);
    now += ms;
    frame?.(now);
  };
  const last = <K extends LiveSaid['say']>(say: K): Said<K> =>
    said.filter((one): one is Said<K> => one.say === say).at(-1) as Said<K>;
  return { renderer, calls, said, ask, tick, last, clock, quiet };
}

const AT = (x: number, y = 0, z = 0): Float32Array =>
  new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1]);
const bounds = { min: [-1, -1, -1], max: [1, 1, 1] };

describe('a game the studio looks into', () => {
  let page: ReturnType<typeof pageWith>;
  let camera: Camera;
  const air = { directionalDir: [0, 1, 0], ambient: [0.1, 0.2, 0.3], fogDensity: 0.01 };
  const [box, ball] = [
    { bounds, indexCount: 36, label: 'A box' },
    { bounds, indexCount: 600 },
  ];
  const frame = (): void =>
    page.tick(300, () => {
      page.calls.length = 0;
      const { renderer } = page;
      renderer.beginFrame();
      renderer.drawShadowCasters((sink) =>
        (sink as { mesh(...given: unknown[]): void }).mesh(box, AT(0)),
      );
      renderer.bindMeshPass(camera, air);
      renderer.drawMesh(box, AT(0));
      renderer.drawTwice(ball, AT(5));
      renderer.setBloom(0.5, 1);
      renderer.endFrame();
    });
  const called = (name: string): unknown[][] =>
    page.calls.filter(([one]) => one === name).map(([, given]) => given);

  beforeEach(() => {
    page = pageWith();
    camera = new Camera();
    camera.position[2] = 10;
    camera.updateMatrices(2);
  });

  it('ANSWERS THE STUDIO THAT HOLDS IT AND NOBODY ELSE', () => {
    page.ask({ ask: 'hello' }, 'https://elsewhere.example');
    page.ask({ ask: 'hello' }, STUDIO, {});
    page.ask({ ask: 'hello' }, 'https://studio.driftengine.dev.evil.example');
    expect(page.said).toEqual([]);
    page.ask({ ask: 'hello' });
    expect(page.last('hello')).toMatchObject({ backend: 'webgpu', gpu: 'A card', title: 'A game' });
  });

  it('says what a frame was drawn with, each thing once however often it was drawn', () => {
    page.ask({ ask: 'hello' });
    frame();
    frame();
    const { draws, air: said, eye, dials } = page.last('frame');
    expect(draws.map((one) => [one.label, one.call, one.count, one.triangles])).toEqual([
      ['A box', 'drawMesh', 1, 12],
      [expect.stringContaining('Twice'), 'drawTwice', 1, 200],
    ]);
    expect(said).toEqual(air);
    for (const [k, n] of [0, 0, 10].entries()) expect(eye?.position[k]).toBeCloseTo(n, 2);
    expect(eye?.yaw).toBeCloseTo(0, 3);
    expect(eye?.pitch).toBeCloseTo(0, 3);
    expect(eye?.fovYDeg).toBeCloseTo(70, 1);
    expect(eye?.ahead).toBeCloseTo(9, 1);
    expect(dials).toEqual({ setBloom: [0.5, 1] });
  });

  it('CHANGES THE AIR AND LEAVES THE GAME’S OWN AS IT WAS', () => {
    page.ask({ ask: 'hello' });
    page.ask({ ask: 'air', field: 'fogDensity', value: 0.5 });
    frame();
    expect(called('bindMeshPass')[0]?.[1]).toEqual({ ...air, fogDensity: 0.5 });
    expect(air.fogDensity).toBe(0.01);
    page.ask({ ask: 'air', field: 'fogDensity', value: null });
    frame();
    expect(called('bindMeshPass')[0]?.[1]).toBe(air);
  });

  it('looks from anywhere, and the game’s camera stays where the game has it', () => {
    page.ask({ ask: 'hello' });
    page.ask({
      ask: 'eye',
      eye: { position: [3, 4, 5], yaw: 1, pitch: 0.2, roll: 0, fovYDeg: 50 },
    });
    frame();
    const [seen] = called('bindMeshPass')[0] as [Camera];
    expect([...seen.position]).toEqual([3, 4, 5]);
    expect(seen.fovYDeg).toBe(50);
    expect(seen).toBeInstanceOf(Camera);
    expect([...camera.position]).toEqual([0, 0, 10]);
    /* A game that turns its camera in the frame leaves out what cannot be seen from here, and has it back after. */
    page.tick(300, () => {
      page.calls.length = 0;
      page.renderer.beginFrame();
      camera.updateMatrices(1.5);
      expect([...camera.position]).toEqual([3, 4, 5]);
      page.renderer.bindMeshPass(camera, air);
      page.renderer.endFrame();
      expect([...camera.position, camera.yaw, camera.fovYDeg]).toEqual([0, 0, 10, 0, 70]);
    });
    const [{ projection }] = called('bindMeshPass')[0] as [Camera];
    expect((projection[5] as number) / (projection[0] as number)).toBeCloseTo(1.5);
    page.ask({ ask: 'eye', eye: null });
    frame();
    expect(called('bindMeshPass')[0]?.[0]).toBe(camera);
  });

  it('HIDES A THING FROM THE PICTURE AND FROM ITS SHADOW, shows one alone, and moves one', () => {
    page.ask({ ask: 'hello' });
    frame();
    frame();
    const [first, second] = page.last('frame').draws;
    page.ask({ ask: 'hide', key: first?.key ?? '', hidden: true });
    frame();
    expect(called('drawMesh').map(([of]) => of)).toEqual([ball, ball]);
    expect(called('shadow')).toEqual([]);
    page.ask({ ask: 'hide', key: first?.key ?? '', hidden: false });
    page.ask({ ask: 'only', key: first?.key ?? null });
    frame();
    expect(called('drawMesh').map(([of]) => of)).toEqual([box]);
    page.ask({ ask: 'only', key: null });
    page.ask({ ask: 'move', key: second?.key ?? '', by: [0, 2, 0] });
    frame();
    const [, at] = called('drawMesh')[1] as [unknown, Float32Array];
    expect([...at].slice(12, 15)).toEqual([5, 2, 0]);
  });

  it('sees what a game reads out to the engine as it sees what it draws itself', () => {
    page.ask({ ask: 'hello' });
    const read = (): void =>
      page.tick(300, () => {
        page.calls.length = 0;
        page.renderer.beginFrame();
        const casters = (sink: object): void =>
          (sink as { mesh(...given: unknown[]): void }).mesh(ball, AT(3));
        page.renderer.drawShadowCasters(casters);
        page.renderer.drawSceneCasters(casters);
      });
    read();
    read();
    const [one, ...rest] = page.last('frame').draws;
    expect([one?.call, one?.count, rest]).toEqual(['mesh', 1, []]);
    page.ask({ ask: 'hide', key: one?.key ?? '', hidden: true });
    read();
    expect(page.calls).toEqual([]);
  });

  it('finds what is under a pointer, the nearest first', () => {
    page.ask({ ask: 'hello' });
    frame();
    frame();
    page.ask({ ask: 'pick', x: 0.5, y: 0.5 });
    expect(page.last('picked').key).toBe(page.last('frame').draws[0]?.key);
    page.ask({ ask: 'pick', x: 0.02, y: 0.02 });
    expect(page.last('picked').key).toBeNull();
  });

  it('HOLDS TIME STILL, lets it on by a step, and goes on from there', () => {
    page.ask({ ask: 'hello' });
    const at = page.clock.now();
    page.ask({ ask: 'rate', rate: 0 });
    frame();
    frame();
    expect(page.clock.now()).toBe(at);
    page.ask({ ask: 'step', ms: 16 });
    expect(page.clock.now()).toBe(at + 16);
    page.ask({ ask: 'rate', rate: 1 });
    frame();
    expect(page.clock.now()).toBe(at + 316);
  });

  it('DRAWS THE LAST FRAME AGAIN WHILE TIME IS HELD, for a game that draws only as its clock goes on', () => {
    page.ask({ ask: 'hello' });
    frame();
    frame();
    const drawn = page.calls.map(([name]) => name);
    const nothing = (): void => page.tick(300, () => undefined);
    page.calls.length = 0;
    nothing();
    nothing();
    nothing();
    expect(page.calls).toEqual([]);
    page.ask({ ask: 'rate', rate: 0 });
    page.ask({
      ask: 'eye',
      eye: { position: [3, 4, 5], yaw: 1, pitch: 0.2, roll: 0, fovYDeg: 50 },
    });
    nothing();
    nothing();
    nothing();
    expect(page.calls.map(([name]) => name)).toEqual(drawn);
    expect([...(called('bindMeshPass')[0] as [Camera])[0].position]).toEqual([3, 4, 5]);
    page.calls.length = 0;
    nothing();
    expect(page.calls.map(([name]) => name)).toEqual(drawn);
  });

  it('sets a dial over what the game asks, and gives it back', () => {
    page.ask({ ask: 'hello' });
    frame();
    page.ask({ ask: 'dial', name: 'setBloom', values: [2, 0.4] });
    frame();
    expect(called('setBloom').every((given) => given[0] === 2)).toBe(true);
    page.ask({ ask: 'dial', name: 'setBloom', values: null });
    frame();
    expect(called('setBloom').at(-1)).toEqual([0.5, 1]);
  });
});

describe('the server for it', () => {
  it('puts the script on the page before anything of the game, and only while it is served', () => {
    const plugin = livePlugin();
    expect(plugin.apply).toBe('serve');
    expect(plugin.transformIndexHtml.handler()).toEqual([
      expect.objectContaining({ tag: 'script', injectTo: 'head-prepend' }),
    ]);
  });

  it('TELLS A STUDIO WHICH GAME RUNS, AND NO OTHER PAGE', async () => {
    const server = await announce(() => ({ name: 'mine' }), 47290);
    const at = server?.address();
    const url = `http://127.0.0.1:${typeof at === 'object' && at !== null ? at.port : 0}/`;
    const from = (origin: string) => fetch(url, { headers: { origin } });
    expect(await (await from(STUDIO)).json()).toEqual({ name: 'mine' });
    expect((await from('http://localhost:5640')).status).toBe(200);
    for (const origin of ['https://elsewhere.example', 'http://localhost.evil.example', ''])
      expect((await from(origin)).status).toBe(403);
    server?.close();
  });
});
