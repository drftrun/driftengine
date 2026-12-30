/**
 * Whether a skeleton somebody brought is a person's, and which of its joints is which of ours.
 *
 * Every tool that makes characters names the same twenty joints its own way, and a game whose moves only fit one of them
 * is a game whose artist has to use that tool. So the names are read loosely, sides and all, and what no name says is read
 * from how the joints hang from each other: the spine is whatever stands between the hips and the neck, however many
 * pieces it is in. What this gives up is a skeleton with no names at all, which is said and not guessed at.
 */
import type { Joint } from '@driftengine/drft';
import type { PersonJoints, SideJoints } from '../alive/standing.ts';

/** The joints of a person that every skeleton has by some name or other. */
export const PERSON_JOINTS = [
  'hips',
  'spine',
  'chest',
  'neck',
  'head',
  'leftShoulder',
  'leftUpperArm',
  'leftLowerArm',
  'leftHand',
  'leftFingers',
  'rightShoulder',
  'rightUpperArm',
  'rightLowerArm',
  'rightHand',
  'rightFingers',
  'leftUpperLeg',
  'leftLowerLeg',
  'leftFoot',
  'leftToe',
  'rightUpperLeg',
  'rightLowerLeg',
  'rightFoot',
  'rightToe',
] as const;
/** One of the twenty joints the engine's own movements are told in. */
export type JointName = (typeof PERSON_JOINTS)[number];
const JOINTS = PERSON_JOINTS;
const indexOf = (name: JointName): number => JOINTS.indexOf(name);

type Side = 'left' | 'right' | '';
interface Said {
  readonly side: Side;
  /** What is left of the name with its side, its prefix and its number taken off. */
  readonly word: string;
}

/** Joints that help another one bend and are nobody's elbow. */
const HELPS =
  /twist|roll|helper|share|corrective|pole|ctrl|control|target|nub|socket|weapon|prop|attach|_ik\b|^ik|\bik\b|jiggle|end$|effector/i;

/** A joint's name in words: `mixamorig:LeftUpLeg`, `upperarm_l`, `thigh.R` and `J_Bip_L_UpperArm` alike. */
export function readName(name: string): Said {
  const bare = name
    .replace(/^.*[:|]/, '')
    .replace(/^mixamorig\d*/i, '')
    .replace(
      /^(j_?bip_?|cc_?base_?|def-|org-|mch-|valvebiped\.|bip\d*[ _]?|rig_|bone_|b_(?=[lrc]_))/i,
      '',
    )
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/^([lr])(?=[A-Z])/, '$1 ')
    .replace(/([A-Z])([A-Z][a-z])/g, '$1 $2')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
  let side: Side = '';
  const words = bare.split(' ').filter((one) => {
    if (/^(l|left|lft)$/.test(one)) side = side === '' ? 'left' : side;
    else if (/^(r|right|rgt)$/.test(one)) side = side === '' ? 'right' : side;
    else return !/^(c|center|centre|bip|bone|jnt|joint|\d+)$/.test(one);
    return false;
  });
  let word = words.join('').replace(/\d+$/, '');
  if (side === '') {
    const held = /^(left|right)(.+)$/.exec(word) ?? /^(.+)(left|right)$/.exec(word);
    if (held !== null) {
      const [, a, b] = held as unknown as [string, string, string];
      side = (a === 'left' || a === 'right' ? a : b) as Side;
      word = a === 'left' || a === 'right' ? b : a;
    }
  }
  return { side, word };
}

type Part = 'shoulder' | 'arm' | 'forearm' | 'hand' | 'upleg' | 'leg' | 'foot' | 'toe';
const LIMBS: Readonly<Record<Part, RegExp>> = {
  shoulder: /^(shoulder|clavicle|collar|collarbone)$/,
  arm: /^(arm|upperarm|uparm|armupper|shldr|shldrbend|bicep|humerus)$/,
  forearm: /^(forearm|lowerarm|loarm|armlower|elbow|forearmbend|radius)$/,
  hand: /^(hand|wrist|palm)$/,
  upleg: /^(upleg|upperleg|thigh|legupper|thighbend|femur|hip)$/,
  leg: /^(leg|lowerleg|loleg|calf|shin|knee|leglower|tibia)$/,
  foot: /^(foot|ankle)$/,
  toe: /^(toe|toes|toebase|ball|football)$/,
};
const OURS: Readonly<Record<Part, (side: 'left' | 'right') => JointName>> = {
  shoulder: (side) => `${side}Shoulder`,
  arm: (side) => `${side}UpperArm`,
  forearm: (side) => `${side}LowerArm`,
  hand: (side) => `${side}Hand`,
  upleg: (side) => `${side}UpperLeg`,
  leg: (side) => `${side}LowerLeg`,
  foot: (side) => `${side}Foot`,
  toe: (side) => `${side}Toe`,
};

