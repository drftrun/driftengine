/**
 * Characters: whoever walks, climbs steps and jumps, moved by a player, a mind, a rule or a script.
 *
 * The mechanism is the physics' own `CharacterController`. What is here is which way "forward" is, a jump given as
 * a height, jumps in the air, and the body others find it by.
 */
import { BODY_KINEMATIC, CharacterController, GROUNDED, capsuleShape } from '@driftengine/physics';
import { exactCos, exactSin } from '@driftengine/core';
import { viewYaw } from './aim.ts';
import { aground, blockedBy, hullClear, waterToRowOn } from './boats.ts';
import { surfaceAt } from './water.ts';
import { angleTo, headingFrom, headingOf, quaternionFrom } from './math.ts';
import type { Outline } from './outline.ts';
import { outlineOf } from './outline.ts';
import { noise } from './noises.ts';
import type { Play } from './play.ts';
import { STEP } from './play.ts';
import { CHARACTER, SOLID } from './solids.ts';
import type { Thing } from './thing.ts';

/** What whoever moves a character asks of it for a step: a direction over the ground, as fast as 1. */
export interface Wish {
  x: number;
  z: number;
  jump: boolean;
}

export interface Walker {
  controller: CharacterController;
  readonly wish: Wish;
  heading: number;
  airJumps: number;
  jumpHeld: boolean;
  speed: number;
  grounded: boolean;
  /** Whether it has taken a step yet. Before the first nobody knows what it stands on, and it has not fallen. */
  stepped: boolean;
  /** Where its feet are below its place: half its height, unless it is drawn from a model or is a boat, which stand on their place. */
  readonly feet: number;
  made: string;
}

const turn = new Float32Array(4);

/** The settings a controller is made from, so it is made again when one of them changes. */
function recipe(thing: Thing, gravity: number): string {
  const c = thing.components.get('character');
  const m = thing.components.get('mind');
  return [
    c?.['speed'],
    c?.['jumpHeight'],
    c?.['gravity'],
    c?.['height'],
    c?.['radius'],
    c?.['push'],
    c?.['stays'],
    m?.['speed'],
    gravity,
  ].join();
}

function makeController(
  play: Play,
  thing: Thing,
  height: number,
  radius: number,
): CharacterController {
  const has = thing.components.has('character');
  const gravity = Math.max(
    0.01,
    Number(play.world['gravity']) * (has ? thing.number('character', 'gravity') : 1),
  );
  const jump = has ? thing.number('character', 'jumpHeight') : 0;
  return new CharacterController({
    radius,
    halfHeight: Math.max(0.01, height / 2 - radius),
    maxSpeed: thing.components.has('mind')
      ? thing.number('mind', 'speed')
      : thing.number('character', 'speed'),
    acceleration: 60,
    deceleration: 60,
    airControl: 0.55,
    jumpSpeed: Math.sqrt(2 * gravity * Math.max(0, jump)),
    gravity: -gravity,
    coyoteTicks: 6,
    jumpBufferTicks: 6,
    stepHeight: Math.min(0.5, height * 0.28),
    pushStrength: has ? thing.number('character', 'push') : 1,
    overNothing: has && thing.on('character', 'stays') ? 'stays' : 'falls',
    filter: { mask: SOLID | CHARACTER, ignore: thing.body >= 0 ? thing.body : undefined },
    /* A boat that is rowed is held up by the water, at its keel's depth; ground higher than that is where it runs aground. */
    ...(thing.components.has('boat') ? { ground: waterToRowOn(play, thing) } : {}),
  });
}

/** Its size: what its component says, or for a mind with no character, what it is drawn as. */
function sizeOf(play: Play, thing: Thing): { height: number; radius: number } {
  if (thing.components.has('character')) {
    const radius = thing.number('character', 'radius');
    return { height: Math.max(thing.number('character', 'height'), radius * 2 + 0.02), radius };
  }
  const outline = outlineOf(
    thing,
    { model: (path) => play.facts(path), ground: () => undefined },
    false,
  );
  if (outline === null) return { height: 1.8, radius: 0.35 };
  const radius = Math.max(0.08, Math.min(outline.half[0], outline.half[2]));
  return { height: Math.max(outline.half[1] * 2, radius * 2 + 0.02), radius };
}

