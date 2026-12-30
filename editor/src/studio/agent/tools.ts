/**
 * What an agent can do to the open project, whoever it is and wherever it runs.
 *
 * One list for an agent in the tab, for one that reaches the tab by a link, and for a test. Each call answers in words
 * an agent can act on, and every change is one anybody could have made by hand: it has a name and can be taken back.
 */
import {
  codeGuide,
  shaderGuide,
  formatGuide,
  partGuide,
  fromFiles,
  hostFor,
  linkScripts,
  ownKinds,
  sayError,
  scriptGuide,
  shaped,
  toFiles,
  tryOut,
} from '@driftengine/game';
import type {
  Edit,
  EditPath,
  EntityData,
  ModelFacts,
  Problem,
  ProjectData,
  TryInput,
} from '@driftengine/game';
import type { Making, Wish } from '../making/services.ts';
import type { Session } from '../session.ts';
import { LIB, homeOf, librariesIn, withoutLibrary } from '../code/library.ts';
import { addLibrary } from '../panels/libraries.ts';
import { languageFacts } from '../panels/language.ts';
import { TEMPLATES } from '../templates/index.ts';
import type { SeenAt } from '../viewport/frames.ts';
import type { MotionAsked, MotionMade } from '../animating/animator.ts';
import { LIMBS_THAT_LAND } from '../animating/animator.ts';
import { motionGuide } from '../animating/motionGuide.ts';
import { PLACES } from '../animating/rests.ts';

export interface ToolSpec {
  readonly name: string;
  readonly description: string;
  readonly inputSchema: Readonly<Record<string, unknown>>;
}

export interface ToolResult {
  readonly text: string;
  /** Pictures, as JPEG in base64. */
  readonly images?: readonly string[];
  readonly failed?: boolean;
  /** What it did, in the few words the panel shows a person. */
  readonly said?: string;
}

export interface ToolHost {
  readonly session: Session;
  /** A picture of the scene: from the game's own camera after some seconds, or from a place. */
  readonly look: (view: LookAt) => Promise<Blob | null>;
  /** What is known of a model, for what stands on it. */
  readonly facts: (path: string) => ModelFacts | undefined;
  /** Changes made one after another under the same word are one step to take back. */
  turn: string;
  /** Ask an outside service for a file, once the person has said it may be paid for. Answers its path. */
  readonly make?: (wish: Wish) => Promise<string>;
  /** Work a movement out, off the page's thread where there is one to be off. */
  readonly animate?: (asked: MotionAsked) => Promise<MotionMade>;
  /** Make or change a model by steps, and take its picture. */
  readonly model?: (asked: ModelAsked) => Promise<ModelMade>;
  /** Bake the light of the scene that is open, quick or for good, and show it as asked while a picture is taken. */
  readonly light?: {
    readonly bake: (rays: number, isWhole: boolean) => Promise<string>;
    readonly age: () => string | null;
    readonly show: (as: 'all' | 'alone' | 'points') => void;
  };
}

/** A model asked for by steps, or only looked at. */
export interface ModelAsked {
  /** One that is in the project, or null to begin with nothing. */
  readonly file: string | null;
  readonly name: string;
  readonly steps: readonly ({ readonly do: string } & Readonly<Record<string, unknown>>)[];
  readonly as: string;
  readonly from?: readonly number[];
  readonly part?: string;
}
export interface ModelMade {
  /** Where it is kept, where anything was done to it. */
  readonly path: string | null;
  /** What is in it now, and what looks wrong. */
  readonly said: string;
  readonly notes: readonly string[];
  readonly pictures: readonly Blob[];
}

export interface LookAt {
  readonly from: 'game' | 'place';
  readonly at?: readonly [number, number, number];
  readonly towards?: readonly [number, number, number];
  readonly seconds?: number;
  readonly scene?: string;
  /** Show one of the game's screens over the scene, whether it would be up or not. */
  readonly screen?: string;
  /** The size it is seen at. A picture of the scene alone is cut to a wide one, and one of a screen is whole. */
  readonly size?: SeenAt;
}

const text = { type: 'string' } as const;
const number = { type: 'number' } as const;
const place = { type: 'array', items: number, minItems: 3, maxItems: 3 } as const;
const object = (
  properties: Record<string, unknown>,
  required: readonly string[] = [],
): Record<string, unknown> => ({
  type: 'object',
  properties,
  required,
  additionalProperties: false,
});

