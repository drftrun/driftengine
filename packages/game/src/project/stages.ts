/** The scenes of a game that somebody can choose between before it begins: stages, tracks, levels. */
import { lookOf, LOOKS } from './looks.ts';
import type { ProjectData } from './types.ts';

/** A scene that can be chosen, with what stands for it on the screen that asks. */
export interface StageChoice {
  /** The scene. */
  readonly id: string;
  readonly name: string;
  readonly words: string;
  /** A picture under `assets/`, or null where nobody took one. */
  readonly picture: string | null;
  /** Sky, horizon and ground, to stand for it until there is a picture. */
  readonly colors: readonly [string, string, string];
}

const BY_HOUR = (hour: number): keyof typeof LOOKS =>
  hour < 5.5 || hour > 21
    ? 'night'
    : hour < 7.5
      ? 'dawn'
      : hour < 16.5
        ? 'noon'
        : hour < 18.7
          ? 'golden'
          : 'dusk';

/** In the order the scenes are in. One alone is no choice, and then there is none to make. */
export function stagesIn(project: ProjectData): readonly StageChoice[] {
  const found = Object.entries(project.scenes)
    .filter(([, scene]) => scene.world['stage'] === true)
    .map(([id, scene]): StageChoice => {
      const { world } = scene;
      const look = lookOf(world) ?? BY_HOUR(typeof world['hour'] === 'number' ? world['hour'] : 15);
      const plain = world['sky'] === 'plain';
      const text = (name: string, or: string): string =>
        typeof world[name] === 'string' ? world[name] : or;
      const [top, horizon, ground] = LOOKS[look].colors;
      return {
        id,
        name: scene.name,
        words: text('stageWords', ''),
        picture: typeof world['stagePicture'] === 'string' ? world['stagePicture'] : null,
        colors: plain
          ? [text('top', '#5b8fd9'), text('horizon', '#c5d8ee'), ground]
          : [top, horizon, ground],
      };
    });
  return found.length > 1 ? found : [];
}
