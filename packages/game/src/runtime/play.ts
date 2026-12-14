/**
 * A scene being played: every thing in it, and the one step that moves them all.
 *
 * **A step is a function of what came before and of one `InputFrame`.** No clock, no page and no chance that is not
 * counted from the seed, so a run is its inputs. Asking for a sound or a shake is a cue somebody else may carry out.
 *
 * The order of a step is fixed and is the answer to "which happens first": the player and the minds decide, what
 * moves by itself moves, scripts run, the physics settles it, touches are found, and then the rules hear of all of it.
 */
import { hashToUnit } from '@driftengine/core';
import type {
  ComponentData,
  EntityData,
  FieldValue,
  InputAction,
  ProjectData,
  SceneData,
  VariableValue,
} from '../project/types.ts';
import { inputsOf } from '../project/inputs.ts';
import type { RoadLine } from '../road/line.ts';
import { buildingSolids } from '../road/buildings.ts';
import { stepRace } from '../road/race.ts';
import { linesIn } from '../road/roads.ts';
import { WORLD } from '../project/worldTable.ts';
import { filled } from '../project/fields.ts';
import { stepCamera } from './aim.ts';
import type { CameraState } from './aim.ts';
import { stepFights } from '../fight/fights.ts';
import { carryWalkers, stepCharacters, walkerOf } from './character.ts';
import type { Cue } from './cues.ts';
import { makeGround } from './ground.ts';
import type { Ground } from './ground.ts';
import { stepHealth, stepLife, stepPickups } from './harm.ts';
import { NO_INPUT } from './input.ts';
import type { InputFrame } from './input.ts';
import { stepLaunchers, stepSpawners } from './makers.ts';
import { stepMinds } from './mind.ts';
import { stepMotion } from './motion.ts';
import type { ModelFacts } from './outline.ts';
import { Rules } from './rules.ts';
import type { GameEvent } from './rules.ts';
import type { ScriptHost } from './scripts.ts';
import { scatterSolids } from './scatter.ts';
import { Solids } from './solids.ts';
import { Thing } from './thing.ts';
import type { Scope } from './thing.ts';
import { Timelines } from './timeline.ts';
import { stepTouches } from './touch.ts';
import { carOf, stepVehicles } from './vehicle.ts';
import { stepWater } from './water.ts';

/** How long a step of the run is, in seconds. */
export const STEP = 1 / 60;

/** How a run starts: the scene, its scripts, what is known of its models, and the seed. */
export interface PlayOptions {
  readonly project: ProjectData;
  readonly scene: string;
  /** Chance is counted from here. The same seed and the same inputs are the same game. */
  readonly seed?: number;
  /** Variables carried over from another scene, over what the game starts them at. */
  readonly variables?: Readonly<Record<string, VariableValue>>;
  readonly model?: (path: string) => ModelFacts | undefined;
  readonly scripts?: ScriptHost | null;
}

const NOTHING: readonly Thing[] = [];
const MOST_THINGS = 20_000;
/** How far a prefab may hold a prefab that holds a prefab. */
const DEEPEST = 8;

/** A game being played, with nothing drawn: 60 steps a second, and the same inputs give the same run. */
export class Play {
  readonly project: ProjectData;
  readonly scene: SceneData;
  readonly sceneId: string;
  /** What the player can press, with the usual ones the scene's parts ask for. */
  readonly inputs: Readonly<Record<string, InputAction>>;
  /** Every road there is, for the ground under them and whatever grows beside them. */
  readonly roads: readonly RoadLine[];
  /** The sky, the light and the air, as they are now: rules and timelines change this copy. */
  readonly world: ComponentData;
  readonly variables = new Map<string, VariableValue>();
  readonly things: Thing[] = [];
  readonly solids: Solids;
  readonly rules: Rules;
  readonly timelines: Timelines;
  readonly camera: CameraState;
  /** What was asked of the picture and the sound since somebody last took them. */
  cues: Cue[] = [];
  /** Steps since the scene began. */
  tick = 0;
  /** Won, lost, or still going. A step does nothing once it is over. */
  over: 'won' | 'lost' | null = null;
  /** How fast time goes, from a tenth to 1: whoever runs the steps runs so many of them. A step is a step either way. */
  pace = 1;
  private slowFor = 0;
  input: InputFrame = NO_INPUT;
  /** Goes up whenever a thing comes or goes, so a list made from them knows it is old. */
  census = 0;
  /** Things whose touches are looked for each step. See `touch.ts`. */
  readonly watched = new Set<Thing>();
  private readonly byId = new Map<string, Thing>();
  private readonly byType = new Map<string, Thing[]>();
  private readonly grounds = new Map<Thing, Ground>();
  private readonly leaving: Thing[] = [];
  private begun = false;
  private serial = 0;
  private rolls = 0;
  private readonly seed: number;
  private readonly models: (path: string) => ModelFacts | undefined;
  private readonly scripts: ScriptHost | null;

