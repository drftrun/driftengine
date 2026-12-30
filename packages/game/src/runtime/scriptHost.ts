/**
 * DriftScript, running in a scene: every thing is an entity of its world, and its place and speed are components.
 *
 * **What the game knows and what a script sees are kept equal by copying, twice a step**: the game's places go in
 * before the systems run, and only what a system changed comes back. A script that changes nothing costs the copy in,
 * and one that moves a thing has put it there, at rest, the way a rule does.
 */
import { World, buildSchedule, defineComponent, runSchedule } from '@driftengine/entities';
import type { ComponentType, Entity, Prefab, Schedule } from '@driftengine/entities';
import { bindModule, registerEntityModule } from '@driftengine/script';
import type { ComponentRegistry, GameServices } from '@driftengine/script';
import { componentKind } from '../project/componentTable.ts';
import { shove, walkerOf } from './character.ts';
import type { Walker } from './character.ts';
import { watch } from '../flow/watch.ts';
import type { LinkedScript } from './compile.ts';
import { damage, healthOf } from './harm.ts';
import { headingFrom, quaternionFrom } from './math.ts';
import { STEP } from './play.ts';
import type { Play } from './play.ts';
import type { GameEvent } from './rules.ts';
import type { ScriptHost } from './scripts.ts';
import type { Thing } from './thing.ts';
import type { Car } from './vehicle.ts';

/** The components every script may read with `from host`, and what their fields are. */
export const HOST_COMPONENTS: Readonly<Record<string, Readonly<Record<string, string>>>> = {
  /** Where a thing stands in the world, and which way it faces, in degrees about its upright axis. */
  Place: { x: 'f32', y: 'f32', z: 'f32', turn: 'f32' },
  /** How fast a loose thing or a character goes, in metres a second. */
  Velocity: { x: 'f32', y: 'f32', z: 'f32' },
  /** Where a character nobody plays wants to go: along x and z, as fast as 1, and whether it jumps. */
  Walk: { x: 'f32', z: 'f32', jump: 'bool' },
  /** The pedals and the wheel of a vehicle nobody drives, from -1 to 1. */
  Drive: { throttle: 'f32', brake: 'f32', steer: 'f32' },
  /** The health a thing has left. */
  Health: { left: 'f32' },
};

const STEP_DEGREES = 180 / Math.PI;

/** Runs the compiled scripts of a game: what it gives them of the world, and what becomes of one that fails. */
export class DriftScripts implements ScriptHost {
  private readonly world = new World();
  private readonly registry: ComponentRegistry = new Map();
  private readonly schedule: Schedule;
  private readonly entities = new Map<Thing, Entity>();
  private readonly things = new Map<Entity, Thing>();
  private heardNow = new Set<string>();
  private heardNext = new Set<string>();
  private play: Play | null = null;
  private readonly place: ComponentType;
  private readonly velocity: ComponentType;
  private readonly walk: ComponentType;
  private readonly drive: ComponentType;
  private readonly health: ComponentType;
  private readonly declared = new Set<string>();

  constructor(
    scripts: readonly LinkedScript[],
    private readonly report: (path: string, message: string) => void = () => undefined,
  ) {
    for (const [name, fields] of Object.entries(HOST_COMPONENTS))
      this.registry.set(name, defineComponent(name, fields));
    this.place = this.type('Place');
    this.velocity = this.type('Velocity');
    this.walk = this.type('Walk');
    this.drive = this.type('Drive');
    this.health = this.type('Health');

    const systems = [];
    const prefabs = new Map<string, Prefab>();
    for (const { path, module } of scripts) {
      try {
        const made = registerEntityModule(module, this.registry);
        for (const one of made.components) this.declared.add(one.name);
        for (const prefab of made.prefabs) prefabs.set(prefab.name, prefab);
        const bound = bindModule(module, {
          entities: { components: this.registry, prefabs },
          game: this.services(),
          clocks: undefined,
        });
        if (bound.bound) systems.push(...made.systems);
        else report(path, bound.reason);
      } catch (error) {
        report(path, error instanceof Error ? error.message : String(error));
      }
    }
    this.schedule = buildSchedule(systems);
  }

