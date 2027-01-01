/** Somebody in a model: made from a description, and dressed by measurements. */
import { packCloth } from '@driftengine/assets';
import { readDrft, sourceOf, writeDrft } from '@driftengine/drft';
import type { DrftMaterial, MeshData } from '@driftengine/drft';
import { personIn } from '../motion/who.ts';
import { lookIn } from '../motion/look.ts';
import { maker } from '../motion/maker.ts';
import { Refusal } from '../task.ts';
import { drape } from './drape.ts';
import { bodyKept, keptBody } from './garment/bare.ts';
import { garmentOn } from './garment/make.ts';
import { heldLike } from './heldLike.ts';
import { fitted } from './garment/stiff.ts';
import { threadsKept } from './garment/threads.ts';
import { singleHairs, styled, together } from './head/hair.ts';
import { layHead } from './head/lay.ts';
import type { HeadPoints } from './head/points.ts';
import { sculptOf } from './head/sculpt.ts';
import { onlyUsed } from './changes.ts';
import { meant } from './parts.ts';
import { freeName } from './shapes.ts';
import { type Step, type Triple, defineStep, meshOf } from './step.ts';
import { surfacesOf } from './surface.ts';

const person = defineStep({
  name: 'person',
  group: 'people',
  title: 'Somebody',
  about:
    'A person out of a description, in place of whatever there is: body, face, hair, what they wear, bones, and a face that speaks',
  fields: {
    look: {
      kind: 'any',
      about:
        'Any of what "driftengine person --fields" says: { "body": "real", "hair": "short", "top": "jacket", "features": { "noseLong": 1 } }',
    },
  },
  example: { look: { body: 'real', hair: 'short', top: 'tshirt' } },
  async run(_, { look = {} }, { png }) {
    if (png === undefined) throw new Refusal('There is nothing here that writes a picture');
    const game = await maker();
    const {
      notes: __,
      body,
      ...model
    } = await game.personModel(lookIn(look as Record<string, unknown>, 'look', game), {
      png,
      bare: true,
    });
    return body === undefined ? model : { ...model, data: keptBody(model.data, body) };
  },
});

const head = defineStep({
  name: 'head',
  group: 'people',
  title: 'Their own head',
  about:
    'A sculpt or a scan of a head laid on somebody: their skin takes its shape and its colours, and their eyes, teeth, hair and everything their face does go along',
  fields: {
    from: {
      kind: 'file',
      needed: true,
      about: 'The head: a model of any format, upright, with a neck or without',
    },
    looks: {
      kind: 'choice',
      of: ['+z', '-z', '+x', '-x'],
      otherwise: '+z',
      about: 'Which way it looks',
    },
    points: {
      kind: 'any',
      about:
        'Where its features are, for one whose points are not found by its shape: { "nose": [0, 1.62, 0.12], "chin": … }, of bridge, nose, underNose, mouth, chin, underChin, leftEye and rightEye (the inner corners)',
    },
    size: {
      kind: 'number',
      least: 0.8,
      most: 1.3,
      otherwise: 1,
      about: 'How large, beside the head they had',
    },
    colours: {
      kind: 'flag',
      otherwise: true,
      about: 'Take its colours, and tone the rest of the skin as they are',
    },
  },
  example: { from: 'sculpts/ada.glb' },
  async run(model, { from, looks, points, size, colours }, { open, texels, note }) {
    if (open === undefined)
      throw new Refusal('There is nothing here that opens another model', {
        fix: 'Do this step with "driftengine model"',
      });
    const sculpt = await sculptOf(
      await open(from),
      { '+z': 0, '-x': 1, '-z': 2, '+x': 3 }[looks],
      colours ? texels : undefined,
    );
    const plain = colours ? sculpt : { mesh: sculpt.mesh };
    const onto = (one: typeof model, isTold: boolean): typeof model => {
      const { skin, person: who } = personIn(one, 'This model');
      const surfaces = surfacesOf(one);
      const part = surfaces.findIndex(({ name }) => /skin|body/i.test(name));
      if (part < 0) throw new Refusal('No part of it is called skin or body');
      const joint =
        typeof who.head === 'number'
          ? who.head
          : skin.joints.findIndex(({ name }) => name === who.head);
      let laid;
      try {
        laid = layHead(
          meshOf(one, part),
          skin,
          joint,
          plain,
          (points ?? {}) as Partial<HeadPoints>,
          size,
        );
      } catch (error) {
        throw new Refusal(`${from}: ${error instanceof Error ? error.message : String(error)}`, {
          fix: 'It is upright and looks the way "looks" says, or say its "points"',
        });
      }
      if (isTold) {
        note?.(
          `half of the head is within ${(laid.off[0] * 1000).toFixed(2)} mm of ${from}, and all but a twentieth within ${(laid.off[1] * 1000).toFixed(1)} mm`,
        );
        note?.(
          `its points: ${Object.entries(laid.points)
            .map(([name, at]) => `${name} ${at.map((x) => Number(x.toPrecision(4))).join(' ')}`)
            .join(', ')}`,
        );
      }
      return {
        ...one,
        meshes: one.meshes.map((mesh, i) =>
          i === part
            ? laid.skin
            : 'joints' in mesh && mesh.joints !== undefined
              ? laid.along(mesh, /hair|beard|brow|lash/i.test(surfaces[i]!.name))
              : mesh,
        ),
        skins: one.skins!.map((own) => (own === skin ? laid.rig : own)),
      };
    };
    const next = onto(model, true);
    /* The lighter ones of them, for far away, have a head as well. */
    const levels = model.levels?.map(
      (bytes) =>
        new Uint8Array(
          writeDrft({
            ...onto(sourceOf(readDrft(bytes.slice().buffer as ArrayBuffer)), false),
            quantise: true,
          }),
        ),
    );
    return { ...next, ...(levels === undefined ? {} : { levels }) };
  },
});