export const TOOLS: readonly ToolSpec[] = [
  {
    name: 'describe',
    description:
      'The project as it is now: its scenes, what is in them with ids and components, variables, inputs, prefabs, files, and what is wrong. Call it first, and again when the person may have changed something.',
    inputSchema: object({
      scene: { ...text, description: 'Only this scene, with everything each thing holds' },
    }),
  },
  {
    name: 'read',
    description:
      'Read files as they are on disk: game.json, scenes/<id>.json, prefabs/<id>.json, timelines/<id>.json, animations/<id>.json, moves/<id>.json, screens/<id>.json, materials/<id>.json, scripts/<name>.drs, code/<name>.ts, shaders/<name>.glsl. For one thing, scenes/<id>.json#<entity id>.',
    inputSchema: object({ paths: { type: 'array', items: text } }, ['paths']),
  },
  {
    name: 'write',
    description:
      'Write whole files, new or over old ones. Best for a new scene, prefab, timeline, script, shader or file of code, and for game.json. Several at once is one change. A file can also be assets/<name>.svg, drawn by you, for a texture, an icon or a picture.',
    inputSchema: object(
      {
        files: { type: 'array', items: object({ path: text, content: text }, ['path', 'content']) },
        why: {
          ...text,
          description: 'What this does, in a few words, as the undo list will show it',
        },
      },
      ['files', 'why'],
    ),
  },
  {
    name: 'edit',
    description:
      "Change parts of files without writing them whole. Each edit has one of: set (a path, with to), remove (a path), insert (a path ending in a place in a list, with to). A path is the file's place and then keys: scenes/main/entities/door/position, scenes/main/entities/door/components/light/strength, scenes/main/world/hour, scenes/main/rules/0, prefabs/coin/entities/coin/name, game/variables/score. Setting an entity that is not there adds it.",
    inputSchema: object(
      {
        edits: { type: 'array', items: object({ set: text, remove: text, insert: text, to: {} }) },
        why: {
          ...text,
          description: 'What this does, in a few words, as the undo list will show it',
        },
      },
      ['edits', 'why'],
    ),
  },
  {
    name: 'delete_files',
    description:
      'Delete scenes, prefabs, timelines, moves, screens, materials, animations, scripts, code or assets by path.',
    inputSchema: object({ paths: { type: 'array', items: text } }, ['paths']),
  },
  {
    name: 'check',
    description:
      'Compile the scripts and check every file. Answers each problem with where it is. Every change already answers with this.',
    inputSchema: object({}),
  },
  {
    name: 'try_out',
    description:
      'Play a scene without drawing it, faster than it happens, with inputs you choose, and read what happened: where the player went, what variables became, what was touched, said, won or lost. The same inputs give the same run. Use it to prove the game can be won and lost. With players, a game for several is played by as many, each input for whom it says.',
    inputSchema: object(
      {
        scene: text,
        seconds: { ...number, description: 'How long to play, up to 180' },
        players: {
          ...number,
          description: 'How many play, where game.online lets several. 1 if left out',
        },
        inputs: {
          type: 'array',
          description: 'What the player does, each from a moment for a while',
          items: object(
            {
              at: number,
              for: number,
              who: { ...number, description: 'Which player does it: 1, the first, if left out' },
              hold: { type: 'array', items: text, description: 'Buttons held down, by name: jump' },
              press: {
                ...text,
                description:
                  'Press what says this on one of the game’s screens that is up, such as Buy. What it answers is told',
              },
              stick: {
                type: 'object',
                description:
                  'Sticks by name, each [right, up] from -1 to 1: {"move": [0, 1]} walks forward',
                additionalProperties: { type: 'array', items: number },
              },
              go_to: {
                description:
                  'Or walk towards a thing by its id, or a place [x, y, z], by the shortest line',
                anyOf: [text, place],
              },
            },
            ['at'],
          ),
        },
        watch: {
          type: 'array',
          items: text,
          description: 'Ids of things whose place is told every second',
        },
      },
      ['seconds'],
    ),
  },
  {
    name: 'look',
    description:
      'See the game. From its own camera after some seconds of play, or from a place in the scene. Look after building something, and fix what is wrong in the picture: too dark, out of view, floating, plain. One of the game’s own screens is seen with screen, at a desk’s size and at a phone’s.',
    inputSchema: object({
      scene: text,
      seconds: {
        ...number,
        description:
          'Seconds of play before the picture, 1 unless said. 0 is the scene as it is in the file',
      },
      from: { ...place, description: "Stand here instead of at the game's camera" },
      towards: { ...place, description: 'And look at this' },
      screen: {
        ...text,
        description: 'Show this screen of the game, by its id, whether it would be up or not',
      },
      size: {
        type: 'string',
        enum: ['desk', 'phone', 'upright'],
        description: 'A desk’s screen, a phone on its side, or a phone held upright',
      },
    }),
  },
  {
    name: 'guide',
    description:
      'The manual: "format" is every component, rule and setting with its fields explained, "motions" is how a movement is told in poses for make_motion, "scripts" is DriftScript and every function a script may call, "code" is TypeScript in code/ with the whole engine, "shaders" is GLSL for what something is made of, over the screen, or a sky, "models" is every step work_on_model takes in a line each, and with part, "cut, bevel", those in full. Or one part of the format by its name, with part: a component, a rule step, a screen item, or world, entity, prefab, screens, timelines, animations, game.',
    inputSchema: object({
      topic: {
        type: 'string',
        enum: ['format', 'motions', 'models', 'scripts', 'code', 'shaders'],
      },
      part: text,
    }),
  },
  {
    name: 'look_up',
    description:
      'The engine itself, for code/: the whole declaration of one thing by its exact name (PhysicsWorld, MeshBuilder), one member of it (RendererApi.registerPass), or what there is by a few words (navmesh path, cloth, sprite).',
    inputSchema: object({ name: text }, ['name']),
  },
  {
    name: 'start_from',
    description:
      'Replace the whole project with one of the games that work, to change it into what was asked for. Only for a project that is empty or that the person wants replaced.',
    inputSchema: object(
      {
        game: {
          type: 'string',
          enum: TEMPLATES.map((one) => one.id),
          description: TEMPLATES.map((one) => `${one.id}: ${one.genre}. ${one.about}`).join('. '),
        },
      },
      ['game'],
    ),
  },
  {
    name: 'make_motion',
    description:
      'Make a movement for people out of a few poses, done the way real people move, and keep it as an animation by this id: a blow, a kick, a gesture, sitting down, a dance, a walk of their own. Read guide "motions" before the first. It answers what a body could not do, to be put right and made again. The engine has its own motions for walking, running, jumping and plain fighting, so use this for what those are not.',
    inputSchema: object(
      {
        id: { ...text, description: 'Its id, of a-z, 0-9 and -: one that is there is replaced' },
        name: { ...text, description: 'What a person reads' },
        poses: {
          type: 'array',
          description:
            'Each { at: frame, sixty a second, pose: { hips, pelvis, chest, head, leftHand, rightHand, leftFoot, rightFoot } }',
          items: object({ at: number, pose: { type: 'object' } }, ['at', 'pose']),
        },
        from: {
          ...text,
          description:
            'Instead of poses: the id of an animation to do again the way somebody would',
        },
        loop: { type: 'boolean' },
        lands: object(
          {
            limb: { type: 'string', enum: LIMBS_THAT_LAND },
            at: number,
            stamps: {
              type: 'boolean',
              description: 'A foot that comes down on its sole, and not a kick on a straight leg',
            },
          },
          ['limb', 'at'],
        ),
        looks: { ...place, description: 'What they look at' },
        natural: { ...number, description: '1 as real people did it, 0 the poses alone' },
        even: {
          type: 'boolean',
          description:
            'Its time dealt out evenly: the same poses, some sooner or later, so that nobody hangs and is off all at once. With from alone, only that is done to it',
        },
        falls: { type: 'boolean', description: 'It ends on the floor, so its feet may drag' },
        stays: {
          type: 'boolean',
          description:
            'They stay in it as it ends, like somebody who has won, and do nothing after it',
        },
        struck: {
          type: 'boolean',
          description:
            'It is done to them: a blow they take, a guard that is hit, being knocked down. It has hold of them at once',
        },
        carried: object({ ahead: number, over: number }, ['ahead', 'over']),
        free: {
          type: 'array',
          items: text,
          description:
            'Bones that go farther in it than one does, on purpose, as leftLowerArm for an arm that is broken. Every other joint is kept to how far it goes',
        },
        rests: {
          type: 'array',
          description:
            'Hands that lie on them for part of it, laid down exactly when it is played: a hand on a hip, arms crossed, a chin on a fist',
          items: object(
            {
              hand: { type: 'string', enum: ['left', 'right'] },
              on: {
                type: 'string',
                enum: Object.keys(PLACES),
                description: 'arm is their other arm',
              },
              from: { ...number, description: 'The frame it is there' },
              to: { ...number, description: 'The last frame it is, its end where absent' },
              fingers: {
                ...place,
                description: 'Which way its fingers point: to their left, up, ahead',
              },
            },
            ['hand', 'on', 'from'],
          ),
        },
      },
      ['id'],
    ),
  },
  {
    name: 'bake_light',
    description:
      'Work out the light of the scene that is open once and keep it in a file: soft shade in corners, light that comes off a coloured wall. For scenes whose lamps and walls stand still, and best last, since what is moved or painted afterwards is lit as it goes until it is baked again. How fine, and whether the sun and the sky are in it, is the world’s bakeTexels, bakeSun and bakeSky. Answers what came of it and a picture of the light by itself: look for blotches, for light under a door, for a corner that should be darker.',
    inputSchema: object({
      good: {
        type: 'boolean',
        description:
          'As sure as a game that is given to somebody wants it. Without it, a first look in seconds',
      },
      only_look: { type: 'boolean', description: 'Bake nothing: say how old it is, and show it' },
      from: { ...place, description: "Look from here instead of from the game's camera" },
      towards: { ...place, description: 'And at this' },
    }),
  },
  {
    name: 'work_on_model',
    description:
      'Make a 3D model out of shapes, or change one that is in the project, by steps: boxes, turned and pushed shapes, walls with openings, cuts, mirrors, copies, surfaces, collision, lamps, baked light, movements cut to length. Costs nothing and needs no service: use it for furniture, tools, buildings, props, vehicles, and to mend or trim what was brought in. Read guide "models" before the first. It answers what is in the model now, what looks wrong, and pictures of it; look at them and go on until it is right. Without steps it only looks. What was made is kept as assets/<name>.drft, and a thing wears it as components.model.file.',
    inputSchema: object({
      file: {
        ...text,
        description:
          'A model of the project to change or look at, as assets/hall.glb. Left out, it begins with nothing',
      },
      name: { ...text, description: 'What a new one is called' },
      steps: {
        type: 'array',
        items: { type: 'object', properties: { do: text }, required: ['do'] },
        description:
          'In turn, as {"do":"box","name":"top","size":[1.4,0.05,0.8],"at":[0,0.7,0],"round":0.01,"colour":"#7a5230"}',
      },
      see: {
        type: 'string',
        enum: ['look', 'clay', 'parts', 'normals', 'picture', 'triangles', 'light'],
        description: 'How the pictures show it: as it looks unless said',
      },
      from: {
        type: 'array',
        items: number,
        minItems: 2,
        maxItems: 2,
        description: 'One picture from there: degrees round it and up. From two sides unless said',
      },
      part: { ...text, description: 'Parts to draw a line round in the pictures' },
    }),
  },
  {
    name: 'make_asset',
    description:
      'Have a file made by an outside service the person pays for: a character with a skeleton, a model, a picture, a sound or music. The person is asked first, each time, and it takes a minute or more. Only for what they asked for or what nothing here can be: people, cars, roads, streets, surfaces and common sounds are made here and cost nothing. A character that comes back stands in the scene and can walk, run and fight as it is.',
    inputSchema: object(
      {
        making: { type: 'string', enum: ['character', 'model', 'picture', 'sound', 'music'] },
        prompt: {
          ...text,
          description: 'What it is, in plain words: shape, material, age, colours, style',
        },
        height: { ...number, description: 'Of a character, in metres' },
        seconds: { ...number, description: 'Of a sound or of music' },
        loop: { type: 'boolean', description: 'A sound whose end is its beginning' },
        cut_out: {
          type: 'boolean',
          description: 'A picture with nothing behind it, as for an icon',
        },
      },
      ['making', 'prompt'],
    ),
  },
  {
    name: 'add_library',
    description:
      'Put a package from npm in the game, for code/: physics of another kind, noise, networking, sound, anything a browser can run. It is fetched once and kept in the project, and then imported by its name. A part of one is asked for by its path: three/addons/controls/OrbitControls.js. The engine is there without any, so look there first. With remove, one is taken out again.',
    inputSchema: object(
      {
        name: {
          ...text,
          description: 'As npm knows it, with a version or without: simplex-noise@4.0.3',
        },
        remove: { type: 'boolean' },
      },
      ['name'],
    ),
  },
  {
    name: 'undo',
    description: 'Take back the last change.',
    inputSchema: object({}),
  },
];