  private type(name: string): ComponentType {
    return this.registry.get(name) as ComponentType;
  }

  begin(play: Play): void {
    this.play = play;
    for (const thing of play.things) this.enter(thing);
  }

  enter(thing: Thing): void {
    if (this.play === null || this.entities.has(thing)) return;
    const entity = this.world.create();
    this.entities.set(thing, entity);
    this.things.set(entity, thing);
    this.world.add(entity, this.place, {
      x: thing.x,
      y: thing.y,
      z: thing.z,
      turn: headingFrom(thing.node.rotation) * STEP_DEGREES,
    });
    const walks = thing.components.has('character') || thing.components.has('mind');
    if (walks || thing.text('body', 'kind') === 'loose' || thing.components.has('vehicle'))
      this.world.add(entity, this.velocity);
    if (thing.text('character', 'control') === 'none') this.world.add(entity, this.walk);
    if (thing.text('vehicle', 'control') === 'none') this.world.add(entity, this.drive);
    if (thing.components.has('health'))
      this.world.add(entity, this.health, { left: thing.number('health', 'amount') });
    for (const [name, data] of thing.components) {
      if (!/^[A-Z]/.test(name)) continue;
      const type = this.registry.get(name);
      if (type === undefined && componentKind(name) !== undefined) continue;
      if (type === undefined || !this.declared.has(name)) {
        this.report(
          '',
          `No script declares a component called ${name}, so ${thing.name}'s does nothing.`,
        );
        continue;
      }
      this.world.add(entity, type, this.valuesFor(type, data));
    }
  }

  /** A scene's values for a component, with the names of things turned into the entities they are. */
  private valuesFor(
    type: ComponentType,
    data: Readonly<Record<string, unknown>>,
  ): Record<string, unknown> {
    const values: Record<string, unknown> = {};
    for (const field of type.schema.fields) {
      const value = data[field.name];
      if (value === undefined || value === null) continue;
      if (!field.type.endsWith('Entity')) {
        values[field.name] = value;
        continue;
      }
      const thing = this.play?.find(String(value));
      if (thing === undefined) continue;
      this.enter(thing);
      const entity = this.entities.get(thing);
      values[field.name] = field.type.startsWith('option:')
        ? { tag: 'some', value: entity }
        : entity;
    }
    return values;
  }

  leave(thing: Thing): void {
    const entity = this.entities.get(thing);
    if (entity === undefined) return;
    this.entities.delete(thing);
    this.things.delete(entity);
    this.world.destroy(entity);
  }

  hear(event: GameEvent): void {
    if (event.type === 'message' && event.message !== undefined) this.heardNext.add(event.message);
  }