/** One joint of a finger: how far along it is, from 1, and whether it is the thumb's. */
export interface Finger {
  readonly joint: number;
  readonly side: 'left' | 'right';
  readonly along: number;
  readonly thumb: boolean;
}

/** Which of a skeleton's joints is which of a person's, and what was not found. */
export interface Named {
  /** For each of our joints, theirs, or -1 where they have none. */
  readonly theirs: Int16Array;
  readonly fingers: readonly Finger[];
  /** Ours that a body cannot do without and that were not found. Empty is a person. */
  readonly missing: readonly JointName[];
}

const NEEDED: readonly JointName[] = [
  'hips',
  'head',
  'leftUpperArm',
  'leftLowerArm',
  'leftHand',
  'rightUpperArm',
  'rightLowerArm',
  'rightHand',
  'leftUpperLeg',
  'leftLowerLeg',
  'leftFoot',
  'rightUpperLeg',
  'rightLowerLeg',
  'rightFoot',
];

/**
 * How many letters every joint's name begins with that say whose it is and not what it is: some tools put the file's whole
 * name before each, `walker_003_spine_01`. Cut at the last sign between words, so that no joint loses part of its own.
 */
function sharedPrefix(names: readonly string[]): number {
  const [first = ''] = names;
  let same = names.length < 4 ? 0 : first.length;
  for (const one of names) {
    let k = 0;
    while (k < same && one[k] === first[k]) k += 1;
    same = k;
  }
  return Math.max(0, first.slice(0, same).search(/[_:. -][^_:. -]*$/) + 1);
}