/** The code by its names, the libraries in it by theirs and not by each of their files. */
function codeFiles(code: ProjectData['code']): string {
  const own = Object.keys(code).filter((path) => !path.startsWith(LIB));
  const libraries = Object.entries(librariesIn(code)).map(
    ([name, one]) => `${name} ${one.version}`,
  );
  return `${own.join(', ')}${libraries.length === 0 ? '' : `, and the libraries ${libraries.join(', ')}`}`;
}

/** An edit's path as the document has it. `scenes/main.json` and `scenes/main` are the same place. */
export function pathFrom(said: string): EditPath {
  const whole = /^(scripts\/.+\.drs|code\/.+|shaders\/.+\.glsl|assets\/[^/]+)$/.exec(said);
  if (whole !== null) return [said.slice(0, said.indexOf('/')), said];
  return said
    .replace(/^\/+|\/+$/g, '')
    .replace(
      /^((?:scenes|prefabs|timelines|moves|screens|materials|animations)\/[^/]+)\.json/,
      '$1',
    )
    .replace(/^game\.json/, 'game')
    .replace('#', '/entities/')
    .split('/')
    .map((part) => (/^\d+$/.test(part) ? Number(part) : part));
}

const problemsSaid = (problems: readonly Problem[]): string =>
  problems.length === 0
    ? 'Nothing is wrong that can be seen without playing it.'
    : `${problems.length} ${problems.length === 1 ? 'problem' : 'problems'}:\n${problems
        .slice(0, 40)
        .map((one) => `- ${one.severity}: ${one.path.join('/')}: ${one.message}`)
        .join('\n')}${problems.length > 40 ? `\n- and ${problems.length - 40} more` : ''}`;