const hair = defineStep({
  name: 'hair',
  group: 'people',
  title: 'A haircut',
  about:
    'Hair grown on a head out of a few lengths and directions, in place of what it had: another cut in a second, with everything else as it is. Brows, lashes and a beard stay',
  fields: {
    top: {
      kind: 'number',
      least: 0,
      most: 0.8,
      unit: 'm',
      otherwise: 0.07,
      about: 'How long it is on top',
    },
    sides: {
      kind: 'number',
      least: 0,
      most: 0.8,
      unit: 'm',
      otherwise: 0.035,
      about: 'At the sides',
    },
    back: {
      kind: 'number',
      least: 0,
      most: 0.8,
      unit: 'm',
      otherwise: 0.045,
      about: 'At the back',
    },
    fringe: {
      kind: 'number',
      least: 0,
      most: 0.5,
      unit: 'm',
      about: 'Over the forehead: most of what it is on top where left out',
    },
    parting: {
      kind: 'choice',
      of: ['none', 'left', 'middle', 'right'],
      otherwise: 'none',
      about: 'Where it is parted, by their own left and right',
    },
    swept: {
      kind: 'number',
      least: 0,
      most: 1,
      otherwise: 0.15,
      about: '0 is combed forwards, 1 back over the head',
    },
    lift: {
      kind: 'number',
      least: 0,
      most: 1,
      otherwise: 0.25,
      about: 'How far it stands off the head',
    },
    curl: { kind: 'number', least: 0, most: 1, otherwise: 0, about: 'How much it curls' },
    hairline: {
      kind: 'number',
      least: -0.02,
      most: 0.06,
      unit: 'm',
      otherwise: 0,
      about: 'How far back it begins',
    },
    full: { kind: 'number', least: 0.5, most: 1.6, otherwise: 1, about: 'How full it is' },
    colour: { kind: 'colour', otherwise: '#2a1c14', about: 'Its colour' },
    tips: {
      kind: 'number',
      least: 0,
      most: 1,
      otherwise: 0.1,
      about: 'How much lighter it is at the tips',
    },
    seed: {
      kind: 'number',
      least: 1,
      otherwise: 1,
      about: 'Another number is the same cut on another day',
    },
  },
  example: { top: 0.09, sides: 0.02, parting: 'left', colour: '#5a3a22' },
  async run(model, { full, colour, tips, ...cut }, { png, note }) {
    if (png === undefined) throw new Refusal('There is nothing here that writes a picture');
    const { skin, person: who } = personIn(model, 'This model');
    const surfaces = surfacesOf(model);
    const part = surfaces.findIndex(({ name }) => /skin|body/i.test(name));
    if (part < 0) throw new Refusal('No part of it is called skin or body');
    const joint =
      typeof who.head === 'number'
        ? who.head
        : skin.joints.findIndex(({ name }) => name === who.head);
    const made = styled(meshOf(model, part), skin, joint, cut, {
      color: colour,
      tips,
      cards: 3 * full,
      wide: 0.75 + 0.25 * full,
    });
    note?.(
      `${made.locks.toLocaleString('en')} locks, ${(made.mesh.indices.length / 3).toLocaleString('en')} triangles`,
    );
    const at = surfaces.findIndex(({ name }) => /^hair/i.test(name));
    const textures = [...(model.textures ?? [])];
    let material = surfaces[at];
    /* A head that never had any has no picture of strands. */
    if (material?.shade?.kind !== 'hair') {
      const { hairSurface } = await maker();
      const hex = `#${colour
        .map((x) =>
          Math.round(255 * (x <= 0.0031308 ? x * 12.92 : 1.055 * x ** (1 / 2.4) - 0.055))
            .toString(16)
            .padStart(2, '0'),
        )
        .join('')}`;
      const surface = await hairSurface(hex, png, textures.length);
      textures.push(...surface.textures);
      material = {
        ...surfaces[part]!,
        normalMap: -1,
        ormMap: -1,
        emissiveMap: -1,
        finish: null,
        ...surface.material,
        name: 'hair',
      };
    }
    const single = at < 0 ? null : singleHairs(meshOf(model, at));
    const mesh = single === null ? made.mesh : together(single, made.mesh);
    const own = { ...material, color: colour };
    return {
      ...model,
      textures,
      meshes:
        at < 0 ? [...model.meshes, mesh] : model.meshes.map((one, i) => (i === at ? mesh : one)),
      materials: at < 0 ? [...surfaces, own] : surfaces.map((one, i) => (i === at ? own : one)),
    };
  },
});

