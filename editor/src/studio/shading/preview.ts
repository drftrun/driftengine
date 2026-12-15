/**
 * A shader as it looks, beside its words: on a ball, a box, somebody, or over a small scene, with the same renderer and the
 * same view everything else is drawn with. There is one for the whole window, which whichever shader is open has for itself.
 */
import { createRenderer } from '@driftengine/core';
import type { RendererApi } from '@driftengine/core';
import { Play, createProject } from '@driftengine/game';
import type { ComponentData, CompiledShader, EntityData, ProjectData } from '@driftengine/game';
import { EVERYTHING, GameView, onBackend, qualityFor } from '@driftengine/game/player';
import type { AssetSource } from '@driftengine/game/player';
import { h } from '../ui/dom.ts';

/** What it is shown on. */
export const ON = { ball: 'Ball', box: 'Box', person: 'Somebody', plane: 'Ground' } as const;
export type On = keyof typeof ON;

const thing = (
  name: string,
  position: readonly number[],
  components: Record<string, ComponentData>,
  more: Partial<EntityData> = {},
): EntityData => ({
  name,
  position: [...position] as [number, number, number],
  components,
  ...more,
});

/** A room for it: a floor, a little light from one side, and the thing that wears it. */
function roomFor(shader: CompiledShader, on: On, settings: ComponentData): ProjectData {
  const project = createProject('Shader');
  const main = project.scenes['main'];
  if (main === undefined) return project;
  const worn = { [shader.type]: settings };
  const look: Record<On, Record<string, ComponentData>> = {
    ball: { shape: { kind: 'sphere', size: [1.5, 1.5, 1.5], color: '#8b919d', roughness: 0.45 } },
    box: { shape: { size: [1.2, 1.2, 1.2], color: '#b9bec8', roughness: 0.45 } },
    person: { person: {} },
    plane: { shape: { kind: 'plane', size: [4, 1, 4], color: '#b9bec8', roughness: 0.6 } },
  };
  const surface = shader.kind === 'surface';
  const entities: Record<string, EntityData> = {
    floor: thing('Floor', [0, 0, 0], {
      shape: { kind: 'plane', size: [60, 1, 60], color: '#3f444e', roughness: 0.85 },
    }),
    ...(surface
      ? {
          on: thing('On', [0, on === 'person' ? 0 : on === 'plane' ? 0.02 : 0.9, 0], {
            ...look[on],
            ...worn,
          }),
        }
      : {
          on: thing('Shader', [0, 0, 0], worn),
          a: thing('A', [-1.5, 0.75, -1], { shape: { size: [1.5, 1.5, 1.5], color: '#c8553d' } }),
          b: thing('B', [1.6, 0.9, -2], {
            shape: { kind: 'sphere', size: [1.8, 1.8, 1.8], color: '#3d7ac8', roughness: 0.3 },
          }),
          c: thing('C', [0.2, 0, 0.4], { person: {} }),
          d: thing('D', [3.4, 1.5, -5], {
            shape: { kind: 'cylinder', size: [1, 3, 1], color: '#e0b04a' },
          }),
        }),
    lamp: thing('Lamp', [2.2, 2.6, 2], { light: { color: '#ffd9a8', strength: 6, range: 9 } }),
    eye: thing('Eye', [0, 2, 5], { camera: { kind: 'still' } }),
  };
  return {
    ...project,
    scenes: {
      main: { ...main, world: { hour: 16.5, fog: 0, bloom: 0.5 }, hud: {}, rules: [], entities },
    },
  };
}

export class ShaderPreview {
  readonly element = h('div', { class: 'shade-view' });
  private readonly canvas = h('canvas', { attrs: { 'aria-label': 'The shader as it looks' } });
  private readonly waits = h(
    'p',
    { class: 'shade-waits', role: 'status' },
    'Getting the picture ready',
  );
  private renderer: RendererApi | null = null;
  private view: GameView | null = null;
  private starting: Promise<void> | null = null;
  private play: Play | null = null;
  private frame = 0;
  private last = 0;
  private gone = false;
  private turned = { yaw: 0.5, pitch: -0.2, away: 3.6 };
  private shown: { readonly shader: CompiledShader; readonly on: On } | null = null;
  private settings: ComponentData = {};

