/**
 * Animations made by hand: a person posed bone by bone at moments of a clip, and the clip played between them.
 *
 * The bones are drawn over the view. A press on one picks it, and its turn is set here by number; a hand, a foot or the
 * head is dragged where it should be, and the arm, the leg or the neck follows. Every change is a key at the playhead.
 */
import {
  JOINTS,
  LIMBS,
  PARENT,
  bodyLimits,
  keepBut,
  ordinaryRig,
  degreesFrom,
  idFrom,
  lookAt,
  MOTIONS,
  animationOfMotion,
  mirroredTurns,
  motionTurns,
  noTurns,
  reach,
  touches,
  turnsAt,
} from '@driftengine/game';
import type { AnimationData, Ease, EditPath, Placed, Triple } from '@driftengine/game';
import type { JointLimits } from '@driftengine/animation';
import {
  cutAfter,
  cutBefore,
  mixed,
  moveNow,
  morphNow,
  movedKey,
  withMorphKey,
  withoutMorphKey,
  turnsNow,
  withEase,
  withKey,
  withPose,
  withoutKey,
} from '../animating/keys.ts';
import { PLACES, placeOf, restAt, withRest, withRestAs } from '../animating/rests.ts';
import type { Place } from '../animating/rests.ts';
import type { Side } from '../animating/keys.ts';
import type { Limb, MotionAsked, MotionMade } from '../animating/animator.ts';
import { LIMBS_THAT_LAND, jerksIn } from '../animating/animator.ts';
import type { Session } from '../session.ts';
import { fill, h } from '../ui/dom.ts';
import { icon } from '../ui/icons.ts';
import type { IconName } from '../ui/icons.ts';
import { askName, confirmFirst, openDialog, openMenu, tell, under } from '../ui/popover.ts';
import type { MenuEntry } from '../ui/popover.ts';
import { choiceField, numberField, row, toggleField } from '../ui/controls.ts';
import { inWorld, outOfWorld } from '../viewport/bones.ts';
import type { BonesCalls } from '../viewport/bones.ts';

export interface AnimationCalls {
  /** Show an animation on somebody at a moment of it, or let them be as the file has them. */
  readonly show: (
    pose: { readonly thing: string; readonly animation: string; readonly seconds: number } | null,
  ) => void;
  /** Which bone is picked, and the bones drawn over the view with what a press and a drag on them do, or none. */
  readonly bones: (picked: string | null, calls: BonesCalls | null) => void;
  /** Whether a model's skeleton is a person's, once it is read: null until then. */
  readonly human: (path: string) => boolean | null;
  /** The clips of the project's models whose skeleton is a person's, each by its file and its name. */
  readonly clips: () => readonly { readonly path: string; readonly clip: string }[];
  /** One of those as an animation of a person's bones. */
  readonly fromClip: (path: string, clip: string, name: string) => AnimationData | null;
  /** The names of a thing's model's morph targets: its face's smile and blink. */
  readonly shapes: (thing: string) => readonly string[];
  /** Work a movement out the way somebody real does it. */
  readonly animate: (asked: MotionAsked) => Promise<MotionMade>;
  /** Paint how much each bone of a thing's model moves it. */
  readonly paint: (thing: string, path: string) => void;
  /** Give a thing's model a skeleton, where it has none. */
  readonly rig: (id: string, path: string) => void;
  /** Bring somebody into the middle of the view, near. */
  readonly focus: (thing: string) => void;
  /** A person's joints as last drawn. */
  readonly joints: (
    thing: string,
  ) => { readonly placed: Placed; readonly world: Float32Array } | null;
}

const EASES: readonly { readonly value: Ease; readonly label: string }[] = [
  { value: 'linear', label: 'At one speed' },
  { value: 'in', label: 'Starting slowly' },
  { value: 'out', label: 'Ending slowly' },
  { value: 'both', label: 'Slow at both ends' },
  { value: 'hold', label: 'Not at all, then at once' },
];

/** A person's limits, made the first time a pose is looked at, and what was found of the last one. */
let limits: JointLimits | null = null;
let pastOf: {
  readonly data: AnimationData | null;
  readonly at: number;
  readonly degrees: number[];
} = {
  data: null,
  at: 0,
  degrees: [],
};

/** How deep a bone is from the hips, for the list. */
const depthOf = (j: number): number => (PARENT[j] === -1 ? 0 : 1 + depthOf(PARENT[j] as number));
const SAID = (name: string): string =>
  name.replace(/([A-Z])/g, ' $1').replace(/^./, (one) => one.toUpperCase());
const round = (value: number): number => Math.round(value * 100) / 100;
/** How a foot that comes down on its sole is told from one that kicks, in the list of what lands. */
const STAMPS = ' on its sole';

