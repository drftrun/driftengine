import { personOf } from '@driftengine/animation';
import type { PersonJoints } from '@driftengine/animation';
import type { DrftSkin } from '@driftengine/drft';
import type { Model } from '../model/step.ts';
import { Refusal } from '../task.ts';

/** The one skeleton of a file that is a person's. */
export function personIn(
  model: Pick<Model, 'skins'>,
  file: string,
): { readonly skin: DrftSkin; readonly person: PersonJoints } {
  const skins = model.skins ?? [];
  if (skins.length === 0)
    throw new Refusal(`${file} has no skeleton`, {
      fix: 'Movements go onto a model that was exported with its armature',
    });
  let why = '';
  for (const skin of skins)
    try {
      return { skin, person: personOf(skin.joints) };
    } catch (error) {
      why = (error as Error).message;
    }
  throw new Refusal(`${file}: ${why}`, {
    fix: 'Say which joint is which with "person": { "neck": "…", "head": "…", "left": { "upperArm": "…", … }, "right": { … } }',
  });
}