  constructor(
    private readonly source: AssetSource,
    /** Told why something cannot be drawn. */
    private readonly report: (text: string) => void,
  ) {
    this.element.append(this.canvas, this.waits);
    this.canvas.addEventListener('pointerdown', (event) => {
      this.canvas.setPointerCapture(event.pointerId);
      const move = (one: PointerEvent): void => {
        this.turned.yaw += one.movementX * 0.008;
        this.turned.pitch = Math.max(
          -1.4,
          Math.min(0.5, this.turned.pitch - one.movementY * 0.006),
        );
      };
      this.canvas.addEventListener('pointermove', move);
      this.canvas.addEventListener(
        'pointerup',
        () => this.canvas.removeEventListener('pointermove', move),
        { once: true },
      );
    });
    this.canvas.addEventListener(
      'wheel',
      (event) => {
        event.preventDefault();
        this.turned.away = Math.max(
          1.4,
          Math.min(14, this.turned.away * Math.exp(event.deltaY * 0.001)),
        );
      },
      { passive: false },
    );
    new ResizeObserver(() => this.element.clientWidth > 0 && this.renderer?.resize()).observe(
      this.element,
    );
  }

  private async start(): Promise<void> {
    const quality = qualityFor('high', {
      ...EVERYTHING,
      water: false,
      lampShadows: false,
      haze: false,
    });
    const { renderer } = await createRenderer(
      this.canvas,
      (backend) => ({
        ...onBackend(quality, backend),
        pipelineCompile: 'skip',
        leanShaders: false,
      }),
      { splash: false },
    );
    if (this.gone) return renderer.dispose();
    renderer.resize();
    this.renderer = renderer;
    this.view = new GameView(renderer, this.source, { report: this.report });
  }

  /** Show one, with these settings, and go on from where it was looked at. */
  async show(shader: CompiledShader, on: On, settings: ComponentData): Promise<void> {
    this.settings = settings;
    this.shown = { shader, on };
    await (this.starting ??= this.start());
    const { view } = this;
    if (view === null || this.gone || this.shown.shader !== shader) return;
    const project = roomFor(shader, on, settings);
    await view.prepareProject(project);
    if (this.gone || this.shown?.shader !== shader || this.shown.on !== on) return;
    view.shading.use([shader]);
    this.play?.dispose();
    this.play = new Play({ project, scene: 'main', scripts: null });
    this.waits.hidden = true;
    cancelAnimationFrame(this.frame);
    this.last = performance.now();
    this.frame = requestAnimationFrame(this.tick);
  }

  /** Other settings, on the same thing. */
  set(settings: ComponentData): void {
    this.settings = settings;
    const worn = this.play?.find('on');
    if (worn === undefined || this.shown === null || this.play === null) return;
    for (const [name, value] of Object.entries(settings))
      this.play.write(worn, `${this.shown.shader.type}.${name}`, value);
  }

  private readonly tick = (now: number): void => {
    if (this.gone) return;
    this.frame = requestAnimationFrame(this.tick);
    const dt = Math.min(0.05, (now - this.last) / 1000);
    this.last = now;
    const { view, play } = this;
    /* Behind another tab nobody sees it, and it draws nothing. */
    if (
      view === null ||
      play === null ||
      !this.element.isConnected ||
      this.element.offsetParent === null
    )
      return;
    const { camera } = view;
    const { yaw, pitch, away } = this.turned;
    const sky = this.shown?.shader.kind === 'sky';
    const flat = Math.cos(pitch) * away;
    const [x, y, z] = [0, sky ? 1.4 : 0.9, 0];
    camera.position[0] = x - Math.sin(yaw) * flat;
    camera.position[1] = Math.max(0.1, y - Math.sin(pitch) * away);
    camera.position[2] = z + Math.cos(yaw) * flat;
    camera.yaw = yaw;
    camera.pitch = sky ? pitch + 0.45 : pitch;
    camera.roll = 0;
    camera.fovYDeg = 45;
    camera.near = 0.05;
    camera.far = 400;
    view.draw(play, 1, dt, false);
  };

  dispose(): void {
    this.gone = true;
    cancelAnimationFrame(this.frame);
    this.play?.dispose();
    this.view?.dispose();
    this.renderer?.dispose();
  }
}