export function animationPanel(
  session: Session,
  calls: AnimationCalls,
): {
  readonly element: HTMLElement;
  readonly tools: HTMLElement;
  choose(id: string): void;
  enter(): void;
  leave(): void;
} {
  const body = h('div', { class: 'timeline animating' });
  const tools = h('div', { class: 'tools' });
  let id: string | null = Object.keys(session.project.animations)[0] ?? null;
  let at = 0;
  let bone: string | null = null;
  let picked: { readonly bone: string; readonly side: Side; readonly index: number } | null = null;
  let running = 0;
  let open = false;
  const scale = 160;
  let copied: Record<string, Triple> | null = null;
  /** Whether a limb that is dragged keeps to how far its joints go. */
  let keeps = true;

  const data = (): AnimationData | undefined =>
    id === null ? undefined : session.project.animations[id];

  /** Whom it is shown on: whoever is picked and can do it, or the first in the scene who can. */
  const target = (): string | null => {
    const one = data();
    const scene =
      session.project.scenes[session.place[1] as string] ??
      session.project.prefabs[session.place[1] as string];
    if (one === undefined || scene === undefined) return null;
    const fits = (key: string): boolean => {
      const components = scene.entities[key]?.components ?? {};
      return one.skeleton === 'person'
        ? components['person'] !== undefined
        : components['model']?.['file'] === one.skeleton;
    };
    return session.selection.find(fits) ?? Object.keys(scene.entities).find(fits) ?? null;
  };

  const save = (label: string, made: AnimationData, merge?: string): void => {
    if (id === null) return;
    session.change({
      label,
      edits: [{ set: ['animations', id], to: made }],
      ...(merge === undefined ? {} : { merge }),
    });
  };

  /** Whom the view last went to, so that it goes once to each and then is left where somebody puts it. */
  let shownOn: string | null = null;

  const show = (): void => {
    const thing = target();
    if (open && thing !== null && thing !== shownOn) {
      shownOn = thing;
      calls.focus(thing);
    }
    if (!open || id === null || thing === null) {
      calls.show(null);
      calls.bones(null, null);
      return;
    }
    calls.show({ thing, animation: id, seconds: at });
    calls.bones(bone, data()?.skeleton === 'person' ? boneCalls : null);
  };

  /** How far a person's joints go, but for those this animation lets go of. */
  const ends = (one: AnimationData): JointLimits => {
    limits ??= bodyLimits(ordinaryRig(), 'hard');
    keepBut(limits, 'hard', one.free);
    return limits;
  };
  /** How far past its end a bone is at the playhead, in degrees, or nought. */
  const pastEnd = (one: AnimationData, name: string): number => {
    const j = (JOINTS as readonly string[]).indexOf(name);
    if (j < 0 || one.skeleton !== 'person' || one.free?.includes(name) === true) return 0;
    if (pastOf.data !== one || pastOf.at !== at) {
      const own = noTurns(JOINTS.length);
      turnsAt(one, at, JOINTS, own, [0, 0, 0]);
      const kept = ends(one);
      pastOf = { data: one, at, degrees: own.map((q, k) => kept.pastOf(k, q)) };
    }
    const far = pastOf.degrees[j] as number;
    /* What evening a movement leaves of it is nothing anybody sees. */
    return far > 3 ? far : 0;
  };

  /** A joint dragged in the view: the limb it ends reaches for it, a head looks at it. */
  const boneCalls: BonesCalls = {
    seen: () => {
      const thing = target();
      const seen = thing === null ? null : calls.joints(thing);
      if (seen === null) return null;
      const { placed, world } = seen;
      return {
        names: JOINTS,
        parents: PARENT,
        at: (j) =>
          inWorld(
            world,
            placed.at[j * 3] as number,
            placed.at[j * 3 + 1] as number,
            placed.at[j * 3 + 2] as number,
          ),
      };
    },
    pick: (name) => {
      bone = name;
      draw();
    },
    drags: (name) => LIMBS[name] !== undefined || name === 'head' || name === 'neck',
    past: (name) => {
      const one = data();
      return one === undefined ? 0 : pastEnd(one, name);
    },
    drag: (name, to, done) => {
      const one = data();
      const thing = target();
      const seen = thing === null ? null : calls.joints(thing);
      if (one === undefined || seen === null) return;
      const own = noTurns(JOINTS.length);
      const move: Triple = [0, 0, 0];
      turnsAt(one, at, JOINTS, own, move);
      const where = outOfWorld(seen.world, to);
      const limb = LIMBS[name];
      const within = keeps ? ends(one) : undefined;
      /* A hand is turned as well where its wrist would not go the way it was. */
      const moved =
        limb === undefined ? [name] : within === undefined ? [...limb] : [...limb, name];
      if (limb === undefined) lookAt(seen.placed, own, name, where, within);
      else reach(seen.placed, own, limb[0], limb[1], name, where, within);
      let made = one;
      for (const each of moved) {
        const j = (JOINTS as readonly string[]).indexOf(each);
        made = withKey(made, each, 'turn', at, degreesFrom(own[j] as ArrayLike<number>));
      }
      save(`Move ${SAID(name).toLowerCase()}`, made, `animation/${id}/${name}`);
      if (done) session.doc.seal();
    },
  };

  /** A new animation: what it is called, and what it begins from: standing, a motion of the engine, or a clip of a model. */
  const make = (): void => {
    const field = h('input', {
      class: 'field',
      attrs: { value: 'Wave', 'aria-label': 'What it is', maxlength: 80 },
    });
    const begins = [
      { value: 'stand', label: 'Standing' },
      ...Object.keys(MOTIONS)
        .filter((one) => one !== 'stand')
        .map((one) => ({
          value: `motion:${one}`,
          label: `The engine’s ${SAID(one).toLowerCase()}`,
        })),
      ...calls.clips().map(({ path, clip }) => ({
        value: `clip:${path}:${clip}`,
        label: `${clip}, from ${path.replace('assets/', '')}`,
      })),
    ];
    let from = 'stand';
    const create = (): void => {
      const name = field.value.trim();
      if (name === '') return;
      open.close();
      const scene = session.project.scenes[session.place[1] as string];
      const picked0 = session.selection[0];
      const model =
        picked0 === undefined ? undefined : scene?.entities[picked0]?.components?.['model'];
      /* A model whose skeleton is no person's is animated bone by bone; anybody else, as every person is. */
      const own =
        typeof model?.['file'] === 'string' && model['file'] !== '' ? model['file'] : null;
      const skeleton = own !== null && calls.human(own) === false ? own : 'person';
      const made = idFrom(name, session.project.animations);
      const begun: AnimationData = { name, length: 2, loop: true, skeleton, bones: {} };
      const [kind, ...rest] = from.split(':');
      const standing = skeleton === 'person' ? motionTurns('stand') : null;
      const animation =
        skeleton !== 'person'
          ? begun
          : kind === 'motion'
            ? (animationOfMotion(rest[0] as string, name) ?? begun)
            : kind === 'clip'
              ? (calls.fromClip(rest.slice(0, -1).join(':'), rest.at(-1) as string, name) ?? begun)
              : standing === null
                ? begun
                : withPose(begun, 0, standing);
      session.change({
        label: `Add ${name}`,
        edits: [{ set: ['animations', made], to: animation }],
      });
      id = made;
      at = 0;
      draw();
    };
    field.addEventListener('keydown', (event) => {
      if (event.key !== 'Enter' || event.isComposing) return;
      event.preventDefault();
      create();
    });
    const open = openDialog(
      'New animation',
      h(
        'div',
        { class: 'rows' },
        row({ label: 'What it is', help: 'Its name' }, field),
        row(
          { label: 'It begins from', help: 'Keys to change, or none' },
          choiceField(from, begins, 'It begins from', (value) => (from = value)),
        ),
      ),
      {
        actions: [
          h('button', { class: 'button', on: { click: () => open.close() } }, 'Cancel'),
          h('button', { class: 'button is-main', on: { click: create } }, 'Create'),
        ],
      },
    );
    field.focus();
    field.select();
  };

  /** Its time dealt out evenly: the same poses, some of them sooner or later, so that it gathers speed and loses it again. */
  const evenOut = async (one: AnimationData): Promise<void> => {
    const key = id;
    if (key === null) return;
    try {
      const { data: made } = await calls.animate({ name: one.name, from: one, even: true });
      if (session.project.animations[key] !== one)
        return tell('It was changed while this was worked out, so it was left as you have it.');
      session.change({
        label: `Even out ${one.name}`,
        edits: [{ set: ['animations', key], to: made }],
      });
      if (jerksIn(made) !== null)
        tell(
          'It is as even as its poses allow. Move the two about it farther apart for more of it.',
        );
    } catch (error) {
      tell(error instanceof Error ? error.message : String(error));
    }
  };

  /** This animation done again the way recorded people move, with what lands at the playhead kept where it is. */
  const likeSomebody = (one: AnimationData): void => {
    const key = id;
    if (key === null) return;
    let natural = 1;
    let lands = 'none';
    let kind = 'does';
    const go = h(
      'button',
      { class: 'button is-main', on: { click: () => void create() } },
      'Do it',
    );
    const create = async (): Promise<void> => {
      go.disabled = true;
      go.textContent = 'Working it out…';
      try {
        const { data: made, findings } = await calls.animate({
          name: one.name,
          from: one,
          natural,
          struck: kind !== 'does',
          falls: kind === 'falls',
          ...(lands === 'none'
            ? {}
            : {
                lands: {
                  limb: lands.replace(STAMPS, '') as Limb,
                  at: Math.round(at * 60),
                  stamps: lands.endsWith(STAMPS),
                },
              }),
        });
        open.close();
        /* Whoever went on changing it while it was worked out keeps what they changed. */
        if (session.project.animations[key] !== one)
          return tell('It was changed while this was worked out, so it was left as you have it.');
        session.change({
          label: `Do ${one.name} like a person`,
          edits: [{ set: ['animations', key], to: made }],
        });
        if (findings.length > 0) tell(findings.map((found) => found.says).join(' '));
      } catch (error) {
        open.close();
        tell(error instanceof Error ? error.message : String(error));
      }
    };
    const open = openDialog(
      'Do it like a person',
      h(
        'div',
        { class: 'rows' },
        row(
          {
            label: 'How much',
            help: 'From 0, as it is with its joints looked after, to 1, the way recorded people do it',
          },
          numberField(
            natural,
            { label: 'How much', min: 0, max: 1, step: 0.1 },
            (value) => (natural = value),
          ),
        ),
        row(
          {
            label: 'What it is',
            help: 'Whoever is hit or knocked down does not ease into it: it has hold of them at once',
          },
          choiceField(
            kind,
            [
              { value: 'does', label: 'Something they do' },
              { value: 'taken', label: 'A blow they take or guard' },
              { value: 'falls', label: 'Being knocked down' },
            ],
            'What it is',
            (value) => (kind = value),
          ),
        ),
        row(
          {
            label: 'What lands here',
            help: 'A hand or a foot that has to be just where it is at the playhead: a blow, a kick, a catch',
          },
          choiceField(
            lands,
            [
              { value: 'none', label: 'Nothing' },
              ...LIMBS_THAT_LAND.flatMap((limb) => {
                const label = `${limb.replace(/^./, (a) => a.toUpperCase())}, at ${round(at)} s`;
                const one = { value: limb as string, label };
                return limb.endsWith('foot')
                  ? [one, { value: `${limb}${STAMPS}`, label: `${label}, stamping` }]
                  : [one];
              }),
            ],
            'What lands here',
            (value) => (lands = value),
          ),
        ),
      ),
      {
        actions: [
          h('button', { class: 'button', on: { click: () => open.close() } }, 'Cancel'),
          go,
        ],
      },
    );
  };

  /** Another animation of the same bones mixed into this one, by as much as is chosen, as an animation of its own. */
  const mixWith = (one: AnimationData): void => {
    const others = Object.entries(session.project.animations).filter(
      ([key, each]) => key !== id && each.skeleton === one.skeleton,
    );
    if (others.length === 0) return tell('Make another animation for the same bones first.');
    let other = others[0]?.[0] as string;
    let amount = 0.5;
    const create = (): void => {
      const second = session.project.animations[other];
      if (second === undefined) return;
      open.close();
      const name = `${one.name} and ${second.name}`;
      const made = idFrom(name, session.project.animations);
      const names =
        one.skeleton === 'person'
          ? JOINTS
          : [...new Set([...Object.keys(one.bones), ...Object.keys(second.bones)])];
      session.change({
        label: `Mix ${one.name} and ${second.name}`,
        edits: [{ set: ['animations', made], to: mixed(one, second, amount, names, name) }],
      });
      id = made;
      draw();
    };
    const open = openDialog(
      `Mix into ${one.name}`,
      h(
        'div',
        { class: 'rows' },
        row(
          { label: 'Mixed with', help: 'Another animation of the same bones' },
          choiceField(
            other,
            others.map(([key, each]) => ({ value: key, label: each.name })),
            'Mixed with',
            (value) => (other = value),
          ),
        ),
        row(
          { label: 'How much of it', help: '0 is this one, 1 the other' },
          numberField(
            amount,
            { min: 0, max: 1, step: 0.05, label: 'How much of it' },
            (value) => (amount = value),
          ),
        ),
      ),
      {
        actions: [
          h('button', { class: 'button', on: { click: () => open.close() } }, 'Cancel'),
          h('button', { class: 'button is-main', on: { click: create } }, 'Make it'),
        ],
      },
    );
  };

  const move = (to: number): void => {
    const one = data();
    at = Math.max(0, Math.min(one?.length ?? 0, round(to)));
    draw();
  };

  const play = (): void => {
    if (running !== 0) {
      cancelAnimationFrame(running);
      running = 0;
      draw();
      return;
    }
    let last = performance.now();
    const step = (now: number): void => {
      const one = data();
      if (one === undefined || !open) {
        running = 0;
        return;
      }
      at = (at + (now - last) / 1000) % Math.max(0.01, one.length);
      last = now;
      show();
      clock.textContent = `${at.toFixed(2)} s`;
      head.style.left = `${at * scale}px`;
      running = requestAnimationFrame(step);
    };
    running = requestAnimationFrame(step);
    draw();
  };

  const clock = h('span', { class: 'clock' });
  const head = h('div', { class: 'playhead' });

  const drawTools = (): void => {
    const one = data();
    const choose: HTMLButtonElement = h(
      'button',
      {
        class: 'button is-small',
        on: {
          click: () =>
            openMenu(under(choose), [
              ...Object.entries(session.project.animations).map(([key, each]): MenuEntry => ({
                label: each.name,
                hint:
                  each.skeleton === 'person' ? 'For people' : each.skeleton.replace('assets/', ''),
                checked: key === id,
                act: () => ((id = key), (at = 0), draw()),
              })),
              ...(Object.keys(session.project.animations).length > 0 ? (['line'] as const) : []),
              { label: 'New animation…', icon: 'add', act: make },
              ...(one === undefined || id === null
                ? []
                : ([
                    {
                      label: 'Cut what is before the playhead',
                      icon: 'cut',
                      act: () => (save('Cut its beginning', cutBefore(one, at)), move(0)),
                    },
                    {
                      label: 'Cut what is after the playhead',
                      icon: 'cut',
                      act: () => save('Cut its end', cutAfter(one, at)),
                    },
                    { label: 'Mix another into it…', icon: 'mirror', act: () => mixWith(one) },
                    ...(one.skeleton === 'person'
                      ? [
                          {
                            label: 'Do it like a person…',
                            icon: 'person',
                            act: () => likeSomebody(one),
                          } satisfies MenuEntry,
                          {
                            label: 'Even out its time',
                            icon: 'gauge',
                            act: () => void evenOut(one),
                          } satisfies MenuEntry,
                        ]
                      : []),
                    'line',
                    {
                      label: 'Delete…',
                      icon: 'delete',
                      danger: true,
                      act: () =>
                        void confirmFirst(
                          `Delete ${one.name}?`,
                          'Undo brings it back.',
                          'Delete',
                        ).then((yes) => {
                          if (!yes || id === null) return;
                          session.change({
                            label: `Delete ${one.name}`,
                            edits: [{ remove: ['animations', id] }],
                          });
                        }),
                    },
                  ] satisfies MenuEntry[])),
            ]),
        },
      },
      one?.name ?? 'Animations',
      icon('down', 13),
    );
    fill(
      tools,
      choose,
      one === undefined
        ? null
        : [
            h(
              'button',
              {
                class: 'tool',
                title: running === 0 ? 'Play it (space)' : 'Stop',
                attrs: { 'aria-pressed': String(running !== 0) },
                on: { click: play },
              },
              icon(running === 0 ? 'play' : 'pause'),
            ),
            clock,
            numberField(
              one.length,
              { min: 0.1, max: 600, step: 0.1, unit: 's', label: 'Length' },
              (value, live) => {
                save('Change its length', { ...one, length: value }, `animation/${id}/length`);
                if (!live) session.doc.seal();
              },
            ),
            toggleField(one.loop === true, 'Begins again at its end', (loop) =>
              save(loop ? 'Loop it' : 'Play it once', { ...one, loop }),
            ),
          ],
      bareModel(),
    );
    clock.textContent = `${at.toFixed(2)} s`;
  };

  /** A button that gives the picked model a skeleton where it has none, and paints its skin where it has one. */
  const bareModel = (): HTMLElement | null => {
    const picked0 = session.selection[0];
    const file =
      picked0 === undefined
        ? undefined
        : session.entities[picked0]?.components?.['model']?.['file'];
    if (picked0 === undefined || typeof file !== 'string' || file === '') return null;
    if (calls.human(file) !== null)
      return h(
        'button',
        {
          class: 'button is-small',
          title: 'How much each bone moves each point of it, painted over it',
          on: { click: () => calls.paint(picked0, file) },
        },
        icon('brush', 13),
        'Paint its weights…',
      );
    return h(
      'button',
      {
        class: 'button is-small',
        title: 'A person’s skeleton laid in it, to move to its joints and bind',
        on: { click: () => calls.rig(picked0, file) },
      },
      icon('body', 13),
      'Give it a skeleton…',
    );
  };

  const draw = (): void => {
    /* The one shown, or the first there is where it is gone or there was none when this was made. */
    if (id === null || session.project.animations[id] === undefined) {
      id = Object.keys(session.project.animations)[0] ?? null;
      at = 0;
    }
    drawTools();
    const one = data();
    if (one === undefined || id === null) {
      fill(
        body,
        h(
          'div',
          { class: 'blank' },
          h(
            'p',
            null,
            'An animation is somebody posed at moments, and moved between them: a wave, a dance, a fall. Made for people, every person and every model with a person’s skeleton can do it.',
          ),
          h(
            'button',
            { class: 'button', on: { click: () => void make() } },
            icon('add', 14),
            'New animation',
          ),
        ),
      );
      show();
      return;
    }
    const thing = target();
    const person = one.skeleton === 'person';
    const names: readonly string[] = person ? JOINTS : Object.keys(one.bones);
    const width = one.length * scale + 40;
    const ruler = h(
      'div',
      { class: 'ruler', style: `width:${width}px` },
      Array.from({ length: Math.floor(one.length / 0.5) + 1 }, (_, i) =>
        h('span', { style: `left:${i * 0.5 * scale}px` }, i * 0.5),
      ),
    );
    const scrub = (event: PointerEvent): void =>
      move((event.clientX - ruler.getBoundingClientRect().left) / scale);
    ruler.addEventListener('pointerdown', (event) => {
      if (event.button !== 0) return;
      ruler.setPointerCapture(event.pointerId);
      scrub(event);
      ruler.addEventListener('pointermove', scrub);
      ruler.addEventListener('pointerup', () => ruler.removeEventListener('pointermove', scrub), {
        once: true,
      });
    });
    const lanes = names.map((name) => {
      const track = one.bones[name] ?? {};
      const lane = h('div', {
        class: `lane${name === bone ? ' is-on' : ''}`,
        style: `width:${width}px`,
      });
      for (const side of ['turn', 'move'] as const)
        (track[side] ?? []).forEach((key, index) => {
          const mark = h('button', {
            class: `key${side === 'move' ? ' is-move' : ''}${picked?.bone === name && picked.side === side && picked.index === index ? ' is-on' : ''}`,
            style: `left:${key.at * scale}px`,
            title: `${SAID(name)} at ${key.at} s. Drag it to another moment; with Alt, a copy`,
          });
          /* A press picks it and goes to it; a drag moves it to another moment, or with Alt leaves a copy there. */
          mark.addEventListener('pointerdown', (event) => {
            if (event.button !== 0) return;
            event.stopPropagation();
            if (event.isTrusted) mark.setPointerCapture(event.pointerId);
            const from = event.clientX;
            let to = key.at;
            const drag = (now: PointerEvent): void => {
              to = round(Math.max(0, Math.min(one.length, key.at + (now.clientX - from) / scale)));
              mark.style.left = `${to * scale}px`;
            };
            mark.addEventListener('pointermove', drag);
            mark.addEventListener(
              'pointerup',
              (up) => {
                mark.removeEventListener('pointermove', drag);
                bone = name;
                if (Math.abs(to - key.at) < 0.005) {
                  picked = { bone: name, side, index };
                  move(key.at);
                  return;
                }
                const made = movedKey(one, name, side, index, to, up.altKey);
                picked = { bone: name, side, index: made.index };
                at = to;
                save(up.altKey ? 'Copy a key' : 'Move a key', made.data);
              },
              { once: true },
            );
          });
          lane.append(mark);
        });
      return lane;
    });
    /* What it says as it passes a moment, for rules to wait for: pressed, it is taken away. */
    const messages = h(
      'div',
      { class: 'lane', style: `width:${width}px` },
      (one.events ?? []).map((event, index) =>
        h(
          'button',
          {
            class: 'key is-message',
            style: `left:${event.at * scale}px`,
            title: `Says ${event.message} at ${event.at} s. Press to take it away`,
            on: {
              click: () =>
                save(`Take ${event.message} away`, {
                  ...one,
                  events: (one.events ?? []).filter((_, i) => i !== index),
                }),
            },
          },
          h('span', null, event.message),
        ),
      ),
    );
    /* A row for each shape its model has, or that the animation keys. */
    const shapeNames = [
      ...new Set([
        ...(thing === null ? [] : calls.shapes(thing)),
        ...Object.keys(one.morphs ?? {}),
      ]),
    ];
    const shapeLanes = shapeNames.map((shape) =>
      h(
        'div',
        { class: 'lane', style: `width:${width}px` },
        (one.morphs?.[shape] ?? []).map((key, index) =>
          h('button', {
            class: 'key is-move',
            style: `left:${key.at * scale}px`,
            title: `${shape} at ${key.at} s is ${key.value}. Press to take it away`,
            on: {
              click: () => save(`Take a key of ${shape} away`, withoutMorphKey(one, shape, index)),
            },
          }),
        ),
      ),
    );
    const shapeList = shapeNames.map((shape) =>
      h('div', { class: 'track-name bone-name' }, h('span', null, `Shape: ${shape}`)),
    );
    const list = names.map((name) => {
      const j = (JOINTS as readonly string[]).indexOf(name);
      const keyed = one.bones[name] !== undefined;
      return h(
        'button',
        {
          class: `track-name bone-name${name === bone ? ' is-on' : ''}`,
          style: `padding-left:${12 + (person ? depthOf(j) : 0) * 10}px`,
          on: { click: () => ((bone = name), draw()) },
        },
        h('span', null, keyed ? h('b', null, SAID(name)) : SAID(name)),
      );
    });
    head.style.left = `${at * scale}px`;
    const scroll = body.querySelector('.tracks')?.scrollLeft ?? 0;
    fill(
      body,
      h(
        'div',
        { class: 'track-names' },
        h(
          'div',
          { class: 'track-top' },
          thing === null
            ? h(
                'small',
                { class: 'empty' },
                person
                  ? 'Put a person in the scene to see it.'
                  : 'Put this model in the scene to see it.',
              )
            : h('small', null, 'Press a bone in the view or here'),
        ),
        h('div', { class: 'track-name bone-name' }, h('span', null, h('b', null, 'Messages'))),
        shapeList,
        list,
      ),
      h('div', { class: 'tracks' }, ruler, messages, shapeLanes, lanes, head),
      boneEditor(one, names, shapeNames),
    );
    const tracks = body.querySelector('.tracks');
    if (tracks !== null) tracks.scrollLeft = scroll;
    show();
  };

  /** The picked bone's turn and the root's move at the playhead, and what can be done with a pose. */
  const boneEditor = (
    one: AnimationData,
    names: readonly string[],
    shapes: readonly string[],
  ): HTMLElement => {
    const parts: Node[] = [];
    const jerks = jerksIn(one);
    if (jerks !== null)
      parts.push(
        h('p', { class: 'past-end', attrs: { role: 'status' } }, jerks.says),
        h(
          'button',
          { class: 'button is-small', on: { click: () => void evenOut(one) } },
          'Even out its time',
        ),
        h('button', { class: 'button is-small', on: { click: () => move(jerks.at) } }, 'Go there'),
      );
    if (shapes.length > 0) {
      parts.push(h('h3', null, 'Its shapes'));
      for (const shape of shapes)
        parts.push(
          row(
            { label: shape, help: 'How far this morph target goes here, 0 to 1' },
            numberField(
              morphNow(one, shape, at),
              { min: 0, max: 1, step: 0.01, label: shape },
              (value, live) => {
                save(
                  `Shape ${shape}`,
                  withMorphKey(one, shape, at, value),
                  `animation/${id}/shape/${shape}`,
                );
                if (!live) session.doc.seal();
              },
            ),
          ),
        );
    }
    if (bone !== null) {
      const turn = turnsNow(one, at, [bone])[bone] ?? [0, 0, 0];
      const name = bone;
      parts.push(h('h3', null, SAID(name)));
      const past = pastEnd(one, name);
      if (past > 0)
        parts.push(
          h(
            'p',
            { class: 'past-end', attrs: { role: 'status' } },
            `${Math.round(past)}° farther than it goes.`,
          ),
          h(
            'button',
            {
              class: 'button is-small',
              on: {
                click: () => {
                  const own = noTurns(JOINTS.length);
                  turnsAt(one, at, JOINTS, own, [0, 0, 0]);
                  const j = (JOINTS as readonly string[]).indexOf(name);
                  const q = own[j] as [number, number, number, number];
                  ends(one).hold(j, q, 0, 'hard');
                  save(
                    `Bring ${SAID(name).toLowerCase()} back`,
                    withKey(one, name, 'turn', at, degreesFrom(q)),
                  );
                },
              },
            },
            'Bring it back',
          ),
        );
      ['Across', 'Round', 'Tilt'].forEach((label, axis) =>
        parts.push(
          row(
            { label, help: `Degrees about ${['x', 'y', 'z'][axis]}`, unit: '°' },
            numberField(
              turn[axis] as number,
              { min: -180, max: 180, step: 1, unit: '°', label },
              (value, live) => {
                const next = [...turn] as Triple;
                next[axis] = value;
                save(
                  `Turn ${SAID(name).toLowerCase()}`,
                  withKey(one, name, 'turn', at, next),
                  `animation/${id}/${name}`,
                );
                if (!live) session.doc.seal();
              },
            ),
          ),
        ),
      );
      if (PARENT[(JOINTS as readonly string[]).indexOf(name)] === -1 || one.skeleton !== 'person') {
        const moved = moveNow(one, at, name);
        ['Aside', 'Up', 'Ahead'].forEach((label, axis) =>
          parts.push(
            row(
              { label, help: 'Metres from where it rests', unit: 'm' },
              numberField(
                moved[axis] as number,
                { min: -10, max: 10, step: 0.01, unit: 'm', label },
                (value, live) => {
                  const next = [...moved] as Triple;
                  next[axis] = value;
                  save(
                    `Move ${SAID(name).toLowerCase()}`,
                    withKey(one, name, 'move', at, next),
                    `animation/${id}/${name}/move`,
                  );
                  if (!live) session.doc.seal();
                },
              ),
            ),
          ),
        );
      }
      if (one.skeleton === 'person')
        parts.push(
          row(
            {
              label: 'Goes farther',
              help: 'Let this bone go farther than one does in this animation, as a broken one would',
            },
            toggleField(one.free?.includes(name) === true, 'Goes farther than it does', (on) => {
              const { free = [], ...rest } = one;
              const next = on ? [...free, name] : free.filter((each) => each !== name);
              save(
                on ? `Let ${SAID(name).toLowerCase()} go` : `Keep ${SAID(name).toLowerCase()}`,
                next.length === 0 ? rest : { ...rest, free: next },
              );
            }),
          ),
        );
      const hand =
        one.skeleton !== 'person'
          ? null
          : name === 'leftHand'
            ? 'left'
            : name === 'rightHand'
              ? 'right'
              : null;
      if (hand !== null) {
        const known = restAt(one, hand, at);
        parts.push(
          row(
            {
              label: 'Rests on',
              help: 'Lay it down on them from here on: its palm turns to what is under it and comes down on it, its fingers close, and its elbow goes round. It is laid when they are drawn, so its keys only say about where it is',
            },
            choiceField(
              known === null ? 'nothing' : (placeOf(known.rest) ?? 'other'),
              [
                { value: 'nothing', label: 'Nothing' },
                ...Object.entries(PLACES).map(([value, { label }]) => ({ value, label })),
              ],
              'What it rests on',
              (place) =>
                save(
                  place === 'nothing'
                    ? `Take the ${hand} hand off them`
                    : `Rest the ${hand} hand on them`,
                  withRest(one, hand, at, place === 'nothing' ? null : (place as Place)),
                ),
            ),
          ),
        );
        if (known !== null)
          for (const end of ['from', 'to'] as const)
            parts.push(
              row(
                {
                  label: end === 'from' ? 'It is there from' : 'And until',
                  help: 'It comes on over the quarter of a second before, and goes over the one after',
                  unit: 's',
                },
                numberField(
                  known.rest[end],
                  {
                    min: 0,
                    max: one.length,
                    step: 0.05,
                    unit: 's',
                    label: end === 'from' ? 'It is there from' : 'And until',
                  },
                  (value, live) => {
                    save(
                      'Change when it rests',
                      withRestAs(one, known.index, { [end]: value }),
                      `animation/${id}/rests/${known.index}`,
                    );
                    if (!live) session.doc.seal();
                  },
                ),
              ),
            );
      }
    } else parts.push(h('p', { class: 'empty' }, 'Pick a bone to turn it.'));
    if (one.skeleton === 'person')
      parts.push(
        row(
          {
            label: 'Joints keep to their ends',
            help: 'A hand or a foot that is dragged takes its arm or its leg only where one goes',
          },
          toggleField(keeps, 'Joints keep to their ends', (on) => (keeps = on)),
        ),
      );
    if (picked !== null) {
      const { bone: keyBone, side, index } = picked;
      const key = one.bones[keyBone]?.[side]?.[index];
      if (key !== undefined)
        parts.push(
          h('h3', null, `The key at ${key.at} s`),
          row(
            { label: 'Then it goes', help: 'From this key to the next' },
            choiceField(key.ease ?? 'linear', EASES, 'Then it goes', (ease) =>
              save('Change how it goes', withEase(one, keyBone, side, index, ease as Ease)),
            ),
          ),
          h(
            'button',
            {
              class: 'button is-small is-danger',
              on: {
                click: () => {
                  save('Delete a key', withoutKey(one, keyBone, side, index));
                  picked = null;
                },
              },
            },
            icon('delete', 13),
            'Delete this key',
          ),
        );
    }
    const pose = (): Record<string, Triple> => turnsNow(one, at, names);
    const actions: [string, IconName, () => void][] = [
      ['Key the whole pose', 'keyframe', () => save('Key the pose', withPose(one, at, pose()))],
      [
        'Mirror the pose',
        'mirror',
        () => save('Mirror the pose', withPose(one, at, mirroredTurns(pose()))),
      ],
      ['Copy the pose', 'copy', () => ((copied = pose()), tell('The pose is copied.'))],
      [
        'Paste the pose',
        'paste',
        () =>
          copied === null
            ? tell('Copy a pose first.')
            : save('Paste the pose', withPose(one, at, copied)),
      ],
      [
        'Say a message here…',
        'text',
        () =>
          void askName(
            'A message at this moment',
            'What it says, for rules to wait for',
            'step',
            'Add it',
          ).then((message) => {
            if (message === null) return;
            const events = [...(one.events ?? []), { at: round(at), message }].sort(
              (a, b) => a.at - b.at,
            );
            save(`Say ${message}`, { ...one, events });
          }),
      ],
      [
        'Keep the pose…',
        'add',
        () =>
          void askName('Keep this pose', 'Called', 'Arms up', 'Keep').then((name) => {
            if (name !== null)
              save(`Keep ${name}`, { ...one, poses: { ...one.poses, [name]: pose() } });
          }),
      ],
    ];
    const kept = Object.entries(one.poses ?? {});
    return h(
      'div',
      { class: 'bone-edit' },
      h('div', { class: 'rows' }, parts),
      h(
        'div',
        { class: 'pose-actions' },
        actions.map(([label, face, act]) =>
          h('button', { class: 'button is-small', on: { click: act } }, icon(face, 13), label),
        ),
        kept.length === 0
          ? null
          : h(
              'button',
              {
                class: 'button is-small',
                attrs: { 'aria-haspopup': 'menu' },
                on: {
                  click: (event) =>
                    openMenu(
                      under(event.currentTarget as Element),
                      kept.map(([name, turns]) => ({
                        label: name,
                        act: () => save(`Put ${name} here`, withPose(one, at, turns)),
                      })),
                    ),
                },
              },
              icon('poses', 13),
              'Kept poses',
            ),
      ),
    );
  };

  session.on('change', (paths: readonly EditPath[]) => {
    if (open && (touches(paths, 'animations') || touches(paths, 'scenes'))) draw();
  });
  session.on('select', () => open && draw());

  return {
    element: body,
    tools,
    choose: (chosen) => {
      id = chosen;
      at = 0;
      draw();
    },
    enter: () => {
      open = true;
      shownOn = null;
      draw();
    },
    leave: () => {
      open = false;
      if (running !== 0) cancelAnimationFrame(running);
      running = 0;
      calls.show(null);
      calls.bones(null, null);
    },
  };
}