  constructor(options: PlayOptions) {
    this.project = options.project;
    this.sceneId = options.scene;
    this.inputs = inputsOf(options.project);
    const scene = options.project.scenes[options.scene];
    if (scene === undefined) throw new Error(`there is no scene called ${options.scene}`);
    this.scene = scene;
    this.roads = linesIn(scene);
    this.seed = options.seed ?? 1;
    this.models = options.model ?? (() => undefined);
    this.scripts = options.scripts ?? null;
    this.world = filled(WORLD, scene.world);
    for (const [name, value] of Object.entries({
      ...options.project.game.variables,
      ...options.variables,
    }))
      this.variables.set(name, value);
    this.solids = new Solids(
      { model: this.models, ground: (thing) => this.ground(thing) },
      Number(this.world['gravity']),
    );
    this.rules = new Rules(this);
    this.timelines = new Timelines(this);
    this.camera = { yaw: 0, pitch: -0.25, chosen: null, shake: 0, shakeLeft: 0, cut: 0 };
    if (this.world['ground'] === true) this.addFloor();
    this.makeAll(scene.entities);
    /* After everything else: what is strewn stands on the ground, whichever of the two came first. */
    for (const thing of this.having('scatter')) scatterSolids(this, thing);
    for (const thing of this.having('buildings')) buildingSolids(this, thing);
    this.begun = true;
    this.rules.add(scene.rules, null);
    this.scripts?.begin(this);
    this.rules.emit({ type: 'start' });
  }

  // ---------------------------------------------------------------- things

  /** The thing with an id, or with that id among the ones made together with `near`. */
  find(id: string, near: Thing | null = null): Thing | undefined {
    for (let scope = near?.scope ?? null; scope !== null; scope = scope.up) {
      const found = scope.things.get(id);
      if (found !== undefined) return found;
    }
    return this.byId.get(id);
  }

  /** Everything with a component, in the order it was made. Do not keep it past the step. */
  having(type: string): readonly Thing[] {
    return this.byType.get(type) ?? NOTHING;
  }

  /** Count a thing among those with a component it was given while playing. */
  adopt(thing: Thing, type: string): void {
    const all = this.byType.get(type);
    if (all === undefined) this.byType.set(type, [thing]);
    else if (!all.includes(thing)) all.push(thing);
  }

  tagged(tag: string): Thing[] {
    return this.things.filter((one) => !one.gone && one.tags.has(tag));
  }

  /** The first thing with a tag that is there to be seen. */
  firstTagged(tag: string): Thing | undefined {
    return this.things.find((one) => one.shown && one.tags.has(tag));
  }

  /** What is known of a model's size. */
  facts(path: string): ModelFacts | undefined {
    return this.models(path);
  }

  ground(thing: Thing): Ground | undefined {
    if (!thing.components.has('terrain')) return undefined;
    let made = this.grounds.get(thing);
    if (made === undefined) {
      made = makeGround(thing, this.roads);
      this.grounds.set(thing, made);
    }
    return made;
  }

  private addFloor(): void {
    const floor: EntityData = {
      name: 'Floor',
      position: [0, -0.5, 0],
      components: {
        shape: {
          size: [4000, 1, 4000],
          color: String(this.world['groundColor']),
          pattern: String(this.world['groundPattern']),
          roughness: 1,
        },
        body: { friction: 0.8 },
      },
    };
    this.enter(new Thing('(floor)', this.serial++, floor, null));
  }

  /** Make a set of entities and put them in the world. Answers them by their ids. */
  private makeAll(entities: Readonly<Record<string, EntityData>>): Map<string, Thing> {
    const made = new Map<string, Thing>();
    for (const [id, source] of Object.entries(entities))
      made.set(id, this.build(id, source, null, 0));
    for (const [id, source] of Object.entries(entities)) {
      const parent = source.parent === undefined ? undefined : made.get(source.parent);
      if (parent !== undefined && parent !== made.get(id)) this.hang(made.get(id) as Thing, parent);
    }
    for (const one of made.values()) if (one.parent === undefined) this.enterBranch(one);
    return made;
  }

