/** What the Add menu offers: whole things that work when they are put down, and not components to be assembled. */
import type { EntityData, ProjectData, Triple } from '@driftengine/game';
import type { IconName } from '../ui/icons.ts';

export interface Maker {
  readonly label: string;
  readonly icon: IconName;
  readonly hint?: string;
  readonly entity: () => EntityData;
  /** What hangs from it, put down with it in one step. */
  readonly parts?: () => readonly EntityData[];
  /** It goes to whoever is picked, or to the player, and not on the ground. */
  readonly worn?: true;
}

const shape = (
  kind: string,
  label: string,
  size: [number, number, number],
  color = '#b8bcc4',
  body = true,
): Maker => ({
  label,
  icon: 'shape',
  entity: () => ({
    name: label,
    components: { shape: { kind, size, color }, ...(body ? { body: {} } : {}) },
  }),
});

export const MAKERS: readonly { readonly group: string; readonly items: readonly Maker[] }[] = [
  {
    group: 'Shapes',
    items: [
      shape('box', 'Box', [1, 1, 1]),
      shape('sphere', 'Ball', [1, 1, 1]),
      shape('cylinder', 'Cylinder', [1, 1.5, 1]),
      shape('cone', 'Cone', [1, 1.5, 1]),
      shape('ramp', 'Ramp', [2, 1, 3]),
      shape('stairs', 'Stairs', [2, 1.6, 3]),
      shape('ring', 'Ring', [2, 0.4, 2]),
      {
        label: 'Floor',
        icon: 'grid',
        entity: () => ({
          name: 'Floor',
          components: { shape: { size: [20, 1, 20], color: '#7c9a63' }, body: {} },
        }),
      },
      {
        label: 'Wall',
        icon: 'shape',
        entity: () => ({
          name: 'Wall',
          components: { shape: { size: [6, 3, 0.4], color: '#c9b28f' }, body: {} },
        }),
      },
    ],
  },
  {
    group: 'Who',
    items: [
      {
        label: 'Player',
        icon: 'person',
        hint: 'Walks and jumps with the keys',
        entity: () => ({
          name: 'Player',
          tags: ['player'],
          components: {
            person: {},
            character: {},
          },
        }),
      },
      {
        label: 'Enemy',
        icon: 'brain',
        hint: 'Follows the player, and hurts',
        entity: () => ({
          name: 'Enemy',
          tags: ['enemy', 'danger'],
          components: {
            person: {
              skin: '#8fae7c',
              top: 'shirt',
              topColor: '#5a3a3a',
              bottomsColor: '#2c2a2a',
              hair: 'none',
              build: 0.6,
            },
            mind: {},
            health: { hurtBy: 'shot', amount: 2 },
          },
        }),
      },
      {
        label: 'Wanderer',
        icon: 'brain',
        hint: 'Walks about and minds its own business',
        entity: () => ({
          name: 'Wanderer',
          components: {
            person: { top: 'jacket', topColor: '#56708f', hair: 'swept' },
            mind: { kind: 'wander', speed: 1.4 },
          },
        }),
      },
      {
        label: 'Somebody',
        icon: 'person',
        hint: 'Stands there: looks, clothes and a motion',
        entity: () => ({ name: 'Somebody', components: { person: {} } }),
      },
      {
        label: 'Fighter',
        icon: 'zap',
        hint: 'Faces another one. Two of them and a match are a fight',
        entity: () => ({
          name: 'Fighter',
          components: {
            person: { top: 'vest', bottoms: 'loose', hands: 'gloves', shoes: 'none', muscle: 0.6 },
            fighter: { control: 'computer' },
          },
        }),
      },
      {
        label: 'Car',
        icon: 'car',
        hint: 'Driven with the keys',
        entity: () => ({ name: 'Car', tags: ['player'], components: { car: {}, vehicle: {} } }),
      },
      {
        label: 'Boat',
        icon: 'boat',
        hint: 'Rides the waves; give it a character to row it',
        entity: () => ({ name: 'Boat', components: { boat: { seats: 2, rowlocks: true } } }),
      },
      {
        label: 'Rival car',
        icon: 'car',
        hint: 'Drives the nearest road by itself',
        entity: () => ({
          name: 'Rival',
          components: { car: { kind: 'muscle', color: '#2f6fd0' }, vehicle: { control: 'rival' } },
        }),
      },
    ],
  },
  {
    group: 'For somebody to hold or wear',
    items: [
      {
        label: 'Torch',
        icon: 'light',
        hint: 'Held up in front, and lights the way',
        worn: true,
        entity: () => ({
          name: 'Torch',
          position: [0, 0.1, 0],
          components: {
            held: { arm: 'ready' },
            shape: {
              kind: 'cylinder',
              size: [0.045, 0.5, 0.045],
              color: '#5a3c26',
              roughness: 0.9,
            },
          },
        }),
        parts: () => [
          {
            name: 'Flame',
            position: [0, 0.3, 0],
            components: {
              light: { color: '#ffb066', strength: 6, range: 12, flicker: 0.4 },
              particles: { kind: 'fire', amount: 0.5, size: 0.35, spread: 0.03 },
            },
          },
        ],
      },
      {
        label: 'Blade',
        icon: 'zap',
        hint: 'Up from the thumb, as one is held',
        worn: true,
        entity: () => ({
          name: 'Blade',
          position: [0, 0.5, 0],
          components: {
            held: {},
            shape: { size: [0.012, 0.84, 0.05], color: '#d5dbe2', roughness: 0.25, metalness: 0.9 },
          },
        }),
        parts: (): readonly EntityData[] => [
          {
            name: 'Guard',
            position: [0, -0.43, 0],
            components: {
              shape: {
                size: [0.03, 0.025, 0.16],
                color: '#b08a3c',
                roughness: 0.4,
                metalness: 0.8,
              },
            },
          },
          {
            name: 'Grip',
            position: [0, -0.52, 0],
            components: {
              shape: {
                kind: 'cylinder',
                size: [0.032, 0.16, 0.032],
                color: '#3a2a20',
                roughness: 0.9,
              },
            },
          },
        ],
      },
      {
        label: 'Blaster',
        icon: 'zap',
        hint: 'Pointed straight ahead',
        worn: true,
        entity: () => ({
          name: 'Blaster',
          position: [0, 0.055, 0.1],
          components: {
            held: { arm: 'aim' },
            shape: { size: [0.045, 0.07, 0.3], color: '#2a2f3b', roughness: 0.4, metalness: 0.6 },
          },
        }),
        parts: () => [
          {
            name: 'Grip',
            position: [0, -0.08, -0.1],
            rotation: [-12, 0, 0],
            components: { shape: { size: [0.034, 0.11, 0.05], color: '#1b1e26', roughness: 0.8 } },
          },
        ],
      },
      {
        label: 'Pack',
        icon: 'boxes',
        hint: 'On their back',
        worn: true,
        entity: () => ({
          name: 'Pack',
          position: [0, 0, -0.09],
          components: {
            held: { at: 'back' },
            shape: { size: [0.3, 0.4, 0.16], color: '#8a5a34', roughness: 0.9 },
          },
        }),
      },
    ],
  },
  {
    group: 'Play',
    items: [
      {
        label: 'Coin',
        icon: 'coins',
        hint: 'Adds one to the score',
        entity: () => ({
          name: 'Coin',
          tags: ['coin'],
          components: {
            shape: {
              kind: 'cylinder',
              size: [0.6, 0.12, 0.6],
              color: '#ffd24a',
              metalness: 1,
              roughness: 0.3,
              glow: 0.4,
            },
            pickup: {},
            motion: { speed: 120 },
          },
          rotation: [90, 0, 0],
        }),
      },
      {
        label: 'Loose box',
        icon: 'body',
        hint: 'Falls, rolls and can be pushed',
        entity: () => ({
          name: 'Loose box',
          components: { shape: { color: '#b78a5a' }, body: { kind: 'loose' } },
        }),
      },
      {
        label: 'Zone',
        icon: 'flag',
        hint: 'Knows who is inside',
        entity: () => ({
          name: 'Zone',
          components: {
            shape: { size: [3, 2, 3], color: '#35e0b0', opacity: 0.18, shadow: false },
            body: { kind: 'zone' },
          },
        }),
      },
      {
        label: 'Moving platform',
        icon: 'motion',
        hint: 'Goes between two points and carries people',
        entity: () => ({
          name: 'Platform',
          components: {
            shape: { size: [3, 0.4, 3], color: '#7d8bb0' },
            body: { kind: 'moved' },
            motion: {
              kind: 'path',
              speed: 2,
              wait: 0.5,
              points: [
                [0, 0, 0],
                [6, 0, 0],
              ],
            },
          },
        }),
      },
      {
        label: 'Match',
        icon: 'flag',
        hint: 'Rounds between two fighters',
        entity: () => ({ name: 'Match', components: { match: {} } }),
      },
      {
        label: 'Race',
        icon: 'flag',
        hint: 'Laps along a road for every car',
        entity: () => ({ name: 'Race', components: { race: {} } }),
      },
      {
        label: 'Spikes',
        icon: 'warning',
        hint: 'Hurts whoever touches it',
        entity: () => ({
          name: 'Spikes',
          tags: ['danger'],
          components: {
            shape: {
              kind: 'cone',
              size: [1, 0.8, 1],
              color: '#9aa1ad',
              metalness: 0.8,
              roughness: 0.35,
            },
            body: {},
          },
        }),
      },
      {
        label: 'Spawner',
        icon: 'boxes',
        hint: 'Makes copies of a prefab',
        entity: () => ({ name: 'Spawner', components: { spawner: {} } }),
      },
      {
        label: 'Door on a hinge',
        icon: 'link',
        hint: 'Swings when pushed, between shut and open',
        entity: () => ({
          name: 'Door',
          position: [0, 1.05, 0],
          components: {
            shape: { size: [1, 2.1, 0.08], color: '#8a6a4a', pattern: 'planks' },
            body: { kind: 'loose', mass: 25 },
            joint: { kind: 'hinge', at: [-0.5, 0, 0], lowest: 0, highest: 110 },
          },
        }),
      },
      {
        label: 'Crate on a rope',
        icon: 'link',
        hint: 'Hangs and swings, and falls if the rope breaks',
        entity: () => ({
          name: 'Hanging crate',
          position: [0, 2.5, 0],
          components: {
            shape: { size: [0.6, 0.6, 0.6], color: '#a07a4c', pattern: 'planks' },
            body: { kind: 'loose', mass: 8 },
            joint: { kind: 'rope', at: [0, 0.3, 0], length: 1.5 },
          },
        }),
      },
    ],
  },
  {
    group: 'Light and sound',
    items: [
      { label: 'Lamp', icon: 'light', entity: () => ({ name: 'Lamp', components: { light: {} } }) },
      {
        label: 'Spotlight',
        icon: 'light',
        hint: 'Point it with the turn handles',
        entity: () => ({
          name: 'Spotlight',
          rotation: [-90, 0, 0],
          components: { light: { kind: 'spot', strength: 18, range: 14 } },
        }),
      },
      {
        label: 'Fire',
        icon: 'zap',
        entity: () => ({
          name: 'Fire',
          components: {
            particles: { kind: 'fire' },
            light: { color: '#ff9a45', strength: 6, range: 9, flicker: 0.3 },
            sound: { built: 'fire', range: 12 },
          },
        }),
      },
      {
        label: 'Firewood',
        icon: 'zap',
        hint: 'Logs that burn when they are laid in a fire',
        entity: () => ({
          name: 'Firewood',
          position: [0, 0.15, 0],
          components: {
            shape: { size: [0.6, 0.3, 0.3], color: '#6b4a2e', pattern: 'wood' },
            matter: { substance: 'oak', mass: 4, size: 0.4 },
          },
        }),
      },
      {
        label: 'Sound',
        icon: 'sound',
        entity: () => ({ name: 'Sound', components: { sound: {} } }),
      },
      {
        label: 'Room that echoes',
        icon: 'sound',
        hint: 'Sounds heard inside it echo, as in a cave or a hall',
        entity: () => ({ name: 'Echoing room', position: [0, 2, 0], components: { room: {} } }),
      },
      {
        label: 'Particles',
        icon: 'sparkles',
        entity: () => ({ name: 'Particles', components: { particles: { kind: 'magic' } } }),
      },
      {
        label: 'Mark',
        icon: 'image',
        hint: 'A stain, a scorch or a picture laid on what is under it',
        entity: () => ({ name: 'Mark', position: [0, 0.2, 0], components: { decal: {} } }),
      },
      {
        label: 'Flag',
        icon: 'flag',
        hint: 'Cloth held by its side, blown by the wind',
        entity: () => ({ name: 'Flag', position: [0, 3, 0], components: { cloth: {} } }),
      },
      {
        label: 'Curtain',
        icon: 'flag',
        hint: 'Heavy cloth held by its top',
        entity: () => ({
          name: 'Curtain',
          position: [-1, 2.4, 0],
          components: {
            cloth: { kind: 'curtain', width: 2, height: 2.3, color: '#6b2737', catches: 0.3 },
          },
        }),
      },
      {
        label: 'Birds',
        icon: 'bird',
        hint: 'A flock circling over where it stands',
        entity: () => ({ name: 'Birds', components: { birds: {} } }),
      },
    ],
  },
  {
    group: 'World',
    items: [
      {
        label: 'Camera',
        icon: 'camera',
        entity: () => ({ name: 'Camera', components: { camera: {} } }),
      },
      {
        label: 'Hills',
        icon: 'mountain',
        hint: 'Ground to walk on, made from a number',
        entity: () => ({ name: 'Hills', components: { terrain: {}, body: { friction: 0.9 } } }),
      },
      {
        label: 'Road',
        icon: 'motion',
        hint: 'Pull its points into shape. The ground is levelled under it',
        entity: () => ({ name: 'Road', components: { road: { loop: true } } }),
      },
      {
        label: 'Street',
        icon: 'boxes',
        hint: 'Buildings along the nearest road',
        entity: () => ({ name: 'Street', components: { buildings: {} } }),
      },
      {
        label: 'Water',
        icon: 'water',
        entity: () => ({ name: 'Water', components: { water: {} } }),
      },
      {
        label: 'Trees',
        icon: 'trees',
        entity: () => ({
          name: 'Trees',
          components: { scatter: { kind: 'trees', count: 40, area: 60, clear: 10 } },
        }),
      },
      {
        label: 'Grass',
        icon: 'trees',
        entity: () => ({
          name: 'Grass',
          components: { scatter: { kind: 'grass', count: 4000, area: 40 } },
        }),
      },
      {
        label: 'Label',
        icon: 'text',
        hint: 'Words that hang in the world',
        entity: () => ({ name: 'Label', components: { label: {} } }),
      },
      {
        label: 'Group',
        icon: 'layers',
        hint: 'Holds other things',
        entity: () => ({ name: 'Group' }),
      },
    ],
  },
];

