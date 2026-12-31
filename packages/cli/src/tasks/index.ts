/**
 * Every task there is, by name. Each is loaded when it is asked for: the list prints without reading a baker, and a tool that
 * needs something heavy costs nothing to the others.
 */
import type { Task } from '../task.ts';

/** What a task is for, in the order the list has them. */
export type Group =
  | 'A running game'
  | 'Models'
  | 'Levels and their light'
  | 'People'
  | 'Pictures and effects'
  | 'Sound and talk'
  | 'To players'
  | 'Your own code';

/** A task as the list knows it, before it is loaded. */
export interface Listed {
  readonly name: string;
  /** Under which heading it stands: in `driftengine --help`, and in the manual, whose table is written from this. */
  readonly group?: Group;
  readonly about: string;
  load(): Promise<Task>;
}

/** Every task, the ones for one thing together. */
export const TASKS: readonly Listed[] = [
  {
    name: 'shoot',
    group: 'A running game',
    about: 'Pictures of the game: a place, something somebody does, a hand from near by',
    load: async () => (await import('./shoot.ts')).shoot,
  },
  {
    name: 'freeze',
    group: 'A running game',
    about: 'Pictures of the game as it is now, kept under a name to compare with later',
    load: async () => (await import('./freeze.ts')).freeze,
  },
  {
    name: 'compare',
    group: 'A running game',
    about: 'What changed in the pictures since they were frozen, side by side and marked',
    load: async () => (await import('./compare.ts')).compare,
  },
  {
    name: 'check',
    group: 'A running game',
    about: "All of a project's checks, until one finds something new",
    load: async () => (await import('./check.ts')).check,
  },
  {
    name: 'watch',
    group: 'A running game',
    about: 'What nobody does in how people move: feet that slide, hands that leap',
    load: async () => (await import('./watch.ts')).watch,
  },
  {
    name: 'measure',
    group: 'A running game',
    about: 'What a picture costs: processor, graphics card by pass, memory, late shaders',
    load: async () => (await import('./measure.ts')).measure,
  },
  {
    name: 'tryout',
    group: 'A running game',
    about: 'The game played to its end thousands of times with nobody watching',
    load: async () => (await import('./tryout.ts')).tryout,
  },
  {
    name: 'ui-check',
    group: 'A running game',
    about: 'Every screen of the interface at many sizes and in every language',
    load: async () => (await import('./uiCheck.ts')).uiCheck,
  },
  {
    name: 'saves',
    group: 'A running game',
    about: 'Every save of every older version gone on from, each in turn',
    load: async () => (await import('./saves.ts')).saves,
  },
  {
    name: 'phone',
    group: 'A running game',
    about: 'The game on a real phone at home, and what goes wrong there told here',
    load: async () => (await import('./phone.ts')).phone,
  },
  {
    name: 'lan',
    group: 'A running game',
    about: 'The last build that passed its checks, at an address for your home',
    load: async () => (await import('./lan.ts')).lan,
  },
  {
    name: 'bake',
    group: 'Models',
    about: 'A model file, or a folder with one in it, made into a .drft',
    load: async () => (await import('./bake.ts')).bake,
  },
  {
    name: 'model',
    group: 'Models',
    about: 'A model made or changed by steps: shapes, cuts, surfaces, collision, light',
    load: async () => (await import('./model.ts')).model,
  },
  {
    name: 'view',
    group: 'Models',
    about: 'A model, an effect or a sound alone: what is in it, what is wrong, a picture',
    load: async () => (await import('./view.ts')).view,
  },
  {
    name: 'export',
    group: 'Models',
    about: 'A .drft written as a .glb, to open it in a modelling tool',
    load: async () => (await import('./export.ts')).exportTask,
  },
  {
    name: 'diff',
    group: 'Models',
    about: 'What two models have, side by side: whether anything was lost',
    load: async () => (await import('./diff.ts')).diff,
  },
  {
    name: 'pack-model',
    group: 'Models',
    about: 'A .glb made small and left a .glb, for whoever has to have one',
    load: async () => (await import('./packModel.ts')).packModel,
  },
  {
    name: 'check-level',
    group: 'Levels and their light',
    about: 'Holes, faces from behind, ground that is not solid, things that float',
    load: async () => (await import('./checkLevel.ts')).checkLevelTask,
  },
  {
    name: 'light',
    group: 'Levels and their light',
    about: "A level's light baked into it, with no other program",
    load: async () => (await import('./light.ts')).light,
  },
  {
    name: 'person',
    group: 'People',
    about: 'Somebody out of a description: body, clothes, hair, bones, a face',
    load: async () => (await import('./person.ts')).person,
  },
  {
    name: 'worn',
    group: 'People',
    about: 'Clothes over every movement: skin through them, them in the body, stretched',
    load: async () => (await import('./worn.ts')).worn,
  },
  {
    name: 'motion',
    group: 'People',
    about: 'Recorded movement (BVH, FBX, GLB) as clips on your own characters',
    load: async () => (await import('./motion.ts')).motion,
  },
  {
    name: 'pictures',
    group: 'Pictures and effects',
    about: 'Pictures packed for desktop and phone cards, beside the ones they are of',
    load: async () => (await import('./pictures.ts')).pictures,
  },
  {
    name: 'texture',
    group: 'Pictures and effects',
    about: 'A surface as pictures, made from a name and a seed, or fetched with its licence',
    load: async () => (await import('./texture.ts')).texture,
  },
  {
    name: 'fx',
    group: 'Pictures and effects',
    about: 'Fire, dust, steam and a blast, baked as pictures that lamps can light',
    load: async () => (await import('./fx.ts')).fx,
  },
  {
    name: 'far',
    group: 'Pictures and effects',
    about: 'Pictures of a model from all round it, for one card where it is far away',
    load: async () => (await import('./far.ts')).far,
  },
  {
    name: 'font',
    group: 'Pictures and effects',
    about: "A font's letters as one picture that stays sharp at any size",
    load: async () => (await import('./font.ts')).font,
  },
  {
    name: 'sound',
    group: 'Sound and talk',
    about: 'A folder of recordings made into a bank of sounds, evened, cut and encoded',
    load: async () => (await import('./sound.ts')).sound,
  },
  {
    name: 'listen',
    group: 'Sound and talk',
    about: 'The game’s own mix measured: how loud, what clips, what nobody hears',
    load: async () => (await import('./listen.ts')).listen,
  },
  {
    name: 'dialogue',
    group: 'Sound and talk',
    about: 'A dialogue file and its recordings: missing, clipped, too fast, other words',
    load: async () => (await import('./dialogue.ts')).dialogue,
  },
  {
    name: 'lips',
    group: 'Sound and talk',
    about: 'What a mouth does beside a recording, for a face that speaks',
    load: async () => (await import('./lips.ts')).lips,
  },
  {
    name: 'pack',
    group: 'To players',
    about: 'A game with code of its own, made into the folder DriftEngine Studio takes',
    load: async () => (await import('./pack.ts')).pack,
  },
  {
    name: 'credits',
    group: 'To players',
    about: 'Who made what is in the game, and under what terms, in one file',
    load: async () => (await import('./credits.ts')).credits,
  },
  {
    name: 'release',
    group: 'To players',
    about: 'A version of the game: checked, numbered, built, marked and sent, or none of it',
    load: async () => (await import('./release.ts')).release,
  },
  {
    name: 'key',
    group: 'To players',
    about: 'A key to seal files with, kept where git leaves it out',
    load: async () => (await import('./key.ts')).key,
  },
  {
    name: 'seal',
    group: 'To players',
    about: 'Files that open only with a key: models, pictures, sounds, texts',
    load: async () => (await import('./seal.ts')).seal,
  },
  {
    name: 'adopt',
    group: 'Your own code',
    about: 'What of your own code the engine does by now, and what is new for this game',
    load: async () => (await import('./adopt.ts')).adopt,
  },
];
