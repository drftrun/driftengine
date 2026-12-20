/**
 * A scene being played: every thing in it, and the one step that moves them all.
 *
 * **A step is a function of what came before and of one `InputFrame`.** No clock, no page and no chance that is not
 * counted from the seed, so a run is its inputs. Asking for a sound or a shake is a cue somebody else may carry out.
 *
 * The order of a step is fixed and is the answer to "which happens first": the player and the minds decide, what
 * moves by itself moves, scripts run, the physics settles it, touches are found, and then the rules hear of all of it.
 */
import { stepBurning } from './burning.ts';
import { stepJoints } from './joints.ts';
import { stepLimp } from './limp.ts';
import { stepAnimationEvents } from './animationEvents.ts';
import { completeProject } from '../project/create.ts';
import { hashToUnit } from '@driftengine/core';
import type {
  ComponentData,
  EntityData,
  FieldValue,
  InputAction,
  PrefabData,
  ProjectData,
  SceneData,
  VariableValue,
} from '../project/types.ts';
import { inputsOf } from '../project/inputs.ts';
import { onlineOf } from '../project/onlineTable.ts';
import type { Online } from '../project/onlineTable.ts';
import type { RoadLine } from '../road/line.ts';
import { buildingSolids } from '../road/buildings.ts';
import { stepRace } from '../road/race.ts';
import { linesIn } from '../road/roads.ts';
import { WORLD } from '../project/worldTable.ts';
import { filled } from '../project/fields.ts';
import { stepCamera, viewPitch, viewYaw } from './aim.ts';
import type { CameraState } from './aim.ts';
import { stepFights } from '../fight/fights.ts';
import { carryWalkers, stepCharacters, walkerOf } from './character.ts';
import type { Cue } from './cues.ts';
import { makeGround } from './ground.ts';
import type { Ground } from './ground.ts';
import { stepHealth, stepLife, stepPickups, stepShots } from './harm.ts';
import { NO_INPUT, allOf } from './input.ts';
import type { InputFrame } from './input.ts';
import { stepLaunchers, stepSpawners } from './makers.ts';
import type { Shot } from './makers.ts';
import { stepMinds } from './mind.ts';
import { prepareWays } from './paths.ts';
import { stepMotion } from './motion.ts';
import type { ModelFacts } from './outline.ts';
import { Rules } from './rules.ts';
import { Screens } from './screens.ts';
import type { GameEvent } from './rules.ts';
import type { ScriptHost } from './scripts.ts';
import { scatterSolids } from './scatter.ts';
import { headingFrom } from './math.ts';
import { PLAYER, colorOf, copyId, mouldOf, ownVariables, seatFor } from './seats.ts';
import type { Role, Seat } from './seats.ts';
import { Solids } from './solids.ts';
import { Thing } from './thing.ts';
import type { Scope } from './thing.ts';
import { Timelines } from './timeline.ts';
import { stepTouches } from './touch.ts';
import { carOf, stepVehicles } from './vehicle.ts';
import { stepRiding } from './afloat.ts';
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
  /** Everybody who plays, in a game for several: see `seats.ts`. One who is alone in it is given a seat too. */
  readonly seats?: readonly Seat[];
  /** The number of whoever sits at this computer. Null where nobody does. */
  readonly me?: number | null;
  readonly role?: Role;
  /** Whether the one playing here plays with their fingers on the screen, where words name a control as it is drawn. */
  readonly touch?: boolean;
}