const wear = defineStep({
  name: 'wear',
  group: 'people',
  title: 'Something to wear',
  about:
    'A top, trousers or a skirt by its measures, on the body there is: lifted off the skin by its room, hemmed, and held by the bones the skin under it is held by',
  fields: {
    on: {
      kind: 'parts',
      about: 'The skin it goes over: the part called skin or body where left out',
    },
    kind: {
      kind: 'choice',
      of: ['top', 'trousers', 'skirt', 'belt'],
      needed: true,
      about: 'What it is',
    },
    long: {
      kind: 'number',
      least: 0.015,
      most: 1.6,
      unit: 'm',
      needed: true,
      about: 'From the neck down for a top, from the waist for the others: a belt is 0.04',
    },
    sleeves: {
      kind: 'number',
      least: 0,
      most: 0.8,
      unit: 'm',
      otherwise: 0,
      about: 'From the shoulder along the arm',
    },
    neck: {
      kind: 'number',
      least: 0,
      most: 0.2,
      unit: 'm',
      otherwise: 0.035,
      about: 'How far it is open round the neck',
    },
    neckBehind: {
      kind: 'number',
      least: 0,
      most: 0.2,
      unit: 'm',
      about: 'How far it is open behind, where that is less than before or more',
    },
    waist: {
      kind: 'number',
      least: -0.05,
      most: 0.3,
      unit: 'm',
      otherwise: 0.1,
      about: 'How far over the hips trousers and a skirt begin',
    },
    room: {
      kind: 'number',
      least: 0.003,
      most: 0.12,
      unit: 'm',
      otherwise: 0.012,
      about: 'Air between it and the skin',
    },
    flare: {
      kind: 'number',
      least: 0,
      most: 0.6,
      unit: 'm',
      otherwise: 0,
      about: 'How much more of that at its hem',
    },
    hem: {
      kind: 'number',
      least: 0.002,
      most: 0.08,
      unit: 'm',
      otherwise: 0.018,
      about: 'How far its edges are folded in',
    },
    bands: {
      kind: 'number',
      least: 0,
      most: 0.15,
      unit: 'm',
      otherwise: 0,
      about:
        'How wide a band there is at its neck, hem and cuffs, or at its waist: a part by itself, "sweater-bands", to be dyed and knitted otherwise',
    },
    loops: {
      kind: 'flag',
      about:
        'Belt loops on the waist of trousers or a skirt: with its band, or "trousers-bands" by themselves',
    },
    colour: { kind: 'colour', otherwise: '#3b4654', about: 'What it is dyed' },
    bandColour: { kind: 'colour', about: 'What its bands are dyed: as it is where left out' },
    name: { kind: 'text', about: 'What it is called: what it is where left out' },
    keeps: {
      kind: 'flag',
      about: 'Leave the skin under it where it is: for something that is taken off',
    },
  },
  example: { kind: 'top', long: 0.62, sleeves: 0.24, colour: '#7a2f2a' },
  run(
    model,
    {
      on,
      kind,
      long,
      sleeves,
      neck,
      neckBehind = neck,
      waist,
      room,
      flare,
      hem,
      bands,
      loops = false,
      colour,
      bandColour = colour,
      name = kind,
      keeps = false,
    },
    { note },
  ) {
    const { skin, person: who } = personIn(model, 'This model');
    const surfaces = surfacesOf(model);
    const parts =
      on === undefined
        ? [surfaces.findIndex((one) => /skin|body/i.test(one.name))]
        : meant(model, on);
    const [part] = parts;
    if (part === undefined || part < 0)
      throw new Refusal('No part of it is called skin or body', {
        fix: `Say which with "on": ${surfaces.map((one) => one.name).join(', ')}`,
      });
    const seen = meshOf(model, part);
    const body = bodyKept(model.data) ?? seen;
    if (body.joints === undefined)
      throw new Refusal(
        `"${surfaces[part]!.name}" hangs on no bones, so nothing worn on it would move`,
      );
    const {
      mesh,
      bands: band,
      hides,
      holds,
      cloth,
    } = garmentOn(
      body,
      skin,
      who,
      {
        kind,
        long,
        sleeves,
        neck,
        neckBehind,
        waist,
        room,
        flare,
        hem,
        bands,
        loops,
      },
      model.meshes.flatMap((other, i) =>
        i === part ||
        !('joints' in other) ||
        other.joints === undefined ||
        NOT_WORN.test(surfaces[i]!.name)
          ? []
          : [{ mesh: other, goes: goesUnder(surfaces[i]!.name) }],
      ),
    );
    const dyed = (of: MeshData, as: Triple): MeshData => ({
      ...of,
      colors: Float32Array.from(of.colors, (_, i) => as[i % 3]!),
    });
    const own = dyed(mesh, colour);
    const meshes = [...model.meshes];
    let gone = 0;
    /* What it covers is not there any more, of the skin and of what was worn under it. */
    if (!keeps)
      for (const [i, other] of model.meshes.entries()) {
        if (!('joints' in other) || other.joints === undefined) continue;
        if (i !== part && (NOT_WORN.test(surfaces[i]!.name) || !goesUnder(surfaces[i]!.name)))
          continue;
        const covered = new Set(hides(other, i === part ? undefined : TUCKED));
        gone += covered.size;
        if (covered.size === 0) continue;
        const indices: number[] = [];
        for (let t = 0; t < other.indices.length / 3; t += 1)
          if (!covered.has(t))
            for (let k = 0; k < 3; k += 1) indices.push(other.indices[t * 3 + k]!);
        /* One that is all covered keeps a triangle that nobody sees, or it would be no part. */
        meshes[i] = onlyUsed(
          other,
          Uint32Array.from(indices.length > 0 ? indices : other.indices.subarray(0, 3)),
        );
      }
    /* And what of it is still there, at the edge, goes with this from there on in. */
    for (const [i, other] of meshes.entries())
      if (
        i !== part &&
        'joints' in other &&
        other.joints !== undefined &&
        !NOT_WORN.test(surfaces[i]!.name) &&
        goesUnder(surfaces[i]!.name)
      )
        meshes[i] = holds(other);
    note?.(
      `${name}: ${(own.indices.length / 3).toLocaleString('en')} triangles, and ${gone.toLocaleString('en')} under it are taken out`,
    );
    meshes.push(own);
    if (band !== undefined) meshes.push(dyed(band, bandColour));
    const plain = surfaces[part]!;
    const called = freeName(model, name);
    const made = (as: string, color: Triple): DrftMaterial => ({
      ...plain,
      name: as,
      color,
      specular: 0.5,
      roughness: 0.88,
      albedo: -1,
      normalMap: -1,
      ormMap: -1,
      emissiveMap: -1,
      occlusionStrength: 0,
      reflectivity: 0,
      cutout: 0,
      shade: null,
      finish: null,
    });
    return {
      ...model,
      data: [
        ...threadsKept(
          band === undefined
            ? keptBody(model.data, body)
            : threadsKept(keptBody(model.data, body), `${called}-bands`, [1, 1]),
          called,
          kind === 'belt' ? null : [1, 1],
        ),
        ...(cloth === undefined ? [] : packCloth(called, cloth)),
      ],
      meshes,
      materials: [
        ...surfaces,
        made(called, colour),
        ...(band === undefined ? [] : [made(`${called}-bands`, bandColour)]),
      ],
    };
  },
});