  /** One entity as a thing, and where it is a copy of a prefab, everything that came with it hung from it. */
  private build(id: string, source: EntityData, scope: Scope | null, depth: number): Thing {
    const named = source.components?.['prefab']?.['prefab'];
    const prefab = typeof named === 'string' ? this.project.prefabs[named] : undefined;
    const root = prefab?.entities[prefab.root];
    if (prefab === undefined || root === undefined || depth > DEEPEST) {
      if (depth > DEEPEST)
        this.log(
          'error',
          `The prefab ${String(named)} holds itself, so it stops after ${DEEPEST} copies.`,
        );
      return new Thing(id, this.serial++, source, scope);
    }
    const components: Record<string, ComponentData> = { ...root.components };
    for (const [type, data] of Object.entries(source.components ?? {}))
      if (type !== 'prefab') components[type] = { ...components[type], ...data };
    const entity: EntityData = {
      ...root,
      ...source,
      rotation: source.rotation ?? root.rotation,
      scale: source.scale ?? root.scale,
      tags: [...new Set([...(root.tags ?? []), ...(source.tags ?? [])])],
      components,
      rules: [...(root.rules ?? []), ...(source.rules ?? [])],
    };
    const inner: Scope = { things: new Map(), up: scope };
    const top = new Thing(id, this.serial++, entity, inner);
    inner.things.set(prefab.root, top);
    const rest = Object.entries(prefab.entities).filter(([key]) => key !== prefab.root);
    for (const [key, below] of rest)
      inner.things.set(key, this.build(`${id}/${key}`, below, inner, depth + 1));
    for (const [key, below] of rest)
      this.hang(inner.things.get(key) as Thing, inner.things.get(below.parent ?? '') ?? top);
    return top;
  }

  private hang(thing: Thing, parent: Thing): void {
    thing.parent = parent;
    parent.children.push(thing);
    parent.node.attachChild(thing.node);
  }

  private enterBranch(thing: Thing): void {
    thing.node.updateWorld();
    this.enter(thing);
    for (const child of [...thing.children]) this.enterBranch(child);
  }

  private enter(thing: Thing): void {
    thing.node.updateWorld();
    thing.jump();
    thing.home.set([thing.x, thing.y, thing.z]);
    thing.homeTurn.set(thing.node.rotation);
    this.things.push(thing);
    this.byId.set(thing.id, thing);
    for (const type of thing.components.keys()) {
      const all = this.byType.get(type);
      if (all === undefined) this.byType.set(type, [thing]);
      else all.push(thing);
    }
    if (thing.shown) this.solids.add(thing);
    if (this.begun && thing.components.has('scatter')) scatterSolids(this, thing);
    this.rules.add(thing.source.rules ?? [], thing);
    this.scripts?.enter(thing);
    this.census += 1;
  }

  /**
   * Make a copy of a prefab in the world. Answers its root, or undefined where there is no such prefab.
   *
   * The place is the ground it stands on: a prefab keeps the height it was built at over its own grid, so a robot made
   * at a door stands in the doorway and is not half under it. What is thrown is put by its middle instead.
   */
  make(
    prefab: string,
    x: number,
    y: number,
    z: number,
    heading = 0,
    byMiddle = false,
  ): Thing | undefined {
    const source = this.project.prefabs[prefab];
    if (source === undefined) {
      this.log('warning', `There is no prefab called ${prefab}, so nothing was made.`);
      return undefined;
    }
    if (this.things.length >= MOST_THINGS) {
      this.log(
        'warning',
        `There are ${MOST_THINGS} things in the scene already, so no more are made.`,
      );
      return undefined;
    }
    const root = source.entities[source.root];
    const turn = root?.rotation ?? [0, 0, 0];
    const over = byMiddle ? [0, 0, 0] : (root?.position ?? [0, 0, 0]);
    const name = `${prefab}~${this.serial}`;
    const placed: EntityData = {
      name: source.name,
      position: [x + over[0], y + over[1], z + over[2]],
      rotation: [turn[0], turn[1] + heading, turn[2]],
      components: { prefab: { prefab } },
    };
    const made = this.makeAll({ [name]: placed }).get(name);
    if (made !== undefined) made.node.updateWorld();
    return made;
  }

  /** Put an entity in the world that no file holds: what a launcher throws when it was given no prefab. */
  put(entity: EntityData): Thing {
    const name = `made~${this.serial}`;
    return this.makeAll({ [name]: entity }).get(name) as Thing;
  }

  /** Take a thing out of the game at the end of the step, with what hangs from it. Rules hear `gone` now. */
  destroy(thing: Thing): void {
    if (thing.gone) return;
    for (const child of thing.children) this.destroy(child);
    thing.gone = true;
    this.leaving.push(thing);
    this.rules.emit({ type: 'gone', who: thing });
  }