export function walkerOf(play: Play, thing: Thing): Walker {
  return thing.remember('walker', () => {
    const { height, radius } = sizeOf(play, thing);
    /* A boat stands on its place too: its place is the middle of its keel, which is its bottom. */
    const standing = ['model', 'picture', 'person', 'boat'].some((type) =>
      thing.components.has(type),
    );
    const outline: Outline = {
      shape: capsuleShape(radius, Math.max(0.01, height / 2 - radius)),
      volume: 1,
      offset: [0, standing ? height / 2 : 0, 0],
      half: [radius, height / 2, radius],
    };
    play.solids.addFound(thing, outline);
    const walker: Walker = {
      controller: makeController(play, thing, height, radius),
      wish: { x: 0, z: 0, jump: false },
      heading: headingFrom(thing.node.rotation),
      airJumps: 0,
      jumpHeld: false,
      speed: 0,
      grounded: false,
      stepped: false,
      feet: standing ? 0 : height / 2,
      made: recipe(thing, Number(play.world['gravity'])),
    };
    walker.controller.teleport(thing.x, thing.y - walker.feet + height / 2, thing.z);
    thing.memory.set('moveTo', (x: number, y: number, z: number) => {
      walker.controller.teleport(x, y - walker.feet + height / 2, z);
      walker.controller.velX = 0;
      walker.controller.velY = 0;
      walker.controller.velZ = 0;
      walker.heading = headingFrom(thing.node.rotation);
    });
    return walker;
  });
}

const walks = (thing: Thing): boolean => thing.components.has('character');

/** Whether somebody faces where their player looks, whichever way they walk. */
export const facesLook = (thing: Thing): boolean =>
  thing.components.has('character') &&
  thing.text('character', 'control') === 'player' &&
  thing.text('character', 'faces') === 'look';

/** What the player asks of a character that is theirs. */
function readPlayer(play: Play, thing: Thing, walker: Walker, dt: number): void {
  const input = play.inputOf(thing);
  const [right, up] = input.sticks[thing.text('character', 'stick')] ?? [0, 0];
  const { wish } = walker;
  switch (thing.text('character', 'moves')) {
    case 'world':
      wish.x = right;
      wish.z = -up;
      break;
    case 'side':
      wish.x = right;
      wish.z = 0;
      break;
    case 'turn':
      walker.heading -= right * 2.8 * dt;
      wish.x = exactSin(walker.heading) * up;
      wish.z = exactCos(walker.heading) * up;
      break;
    default: {
      const yaw = viewYaw(play, thing);
      const s = exactSin(yaw);
      const c = exactCos(yaw);
      wish.x = right * c - up * s;
      wish.z = -right * s - up * c;
    }
  }
  const length = Math.sqrt(wish.x * wish.x + wish.z * wish.z);
  if (length > 1) {
    wish.x /= length;
    wish.z /= length;
  }
  wish.jump =
    input.held.has(thing.text('character', 'jump')) ||
    input.pressed.has(thing.text('character', 'jump'));
}