/** Read a skeleton somebody brought by the names of its joints, whichever tool named them. */
export function nameJoints(joints: readonly Joint[]): Named {
  const theirs = new Int16Array(JOINTS.length).fill(-1);
  const shared = sharedPrefix(joints.map((one) => one.name));
  const said = joints.map((one) => readName(one.name.slice(shared)));
  const helps = joints.map((one) => HELPS.test(one.name));
  const set = (name: JointName, joint: number): void => {
    if (theirs[indexOf(name)] === -1) theirs[indexOf(name)] = joint;
  };
  const first = (pattern: RegExp): number =>
    said.findIndex((one, i) => !helps[i] && one.side === '' && pattern.test(one.word));

  for (const [part, pattern] of Object.entries(LIMBS) as [Part, RegExp][])
    for (const [i, one] of said.entries())
      if (!helps[i] && one.side !== '' && pattern.test(one.word)) set(OURS[part](one.side), i);
  /* A hip and a thigh are both named by whoever has a joint for each: the thigh is the one the shin hangs from. */
  for (const side of ['left', 'right'] as const) {
    const shin = theirs[indexOf(`${side}LowerLeg`)] as number;
    const over = shin < 0 ? -1 : (joints[shin] as Joint).parent;
    if (over >= 0 && LIMBS.upleg.test((said[over] as Said).word) && !helps[over])
      theirs[indexOf(`${side}UpperLeg`)] = over;
  }
  /* Where a collar bone and a shoulder are both named and no upper arm is, the shoulder is the upper arm. */
  for (const side of ['left', 'right'] as const) {
    if (theirs[indexOf(`${side}UpperArm`)] !== -1) continue;
    const shoulder = said.findIndex(
      (one, i) => !helps[i] && one.side === side && one.word === 'shoulder',
    );
    if (shoulder === -1) continue;
    theirs[indexOf(`${side}UpperArm`)] = shoulder;
    const collar = said.findIndex(
      (one, i) => !helps[i] && one.side === side && /^(clavicle|collar|collarbone)$/.test(one.word),
    );
    theirs[indexOf(`${side}Shoulder`)] = collar;
  }

  const up = (i: number): number[] => {
    const line: number[] = [];
    for (let at = i; at >= 0; at = (joints[at] as Joint).parent) line.push(at);
    return line;
  };
  const head = first(/^(head|skull)$/);
  if (head !== -1) set('head', head);
  let hips = first(/^(hips|hip|pelvis)$/);
  const [left, right] = [
    theirs[indexOf('leftUpperLeg')] as number,
    theirs[indexOf('rightUpperLeg')] as number,
  ];
  /* With no name for it, the hips are where the two legs and the spine meet. */
  if (hips === -1 && left !== -1 && right !== -1) {
    const line = new Set(up(right));
    hips = up(left).find((one) => one !== left && line.has(one)) ?? -1;
  }
  if (hips !== -1) set('hips', hips);
  if (head !== -1 && hips !== -1) {
    const line = up(head);
    const between = line
      .slice(1, line.indexOf(hips) === -1 ? 1 : line.indexOf(hips))
      .reverse()
      .filter((one) => !helps[one]);
    const necks = between.filter((one) => /neck/.test((said[one] as Said).word));
    if (necks.length > 0) set('neck', necks[0] as number);
    const spine = between.filter((one) => !necks.includes(one));
    /* The chest is the piece the arms hang from, and what is above that is a neck nobody called one. */
    const arm =
      theirs[indexOf('leftShoulder')] === -1
        ? theirs[indexOf('leftUpperArm')]
        : theirs[indexOf('leftShoulder')];
    const held =
      arm === undefined || arm === -1
        ? -1
        : (up(arm)
            .slice(1)
            .find((one) => spine.includes(one)) ?? -1);
    const chest = held === -1 ? spine.at(-1) : held;
    if (chest !== undefined) {
      set('chest', chest);
      if (chest !== spine[0]) set('spine', spine[0] as number);
      const above = spine[spine.indexOf(chest) + 1];
      if (necks.length === 0 && above !== undefined) set('neck', above);
    }
  }

  const fingers: Finger[] = [];
  for (const side of ['left', 'right'] as const) {
    const hand = theirs[indexOf(`${side}Hand`)] as number;
    if (hand === -1) continue;
    for (let i = hand + 1; i < joints.length; i += 1) {
      const line = up(i);
      const at = line.indexOf(hand);
      if (at < 1 || helps[i]) continue;
      const names = line.slice(0, at).map((one) => (joints[one] as Joint).name.toLowerCase());
      /* A bone inside the palm is not one that curls. */
      const along = names.filter((one) => !/metacarpal|palm|carpal/.test(one)).length;
      if (along > 0 && !/metacarpal|palm|carpal/.test(names[0] as string))
        fingers.push({ joint: i, side, along, thumb: names.some((one) => one.includes('thumb')) });
    }
  }
  return { theirs, fingers, missing: NEEDED.filter((name) => theirs[indexOf(name)] === -1) };
}

/**
 * Which joint of a skeleton is which part of a person, by their names, whatever tool made it. Throws with what is missing where it is
 * nobody's: a hand that is told by hand is told by its name, `{ ...personOf(joints), head: 'Bip01 Head' }`.
 */
export function personOf(joints: readonly Joint[]): PersonJoints {
  const { theirs, missing } = nameJoints(joints);
  if (missing.length > 0)
    throw new Error(
      `this skeleton of ${joints.length} joints is not understood as a person's: it has no ${missing.join(', ')}. It has ${joints
        .slice(0, 12)
        .map(({ name }) => name)
        .join(', ')}`,
    );
  const at = (name: JointName): number => theirs[indexOf(name)] as number;
  const side = (name: 'left' | 'right'): SideJoints => {
    const foot = at(`${name}Foot`);
    const toe = at(`${name}Toe`);
    return {
      upperArm: at(`${name}UpperArm`),
      forearm: at(`${name}LowerArm`),
      hand: at(`${name}Hand`),
      thigh: at(`${name}UpperLeg`),
      shin: at(`${name}LowerLeg`),
      foot,
      /* A foot in one piece has something at its end all the same, or is its own. */
      toe:
        toe >= 0
          ? toe
          : Math.max(
              foot,
              joints.findIndex(({ parent }) => parent === foot),
            ),
    };
  };
  const head = at('head');
  const neck = at('neck');
  return {
    head,
    neck: neck >= 0 ? neck : (joints[head] as Joint).parent,
    left: side('left'),
    right: side('right'),
  };
}