  step(play: Play): void {
    const { world } = this;
    const now = this.heardNow;
    this.heardNow = this.heardNext;
    this.heardNext = now;
    now.clear();

    const sent = new Float64Array(this.entities.size * 8);
    let at = 0;
    for (const [thing, entity] of this.entities) {
      const turn = headingFrom(thing.node.rotation) * STEP_DEGREES;
      world.write(entity, this.place, 'x', thing.x);
      world.write(entity, this.place, 'y', thing.y);
      world.write(entity, this.place, 'z', thing.z);
      world.write(entity, this.place, 'turn', turn);
      sent.set(
        [Math.fround(thing.x), Math.fround(thing.y), Math.fround(thing.z), Math.fround(turn)],
        at,
      );
      if (world.has(entity, this.velocity)) {
        const [x, y, z] = speedOf(play, thing);
        world.write(entity, this.velocity, 'x', x);
        world.write(entity, this.velocity, 'y', y);
        world.write(entity, this.velocity, 'z', z);
        sent.set([Math.fround(x), Math.fround(y), Math.fround(z)], at + 4);
      }
      if (world.has(entity, this.health)) {
        const { amount } = healthOf(thing);
        world.write(entity, this.health, 'left', amount);
        sent[at + 7] = Math.fround(amount);
      }
      at += 8;
    }

    runSchedule(world, this.schedule, play.tick, (failure) =>
      play.log(
        'error',
        `${failure.system}: ${failure.error instanceof Error ? failure.error.message : String(failure.error)}`,
      ),
    );

    at = 0;
    for (const [thing, entity] of [...this.entities]) {
      const was = at;
      at += 8;
      if (thing.gone) continue;
      if (!world.alive(entity)) {
        /* A script took the entity away by the world's own verb, which is a way of saying it is gone. */
        play.destroy(thing);
        continue;
      }
      const [x, y, z, turn] = [
        this.read(entity, this.place, 'x'),
        this.read(entity, this.place, 'y'),
        this.read(entity, this.place, 'z'),
        this.read(entity, this.place, 'turn'),
      ];
      if (turn !== sent[was + 3]) {
        quaternionFrom([0, turn, 0], thing.node.rotation);
        thing.node.markMoved();
        const walker = thing.memory.get('walker') as Walker | undefined;
        if (walker !== undefined) walker.heading = turn / STEP_DEGREES;
      }
      if (x !== sent[was] || y !== sent[was + 1] || z !== sent[was + 2])
        this.carry(play, thing, x, y, z);
      if (world.has(entity, this.velocity)) {
        const [vx, vy, vz] = [
          this.read(entity, this.velocity, 'x'),
          this.read(entity, this.velocity, 'y'),
          this.read(entity, this.velocity, 'z'),
        ];
        if (vx !== sent[was + 4] || vy !== sent[was + 5] || vz !== sent[was + 6])
          setSpeed(play, thing, vx, vy, vz);
      }
      if (
        world.has(entity, this.health) &&
        this.read(entity, this.health, 'left') !== sent[was + 7]
      )
        damage(
          play,
          thing,
          (sent[was + 7] as number) - this.read(entity, this.health, 'left'),
          true,
        );
      if (world.has(entity, this.walk)) {
        const { wish } = walkerOf(play, thing);
        wish.x = this.read(entity, this.walk, 'x');
        wish.z = this.read(entity, this.walk, 'z');
        wish.jump = world.read(entity, this.walk, 'jump') === true;
      }
      const car = thing.memory.get('car') as Car | undefined;
      if (car !== undefined && world.has(entity, this.drive)) {
        car.pedals.throttle = this.read(entity, this.drive, 'throttle');
        car.pedals.brake = this.read(entity, this.drive, 'brake');
        car.pedals.steer = -this.read(entity, this.drive, 'steer');
      }
    }
  }

  private read(entity: Entity, type: ComponentType, field: string): number {
    return Number(this.world.read(entity, type, field));
  }

  /** A short way is travelled, so what stands on it is carried and it is drawn on the way. A long one is a jump. */
  private carry(play: Play, thing: Thing, x: number, y: number, z: number): void {
    const far = Math.abs(x - thing.x) + Math.abs(y - thing.y) + Math.abs(z - thing.z);
    if (
      far > 2 ||
      thing.node.parent !== null ||
      play.solids.isLoose(thing) ||
      thing.memory.has('walker')
    ) {
      play.teleport(thing, x, y, z);
      return;
    }
    thing.node.setPosition(x, y, z);
  }