  setHidden(thing: Thing, hidden: boolean): void {
    if (thing.hidden === hidden || thing.gone) return;
    thing.hidden = hidden;
    const branch = [thing];
    for (let i = 0; i < branch.length; i += 1) {
      const one = branch[i] as Thing;
      branch.push(...one.children);
      if (one.shown) {
        if (one.body < 0) this.solids.add(one);
      } else this.solids.remove(one);
    }
  }

  /** Put a thing somewhere in the world at once, and everything it was doing stops. */
  teleport(thing: Thing, x: number, y: number, z: number): void {
    const up = thing.node.parent;
    if (up === null) thing.node.setPosition(x, y, z);
    else {
      const m = up.worldMatrix;
      const dx = x - (m[12] as number);
      const dy = y - (m[13] as number);
      const dz = z - (m[14] as number);
      const along = (a: number): number => {
        const [ax, ay, az] = [m[a] as number, m[a + 1] as number, m[a + 2] as number];
        return (dx * ax + dy * ay + dz * az) / Math.max(1e-12, ax * ax + ay * ay + az * az);
      };
      thing.node.setPosition(along(0), along(4), along(8));
    }
    thing.jump();
    for (const below of thing.children) below.jump();
    this.solids.place(thing);
    (thing.memory.get('moveTo') as ((x: number, y: number, z: number) => void) | undefined)?.(
      x,
      y,
      z,
    );
  }

  /** Make what a first step would: the bodies of whoever walks and drives. For an editor, which shows a game and never steps it. */
  settle(): void {
    for (const type of ['character', 'mind'])
      for (const thing of this.having(type)) walkerOf(this, thing);
    for (const thing of this.having('vehicle')) carOf(this, thing);
  }

  /** How far under its place a thing ends: nothing where it has no size. */
  feetOf(thing: Thing): number {
    const outline = this.solids.outline(thing);
    return outline === undefined ? 0 : outline.offset[1] - outline.half[1];
  }

  /** Where a thing comes back to from now on: another's place, standing on its ground and facing its way. */
  setHome(thing: Thing, at: Thing): void {
    thing.home[0] = at.x;
    thing.home[1] = at.y + this.feetOf(at) - this.feetOf(thing) + 0.02;
    thing.home[2] = at.z;
    thing.homeTurn.set(at.node.rotation);
  }

  /** Back to where it was placed, facing as it was. */
  sendHome(thing: Thing): void {
    thing.node.rotation.set(thing.homeTurn);
    thing.node.markMoved();
    this.teleport(thing, thing.home[0] as number, thing.home[1] as number, thing.home[2] as number);
  }

  // ---------------------------------------------------------------- values

  number(name: string): number {
    const value = this.variables.get(name);
    return typeof value === 'number' ? value : value === true ? 1 : 0;
  }

  setVariable(name: string, value: VariableValue): void {
    if (name !== '') this.variables.set(name, value);
  }

  /** `light.strength`, `position`, `hidden`: what a rule, a timeline or a script names. */
  read(thing: Thing, property: string): FieldValue {
    if (property === 'position') return [...thing.node.position] as [number, number, number];
    if (property === 'hidden') return thing.hidden;
    const [type, field] = property.split('.') as [string, string | undefined];
    return field === undefined ? null : (thing.components.get(type)?.[field] ?? null);
  }

  write(thing: Thing, property: string, value: FieldValue): void {
    if (property === 'hidden') {
      this.setHidden(thing, value === true);
      return;
    }
    const [type, field] = property.split('.') as [string, string | undefined];
    const data = thing.components.get(type);
    if (data === undefined || field === undefined || !Object.hasOwn(data, field)) {
      this.log('warning', `${thing.name} has no setting called ${property}.`, thing);
      return;
    }
    if (Object.is(data[field], value)) return;
    data[field] = value;
    thing.look += 1;
    if (
      type === 'body' ||
      ((type === 'shape' || type === 'model') &&
        (field === 'size' || field === 'kind' || field === 'height' || field === 'file'))
    )
      this.solids.renew(thing);
  }

  setWorld(property: string, value: FieldValue): void {
    const field = property.replace(/^world\./, '');
    if (!Object.hasOwn(this.world, field)) {
      this.log('warning', `The world has no setting called ${field}.`);
      return;
    }
    this.world[field] = value;
    if (field === 'gravity' && typeof value === 'number') this.solids.world.gravityY = -value;
  }

