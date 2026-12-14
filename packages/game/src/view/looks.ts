/**
 * How the finished picture looks: what a scene says of its colours and its air, and what a camera says of its lens,
 * told to the renderer once a frame.
 *
 * The lens belongs to whoever plays. A free look round a scene, as an editor has, is through no lens, so there nothing is
 * out of focus, nothing smears and nothing streaks.
 */
import type { Camera, FilmicCurve, RendererApi } from '@driftengine/core';
import { defaultsOf } from '../project/fields.ts';
import { SETTINGS } from '../project/worldTable.ts';
import { activeCamera, cameraTarget } from '../runtime/aim.ts';
import type { Play } from '../runtime/play.ts';
import type { Thing } from '../runtime/thing.ts';
import { grade } from './grade.ts';

/** The heaviest grain, as a share of white: at 1 it is that of a fast film pushed two stops. */
const GRAIN = 0.07;
/** The thickest air, a metre. Squared on the way, so the low half of the dial is where most scenes live. */
const THICKEST = 0.09;
/** How fast something goes before it streaks at all, and over how much more it streaks in full, in metres a second. */
const FAST = 10;
const FASTER = 45;

const DYES = ['saturation', 'contrast', 'warmth', 'tint'] as const;
const CURVE = ['slope', 'toe', 'shoulder', 'blackClip', 'whiteClip'] as const;

const speedOf = (thing: Thing): number => {
  const now = thing.node.worldMatrix;
  const { before } = thing;
  return (
    Math.hypot(
      (now[12] as number) - (before[12] as number),
      (now[13] as number) - (before[13] as number),
      (now[14] as number) - (before[14] as number),
    ) * 60
  );
};

export class Looks {
  private readonly dyed = [1, 1, 0, 0];
  private bent: object | null = null;
  private readonly medium = { density: 0, anisotropy: 0, lampScatter: 1 };

  constructor(private readonly renderer: RendererApi) {}

  /** `glow` is how bright a thing has to be to have a halo in this light, in the scene's own units. */
  tell(
    play: Play,
    camera: Camera,
    glow: number,
    seconds: number,
    dt: number,
    throughLens: boolean,
  ): void {
    const { renderer } = this;
    const { world } = play;
    /* With the effects off there is no finished picture to work on, and each of these would say so. */
    if (play.project.game.settings['effects'] === false) return;
    const n = (name: string): number => Number(world[name]);
    renderer.setBloom(Math.min(1, n('bloom')), glow * Math.max(0.05, n('glowFrom')));
    renderer.setVignette(n('vignette'));
    renderer.setFilmGrain(n('grain') * GRAIN, Math.floor(seconds * 24));
    renderer.setChromaticAberration(n('fringe') * 2);
    renderer.setAutoExposure(n('adapt'), dt);
    renderer.setLocalExposure(n('evenness'));
    const thick = n('thickness');
    this.medium.density = thick * thick * THICKEST;
    this.medium.anisotropy = n('thicknessGlow');
    renderer.setGlobalMedium(this.medium);
    this.dye(world);
    this.bend(play);
    this.lens(play, camera, throughLens);
  }

  private dye(world: Play['world']): void {
    let same = true;
    for (let i = 0; i < DYES.length; i += 1) {
      const value = Number(world[DYES[i] as string]);
      if (value !== this.dyed[i]) same = false;
      this.dyed[i] = value;
    }
    if (same) return;
    const [saturation, contrast, warmth, tint] = this.dyed as [number, number, number, number];
    this.renderer.setColourGrade(grade(saturation, contrast, warmth, tint));
  }

  /** The curve a maker draws themselves, where they asked for one. */
  private bend(play: Play): void {
    const { settings } = play.project.game;
    if (settings === this.bent) return;
    this.bent = settings;
    if (settings['tone'] !== 'filmic') return;
    const own = defaultsOf(SETTINGS);
    this.renderer.setFilmicCurve(
      Object.fromEntries(
        CURVE.map((name) => [name, Number(settings[name] ?? own[name])]),
      ) as unknown as FilmicCurve,
    );
  }

  private lens(play: Play, camera: Camera, through: boolean): void {
    const { renderer } = this;
    const thing = through ? activeCamera(play) : undefined;
    const focus = thing?.text('camera', 'focus') ?? 'all';
    const target =
      thing === undefined || (focus !== 'target' && thing.number('camera', 'rush') <= 0)
        ? undefined
        : cameraTarget(play, thing);
    renderer.setCameraMotionBlur(thing?.number('camera', 'motionBlur') ?? 0);
    renderer.setSpeedRush(
      thing === undefined || target === undefined
        ? 0
        : thing.number('camera', 'rush') *
            Math.min(1, Math.max(0, (speedOf(target) - FAST) / FASTER)),
    );
    if (thing === undefined || focus === 'all') return renderer.setDepthOfField(10, 1000, 0);
    const p = camera.position;
    const at = target?.drawn;
    const far =
      at === undefined
        ? thing.number('camera', 'focusAt')
        : Math.hypot(
            (p[0] as number) - (at[12] as number),
            (p[1] as number) - (at[13] as number),
            (p[2] as number) - (at[14] as number),
          );
    renderer.setDepthOfField(
      Math.max(0.1, far),
      thing.number('camera', 'focusDepth'),
      thing.number('camera', 'focusBlur'),
    );
  }
}