/** How high over the ground under it a new thing is put, so that it stands there and is not half in it. */
export function liftOf(project: ProjectData, entity: EntityData): number {
  const has = (type: string): boolean => entity.components?.[type] !== undefined;
  const prefab = entity.components?.['prefab']?.['prefab'];
  if (typeof prefab === 'string') {
    const one = project.prefabs[prefab];
    return one?.entities[one.root]?.position?.[1] ?? 0;
  }
  const size = entity.components?.['shape']?.['size'] as Triple | undefined;
  if (size !== undefined) {
    const lying = Math.abs(entity.rotation?.[0] ?? 0) === 90;
    return (lying ? size[2] : size[1]) / 2 + (has('pickup') ? 0.4 : 0);
  }
  if (has('road')) return 0.3;
  if (
    [
      'particles',
      'birds',
      'scatter',
      'terrain',
      'model',
      'water',
      'person',
      'car',
      'buildings',
      'match',
      'race',
    ].some(has)
  )
    return 0;
  return has('light') ? 2.5 : has('camera') || has('label') ? 1.6 : has('picture') ? 0 : 0.5;
}

/** The icon a thing has in the tree, by the first of its components that says what it is. */
const FACES: readonly (readonly [string, IconName])[] = [
  ['display', 'monitor'],
  ['camera', 'camera'],
  ['fighter', 'zap'],
  ['character', 'person'],
  ['mind', 'brain'],
  ['vehicle', 'car'],
  ['car', 'car'],
  ['person', 'person'],
  ['road', 'motion'],
  ['buildings', 'boxes'],
  ['match', 'flag'],
  ['race', 'flag'],
  ['light', 'light'],
  ['pickup', 'coins'],
  ['spawner', 'boxes'],
  ['prefab', 'boxes'],
  ['particles', 'sparkles'],
  ['birds', 'bird'],
  ['cloth', 'flag'],
  ['decal', 'image'],
  ['capture', 'mountain'],
  ['room', 'sound'],
  ['terrain', 'mountain'],
  ['water', 'water'],
  ['scatter', 'trees'],
  ['sound', 'sound'],
  ['model', 'model'],
  ['picture', 'image'],
  ['label', 'text'],
  ['timeline', 'animation'],
  ['shape', 'shape'],
];

export function faceOf(entity: EntityData): IconName {
  for (const [type, face] of FACES) if (entity.components?.[type] !== undefined) return face;
  return 'layers';
}

export const COMPONENT_ICONS: Readonly<Record<string, IconName>> = {
  shape: 'shape',
  model: 'model',
  picture: 'image',
  label: 'text',
  display: 'monitor',
  particles: 'sparkles',
  birds: 'bird',
  light: 'light',
  sound: 'sound',
  body: 'body',
  matter: 'zap',
  capture: 'mountain',
  room: 'sound',
  decal: 'image',
  cloth: 'flag',
  joint: 'link',
  character: 'person',
  person: 'person',
  fighter: 'zap',
  match: 'flag',
  vehicle: 'car',
  boat: 'boat',
  float: 'water',
  car: 'car',
  race: 'flag',
  road: 'motion',
  buildings: 'boxes',
  motion: 'motion',
  mind: 'brain',
  health: 'heart',
  pickup: 'coins',
  spawner: 'boxes',
  launcher: 'rocket',
  prefab: 'boxes',
  life: 'timer',
  camera: 'camera',
  water: 'water',
  terrain: 'mountain',
  scatter: 'trees',
  timeline: 'animation',
};