  /** The next number from 0 to 1. The same game rolls the same ones. */
  chance(): number {
    this.rolls += 1;
    return hashToUnit(Math.imul(this.seed, 2654435761) ^ Math.imul(this.rolls, 1597334677));
  }

  cue(cue: Cue): void {
    if (this.cues.length < 512) this.cues.push(cue);
  }

  takeCues(): Cue[] {
    const taken = this.cues;
    this.cues = [];
    return taken;
  }

  private readonly said = new Set<string>();

  /** Say something in the console once, however often it happens. */
  log(level: 'info' | 'warning' | 'error', text: string, thing: Thing | null = null): void {
    const key = `${level}${text}`;
    if (this.said.has(key)) return;
    this.said.add(key);
    this.cue({ kind: 'log', level, text, thing: thing?.id ?? null });
  }

  scriptsHear(event: GameEvent): void {
    this.scripts?.hear(event);
  }

  place(thing: Thing): readonly [number, number, number] {
    return [thing.x, thing.y, thing.z];
  }

  /** Time goes at a part of its speed for so many seconds of the one who watches. */
  slow(pace: number, seconds: number): void {
    this.pace = Math.max(0.1, Math.min(1, pace));
    this.slowFor = Math.max(1, Math.round((seconds * this.pace) / STEP));
  }

  end(won: boolean, text: string, next: string | null): void {
    if (this.over !== null) return;
    this.over = won ? 'won' : 'lost';
    this.cue({ kind: 'over', won, text, next });
  }

  // ---------------------------------------------------------------- the step

  step(input: InputFrame): void {
    if (this.over !== null) return;
    this.input = input;
    this.tick += 1;
    if (this.slowFor > 0) {
      this.slowFor -= 1;
      if (this.slowFor === 0) this.pace = 1;
    }
    for (const thing of this.things) thing.settle();

    this.stepClock();
    stepCamera(this, STEP);
    stepMinds(this, STEP);
    stepFights(this, STEP);
    stepCharacters(this, STEP);
    for (const race of this.having('race')) stepRace(this, race);
    stepVehicles(this, STEP);
    stepMotion(this, STEP);
    this.timelines.step(STEP);
    this.rules.stepGlides(STEP);
    stepSpawners(this, STEP);
    stepLaunchers(this, STEP);
    this.scripts?.step(this);
    this.updateNodes();

    this.solids.follow(this.things, STEP);
    carryWalkers(this, STEP);
    stepWater(this, STEP);
    this.solids.world.step(STEP);
    this.solids.read(this.things);
    this.updateNodes();

    stepTouches(this);
    stepPickups(this, STEP);
    stepHealth(this, STEP);
    stepLife(this, STEP);
    this.stepFalls();
    this.rules.step(STEP);
    this.flush();
  }

  private stepClock(): void {
    const length = Number(this.world['dayLength']);
    if (this.world['sky'] === 'day' && length > 0)
      this.world['hour'] = (Number(this.world['hour']) + (24 * STEP) / length) % 24;
  }

  updateNodes(): void {
    for (const thing of this.things) if (thing.node.parent === null) thing.node.updateWorld();
  }

  /** Whatever fell out of the world is gone, and a player starts again. */
  private stepFalls(): void {
    const floor = Number(this.world['floor']);
    for (const thing of this.things) {
      if (thing.gone || thing.y >= floor || thing.parent !== undefined) continue;
      if (
        thing.components.has('character') ||
        thing.components.has('vehicle') ||
        thing.tags.has('player')
      ) {
        this.sendHome(thing);
        this.rules.emit({ type: 'message', message: 'fell', who: thing });
      } else if (this.solids.isLoose(thing)) this.destroy(thing);
    }
  }

  private flush(): void {
    if (this.leaving.length === 0) return;
    for (const thing of this.leaving) {
      this.solids.remove(thing);
      this.scripts?.leave(thing);
      this.byId.delete(thing.id);
      this.watched.delete(thing);
      const siblings = thing.parent?.children;
      const at = siblings?.indexOf(thing) ?? -1;
      if (at >= 0) siblings?.splice(at, 1);
      thing.node.parent?.detachChild(thing.node);
    }
    const left = new Set(this.leaving);
    this.leaving.length = 0;
    const kept = this.things.filter((one) => !left.has(one));
    this.things.length = 0;
    this.things.push(...kept);
    for (const all of this.byType.values()) {
      const still = all.filter((one) => !left.has(one));
      if (still.length === all.length) continue;
      all.length = 0;
      all.push(...still);
    }
    this.rules.forget(left);
    this.census += 1;
  }

  dispose(): void {
    this.scripts?.end();
    this.solids.dispose();
  }
}
