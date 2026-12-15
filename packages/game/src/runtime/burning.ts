/**
 * Things that burn: oak, pine, straw, paper, cotton, leather, petrol or spirit, heated by what burns beside them, catching
 * when their own substance says they do, and burning until there is nothing left of them, by the engine's chemistry.
 *
 * The chemistry is fetched only by a game that has something to burn, before it starts: about thirty kilobytes that every
 * other game would carry for nothing. Until it is there, or in a run nobody prepared, what would burn does not, rather
 * than waiting. It steps with the run, a sixtieth at a time, so a fire spreads the same way on every computer.
 */
import type { InstalledChemistry } from '@driftengine/chemistry/present';
import type { ProjectData } from '../project/types.ts';
import { noise } from './noises.ts';
import type { Play } from './play.ts';
import type { Thing } from './thing.ts';

type Chemistry = {
  readonly install: typeof import('@driftengine/chemistry/present').installChemistry;
  readonly libraries: Parameters<
    typeof import('@driftengine/chemistry/present').installChemistry
  >[0]['libraries'];
  readonly events: {
    readonly ignited: number;
    readonly extinguished: number;
    readonly consumed: number;
    readonly smoulders: number;
    readonly stopsSmouldering: number;
  };
};

let fetched: Chemistry | null = null;

/** How many seconds of fire pass for each second of the game. */
const PACE = 4;

/** Whether a project has anything that burns, in any scene or prefab. */
function burns(project: ProjectData): boolean {
  for (const one of [...Object.values(project.scenes), ...Object.values(project.prefabs)])
    for (const entity of Object.values(one.entities))
      if (entity.components?.['matter'] !== undefined) return true;
  return false;
}

/** Fetch the chemistry where a project has something to burn. Before a run starts; nothing where it has not. */
export async function prepareBurning(project: ProjectData): Promise<void> {
  if (fetched !== null || !burns(project)) return;
  const [present, organic, fuel, core] = await Promise.all([
    import('@driftengine/chemistry/present'),
    import('@driftengine/chemistry/library/organic'),
    import('@driftengine/chemistry/library/fuel'),
    import('@driftengine/chemistry'),
  ]);
  fetched = {
    install: present.installChemistry,
    libraries: [organic.ORGANIC, fuel.FUEL],
    events: {
      ignited: core.EVENT_IGNITED,
      extinguished: core.EVENT_EXTINGUISHED,
      consumed: core.EVENT_CONSUMED,
      smoulders: core.EVENT_SMOULDER_START,
      stopsSmouldering: core.EVENT_SMOULDER_END,
    },
  };
}

/** A run's chemistry, made the first time it has something to burn, and whose each of its parcels is. */
const worlds = new WeakMap<Play, InstalledChemistry>();
const ownersOf = new WeakMap<Play, Map<number, Thing>>();

/** What a burning thing is to its chemistry: whether it is in flames, and whether it glows without them. */
export interface Burning {
  readonly parcel: number;
  alight: boolean;
  smouldering: boolean;
}

export const burningOf = (thing: Thing): Burning | undefined =>
  thing.memory.get('matter') as Burning | undefined;