  private services(): GameServices {
    const game = (): Play => {
      if (this.play === null) throw new Error('the scene has not begun');
      return this.play;
    };
    const thingOf = (entity: Entity): Thing | undefined => {
      const found = this.things.get(entity);
      return found?.gone === true ? undefined : found;
    };
    const entityOf = (thing: Thing | undefined): Entity | null => {
      if (thing === undefined || thing.gone) return null;
      this.enter(thing);
      return this.entities.get(thing) ?? null;
    };
    const on = (entity: Entity, act: (thing: Thing, play: Play) => void): void => {
      const thing = thingOf(entity);
      if (thing !== undefined) act(thing, game());
    };
    return {
      find: (id) => entityOf(game().find(id)),
      first: (tag) => entityOf(game().firstTagged(tag)),
      count: (tag) => game().tagged(tag).length,
      has: (one, tag) => thingOf(one)?.tags.has(tag) === true,
      tag: (one, tag, put) =>
        on(one, (thing) => (put ? thing.tags.add(tag) : thing.tags.delete(tag))),
      make: (prefab, x, y, z) => entityOf(game().make(prefab, x, y, z)),
      remove: (one) => on(one, (thing, play) => play.destroy(thing)),
      show: (one, shown) => on(one, (thing, play) => play.setHidden(thing, !shown)),
      moveTo: (one, x, y, z) => on(one, (thing, play) => play.teleport(thing, x, y, z)),
      push: (one, x, y, z) => on(one, (thing, play) => shove(play, thing, x, y, z)),
      hurt: (one, amount) => on(one, (thing, play) => damage(play, thing, amount, true)),
      touching: (one, tag) => {
        const thing = thingOf(one);
        return thing !== undefined && game().rules.touches(thing, tag);
      },
      setting: (one, property) => {
        const thing = thingOf(one);
        return thing === undefined ? 0 : Number(game().read(thing, property) ?? 0);
      },
      change: (one, property, value) =>
        on(one, (thing, play) => play.write(thing, property, value)),
      number: (variable) => game().number(variable),
      setNumber: (variable, value) => game().setVariable(variable, value),
      word: (variable) => String(game().value(variable) ?? ''),
      setWord: (variable, value) => game().setVariable(variable, value),
      send: (message) => game().rules.emit({ type: 'message', message }),
      heard: (message) => this.heardNow.has(message),
      pressed: (action) => game().input.pressed.has(action),
      held: (action) => game().input.held.has(action),
      stick: (action, axis) => game().input.sticks[action]?.[axis === 'x' ? 0 : 1] ?? 0,
      chance: () => game().chance(),
      seconds: () => game().tick * STEP,
      sound: (name, volume) =>
        game().cue({
          kind: 'sound',
          file: name.startsWith('assets/') ? name : null,
          built: name,
          volume,
          at: null,
        }),
      burst: (kind, x, y, z) => game().cue({ kind: 'burst', look: kind, amount: 1, at: [x, y, z] }),
      say: (words, seconds) => game().cue({ kind: 'say', text: words, who: '', seconds }),
      screen: (name, shown) => game().screens.show(name, shown),
      screenShown: (name) => game().screens.isUp(name),
      shake: (strength, seconds) => {
        game().camera.shake = strength;
        game().camera.shakeLeft = seconds;
        game().cue({ kind: 'shake', strength, seconds });
      },
      replay: (seconds, speed) =>
        game().cue({
          kind: 'replay',
          seconds,
          speed: Math.abs(speed),
          way: speed < 0 ? 'both' : 'forwards',
          camera: null,
        }),
      play: (timeline) => game().timelines.start(timeline, 'play', null),
      end: (won, words) => game().end(won, words, null),
      version: () => game().project.game.version,
      watched: (which, value) => watch.tell(which, value),
      goTo: (scene) =>
        game().cue({ kind: 'scene', scene: scene === '' ? null : scene, reset: false }),
    };
  }

  end(): void {
    this.entities.clear();
    this.things.clear();
    this.play = null;
  }
}

function speedOf(play: Play, thing: Thing): readonly [number, number, number] {
  const walker = thing.memory.get('walker') as Walker | undefined;
  if (walker !== undefined)
    return [walker.controller.velX, walker.controller.velY, walker.controller.velZ];
  if (thing.body < 0) return [0, 0, 0];
  const b = play.solids.world.bodies;
  return [b.velX[thing.body] as number, b.velY[thing.body] as number, b.velZ[thing.body] as number];
}

function setSpeed(play: Play, thing: Thing, x: number, y: number, z: number): void {
  const walker = thing.memory.get('walker') as Walker | undefined;
  if (walker !== undefined) {
    walker.controller.velX = x;
    walker.controller.velY = y;
    walker.controller.velZ = z;
  } else if (play.solids.isLoose(thing)) play.solids.world.setVelocity(thing.body, x, y, z);
}