function thingSaid(id: string, one: EntityData, whole: boolean): string {
  if (whole) return `- ${id}: ${JSON.stringify(one)}`;
  const kinds = Object.keys(one.components ?? {});
  const at = (one.position ?? [0, 0, 0]).map((n) => Math.round(n * 100) / 100).join(', ');
  return `- ${id} “${one.name}” at [${at}]${one.parent === undefined ? '' : ` on ${one.parent}`}: ${kinds.join(', ') || 'a group'}${(one.tags?.length ?? 0) > 0 ? ` #${one.tags?.join(' #')}` : ''}${(one.rules?.length ?? 0) > 0 ? `, ${one.rules?.length} rules` : ''}${one.hidden === true ? ', hidden' : ''}`;
}

export function describeProject(session: Session, only?: string): string {
  const { project } = session;
  const { game } = project;
  const scenes = Object.entries(project.scenes).filter(([id]) => only === undefined || id === only);
  return [
    `“${game.name}”${game.description === '' ? '' : `: ${game.description}`}`,
    game.custom === true
      ? 'This is a custom game: code/main.ts and its run are the whole of it. Scenes, rules and prefabs are files that nothing uses unless that code reads them, and the person sees files and the game and no editor. Work in code/ (guide "code"), and look at the game rather than trying it out.'
      : '',
    `Starts in ${game.start}. The person is working on ${session.place.join('/')}${session.selection.length > 0 ? `, with ${session.selection.join(', ')} selected` : ''}.`,
    `Variables: ${JSON.stringify(game.variables)}. Saved: ${game.saved.join(', ') || 'none'}. Inputs: ${Object.keys(game.input).join(', ')}.`,
    Object.keys(project.prefabs).length > 0
      ? `Prefabs: ${Object.keys(project.prefabs).join(', ')}.`
      : '',
    Object.keys(project.screens).length > 0
      ? `Screens: ${Object.entries(project.screens)
          .map(
            ([id, one]) =>
              `${id} “${one.name}”${one.holds === true ? ', which holds the game' : ''}`,
          )
          .join('; ')}.`
      : '',
    Object.keys(project.timelines).length > 0
      ? `Timelines: ${Object.keys(project.timelines).join(', ')}.`
      : '',
    Object.keys(project.scripts).length > 0
      ? `Scripts: ${Object.keys(project.scripts).join(', ')}, with components ${session.scripts.components.map((one) => one.name).join(', ') || 'none'}.`
      : '',
    Object.keys(project.shaders).length > 0
      ? `Shaders: ${session.shaders.shaders.map((one) => `${one.path}, which is the component ${one.type} (${one.kind})`).join('; ')}.`
      : '',
    Object.keys(project.code).length > 0
      ? `Code: ${codeFiles(project.code)}, with components ${
          ownKinds()
            .map((one) => `${one.type} (${one.fields.map((field) => field.name).join(', ')})`)
            .join(', ') || 'none'
        }.`
      : '',
    Object.keys(project.assets).length > 0
      ? `Assets: ${Object.entries(project.assets)
          .map(([path, one]) => `${path} (${one.kind})`)
          .join(', ')}.`
      : 'No assets yet.',
    ...scenes.map(([id, scene]) => {
      const things = Object.entries(scene.entities);
      return `\nScene ${id} “${scene.name}”, ${things.length} things, ${scene.rules.length} rules. World ${JSON.stringify(scene.world)}. Screen ${JSON.stringify(scene.hud)}.\n${things
        .slice(0, 250)
        .map(([key, one]) => thingSaid(key, one, only !== undefined))
        .join(
          '\n',
        )}${things.length > 250 ? `\n- and ${things.length - 250} more, in scenes/${id}.json` : ''}${only !== undefined && scene.rules.length > 0 ? `\nRules: ${JSON.stringify(scene.rules)}` : ''}`;
    }),
    '',
    problemsSaid(session.problems),
  ]
    .filter((line) => line !== '')
    .join('\n');
}

