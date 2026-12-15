/**
 * One of each kind of thing, drawn once where nobody sees it, before anybody is let at the scene.
 *
 * A browser on WebGL has its driver finish a shader the first time something is drawn with it, and holds the whole page while
 * it does: a quarter of a second for a person, a second for a car, at the moment they are added. Nothing above the driver can
 * move that work to another thread, so it is moved to another time: here, behind a bar that says how far it is. What it costs
 * is a few seconds the first time a project is opened, and little after that, because browsers keep what they compiled.
 *
 * WebGPU compiles beside the picture and needs none of this.
 */
import { Play, createProject } from '@driftengine/game';
import type { ComponentData, EntityData } from '@driftengine/game';
import type { GameView } from '@driftengine/game/player';

const at = (i: number): [number, number, number] => [
  (i % 5) * 2.2 - 4.4,
  1,
  -Math.floor(i / 5) * 2.2,
];
const shape = (more: ComponentData): Record<string, ComponentData> => ({ shape: more });

/** Each is one thing the menu offers, or one way a surface can be, that is compiled by itself. */
const KINDS: readonly (readonly [string, Readonly<Record<string, ComponentData>>])[] = [
  ['shapes', shape({})],
  ['patterns', shape({ pattern: 'bricks' })],
  ['light of its own', shape({ kind: 'sphere', glow: 3 })],
  ['flat things', shape({ kind: 'plane' })],
  ['what is seen through', shape({ opacity: 0.5 })],
  ['glass', shape({ finish: 'glass' })],
  ['lacquer', shape({ finish: 'lacquer' })],
  ['cloth', shape({ finish: 'cloth' })],
  ['brushed metal', shape({ finish: 'brushed', metalness: 1 })],
  ['people', { person: {} }],
  ['cars', { car: {} }],
  ['trees and grass', { scatter: { kind: 'trees', count: 3, area: 4, solid: false } }],
  ['grass', { scatter: { kind: 'grass', count: 30, area: 4, solid: false } }],
  ['water', { water: { size: 4 } }],
  ['fire', { particles: { kind: 'fire' } }],
  ['sparks', { particles: { kind: 'sparks' } }],
  ['dust', { particles: { kind: 'dust' } }],
];

/** And each way there can be light on all of that: what draws their shadows is compiled by itself. */
const LIGHT: readonly (readonly [string, ComponentData])[] = [
  ['lamps', {}],
  ['lamps with shadows', { shadow: true, shadowFrom: 0.1 }],
  ['spotlights', { kind: 'spot', shadow: true, beam: 0.2 }],
  ['panels of light', { panel: true }],
];

const frame = (): Promise<void> => new Promise((done) => requestAnimationFrame(() => done()));

/** Draw them, a kind more at every frame. `said` is told how far it is, from 0 to 1, and what comes next. */
export async function warm(
  view: GameView,
  said: (part: number, what: string) => void,
  going: () => boolean,
): Promise<void> {
  const project = createProject('Warm');
  const main = project.scenes['main'];
  if (main === undefined) return;
  const entities: Record<string, EntityData> = {
    eye: { name: 'Eye', position: [0, 3, 8], components: { camera: { kind: 'still' } } },
  };
  const steps: typeof KINDS = [
    ...KINDS,
    ...LIGHT.map(([what, light]) => [what, { light }] as const),
  ];
  for (const [i, [what, components]] of steps.entries()) {
    said(i / steps.length, what);
    /* Seen to have been said before the page is held: once to be laid out, and once to be painted. */
    await frame();
    await frame();
    if (!going()) return;
    const lamp = i >= KINDS.length;
    entities[lamp ? 'lamp' : `kind-${i}`] = {
      name: what,
      position: lamp ? [0, 3, -3] : at(i),
      components,
    };
    const now = { ...project, scenes: { main: { ...main, world: {}, entities: { ...entities } } } };
    if (components['person'] !== undefined) await view.prepareProject(now);
    const play = new Play({ project: now, scene: 'main', scripts: null });
    const { camera } = view;
    [camera.position[0], camera.position[1], camera.position[2]] = [0, 4, 9];
    camera.yaw = 0;
    camera.pitch = -0.35;
    view.draw(play, 1, 1 / 60, false);
    /* What was left out because it was still compiling, and is there now. */
    await view.renderer.ready();
    /* A lamp comes up over a moment, and one that is still dark asks for nothing: a frame here is a third of a second. */
    for (let again = lamp ? 4 : 1; again > 0 && going(); again -= 1)
      view.draw(play, 1, lamp ? 0.3 : 1 / 60, false);
    play.dispose();
  }
  said(1, '');
}
