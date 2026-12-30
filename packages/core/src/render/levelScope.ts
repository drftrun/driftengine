/**
 * Everything a level put on the card, let go of in one call.
 *
 * What is made on a card stays there until somebody says so: no garbage collection reaches it. A game that lists what it made forgets the thing it added last week, and each level a player goes through leaves that much behind, until
 * a phone closes the page. So the level is loaded through a renderer that remembers: **whatever is made with `scope.renderer` is the level's**, by the game, by a loader it was handed to or by a package neither knows, and
 * `scope.dispose()` gives all of it back, the last made first.
 *
 * ```ts
 * const level = openScope(renderer);
 * const loader = new DrftLoader(level.renderer, { ... });
 * level.keep(() => loader.dispose());
 * // …and to leave it
 * level.dispose();
 * ```
 *
 * **It is for loading and not for drawing.** Each call through it goes by a table, which is nothing for a mesh and something for ten thousand draws, so a frame uses the renderer itself; both know the same meshes. What it gives up is
 * what somebody else lets go of through the renderer itself: that is let go of twice, so whoever made it with the scope gives it back with the scope or not at all.
 */
import type { RendererApi } from './backend/api.ts';

/** What makes something, and what gives it back. A verb that is missing here is a leak, so the test holds this to every `create` both backends have. */
export const GIVEN_BACK_BY = {
  createMesh: 'disposeMesh',
  createMeshIncremental: 'disposeMesh',
  createScatter: 'disposeScatter',
  createInstanced: 'disposeInstanced',
  createStaticDraws: 'disposeStaticDraws',
  createBoneAnimation: 'disposeBoneAnimation',
  createWater: 'disposeWater',
  createPlumes: 'disposePlumes',
  createCaustics: 'disposeCaustics',
  createParticles: 'disposeParticles',
  createWindStreaks: 'disposeWindStreaks',
  createFlock: 'disposeFlock',
  createBolts: 'disposeBolts',
  createLines: 'disposeLines',
  createText: 'disposeText',
  createSdfText: 'disposeSdfText',
  createSurfaceTexture: 'disposeSurfaceTexture',
  createSurfaceTextureArray: 'disposeSurfaceTexture',
  createLightmap: 'disposeSurfaceTexture',
  createSceneCapture: 'disposeSurfaceTexture',
  createMirror: 'disposeMirror',
  createClothBinding: 'disposeClothBinding',
  createClothParticles: 'disposeClothParticles',
  createPointSkin: 'disposePointSkin',
  createLightField: 'disposeLightField',
  createWorldLightField: 'disposeLightField',
  registerPass: 'unregisterPass',
  registerCompute: 'unregisterCompute',
  registerPickable: 'unregisterPickable',
} as const satisfies Record<string, string>;
const GIVES_BACK = new Set<string>(Object.values(GIVEN_BACK_BY));

/** What was made for a level, to be let go of together. */
export interface LevelScope<R> {
  /** The renderer to load with. */
  readonly renderer: R;
  /** Something else to be let go of with the level: a sound, a listener, pictures of `SurfacePictures`. Answers what it was given. */
  keep<T extends (() => void) | { dispose(): void }>(what: T): T;
  /** How many things it holds. */
  readonly count: number;
  /** Let go of all of it. What throws does not keep the rest from being let go of, and is thrown when all has been. */
  dispose(): void;
}

type Verb = (...args: unknown[]) => unknown;
/** A pass and a thing to pick are numbers, each counted from nought: the verb tells them apart. */
const keyOf = (back: string, thing: unknown): unknown =>
  typeof thing === 'number' ? `${back} ${thing}` : thing;

/** A renderer to load a level with, which remembers what is made with it. */
export function openScope<R extends object = RendererApi>(renderer: R): LevelScope<R> {
  /** What is held, in the order it was made, by the thing itself. */
  const held = new Map<unknown, () => void>();
  const verbs = new Map<PropertyKey, Verb>();
  const target = renderer as Record<PropertyKey, unknown>;
  const call = (name: string, ...args: unknown[]): void => {
    const verb = target[name];
    if (typeof verb === 'function') (verb as Verb).apply(renderer, args);
  };

  const wrapped = (name: PropertyKey, verb: Verb): Verb => {
    const back =
      typeof name === 'string' && name in GIVEN_BACK_BY
        ? GIVEN_BACK_BY[name as keyof typeof GIVEN_BACK_BY]
        : null;
    if (back === 'disposeLightField')
      return (...args) => {
        held.set(back, () => call(back));
        return verb.apply(renderer, args);
      };
    if (back !== null)
      return (...args) => {
        const made = verb.apply(renderer, args);
        if (made === null || made === undefined) return made;
        const thing =
          name === 'createMeshIncremental' ? (made as { readonly mesh: unknown }).mesh : made;
        held.set(keyOf(back, thing), () => call(back, thing));
        return made;
      };
    if (GIVES_BACK.has(name as string))
      return (...args) => {
        held.delete(name === 'disposeLightField' ? name : keyOf(name as string, args[0]));
        return verb.apply(renderer, args);
      };
    return (...args) => verb.apply(renderer, args);
  };

  const scoped = new Proxy(renderer, {
    get(_, name) {
      const value = target[name];
      if (typeof value !== 'function') return value;
      let verb = verbs.get(name);
      if (verb === undefined) verbs.set(name, (verb = wrapped(name, value as Verb)));
      return verb;
    },
    set(_, name, value) {
      target[name] = value;
      return true;
    },
  });

  return {
    renderer: scoped,
    keep(what) {
      held.set(what, typeof what === 'function' ? what : () => what.dispose());
      return what;
    },
    get count() {
      return held.size;
    },
    dispose() {
      const failed: unknown[] = [];
      for (const [thing, letGo] of [...held].reverse()) {
        /* One that something before it has already given back, as a loader does with its own meshes. */
        if (!held.delete(thing)) continue;
        try {
          letGo();
        } catch (error) {
          failed.push(error);
        }
      }
      if (failed.length > 0)
        throw failed.length === 1
          ? failed[0]
          : new AggregateError(failed, `${failed.length} things of a level could not be let go of`);
    },
  };
}