function walk(play: Play, thing: Thing, walker: Walker, dt: number): void {
  const now = recipe(thing, Number(play.world['gravity']));
  const { controller: old } = walker;
  if (now !== walker.made) {
    walker.made = now;
    const { height, radius } = sizeOf(play, thing);
    walker.controller = makeController(play, thing, height, radius);
    walker.controller.teleport(old.x, old.y, old.z);
    walker.controller.velX = old.velX;
    walker.controller.velY = old.velY;
    walker.controller.velZ = old.velZ;
  }
  const { controller, wish } = walker;
  /* Its own body has a new number whenever another body leaves the world. */
  if (controller.filter !== undefined)
    controller.filter.ignore = thing.body >= 0 ? thing.body : undefined;

  const fresh = wish.jump && !walker.jumpHeld;
  walker.jumpHeld = wish.jump;
  if (controller.state === GROUNDED)
    walker.airJumps = thing.components.has('character') ? thing.number('character', 'airJumps') : 0;
  else if (fresh && walker.airJumps > 0 && controller.jumpSpeed > 0) {
    walker.airJumps -= 1;
    controller.velY = controller.jumpSpeed;
    if (walks(thing)) noise(play, thing, 'character', 'jumpSound', 0.35);
  }

  const rising = controller.velY > 1;
  const [fromX, fromZ] = [controller.x, controller.z];
  controller.move(play.solids.world, dt, {
    moveX: wish.x * controller.maxSpeed,
    moveZ: wish.z * controller.maxSpeed,
    jump: wish.jump,
  });
  if (thing.components.has('boat')) keepHullClear(play, thing, walker, fromX, fromZ);
  walker.grounded = controller.state === GROUNDED;
  walker.stepped = true;
  walker.speed = Math.sqrt(controller.velX * controller.velX + controller.velZ * controller.velZ);
  /* Pressed a moment before the ground was there it is still a jump, and that one lands and leaves in one step. */
  if (!rising && controller.velY > 1 && !walker.grounded && wish.jump)
    if (walks(thing)) noise(play, thing, 'character', 'jumpSound', 0.35);

  const turns = walks(thing) ? thing.on('character', 'turns') : true;
  const looks = turns && facesLook(thing);
  const tank =
    thing.components.has('character') &&
    thing.text('character', 'moves') === 'turn' &&
    thing.text('character', 'control') === 'player';
  /* A view looks along -z and a thing faces +z: half a turn apart. */
  if (looks) walker.heading = viewYaw(play, thing) + Math.PI;
  else if (turns && !tank && wish.x * wish.x + wish.z * wish.z > 0.01) {
    walker.heading += angleTo(walker.heading, headingOf(wish.x, wish.z)) * Math.min(1, dt * 14);
  }
  const y = controller.y - controller.halfHeight - controller.radius + walker.feet;
  thing.node.setPosition(controller.x, y, controller.z);
  if (turns) {
    quaternionFrom([0, (walker.heading * 180) / Math.PI, 0], turn);
    thing.node.rotation.set(turn);
    thing.node.markMoved();
  }
}

/**
 * A boat that is rowed goes nowhere its hull would meet something solid. Of the move and the turn it was asked for, it keeps
 * both if it can, else the turn alone, else the move alone, so that one lying against something can always turn away from
 * it; else neither. One that starts in something is let out of it. See `boats.ts`.
 */
function keepHullClear(
  play: Play,
  thing: Thing,
  walker: Walker,
  fromX: number,
  fromZ: number,
): void {
  const { controller } = walker;
  const feet = controller.y - controller.halfHeight - controller.radius + walker.feet;
  const before = (thing.memory.get('heading') as number | undefined) ?? walker.heading;
  /*
   * Over water its keel is no higher than the water: whoever rows it could walk up a gentle shore, and the hull, tested
   * where their feet are, would rise with it and never meet the land it was being rowed onto. And it is tested where the
   * swell has it, a third at a time, as everything afloat it might meet is: on level water a trough carried what it met
   * under it.
   */
  /*
   * And it goes nowhere further aground than it is: where the water under its keel, as the waves have it, is shallower than
   * it sits in. Aground under its middle it goes nowhere at all, until the water comes back under it.
   */
  const grounded = aground(play, thing, fromX, fromZ, before);
  if (aground(play, thing, fromX, fromZ, before, true) > 0) {
    controller.x = fromX;
    controller.z = fromZ;
    controller.velX = 0;
    controller.velZ = 0;
    walker.speed = 0;
    walker.heading = before;
    thing.memory.set('heading', before);
    return;
  }
  const clear = (x: number, z: number, heading: number): boolean => {
    const sea = surfaceAt(play, x, z);
    return (
      hullClear(play, thing, x, sea === null ? feet : Math.min(feet, sea.y), z, heading, true) &&
      aground(play, thing, x, z, heading) <= Math.max(0, grounded) + 1e-4
    );
  };
  if (clear(controller.x, controller.z, walker.heading)) {
    thing.memory.set('heading', walker.heading);
    return;
  }
  /*
   * Already against something, as a swell can put it: it may go away from what it is against, and turn where it is, and not
   * go further into it. Letting a hull that starts in something go anywhere let it row straight through a swimmer the swell
   * had lifted against its bow.
   */
  if (!clear(fromX, fromZ, before)) {
    blockedBy(play, against);
    const away =
      (controller.x - fromX) * (fromX - (against[0] as number)) +
        (controller.z - fromZ) * (fromZ - (against[1] as number)) >
      0;
    if (!away) {
      /* And bumped off it, as two things afloat that the water has put together are: back the way it came, slowly. */
      const ox = fromX - (against[0] as number);
      const oz = fromZ - (against[1] as number);
      const far = Math.sqrt(ox * ox + oz * oz) || 1;
      controller.x = fromX + (ox / far) * FENDED * STEP;
      controller.z = fromZ + (oz / far) * FENDED * STEP;
      controller.velX = 0;
      controller.velZ = 0;
      walker.speed = 0;
    }
    thing.memory.set('heading', walker.heading);
    return;
  }
  const turns = clear(fromX, fromZ, walker.heading);
  if (turns || !clear(controller.x, controller.z, before)) {
    controller.x = fromX;
    controller.z = fromZ;
    controller.velX = 0;
    controller.velZ = 0;
    walker.speed = 0;
  }
  if (!turns) walker.heading = before;
  thing.memory.set('heading', walker.heading);
}

