/**
 * Working on a model, for a page as well as for a command: steps as data, what a model is made of, the way back, and its picture.
 *
 *     import { ModelWork, ModelView, describe } from '@driftengine/cli/model';
 *
 * Nothing in here needs Node. What only a machine can do, reading a file, making a picture smaller, baking light, is handed in.
 */
export { Refusal } from '../task.ts';
export { STEPS, EMPTY, allDone, done, schemaOf, stepNamed } from './steps.ts';
export {
  colourOf,
  type Field,
  type Model,
  type ModelHands,
  type Step,
  type Told,
  type Triple,
} from './step.ts';
export { meant, namesOf } from './parts.ts';
export { boxOf } from './place.ts';
export { describe, inWords, wrongWith, type ModelSaid, type PartSaid } from './describe.ts';
export { SHOWN, shownAs, type Shown } from './shown.ts';
export { ModelView, stands, type ViewSettings } from './view.ts';
export { guideOf } from './guide.ts';
export { ModelWork } from './work.ts';
export { touched, type Touched } from './touch.ts';
export { looksOf } from './surface.ts';
export { Clay } from './clay/clay.ts';
export { BRUSHES, BRUSH_NAMES, StrokeHand, type Brush, type Stroke } from './clay/brush.ts';
export { beside, edgeKey, flatRound, wayOut } from './clay/edit.ts';
export { ACTS, doAct, type Act } from './byHand.ts';
export { leaving } from './surface.ts';
export { onlyUsed } from './changes.ts';
export { withMeshes } from './parts.ts';
export { ClayDrawn } from './clay/drawn.ts';