const fit = defineStep({
  name: 'fit',
  group: 'people',
  title: 'Fit something stiff',
  about:
    'A holster, a plate, a watch that was put where it goes: hung on the one bone it lies over, so that it never bends, and moved out as one piece until none of it is in the body or in the clothes',
  fields: {
    what: { kind: 'parts', needed: true, about: 'What is fitted' },
    to: { kind: 'text', about: 'The bone it goes with: the one it lies over where left out' },
  },
  example: { what: 'holster' },
  run(model, { what, to }, { note }) {
    const { skin } = personIn(model, 'This model');
    const surfaces = surfacesOf(model);
    const parts = meant(model, what);
    const joint = to === undefined ? undefined : skin.joints.findIndex(({ name }) => name === to);
    if (joint === -1)
      throw new Refusal(`No bone is called "${to}"`, {
        fix: `Say one of ${skin.joints.map(({ name }) => name).join(', ')}`,
      });
    const bodies = model.meshes.filter(
      (one, i): one is MeshData =>
        !parts.includes(i) &&
        'joints' in one &&
        one.joints !== undefined &&
        !NOT_WORN.test(surfaces[i]!.name),
    );
    const meshes = [...model.meshes];
    for (const part of parts) {
      const { mesh, joint: on, moved } = fitted(meshOf(model, part), bodies, joint);
      meshes[part] = mesh;
      note?.(
        `${surfaces[part]!.name}: on ${skin.joints[on]!.name}, ${moved === 0 ? 'where it was put' : `moved out by ${(moved * 1000).toFixed(0)} mm`}`,
      );
    }
    return { ...model, meshes };
  },
});

