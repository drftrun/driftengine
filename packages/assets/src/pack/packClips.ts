/**
 * Clips packed: rotations in three numbers of sixteen bits, everything else in steps, and a track that
 * never changes as its first key and its last.
 *
 * Times are kept to the bit, since they are what a clip's length is, and most of a file's tracks share one
 * list of them. No key is taken out of a track that moves: which are worth having is a matter of what the
 * motion is for, and the tool that made it knows. A spline keeps its slopes to the bit as well, because
 * a slope is not a rotation and has no length to be rounded against.
 */
import { accessorFloats } from '../gltfAccessor.ts';
import type { GltfAccessor, GltfAnimationDef, GltfDocument } from '../gltf.ts';
import { fittingPower, foldRotation, inSteps } from './lattice.ts';
import { stepView } from './packMesh.ts';
import { FLOAT, SHORT } from './writer.ts';
import type { PackWriter } from './writer.ts';

/** Steps in the furthest a track goes: a step of ten metres is 0.04 mm. */
const TRACK_STEPS = 18;

export function packAnimations(
  writer: PackWriter,
  doc: GltfDocument,
  exact: boolean,
): GltfAnimationDef[] | undefined {
  return doc.animations?.map((animation) => {
    const paths = new Map<number, string | undefined>();
    for (const { sampler, target } of animation.channels) {
      /* One sampler driving two kinds of thing is neither kind. */
      paths.set(
        sampler,
        paths.has(sampler) && paths.get(sampler) !== target.path ? undefined : target.path,
      );
    }
    return {
      ...animation,
      samplers: animation.samplers.map((sampler, at) => {
        const path = paths.get(at);
        if (exact || path === undefined || sampler.interpolation === 'CUBICSPLINE') {
          return {
            ...sampler,
            input: writer.asItWas(sampler.input),
            output: writer.asItWas(sampler.output),
          };
        }
        return { ...sampler, ...packTrack(writer, sampler, path) };
      }),
    };
  });
}

function packTrack(
  writer: PackWriter,
  sampler: { readonly input: number; readonly output: number },
  path: string,
): { input: number; output: number } {
  const { doc, from } = writer;
  const values = accessorFloats(doc, from, sampler.output, 'clip');
  const said = doc.accessors?.[sampler.output] as GltfAccessor;
  const keys = doc.accessors?.[sampler.input]?.count ?? 0;
  const width = path === 'rotation' ? 4 : path === 'weights' ? 1 : 3;
  const each = keys === 0 ? 0 : values.length / keys;
  const still = keys > 2 && unchanging(values, each);
  const kept = still ? values.slice(0, each * 2) : values;
  const count = kept.length / width;
  const input = still ? ends(writer, sampler.input) : writer.asItWas(sampler.input);
  if (path === 'rotation') {
    const words = new Int16Array(count * 4);
    for (let i = 0; i < kept.length; i += 4) {
      foldRotation(
        kept[i] as number,
        kept[i + 1] as number,
        kept[i + 2] as number,
        kept[i + 3] as number,
        16,
        words,
        i,
      );
    }
    const view = writer.packed(new Uint8Array(words.buffer), {
      mode: 'ATTRIBUTES',
      filter: 'QUATERNION',
      byteStride: 8,
    });
    return {
      input,
      output: writer.accessor(view, {
        componentType: SHORT,
        normalized: true,
        count,
        type: 'VEC4',
      }),
    };
  }
  let furthest = 0;
  for (const value of kept) furthest = Math.max(furthest, Math.abs(value));
  const asked = Math.ceil(Math.log2(furthest > 0 ? furthest : 1)) - TRACK_STEPS;
  const power = fittingPower(kept, asked);
  const view = stepView(writer, inSteps(kept, power), width, power);
  return { input, output: writer.accessor(view, { componentType: FLOAT, count, type: said.type }) };
}

/** Whether every key says what the first one does. */
function unchanging(values: Float32Array, each: number): boolean {
  for (let i = each; i < values.length; i++) if (values[i] !== values[i - each]) return false;
  return true;
}

/** The first and last of a list of times, so that a clip is as long as it was. */
function ends(writer: PackWriter, at: number): number {
  const times = accessorFloats(writer.doc, writer.from, at, 'times');
  const both = Float32Array.of(times[0] as number, times[times.length - 1] as number);
  return writer.accessor(writer.shared(new Uint8Array(both.buffer), 4), {
    componentType: FLOAT,
    count: 2,
    type: 'SCALAR',
    min: [both[0] as number],
    max: [both[1] as number],
  });
}