/** Where what a rowed hull is already against is. */
const against = new Float64Array(2);
/** How fast a rowed hull is bumped off what it is against, metres a second. */
const FENDED = 0.8;

export function stepCharacters(play: Play, dt: number): void {
  for (const thing of play.having('character')) {
    if (!thing.shown) continue;
    const walker = walkerOf(play, thing);
    if (!play.moves(thing)) continue;
    if (thing.text('character', 'control') === 'player') readPlayer(play, thing, walker, dt);
    walk(play, thing, walker, dt);
  }
  for (const thing of play.having('mind')) {
    if (!thing.shown || thing.components.has('character')) continue;
    const walker = walkerOf(play, thing);
    if (play.moves(thing)) walk(play, thing, walker, dt);
  }
}

/**
 * Whoever stands on something that moved goes with it: a lift, a ferry, a turntable. Called after the bodies were
 * sent on their way and before the physics steps.
 */
export function carryWalkers(play: Play, dt: number): void {
  const b = play.solids.world.bodies;
  const carry = (thing: Thing): void => {
    const walker = thing.memory.get('walker') as Walker | undefined;
    const ground = walker?.controller.groundBody ?? -1;
    if (
      walker === undefined ||
      !play.moves(thing) ||
      ground < 0 ||
      walker.controller.state !== GROUNDED ||
      b.type[ground] !== BODY_KINEMATIC
    )
      return;
    const { controller } = walker;
    const yaw = (b.angY[ground] as number) * dt;
    const rx = controller.x - (b.posX[ground] as number);
    const rz = controller.z - (b.posZ[ground] as number);
    const [s, c] = [exactSin(yaw), exactCos(yaw)];
    controller.x += (b.velX[ground] as number) * dt + (rx * c + rz * s - rx);
    controller.y += (b.velY[ground] as number) * dt;
    controller.z += (b.velZ[ground] as number) * dt + (rz * c - rx * s - rz);
    walker.heading += yaw;
    thing.node.setPosition(
      controller.x,
      controller.y - controller.halfHeight - controller.radius + walker.feet,
      controller.z,
    );
  };
  for (const thing of play.having('character')) if (thing.shown) carry(thing);
  for (const thing of play.having('mind'))
    if (thing.shown && !thing.components.has('character')) carry(thing);
}

/** Push a character or a loose thing: added to the way it goes. */
export function shove(play: Play, thing: Thing, x: number, y: number, z: number): void {
  if (play.role === 'host' && !play.moves(thing) && !thing.memory.has('thrower')) {
    play.order?.(thing, 'shove', x, y, z);
    return;
  }
  const walker = thing.memory.get('walker') as Walker | undefined;
  if (walker !== undefined) {
    walker.controller.velX += x;
    walker.controller.velY =
      y === 0 ? walker.controller.velY : Math.max(0, walker.controller.velY) + y;
    walker.controller.velZ += z;
    return;
  }
  if (!play.solids.isLoose(thing)) return;
  const b = play.solids.world.bodies;
  const i = thing.body;
  play.solids.world.setVelocity(
    i,
    (b.velX[i] as number) + x,
    (b.velY[i] as number) + y,
    (b.velZ[i] as number) + z,
  );
}