const hold = defineStep({
  name: 'hold',
  group: 'people',
  title: 'Hold it like the skin',
  about:
    'A part that was made or brought in goes with the bones the skin under it goes with, each corner as the place nearest to it: a shoe, a glove, a garment from somewhere else. What is stiff wants "fit"',
  fields: {
    what: { kind: 'parts', needed: true, about: 'What is held' },
    like: {
      kind: 'parts',
      about: 'What it is held like: everything of them that is skin where left out',
    },
  },
  example: { what: 'shoe' },
  run(model, { what, like }, { note }) {
    personIn(model, 'This model');
    const surfaces = surfacesOf(model);
    const parts = meant(model, what);
    const from = (like === undefined ? model.meshes.map((_, i) => i) : meant(model, like)).filter(
      (i) => {
        const one = model.meshes[i]!;
        return (
          !parts.includes(i) &&
          'joints' in one &&
          one.joints !== undefined &&
          (like !== undefined || /skin|body/i.test(surfaces[i]!.name))
        );
      },
    );
    if (from.length === 0)
      throw new Refusal(
        'There is nothing to hold it like: no part called skin or body goes with bones',
        {
          fix: 'Name one that does with "like"',
        },
      );
    const meshes = [...model.meshes];
    for (const part of parts) {
      meshes[part] = heldLike(
        meshOf(model, part),
        from.map((i) => meshOf(model, i)),
      );
      note?.(`${surfaces[part]!.name}: held like ${from.map((i) => surfaces[i]!.name).join(', ')}`);
    }
    return { ...model, meshes };
  },
});

/** What of somebody is neither skin nor worn. */
const NOT_WORN = /hair|eye|lash|brow|teeth|mouth|tongue|beard/i;
/** How far something that is worn goes in under the edge of what is over it, in metres: farther in it is taken out, and comes through nothing. */
const TUCKED = 0.012;
/** What is of one piece stays whole, however much of it is under something: a boot in a trouser leg, a glove in a sleeve. */
const goesUnder = (name: string): boolean =>
  !/shoe|boot|glove|hands|hat|helm|head|belt|armou?r|plate/i.test(name);

export const PEOPLE_STEPS: readonly Step[] = [person, head, hair, wear, drape, fit, hold];
