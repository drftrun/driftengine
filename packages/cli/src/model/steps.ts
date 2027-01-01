/** Every step there is, and going through a list of them. */
import { deriveTangentsFor } from '@driftengine/assets';
import type { MeshData } from '@driftengine/drft';
import { Refusal } from '../task.ts';
import { CHANGE_STEPS } from './changes.ts';
import { SHAPE_STEPS } from './shapes.ts';
import { type Model, type ModelHands, type Step, type Told, checked } from './step.ts';
import { SHEET_STEPS } from './onSheets.ts';
import { SURFACE_STEPS } from './surface.ts';
import { USE_STEPS } from './uses.ts';
import { ROOM_STEPS } from './rooms.ts';
import { WORN_STEPS } from './worn.ts';
import { MOVE_STEPS } from './moves.ts';
import { PEOPLE_STEPS } from './people.ts';
import { BEHAVE_STEPS } from './behave.ts';
import { HAND_STEPS } from './byHand.ts';

/** Everything the `model` command and the workshop can do to a model. */
export const STEPS: readonly Step[] = [
  ...CHANGE_STEPS,
  ...SHAPE_STEPS,
  ...ROOM_STEPS,
  ...WORN_STEPS,
  ...SURFACE_STEPS,
  ...SHEET_STEPS,
  ...MOVE_STEPS,
  ...USE_STEPS,
  ...PEOPLE_STEPS,
  ...HAND_STEPS,
  ...BEHAVE_STEPS,
];

/** The model with nothing in it that every new one begins as. */
export const EMPTY: Model = {
  head: { name: 'model', generator: 'driftengine', unitScale: 1 },
  meshes: [],
};

/** Find a step, or say which there are. */
export function stepNamed(name: string): Step {
  const found = STEPS.find((step) => step.name === name);
  if (found !== undefined) return found;
  throw new Refusal(`There is no step called "${name}"`, {
    fix: `There are ${STEPS.map((step) => step.name).join(', ')}`,
  });
}

/** One step done, or a refusal that says what is wrong with it. The model that was given is as it was. */
export async function done(model: Model, told: Told, hands: ModelHands = {}): Promise<Model> {
  if (typeof told?.do !== 'string')
    throw new Refusal(`${JSON.stringify(told)?.slice(0, 80)} is no step`, {
      fix: 'A step is { "do": "move", … }',
    });
  const step = stepNamed(told.do);
  return finished(await step.run(model, checked(step, told) as never, hands));
}

/** All of them in turn. A refusal says which it was. */
export async function allDone(
  model: Model,
  steps: readonly Told[],
  hands: ModelHands = {},
): Promise<Model> {
  let next = model;
  for (const [i, told] of steps.entries()) {
    try {
      next = await done(next, told, hands);
    } catch (error) {
      if (!(error instanceof Refusal)) throw error;
      const { message, where, fix } = error;
      throw new Refusal(message, {
        where: `step ${i + 1}, ${told?.do ?? 'unnamed'}${where === undefined ? '' : `, ${where}`}`,
        ...(fix === undefined ? {} : { fix }),
      });
    }
  }
  return next;
}

/** A picture of fine relief reads the way a surface runs, and a part that has just been given one has none. */
function finished(model: Model): Model {
  const { materials } = model;
  if (materials === undefined) return model;
  let isNew = false;
  const meshes = model.meshes.map((mesh, i) => {
    if (
      (materials[i]?.normalMap ?? -1) < 0 ||
      !('positions' in mesh) ||
      mesh.uvs === undefined ||
      mesh.tangents !== undefined
    )
      return mesh;
    isNew = true;
    return deriveTangentsFor(mesh as MeshData);
  });
  return isNew ? { ...model, meshes } : model;
}

/** What steps there are and what each takes, as JSON Schema: for an agent, and for an editor that writes a list of them. */
export function schemaOf(step: Step): Readonly<Record<string, unknown>> {
  const one = (field: Step['fields'][string]): Record<string, unknown> => {
    const said = {
      description: field.about,
      ...(field.otherwise === undefined ? {} : { default: field.otherwise }),
    };
    switch (field.kind) {
      case 'number':
        return {
          ...said,
          type: 'number',
          ...(field.least === undefined ? {} : { minimum: field.least }),
          ...(field.most === undefined ? {} : { maximum: field.most }),
          description: field.unit === undefined ? field.about : `${field.about} (${field.unit})`,
        };
      case 'triple':
        return { type: 'array', items: { type: 'number' }, minItems: 3, maxItems: 3, ...said };
      case 'points':
        return { type: 'array', items: { type: 'number' }, ...said };
      case 'flag':
        return { type: 'boolean', ...said };
      case 'choice':
        return { type: 'string', enum: field.of, ...said };
      case 'parts':
        return {
          anyOf: [{ type: 'string' }, { type: 'array', items: { type: 'string' } }],
          ...said,
        };
      case 'any':
        return said;
      default:
        return { type: 'string', ...said };
    }
  };
  return {
    type: 'object',
    description: step.about,
    properties: {
      do: { const: step.name },
      ...Object.fromEntries(Object.entries(step.fields).map(([name, field]) => [name, one(field)])),
    },
    required: [
      'do',
      ...Object.entries(step.fields).flatMap(([name, field]) =>
        field.needed === true ? [name] : [],
      ),
    ],
    additionalProperties: false,
  };
}