type Args = Readonly<Record<string, unknown>>;

const list = (value: unknown, what: string): unknown[] => {
  if (!Array.isArray(value)) throw new Error(`${what} has to be a list.`);
  return value;
};

async function settled(host: ToolHost, done: string): Promise<string> {
  const { session } = host;
  await Promise.all([session.compile(), session.compileCode(true), session.shade()]);
  session.checkNow();
  return `${done}\n${problemsSaid(session.problems)}`;
}

const SVG_MOST = 200_000;

async function write(host: ToolHost, args: Args): Promise<ToolResult> {
  const { session } = host;
  const files = list(args['files'], 'files') as { path?: unknown; content?: unknown }[];
  const texts = toFiles(session.project);
  const pictures: { readonly path: string; readonly blob: Blob }[] = [];
  const written: string[] = [];
  for (const one of files) {
    const path = String(one.path ?? '').replace(/^\.?\//, '');
    const content =
      typeof one.content === 'string' ? one.content : JSON.stringify(one.content, null, 2);
    if (/^assets\/[\w .-]+\.svg$/.test(path)) {
      if (content.length > SVG_MOST) throw new Error(`${path} is too long for a drawing.`);
      if (
        /<script|\son\w+=|<foreignObject|(?:href|src)\s*=\s*["'](?!#|data:image\/)/i.test(content)
      )
        throw new Error(`${path} may only draw: no scripts, no events and nothing fetched.`);
      pictures.push({ path, blob: new Blob([content], { type: 'image/svg+xml' }) });
    } else if (
      /^(game\.json|(scenes|prefabs|timelines|moves|screens|materials|animations)\/[a-z0-9][a-z0-9-]*\.json|scripts\/[\w/-]+\.drs|code\/[\w./-]+\.(ts|js|json|wgsl|glsl|css|txt)|shaders\/[a-z0-9][a-z0-9-]*\.glsl)$/.test(
        path,
      ) &&
      !path.includes('..')
    )
      texts.set(path, content);
    else
      throw new Error(
        `${path} is not a file of a project. They are game.json, scenes/<id>.json, prefabs/<id>.json, timelines/<id>.json, moves/<id>.json, screens/<id>.json, materials/<id>.json, scripts/<name>.drs, code/<name>.ts, shaders/<name>.glsl and assets/<name>.svg, with ids of a-z, 0-9 and -.`,
      );
    written.push(path);
  }
  const assets = Object.keys(session.project.assets);
  const { project, problems } = fromFiles(
    [...texts.keys(), ...assets],
    (path) => texts.get(path),
    (path) => session.project.assets[path]?.size ?? 0,
  );
  const broken = problems.filter((one) => written.includes(one.path));
  if (broken.length > 0)
    return {
      text: `Nothing was written. ${broken.map((one) => `${one.path} ${one.message}`).join('. ')}`,
      failed: true,
    };
  for (const { path, blob } of pictures)
    project.assets[path] = { ...session.project.assets[path], kind: 'image', size: blob.size };
  const made = shaped(project);
  if ('why' in made) return { text: `Nothing was written. ${made.why}`, failed: true };
  for (const { path, blob } of pictures) await session.putFile(path, blob);
  session.adoptProject(made.project, String(args['why'] ?? 'Write files'), host.turn);
  return {
    text: await settled(host, `Wrote ${written.join(', ')}.`),
    said: `Wrote ${written.map((path) => path.replace(/^(scenes|prefabs|timelines|moves|screens|materials|animations|scripts|code|shaders|assets)\//, '')).join(', ')}`,
  };
}

async function edit(host: ToolHost, args: Args): Promise<ToolResult> {
  const { session } = host;
  const made: Edit[] = (list(args['edits'], 'edits') as Args[]).map((one, i) => {
    const kinds = (['set', 'remove', 'insert'] as const).filter(
      (kind) => typeof one[kind] === 'string',
    );
    const [kind] = kinds;
    if (kind === undefined || kinds.length > 1)
      throw new Error(`Edit ${i + 1} needs one of set, remove or insert, as a path.`);
    const path = pathFrom(one[kind] as string);
    if (
      ![
        'game',
        'scenes',
        'prefabs',
        'timelines',
        'moves',
        'screens',
        'materials',
        'animations',
        'scripts',
        'code',
        'shaders',
      ].includes(String(path[0])) ||
      path.length < 2
    )
      throw new Error(`Edit ${i + 1}: ${String(one[kind])} is not a place in the project.`);
    if (kind === 'remove') return { remove: path };
    if (one['to'] === undefined)
      throw new Error(`Edit ${i + 1} says where and not what: it needs to.`);
    return kind === 'set' ? { set: path, to: one['to'] } : { insert: path, to: one['to'] };
  });
  const why = String(args['why'] ?? 'Edit');
  const refused = session.changeSafely({ label: why, edits: made, merge: host.turn });
  if (refused !== null) return { text: `Nothing was changed. ${refused}`, failed: true };
  return {
    text: await settled(host, `Changed ${made.length} ${made.length === 1 ? 'place' : 'places'}.`),
    said: why,
  };
}

async function motion(host: ToolHost, args: Args): Promise<ToolResult> {
  const { session } = host;
  if (host.animate === undefined)
    return {
      text: 'No movement can be worked out here. Use the engine’s own motions.',
      failed: true,
    };
  const id = String(args['id'] ?? '');
  if (!/^[a-z0-9][a-z0-9-]*$/.test(id)) throw new Error('id has to be of a-z, 0-9 and -.');
  const { animations } = session.project;
  const source = args['from'] === undefined ? null : String(args['from']);
  const from = source === null ? undefined : animations[source];
  if (source !== null && from === undefined)
    throw new Error(
      `There is no animation called ${source}. There are: ${Object.keys(animations).join(', ') || 'none'}.`,
    );
  if (from === undefined) list(args['poses'], 'poses');
  const name = String(args['name'] ?? animations[id]?.name ?? id);
  const { data, frames, findings, real } = await host.animate({
    name,
    poses: args['poses'] as MotionAsked['poses'],
    from,
    loop: args['loop'] as boolean | undefined,
    lands: args['lands'] as MotionAsked['lands'],
    looks: triple(args['looks']) as MotionAsked['looks'],
    falls: args['falls'] as boolean | undefined,
    stays: args['stays'] as boolean | undefined,
    struck: args['struck'] as boolean | undefined,
    carried: args['carried'] as MotionAsked['carried'],
    natural: typeof args['natural'] === 'number' ? args['natural'] : undefined,
    even: args['even'] as boolean | undefined,
    free: Array.isArray(args['free']) ? args['free'].map(String) : undefined,
    rests: Array.isArray(args['rests']) ? (args['rests'] as MotionAsked['rests']) : undefined,
  });
  session.change({
    label: animations[id] === undefined ? `Make ${name}` : `Make ${name} again`,
    edits: [{ set: ['animations', id], to: data }],
    merge: host.turn,
  });
  const wrong =
    findings.length === 0
      ? 'A body can do all of it.'
      : `What a body could not do:\n${findings.map((one) => `- ${one.says}`).join('\n')}`;
  return {
    text: await settled(
      host,
      `animations/${id}.json is made: ${frames} frames, ${data.length} seconds${data.loop === true ? ', round and round' : ''}, ${real ? 'done as recorded people did it' : 'the poses alone'}. ${wrong}`,
    ),
    said: `Made the movement ${name}`,
  };
}

async function blobToBase64(blob: Blob): Promise<string> {
  const bytes = new Uint8Array(await blob.arrayBuffer());
  let binary = '';
  for (let i = 0; i < bytes.length; i += 8192)
    binary += String.fromCharCode(...bytes.subarray(i, i + 8192));
  return btoa(binary);
}

function sceneNamed(session: Session, said: unknown): string {
  if (typeof said === 'string' && said !== '') {
    const id = said.replace(/^scenes\//, '').replace(/\.json$/, '');
    if (session.project.scenes[id] === undefined)
      throw new Error(
        `There is no scene called ${id}. There are ${Object.keys(session.project.scenes).join(', ')}.`,
      );
    return id;
  }
  return session.place[0] === 'scenes' ? session.place[1] : session.project.game.start;
}

const triple = (value: unknown): readonly [number, number, number] | undefined =>
  Array.isArray(value) && value.length === 3 && value.every((one) => typeof one === 'number')
    ? (value as unknown as [number, number, number])
    : undefined;

/** Do one call. Never throws: what went wrong is the answer. */
export async function callTool(host: ToolHost, name: string, input: unknown): Promise<ToolResult> {
  const { session } = host;
  const args = (typeof input === 'object' && input !== null ? input : {}) as Args;
  try {
    switch (name) {
      case 'describe': {
        const scene = args['scene'] === undefined ? undefined : sceneNamed(session, args['scene']);
        return { text: describeProject(session, scene), said: 'Read the project' };
      }
      case 'read': {
        const files = toFiles(session.project);
        const answers = (list(args['paths'], 'paths') as string[]).map((said) => {
          const [path, thing] = String(said).split('#') as [string, string | undefined];
          if (thing !== undefined) {
            const [kind, id] = pathFrom(path) as ['scenes' | 'prefabs', string];
            const one = session.project[kind]?.[id]?.entities[thing];
            return `${said}\n${one === undefined ? 'There is nothing by that id.' : JSON.stringify(one, null, 2)}`;
          }
          const content = files.get(path);
          return `${path}\n${content ?? `There is no such file. There are ${[...files.keys()].join(', ')}.`}`;
        });
        return {
          text: answers.join('\n\n'),
          said: `Read ${(args['paths'] as string[]).join(', ')}`,
        };
      }
      case 'write':
        return await write(host, args);
      case 'edit':
        return await edit(host, args);
      case 'delete_files': {
        const edits = (list(args['paths'], 'paths') as string[]).map((path): Edit => ({
          remove: pathFrom(path).slice(0, 2),
        }));
        const refused = session.changeSafely({ label: 'Delete files', edits, merge: host.turn });
        if (refused !== null) return { text: `Nothing was deleted. ${refused}`, failed: true };
        return {
          text: await settled(host, 'Deleted.'),
          said: `Deleted ${(args['paths'] as string[]).join(', ')}`,
        };
      }
      case 'check':
        return { text: await settled(host, ''), said: 'Checked it' };
      case 'try_out': {
        const scene = sceneNamed(session, args['scene']);
        const [compiled, code] = await Promise.all([session.compile(), session.compileCode()]);
        const stopped: string[] = [];
        const scripts = hostFor({
          scripts: await linkScripts(compiled.scripts),
          code: code.game,
          say: (text) => stopped.push(text),
          explain: (error) => sayError(code.bundle, error),
        });
        if (session.hasCode && code.game === null)
          stopped.push('The game’s own code did not run, so nothing it does was part of this.');
        const run = tryOut(session.project, {
          scene,
          scripts,
          model: host.facts,
          seconds: Math.max(0.1, Math.min(180, Number(args['seconds'] ?? 10))),
          inputs: (args['inputs'] ?? []) as TryInput[],
          watch: (args['watch'] ?? []) as string[],
          ...(args['players'] === undefined ? {} : { players: Number(args['players']) }),
        });
        return {
          text:
            stopped.length === 0
              ? run.text
              : `${run.text}\nThe scripts and the code said: ${[...new Set(stopped)].slice(0, 10).join('. ')}`,
          said: run.said,
        };
      }
      case 'look': {
        const from = triple(args['from']);
        const { screen, size } = args;
        if (screen !== undefined && session.project.screens[String(screen)] === undefined)
          throw new Error(
            `There is no screen “${String(screen)}”. ${Object.keys(session.project.screens).length === 0 ? 'The game has none yet.' : `There are ${Object.keys(session.project.screens).join(', ')}.`}`,
          );
        const picture = await host.look({
          from: from === undefined ? 'game' : 'place',
          at: from,
          towards: triple(args['towards']),
          seconds: Math.max(0, Math.min(120, Number(args['seconds'] ?? 1))),
          scene: sceneNamed(session, args['scene']),
          ...(screen === undefined ? {} : { screen: String(screen) }),
          ...(size === 'desk' || size === 'phone' || size === 'upright' ? { size } : {}),
        });
        if (picture === null)
          return {
            text: 'No picture could be taken: the studio is hidden or this browser cannot draw it.',
            failed: true,
          };
        return {
          text: 'The picture.',
          images: [await blobToBase64(picture)],
          said: 'Looked at it',
        };
      }
      case 'bake_light': {
        const { light } = host;
        if (light === undefined)
          throw new Error('Light is baked in the studio, with the scene open');
        const isGood = args['good'] === true;
        const says =
          args['only_look'] === true
            ? (light.age() ?? 'This scene has no baked light yet.')
            : await light.bake(isGood ? 256 : 32, isGood);
        const images: string[] = [];
        for (const way of ['all', 'alone'] as const) {
          light.show(way);
          /* The light is put on again another way, which takes a moment. */
          await new Promise((ready) => setTimeout(ready, 700));
          const picture = await host.look({
            from: args['from'] === undefined ? 'game' : 'place',
            at: triple(args['from']),
            towards: triple(args['towards']),
            seconds: 0,
            scene: sceneNamed(session, undefined),
          });
          if (picture !== null) images.push(await blobToBase64(picture));
        }
        light.show('all');
        return {
          text: `${says} The scene, and its light by itself.`,
          images,
          said: 'Baked the light',
        };
      }
      case 'look_up': {
        const words = String(args['name'] ?? '');
        await session.coder.update(session.project.code);
        return { text: await session.coder.lookUp(words), said: `Looked up ${words}` };
      }
      case 'guide': {
        if (args['topic'] === 'models')
          return {
            text: (await import('@driftengine/cli/model')).guideOf(
              typeof args['part'] === 'string' && args['part'] !== '' ? args['part'] : undefined,
            ),
            said: 'Read about models',
          };
        if (typeof args['part'] === 'string' && args['part'] !== '')
          return { text: partGuide(args['part']), said: `Read about ${args['part']}` };
        if (args['topic'] === 'motions')
          return { text: motionGuide(), said: 'Read about movements' };
        if (args['topic'] === 'shaders') return { text: shaderGuide(), said: 'Read about shaders' };
        if (args['topic'] === 'code') return { text: codeGuide(), said: 'Read about code' };
        if (args['topic'] === 'scripts')
          return {
            text: scriptGuide((await languageFacts()).functions),
            said: 'Read about scripts',
          };
        return { text: formatGuide(), said: 'Read the manual' };
      }
      case 'start_from': {
        const template = TEMPLATES.find((one) => one.id === args['game']);
        if (template === undefined)
          throw new Error(`There is no game called ${String(args['game'])} to start from.`);
        const made: ProjectData = template.make();
        session.adoptProject(made, `Start from ${template.name}`, host.turn);
        session.open(['scenes', made.game.start]);
        return {
          text: `${await settled(host, `The project is now ${template.name}.`)}\n\n${describeProject(session)}`,
          said: `Started from ${template.name}`,
        };
      }
      case 'make_motion':
        return await motion(host, args);
      case 'work_on_model': {
        if (host.model === undefined)
          return { text: 'No model can be worked on here.', failed: true };
        const steps = args['steps'] ?? [];
        if (!Array.isArray(steps)) throw new Error('steps is a list, each {"do": …}.');
        const file = typeof args['file'] === 'string' && args['file'] !== '' ? args['file'] : null;
        if (file !== null && session.project.assets[file]?.kind !== 'model') {
          const there = Object.entries(session.project.assets).flatMap(([path, { kind }]) =>
            kind === 'model' ? [path] : [],
          );
          throw new Error(
            `There is no model ${file}. ${there.length === 0 ? 'The project has none.' : `There are ${there.join(', ')}.`}`,
          );
        }
        if (file === null && steps.length === 0)
          throw new Error('Say which file to look at, or give steps to make one.');
        const name = typeof args['name'] === 'string' ? args['name'] : 'model';
        const { from } = args;
        const made = await host.model({
          file,
          name,
          steps: steps as ModelAsked['steps'],
          as: typeof args['see'] === 'string' ? args['see'] : 'look',
          ...(Array.isArray(from) && from.length === 2 ? { from: from.map(Number) } : {}),
          ...(typeof args['part'] === 'string' ? { part: args['part'] } : {}),
        });
        const said = [...made.notes, made.said].join('\n');
        return {
          text: made.path === null ? said : await settled(host, `Kept as ${made.path}.\n${said}`),
          images: await Promise.all(made.pictures.map(blobToBase64)),
          said:
            made.path === null
              ? 'Looked at a model'
              : `Worked on ${made.path.replace('assets/', '')}`,
        };
      }
      case 'make_asset': {
        if (host.make === undefined)
          return {
            text: 'Nothing can be made by a service here. Build it from what there is.',
            failed: true,
          };
        const making = String(args['making']) as Making;
        if (!['character', 'model', 'picture', 'sound', 'music'].includes(making))
          throw new Error('making has to be character, model, picture, sound or music.');
        const path = await host.make({
          making,
          prompt: String(args['prompt'] ?? ''),
          ...(typeof args['height'] === 'number' ? { height: args['height'] } : {}),
          ...(typeof args['seconds'] === 'number' ? { seconds: args['seconds'] } : {}),
          ...(args['loop'] === true ? { loop: true } : {}),
          ...(args['cut_out'] === true ? { cutOut: true } : {}),
        });
        return {
          text: await settled(host, `${path} is in the project.`),
          said: `Had ${path.replace('assets/', '')} made`,
        };
      }
      case 'add_library': {
        const name = String(args['name'] ?? '');
        if (args['remove'] === true) {
          if (librariesIn(session.project.code)[name] === undefined)
            throw new Error(`There is no library called ${name} in the game.`);
          session.change({
            label: `Take ${name} out`,
            edits: withoutLibrary(session.project.code, name),
            merge: host.turn,
          });
          return { text: await settled(host, `${name} is out.`), said: `Took ${name} out` };
        }
        const got = await addLibrary(session, name, undefined, host.turn);
        return {
          text: await settled(
            host,
            `${got.name} ${got.library.version} (${got.library.license}) is in the game: import … from '${got.name}'. look_up does not know it; its kinds are in ${homeOf(got.name).replace(/index\.js$/, 'index.d.ts')} where there are any.`,
          ),
          said: `Added ${got.name}`,
        };
      }
      case 'undo': {
        const { undoLabel } = session.doc;
        if (undoLabel === null) return { text: 'There is nothing to take back.' };
        session.undo();
        return {
          text: await settled(host, `Took back: ${undoLabel}.`),
          said: `Took back: ${undoLabel}`,
        };
      }
      default:
        return { text: `There is no tool called ${name}.`, failed: true };
    }
  } catch (error) {
    return { text: error instanceof Error ? error.message : String(error), failed: true };
  }
}
