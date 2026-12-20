/**
 * The scene as it stands in the file, held the way a running one is so that it can be drawn by the same view.
 *
 * It is never stepped. A drag changes one thing's place sixty times a second and that is written straight onto the
 * thing; anything else builds the scene again, which is milliseconds, and the view finds its meshes by what they are
 * and not by who had them.
 */
import { Play, applyTo, createScene, quaternionFrom, valueAt } from '@driftengine/game';
import type {
  EditPath,
  EntityData,
  ModelFacts,
  Place,
  ProjectData,
  SceneData,
  Thing,
} from '@driftengine/game';

/** What a prefab stands in while it is worked on: plain light, and nothing else. */
function studioFor(project: ProjectData, id: string): ProjectData {
  const scene: SceneData = {
    ...createScene('Prefab'),
    entities: project.prefabs[id]?.entities ?? {},
    world: {
      sky: 'plain',
      top: '#3a4150',
      horizon: '#6a7180',
      fog: 0,
      bloom: 0.1,
      sunAt: [0.5, 0.8, 0.6],
    },
  };
  return {
    ...project,
    scenes: { '(prefab)': scene },
    game: { ...project.game, start: '(prefab)' },
  };
}

const turn = new Float32Array(4);

export class EditScene {
  play: Play;
  private project: ProjectData;

  constructor(
    project: ProjectData,
    private place: Place,
    private readonly model: (path: string) => ModelFacts | undefined,
  ) {
    this.project = project;
    this.play = this.build();
  }

  private build(): Play {
    const [kind, id] = this.place;
    /* A custom game may have no scene at all, and the view is still there. */
    const alone = kind === 'prefabs' || this.project.scenes[id] === undefined;
    const project = alone ? studioFor(this.project, kind === 'prefabs' ? id : '') : this.project;
    const play = new Play({
      project,
      scene: alone ? '(prefab)' : id,
      model: this.model,
    });
    play.settle();
    return play;
  }

  /** Build it again from the file. */
  renew(project: ProjectData, place: Place): void {
    this.project = project;
    this.place = place;
    this.play.dispose();
    this.play = this.build();
  }

  /** Bring it up to a change. Answers whether it could be done without building it again. */
  follow(project: ProjectData, paths: readonly EditPath[]): boolean {
    this.project = project;
    if (
      paths.some((path) => ['animations', 'materials', 'screens', 'game'].includes(String(path[0])))
    )
      this.play.takeLooks(project);
    /* What a screen shows is what the game starts with, and there is no run to have changed it. */
    if (paths.some((path) => path[0] === 'game'))
      for (const [name, value] of Object.entries(project.game.variables))
        this.play.variables.set(name, value);
    const [kind, id] = this.place;
    const here = paths.filter(
      (path) =>
        path.length === 0 ||
        (path[0] === kind && path[1] === id) ||
        path[0] === 'prefabs' ||
        path[0] === 'assets',
    );
    if (here.length === 0) return true;
    const entities = project[kind][id]?.entities ?? {};
    for (const path of here) {
      const [, , part, entity, key] = path as [
        string,
        string,
        string | undefined,
        string | undefined,
        string | undefined,
      ];
      if (path[0] === kind && part === 'world' && kind === 'scenes') {
        this.play.world[String(entity)] = (project.scenes[id]?.world[String(entity)] ??
          this.play.world[String(entity)]) as never;
        if (
          entity === undefined ||
          entity === 'ground' ||
          entity === 'groundColor' ||
          entity === 'groundPattern' ||
          project.scenes[id]?.world[String(entity)] === undefined
        )
          return this.again();
        continue;
      }
      if (path[0] === kind && (part === 'rules' || part === 'hud' || part === 'name')) continue;
      const one = entity === undefined ? undefined : entities[entity];
      const thing = entity === undefined ? undefined : this.play.find(entity);
      if (path[0] !== kind || part !== 'entities' || one === undefined || thing === undefined)
        return this.again();
      if (key === 'rules' || key === 'tags' || key === 'name' || key === 'locked') continue;
      if ((key === 'position' || key === 'rotation' || key === 'scale') && !this.ownsWorld(thing)) {
        this.put(thing, one);
        continue;
      }
      return this.again();
    }
    return true;
  }

  private again(): boolean {
    this.play.dispose();
    this.play = this.build();
    return false;
  }

  /** Ground, water and what is strewn are made where they stand. */
  private ownsWorld(thing: Thing): boolean {
    return ['terrain', 'scatter', 'road', 'buildings'].some((type) => thing.components.has(type));
  }

  private put(thing: Thing, one: EntityData): void {
    const [x, y, z] = one.position ?? [0, 0, 0];
    const [sx, sy, sz] = one.scale ?? [1, 1, 1];
    thing.node.setPosition(x, y, z);
    thing.node.rotation.set(quaternionFrom(one.rotation ?? [0, 0, 0], turn));
    thing.node.setScale(sx, sy, sz);
    this.settle(thing);
  }

  /** After a thing was moved by hand: its world, what hangs from it, and where a pointer finds them. */
  private settle(thing: Thing): void {
    let top: Thing = thing;
    while (top.parent !== undefined) top = top.parent;
    top.node.updateWorld();
    const branch: Thing[] = [thing];
    for (let i = 0; i < branch.length; i += 1) {
      const below = branch[i] as Thing;
      below.jump();
      this.play.solids.place(below);
      branch.push(...below.children);
    }
  }

  /** Show the scene as a timeline has it at a moment. Building it again is what puts it back. */
  show(project: ProjectData, timeline: string, at: number): void {
    for (const track of project.timelines[timeline]?.tracks ?? []) {
      if (['sound', 'message', 'say'].includes(track.property)) continue;
      const value = valueAt(
        [...track.keys].sort((a, b) => a.at - b.at),
        at,
      );
      if (value === undefined) continue;
      const thing = this.play.find(track.target);
      if (track.target === '') this.play.setWorld(track.property, value);
      else if (thing !== undefined) {
        applyTo(this.play, thing, track.property, value);
        this.settle(thing);
      }
    }
  }

  dispose(): void {
    this.play.dispose();
  }
}

/** The entity of the file that a thing in the scene belongs to: the parts of a prefab's copy are the copy's. */
export const entityOf = (id: string): string => id.split('/')[0] as string;