const NOTHING: readonly Thing[] = [];
/** What a race tells each of those who drive in it. */
const RACED = ['lap', 'place', 'time', 'lapTime', 'bestLap', 'announce'];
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
  /** Which interfaces are up, and what a press on one does. */
  readonly screens: Screens;
  readonly camera: CameraState;
  /** What was asked of the picture and the sound since somebody last took them. */
  cues: Cue[] = [];
  /** Steps since the scene began. */
  tick = 0;
  /** Won, lost, or still going. A step does nothing once it is over. */
  over: 'won' | 'lost' | null = null;
  /** How fast time goes, from a tenth to 1: whoever runs the steps takes them that much less often. A step is a step either way. */
  pace = 1;
  private slowFor = 0;
  input: InputFrame = NO_INPUT;
  /** Goes up whenever a thing comes or goes, so a list made from them knows it is old. */
  census = 0;
  /** How it is played by several, or null for a game for one. */
  readonly online: Online | null;
  readonly role: Role;
  /** Plays by touch: see `PlayOptions.touch`. */
  readonly touch: boolean;
  /** Everybody who plays, by their numbers. Empty in a game for one. */
  readonly seats: Seat[] = [];
  /** Who sits at this computer. */
  me: Seat | null = null;
  /** Variables there is one of for each player. */
  readonly each: ReadonlySet<string>;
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

  /**
   * Take the parts of a project that are only drawn and never stepped, how things move to the eye, what they are made of
   * and what its screens look like, as an editor changes them: nothing of the run is different, so it goes on as it was.
   */
  takeLooks(project: ProjectData): void {
    (this as { project: ProjectData }).project = {
      ...this.project,
      animations: project.animations,
      materials: project.materials,
      screens: project.screens,
      game: { ...this.project.game, theme: project.game.theme, settings: project.game.settings },
    };
  }

  constructor(given: PlayOptions) {
    /* A game kept before some part of a project existed is played as one with that part empty. */
    const options = { ...given, project: completeProject(given.project) };
    this.sceneId = options.scene;
    this.inputs = inputsOf(options.project);
    const scene = options.project.scenes[options.scene];
    if (scene === undefined) throw new Error(`there is no scene called ${options.scene}`);
    this.role = options.role ?? 'alone';
    this.touch = options.touch === true;
    this.online = onlineOf(options.project.game);
    /* Two fighters who face each other are both in the file. Of anybody else who plays there is a copy for each. */
    const faced = Object.values(scene.entities).some(
      (one) => one.components?.['match'] !== undefined,
    );
    const mould = this.online === null || faced ? null : mouldOf(scene);
    this.mould = mould?.prefab ?? null;
    this.scene = mould === null ? scene : { ...scene, entities: mould.rest };
    this.project =
      mould === null
        ? options.project
        : {
            ...options.project,
            prefabs: { ...options.project.prefabs, [PLAYER]: mould.prefab },
          };
    this.each = new Set(
      this.online === null ? [] : [...this.online.each, ...ownVariables(mould?.prefab), ...RACED],
    );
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
      /* What somebody threw falls and bounces where the game is run too: only what it hits is heard from them. */
      (thing) => this.moves(thing) || (this.role === 'host' && thing.id.startsWith('shot~')),
    );
    this.rules = new Rules(this);
    this.screens = new Screens(this);
    this.timelines = new Timelines(this);
    this.camera = { yaw: 0, pitch: -0.25, chosen: null, shake: 0, shakeLeft: 0, cut: 0 };
    if (this.world['ground'] === true) this.addFloor();
    this.makeAll(this.scene.entities);
    /* After everything else: what is strewn stands on the ground, whichever of the two came first. */
    for (const thing of this.having('scatter')) scatterSolids(this, thing);
    for (const thing of this.having('buildings')) buildingSolids(this, thing);
    this.begun = true;
    this.rules.add(scene.rules, null);
    if (this.online !== null) {
      const alone: readonly Seat[] = [seatFor(0, '')];
      const seats = options.seats ?? alone;
      this.mine = options.me === undefined ? (seats[0]?.id ?? null) : options.me;
      for (const seat of seats) this.seat(seat);
    } else if (this.hero !== undefined) this.lookAhead(this.hero);
    this.scripts?.begin(this);
    this.rules.emit({ type: 'start' });
  }

  // ---------------------------------------------------------------- who plays

  /** The number of who sits here, known before they have their seat. */
  private mine: number | null = null;

  /** What every player is a copy of. */
  readonly mould: PrefabData | null;

  seatOf(thing: Thing | null | undefined): Seat | null {
    if (thing === null || thing === undefined || thing.seat < 0) return null;
    for (const one of this.seats) if (one.id === thing.seat) return one;
    return null;
  }

  /** What whoever plays a thing presses. Of a thing that is nobody's, what anybody does. */
  inputOf(thing: Thing | null): InputFrame {
    return this.seatOf(thing)?.input ?? this.input;
  }

  /** Whether this computer is the one that moves a thing. Where a game is one for one, it moves them all. */
  moves(thing: Thing): boolean {
    /* Somebody limp is moved by the world and by nobody else. */
    if (thing.memory.has('limp')) return false;
    if (this.role === 'alone' || this.role === 'together') return true;
    if (this.mine !== null && thing.seat === this.mine) return true;
    return this.role === 'host' && (thing.seat < 0 || this.seatOf(thing) === null);
  }

  /** Whose view it is: the player at this computer, or the first there is. */
  get hero(): Thing | undefined {
    const mine = this.me?.thing;
    return mine !== null && mine !== undefined && !mine.gone ? mine : this.firstTagged('player');
  }

  /** Give somebody a place, and a copy of the player of their own. */
  private seat(seat: Seat): void {
    this.seats.push(seat);
    this.seats.sort((a, b) => a.id - b.id);
    if (seat.id === this.mine) this.me = seat;
    for (const name of this.each)
      if (!seat.own.has(name)) seat.own.set(name, this.variables.get(name) ?? 0);
    if (this.mould === null) {
      this.deal();
      return;
    }
    const { root } = this.mould;
    const top = this.mould.entities[root];
    const thing = this.as(seat.id, () =>
      this.makeAll({
        [copyId(root, seat.id)]: {
          name: top?.name ?? 'Player',
          ...(top?.position === undefined ? {} : { position: top.position }),
          ...(top?.rotation === undefined ? {} : { rotation: top.rotation }),
          ...(top?.scale === undefined ? {} : { scale: top.scale }),
          components: { prefab: { prefab: PLAYER } },
        },
      }),
    ).get(copyId(root, seat.id));
    seat.thing = thing ?? null;
    if (thing === undefined) return;
    this.paint(seat, thing);
    this.start(thing);
  }

  /** What somebody wears, or their car, in the colour that is theirs. */
  private paint(seat: Seat, thing: Thing): void {
    const worn = [
      ['person', 'topColor'],
      ['car', 'color'],
    ].filter(([type]) => thing.components.has(type as string)) as [string, string][];
    const [first] = worn;
    const own = first === undefined ? '' : thing.text(...first);
    seat.color = this.online?.colors === true ? colorOf(seat.id, own) : own;
    if (seat.color !== own) for (const [type, name] of worn) thing.data(type)[name] = seat.color;
  }

  /**
   * In a game whose two players are both in the file, the first seat is the player's and the second is the other's. Where a
   * computer plays the other, somebody who comes takes its place, and it is the computer's again when they go.
   */
  private deal(): void {
    const fighters = this.things.filter((one) => one.components.has('fighter'));
    for (const thing of this.things) thing.seat = -1;
    for (const one of fighters) {
      const was = one.memory.get('controlled');
      if (was !== undefined) one.data('fighter')['control'] = was as string;
    }
    const controlled = (by: string): Thing | undefined =>
      this.things.find((one) =>
        ['fighter', 'character', 'vehicle'].some(
          (type) => one.components.has(type) && one.text(type, 'control') === by,
        ),
      );
    const first = controlled('player');
    let second = controlled('second');
    if (second === undefined && this.seats.length > 1) {
      second = fighters.find((one) => one !== first);
      if (second !== undefined) {
        second.memory.set('controlled', second.text('fighter', 'control'));
        second.data('fighter')['control'] = 'second';
      }
    }
    [first, second].forEach((thing, i) => {
      const seat = this.seats[i];
      if (thing === undefined || seat === undefined) return;
      thing.seat = seat.id;
      seat.thing = thing;
    });
  }

  /** Somebody comes into a game that is under way. */
  join(seat: Seat): void {
    if (this.online === null || this.seats.some((one) => one.id === seat.id)) return;
    this.seat(seat);
    this.rules.emit({ type: 'join', who: seat.thing ?? undefined, by: seat.thing ?? undefined });
  }

  /** Somebody goes, and what was theirs goes with them. */
  quit(id: number): void {
    const at = this.seats.findIndex((one) => one.id === id);
    const [seat] = at < 0 ? [] : this.seats.splice(at, 1);
    if (seat === undefined) return;
    this.rules.emit({ type: 'quit', who: seat.thing ?? undefined, by: seat.thing ?? undefined });
    if (this.mould !== null && seat.thing !== null) this.destroy(seat.thing);
    if (this.mould === null) this.deal();
  }

  /** Put a player where players start: at the place with the fewest others near it, or beside where the player stands. */
  start(thing: Thing): void {
    const starts = this.online === null ? [] : this.tagged(this.online.starts);
    const others = this.seats.flatMap((one) =>
      one.thing === null || one.thing === thing || one.thing.gone ? [] : [one.thing],
    );
    let best: Thing | undefined;
    let most = -1;
    for (const one of starts) {
      let near = 1e6;
      for (const other of others)
        near = Math.min(near, (other.x - one.x) ** 2 + (other.z - one.z) ** 2);
      if (near <= most) continue;
      most = near;
      best = one;
    }
    if (best !== undefined) this.setHome(thing, best);
    else {
      const at = this.seats.findIndex((one) => one.id === thing.seat);
      const [x, y, z] = this.mould?.entities[this.mould.root]?.position ?? [0, 0, 0];
      const wide = (this.solids.outline(thing)?.half[0] ?? 0.4) * 2 + 0.9;
      /* One, then one to each side of them, four to a row. */
      const side = Math.ceil((at % 4) / 2) * (at % 2 === 0 ? -1 : 1);
      thing.home.set([x + side * wide, y + 0.02, z + Math.floor(at / 4) * wide]);
    }
    this.sendHome(thing);
    this.lookAhead(thing);
  }

  /**
   * Whoever begins looks the way they were placed. From then on it is theirs to turn, at their own computer, so one who
   * plays at another is told.
   */
  private lookAhead(thing: Thing): void {
    /* A thing faces +z and a view looks along -z. */
    const yaw = headingFrom(thing.homeTurn) + Math.PI;
    if (this.role === 'host' && !this.moves(thing)) this.order?.(thing, 'face', yaw, 0, 0);
    else if (thing === this.hero) this.camera.yaw = yaw;
  }

  /** Whose the things are that are being made. */
  private making = -1;

  /** Do something that makes things, which are then somebody's. */
  as<T>(seat: number, act: () => T): T {
    const before = this.making;
    this.making = seat;
    try {
      return act();
    } finally {
      this.making = before;
    }
  }

  // ---------------------------------------------------------------- things

  /** The thing with an id, or with that id among the ones made together with `near`. */
  find(id: string, near: Thing | null = null): Thing | undefined {
    for (let scope = near?.scope ?? null; scope !== null; scope = scope.up) {
      const found = scope.things.get(id);
      if (found !== undefined) return found;
    }
    return this.byId.get(id) ?? this.copy(id, near);
  }

  /** The player by the id it has in the file: the copy of whoever is asking, or the first. */
  private copy(id: string, near: Thing | null): Thing | undefined {
    if (this.mould === null || !Object.hasOwn(this.mould.entities, id)) return undefined;
    const seat = this.seatOf(near) ?? this.seats[0];
    if (seat === undefined) return undefined;
    const top = copyId(this.mould.root, seat.id);
    return this.byId.get(id === this.mould.root ? top : `${top}/${id}`);
  }

  /** Everything with a component, in the order it was made. Do not keep it past the step. */
  having(type: string): readonly Thing[] {
    return this.past?.get(type) ?? this.byType.get(type) ?? NOTHING;
  }

  /**
   * What there was, by its components, while the last seconds are drawn again: whoever draws sets it for as long as a frame
   * takes and no longer, so no step, rule or script ever finds anything here. See `view/replay.ts`.
   */
  past: ReadonlyMap<string, readonly Thing[]> | null = null;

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
  private build(
    id: string,
    source: EntityData,
    scope: Scope | null,
    depth: number,
    key = id,
  ): Thing {
    const named = source.components?.['prefab']?.['prefab'];
    const prefab = typeof named === 'string' ? this.project.prefabs[named] : undefined;
    const root = prefab?.entities[prefab.root];
    if (prefab === undefined || root === undefined || depth > DEEPEST) {
      if (depth > DEEPEST)
        this.log(
          'error',
          `The prefab ${String(named)} holds itself, so it stops after ${DEEPEST} copies.`,
        );
      return this.owned(new Thing(id, this.serial++, source, scope, key));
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
    const top = this.owned(
      new Thing(id, this.serial++, entity, inner, named === PLAYER ? prefab.root : key),
    );
    inner.things.set(prefab.root, top);
    const rest = Object.entries(prefab.entities).filter(([key]) => key !== prefab.root);
    for (const [key, below] of rest)
      inner.things.set(key, this.build(`${id}/${key}`, below, inner, depth + 1, key));
    for (const [key, below] of rest)
      this.hang(inner.things.get(key) as Thing, inner.things.get(below.parent ?? '') ?? top);
    return top;
  }

  private owned(thing: Thing): Thing {
    thing.seat = this.making;
    return thing;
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
    name = `${prefab}~${this.serial}`,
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
    const placed: EntityData = {
      name: source.name,
      position: [x + over[0], y + over[1], z + over[2]],
      rotation: [turn[0], turn[1] + heading, turn[2]],
      components: { prefab: { prefab } },
    };
    const made = this.makeAll({ [name]: placed }).get(name);
    if (made !== undefined) {
      made.node.updateWorld();
      if (this.role === 'host') this.births.set(made, placed);
    }
    return made;
  }

  /** Put an entity in the world that no file holds: what a launcher throws when it was given no prefab. */
  put(entity: EntityData, name = `made~${this.serial}`): Thing {
    const made = this.makeAll({ [name]: entity }).get(name) as Thing;
    if (this.role === 'host') this.births.set(made, entity);
    return made;
  }

  /** What was made while the game runs and is still there, with the entity it was made of: for telling other computers. */
  readonly births = new Map<Thing, EntityData>();

  /** Make something that was made at another computer, under the id it has there. */
  remake(id: string, entity: EntityData, seat: number): Thing | undefined {
    return this.as(seat, () => this.makeAll({ [id]: entity })).get(id);
  }
  /** What touched what at another computer, for the next step to count as touching. */
  readonly claimed = new Map<Thing, Set<Thing>>();

  claim(a: Thing, b: Thing): void {
    for (const [one, other] of [
      [a, b],
      [b, a],
    ] as const) {
      const known = this.claimed.get(one);
      if (known === undefined) this.claimed.set(one, new Set([other]));
      else known.add(other);
    }
  }

  /** Told of a shot that was thrown here. */
  shots: ((thrower: Thing, shot: Shot) => void) | null = null;
  private thrown = 0;

  /** What a shot is called: the same at every computer, whichever of them it was thrown at. */
  nameShot(thrower: Thing): string {
    this.thrown += 1;
    const owner = thrower.seat < 0 ? '' : `${thrower.seat}.`;
    return `shot~${this.role === 'guest' ? 'g' : ''}${owner}${this.thrown}`;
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

  /** Told what the computer of another player has to do with what is theirs: be put somewhere, or be pushed. */
  order:
    | ((thing: Thing, what: 'put' | 'shove' | 'face', x: number, y: number, z: number) => void)
    | null = null;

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
    if (this.role === 'host' && !this.moves(thing)) this.order?.(thing, 'put', x, y, z);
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

  /** A variable as it is for somebody. One that each player has is the first player's where nobody is said. */
  value(name: string, seat: Seat | null = null): VariableValue | undefined {
    if (!this.each.has(name)) return this.variables.get(name);
    return (seat ?? this.seats[0])?.own.get(name) ?? this.variables.get(name);
  }

  number(name: string, seat: Seat | null = null): number {
    const value = this.value(name, seat);
    return typeof value === 'number' ? value : value === true ? 1 : 0;
  }

  /** Write a variable. One that each player has is written for everybody where nobody is said. */
  setVariable(name: string, value: VariableValue, seat: Seat | null = null): void {
    if (name === '') return;
    if (!this.each.has(name) || this.seats.length === 0) this.variables.set(name, value);
    else if (seat !== null) seat.own.set(name, value);
    else for (const one of this.seats) one.own.set(name, value);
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

  /** The end. Where somebody won it, or lost it, for themselves, the others did the opposite. */
  end(
    won: boolean,
    text: string,
    next: string | null,
    seat: Seat | null = null,
    sound = won ? 'win' : 'lose',
  ): void {
    if (this.over !== null) return;
    this.over = won ? 'won' : 'lost';
    const who = seat === null || this.seats.length < 2 ? {} : { whose: seat.id };
    this.cue({ kind: 'over', won, text, next, sound, ...who });
  }

  // ---------------------------------------------------------------- the step

  /**
   * Everything that happens in a sixtieth of a second. `input` is what is pressed at this computer; what the others press
   * is in their seats already. `looked` turns this computer's own view, where that is ahead of what is played.
   * `told` puts what the others move where they have it.
   */
  step(input: InputFrame, looked = input, told: (() => void) | null = null): void {
    if (this.over !== null) return;
    if (this.me !== null) this.me.input = input;
    this.input = this.seats.length > 1 ? allOf(this.seats) : input;
    if (this.screens.held !== null) {
      this.stepHeld();
      return;
    }
    /* A guest is told where the minds of the one who runs it are. */
    if (this.tick === 0 && this.role !== 'guest') prepareWays(this);
    this.tick += 1;
    if (this.slowFor > 0) {
      this.slowFor -= 1;
      if (this.slowFor === 0) this.pace = 1;
    }
    for (const thing of this.things) thing.settle();
    told?.();
    this.scripts?.before?.(this);

    this.stepClock();
    stepCamera(this, STEP, looked);
    this.look();
    stepMinds(this, STEP);
    stepFights(this, STEP);
    stepCharacters(this, STEP);
    for (const race of this.having('race')) stepRace(this, race);
    stepVehicles(this, STEP);
    this.scripts?.own?.(this);
    stepMotion(this, STEP);
    stepAnimationEvents(this, STEP);
    this.timelines.step(STEP);
    this.rules.stepGlides(STEP);
    stepSpawners(this, STEP);
    stepLaunchers(this, STEP);
    this.scripts?.step(this);
    this.updateNodes();

    stepJoints(this);
    stepBurning(this, STEP);
    this.solids.follow(this.things, STEP);
    carryWalkers(this, STEP);
    stepWater(this, STEP);
    this.solids.world.step(STEP);
    this.solids.read(this.things);
    stepRiding(this);
    stepLimp(this);
    this.updateNodes();

    stepTouches(this);
    stepPickups(this, STEP);
    stepHealth(this, STEP);
    stepLife(this, STEP);
    this.stepFalls();
    this.scripts?.after?.(this);
    this.rules.step(STEP);
    this.flush();
  }

  /**
   * A step while a screen holds the game: what is pressed is heard and done, and nothing else of a step happens. No time goes
   * by, so it is not counted: a thing is where it was, and whoever draws this draws the last step that was one.
   */
  private stepHeld(): void {
    for (const thing of this.things) thing.settle();
    this.rules.step(STEP, true);
    this.flush();
  }

  /**
   * A step of somebody who plays along in a run that another computer makes. `told` puts the world where that one has it.
   * What is this player's own is moved here and at once, so that nothing they press waits for a message to come back, and
   * what they throw hits what it hits in their own picture.
   */
  stepAlong(input: InputFrame, told: () => void): void {
    if (this.over !== null) return;
    if (this.me !== null) this.me.input = input;
    this.input = input;
    this.tick += 1;
    for (const thing of this.things) thing.settle();
    told();
    stepCamera(this, STEP, input);
    this.look();
    stepCharacters(this, STEP);
    stepVehicles(this, STEP);
    stepLaunchers(this, STEP);
    this.scripts?.own?.(this);
    this.updateNodes();

    this.solids.follow(this.things, STEP);
    carryWalkers(this, STEP);
    this.solids.world.step(STEP);
    this.solids.read(this.things);
    this.updateNodes();
    stepShots(this, STEP);
    this.flush();
  }

  /** Told of what a shot that was thrown here touched here. */
  hits: ((shot: Thing, other: Thing) => void) | null = null;

  /** Which way this computer's player looks, for whoever walks and shoots by it. */
  private look(): void {
    if (this.me === null || this.role === 'together') return;
    this.me.yaw = viewYaw(this);
    this.me.pitch = viewPitch(this);
  }

  /** The time of day goes by. */
  stepClock(): void {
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
    for (const thing of left) this.births.delete(thing);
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

  /** What scripts and code keep outside the run: null where they cannot say, and a run cannot be brought back. */
  keepScripts(): { readonly of: unknown } | null {
    if (this.scripts === null) return { of: null };
    return this.scripts.keep === undefined ? { of: null } : this.scripts.keep();
  }
  restoreScripts(kept: unknown): void {
    this.scripts?.restore?.(kept);
  }

  dispose(): void {
    this.scripts?.end();
    this.solids.dispose();
  }
}