/** A step of every fire: new matter put in, the chemistry stepped, and what caught, went out or burnt away said. */
export function stepBurning(play: Play, dt: number, windX = 0, windZ = 0): void {
  if (fetched === null) return;
  const things = play.having('matter');
  if (things.length === 0) return;
  let chem = worlds.get(play);
  if (chem === undefined) {
    chem = fetched.install({ libraries: fetched.libraries, maxChunks: 8 });
    worlds.set(play, chem);
  }
  const { parcels, substances, world } = chem;
  let owners = ownersOf.get(play);
  if (owners === undefined) ownersOf.set(play, (owners = new Map()));
  /* What was taken out of the world takes its fire with it. */
  for (const [parcel, thing] of owners)
    if (thing.gone) {
      if (parcels.alive(parcel)) parcels.destroy(parcel);
      owners.delete(parcel);
    }
  for (const thing of things) {
    if (burningOf(thing) !== undefined || !thing.shown) continue;
    const substance = substances.indexOf(thing.text('matter', 'substance'));
    if (substance < 0) continue;
    const size = Math.max(0.05, thing.number('matter', 'size'));
    const parcel = parcels.spawn({
      substance,
      mass: Math.max(0.01, thing.number('matter', 'mass')),
      temperature: 293.15,
      area: size * size * 6,
      x: thing.x,
      y: thing.y,
      z: thing.z,
    });
    thing.memory.set('matter', { parcel, alight: false, smouldering: false });
    owners.set(parcel, thing);
  }
  /* Where each one is now: a crate that is carried carries its fire. */
  for (const thing of things) {
    const known = burningOf(thing);
    if (known !== undefined && parcels.alive(known.parcel))
      parcels.move(known.parcel, thing.x, thing.y, thing.z);
  }
  /*
   * What keeps a fire going is a fire, as embers keep a log burning: the chemistry is honest that a log on its own flares
   * and goes out. So every fire of the scene, particles of fire that are running, is a bed of embers to what is beside it;
   * what is alight at the start sits on embers of its own until it has burnt; and what burns heats what is next to it, a
   * little. A flame is offered to everything every step, which is what fire beside it is; whether that is enough is the
   * chemistry's answer, which is why wet straw by a fire does not catch.
   */
  world.sources.clear();
  world.contacts.clear();
  for (const fire of play.having('particles'))
    if (fire.shown && fire.on('particles', 'running') && fire.text('particles', 'kind') === 'fire')
      world.sources.add(fire.x, fire.y, fire.z, 1150, 0.2, 90000);
  for (const [parcel, thing] of owners) {
    if (!parcels.alive(parcel)) continue;
    const size = Math.max(0.05, thing.number('matter', 'size'));
    if (thing.on('matter', 'lit'))
      world.sources.add(thing.x, thing.y - size * 0.4, thing.z, 1150, 0.2, 90000);
    if (burningOf(thing)?.alight === true)
      world.sources.add(thing.x, thing.y + size * 0.4, thing.z, 1100, size * size, 20000 * size);
    parcels.ignite(parcel);
  }
  /* Four times faster than the clock, as the engine's campfire runs: a real log takes minutes to catch, which a game
     would wait through. More than four is more air than a frame can afford, the campfire measured. */
  world.simulate(dt * PACE, windX, windZ);
  const { events } = world;
  for (let i = 0; i < events.count; i += 1) {
    const thing = owners.get(events.parcelOf(i));
    const known = thing === undefined ? undefined : burningOf(thing);
    if (thing === undefined || known === undefined) continue;
    const kind = events.kindOf(i);
    if (kind === fetched.events.ignited) {
      known.alight = true;
      play.rules.emit({ type: 'message', message: 'caught fire', who: thing });
      noise(play, thing, 'matter', 'catchSound', 0.6);
    } else if (kind === fetched.events.extinguished) {
      known.alight = false;
      play.rules.emit({ type: 'message', message: 'went out', who: thing });
    } else if (kind === fetched.events.smoulders) known.smouldering = true;
    else if (kind === fetched.events.stopsSmouldering) known.smouldering = false;
    else if (kind === fetched.events.consumed) {
      known.alight = false;
      known.smouldering = false;
      owners.delete(known.parcel);
      play.rules.emit({ type: 'message', message: 'burnt away', who: thing });
      if (thing.text('matter', 'burnt') === 'gone') play.destroy(thing);
    }
  }
}

/** How hot a thing that burns is at its surface, in kelvin: null where nothing burns in its run, or it is not of matter. */
export function temperatureOf(play: Play, thing: Thing): number | null {
  const chem = worlds.get(play);
  const known = burningOf(thing);
  if (chem === undefined || known === undefined || !chem.parcels.alive(known.parcel)) return null;
  return chem.parcels.surfaceTemperatureOf(known.parcel);
}
