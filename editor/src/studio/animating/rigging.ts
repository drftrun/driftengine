/**
 * A skeleton given to a model that has none: a person's laid in it to begin with, its points moved where the model's joints
 * are, bones of one's own added from any of them, and the whole bound to the mesh as a model of its own.
 *
 * Bound with a person's names, it does every motion of the engine and every animation made for people; a bone added to it
 * hangs from the one it was added to, and follows it.
 */
import { siblingsOf } from '@driftengine/game/player';
import type { Mark } from '@driftengine/game/player';
import type { Triple } from '@driftengine/game';
import type { Session } from '../session.ts';
import { fill, h } from '../ui/dom.ts';
import { icon } from '../ui/icons.ts';
import { askName, tell } from '../ui/popover.ts';
import { inWorld, outOfWorld } from '../viewport/bones.ts';
import type { Viewport } from '../viewport/viewport.ts';

/** How many points a person has, which are never taken away: they are what makes it read as somebody. */
const PERSON = 23;

const SAID = (name: string): string =>
  name.replace(/([A-Z])/g, ' $1').replace(/^./, (one) => one.toUpperCase());

/** Show the marks over a thing's model and the card that binds them. Answers how to stop. */
export function startRigging(
  session: Session,
  viewport: Viewport,
  thingId: string,
  path: string,
  done: () => void,
): () => void {
  const card = h('section', {
    class: 'brought rigging',
    attrs: { 'aria-label': 'A skeleton for this model' },
  });
  viewport.element.append(card);
  let marks: Mark[] = [];
  let names: readonly string[] = [];
  let parents: readonly number[] = [];
  let picked: number | null = null;
  let stopped = false;

  const thing = () => viewport.scene.play.find(thingId);
  const place = (): Float32Array | null => {
    const one = thing();
    return one === undefined ? null : viewport.view.models.placeOf(one);
  };
  /* The lists are made again only when a point comes or goes, which is when the overlay makes its dots again. */
  const listed = (): void => {
    names = marks.map((one) => one.name);
    parents = marks.map((one) => one.parent);
  };

  const stop = (): void => {
    if (stopped) return;
    stopped = true;
    card.remove();
    viewport.bones.picked = null;
    viewport.bones.calls = {
      seen: () => null,
      pick: () => undefined,
      drag: () => undefined,
      drags: () => false,
    };
    done();
  };

  const bind = async (): Promise<void> => {
    const blob = session.assets.get(path);
    if (blob === undefined) return;
    fill(card, h('p', { class: 'working' }, 'Binding the skin to the bones…'));
    try {
      const { convertModel } = await import('@driftengine/game/player');
      const drft = await convertModel({ ...(await requestOf(session, path, blob)), rig: marks });
      const base = path.replace(/^assets\//, '').replace(/\.[^.]+$/, '');
      const made = await session.addAsset(`${base}-skeleton.drft`, new Blob([drft]), 'model');
      session.change({
        label: 'Give it a skeleton',
        edits: [
          { set: [...session.place, 'entities', thingId, 'components', 'model', 'file'], to: made },
        ],
      });
      tell('It has a skeleton now, and does what people do.', 'good');
      stop();
    } catch (error) {
      tell(error instanceof Error ? error.message : String(error), 'bad');
      draw();
    }
  };

  const draw = (): void => {
    const one = picked === null ? undefined : marks[picked];
    fill(
      card,
      h('header', null, icon('body', 16), h('b', null, 'A skeleton for it')),
      h(
        'p',
        { class: 'empty' },
        'Drag each point onto the joint it is: the hips, the knees, the elbows, the wrists. Add a bone from any point for a tail, hair or what it holds.',
      ),
      one === undefined ? null : h('p', null, h('b', null, SAID(one.name))),
      h(
        'div',
        { class: 'brought-uses' },
        h(
          'button',
          {
            class: 'button is-small',
            disabled: one === undefined,
            title: 'A bone that hangs from the picked point',
            on: { click: () => void addBone() },
          },
          icon('add', 13),
          'Add a bone here',
        ),
        picked !== null && picked >= PERSON
          ? h(
              'button',
              {
                class: 'button is-small is-danger',
                on: { click: () => removeBone(picked as number) },
              },
              icon('delete', 13),
              'Take it away',
            )
          : null,
        h(
          'button',
          {
            class: 'button is-small',
            title: 'The right side as the left is, mirrored',
            on: { click: mirror },
          },
          icon('mirror', 13),
          'Right as left',
        ),
      ),
      h(
        'div',
        { class: 'brought-uses' },
        h(
          'button',
          { class: 'button is-small is-main', on: { click: () => void bind() } },
          'Bind it',
        ),
        h('button', { class: 'button is-small', on: { click: stop } }, 'Cancel'),
      ),
    );
  };

  const addBone = async (): Promise<void> => {
    if (picked === null) return;
    const from = marks[picked] as Mark;
    const name = await askName('A bone of its own', 'Called', 'tail', 'Add it');
    if (name === null) return;
    const free = (wanted: string): string => {
      let made = wanted.replace(/[^\w-]+/g, '') || 'bone';
      for (let n = 2; marks.some((each) => each.name === made); n += 1) made = `${wanted}${n}`;
      return made;
    };
    /* A little way on from where it hangs, along the bone before it, for somebody to drag where it goes. */
    const up = from.parent < 0 ? null : (marks[from.parent] as Mark);
    const on = up === null ? [0, -0.1, 0] : from.at.map((v, k) => (v - (up.at[k] as number)) * 0.5);
    marks = [
      ...marks,
      {
        name: free(name),
        parent: picked,
        at: from.at.map((v, k) => v + (on[k] as number)) as unknown as Triple,
      },
    ];
    picked = marks.length - 1;
    listed();
    draw();
  };

  const removeBone = (j: number): void => {
    /* What hangs from it goes with it. */
    const gone = new Set([j]);
    for (let k = j + 1; k < marks.length; k += 1)
      if (gone.has((marks[k] as Mark).parent)) gone.add(k);
    const kept = marks.filter((_, k) => !gone.has(k));
    const moved = marks.map((_, k) => kept.indexOf(marks[k] as Mark));
    marks = kept.map((one) => ({
      ...one,
      parent: one.parent < 0 ? -1 : (moved[one.parent] as number),
    }));
    picked = null;
    listed();
    draw();
  };

  const mirror = (): void => {
    const hips = marks.find((one) => one.name === 'hips') ?? (marks[0] as Mark);
    const middle = hips.at[0];
    marks = marks.map((one) => {
      if (!one.name.startsWith('right')) return one;
      const left = marks.find((each) => each.name === `left${one.name.slice(5)}`);
      return left === undefined
        ? one
        : { ...one, at: [2 * middle - left.at[0], left.at[1], left.at[2]] as unknown as Triple };
    });
  };

  viewport.bones.calls = {
    seen: () => {
      const at = place();
      if (at === null || marks.length === 0) return null;
      return {
        names,
        parents,
        at: (j) => inWorld(at, ...((marks[j] as Mark).at as [number, number, number])),
      };
    },
    pick: (name) => {
      picked = marks.findIndex((one) => one.name === name);
      viewport.bones.picked = name;
      draw();
    },
    drags: () => true,
    drag: (name, to) => {
      const at = place();
      const j = marks.findIndex((one) => one.name === name);
      if (at === null || j < 0) return;
      marks[j] = { ...(marks[j] as Mark), at: outOfWorld(at, to) };
    },
  };

  void (async () => {
    fill(card, h('p', { class: 'working' }, 'Reading the model…'));
    const blob = session.assets.get(path);
    if (blob === undefined) return stop();
    try {
      const { marksFor } = await import('@driftengine/game/player');
      const found = await marksFor(await requestOf(session, path, blob));
      if (found === null) {
        tell('This model has a skeleton already, or no height to fit one to.', 'bad');
        return stop();
      }
      marks = found;
      listed();
      viewport.focusOn([thingId]);
      draw();
    } catch (error) {
      tell(error instanceof Error ? error.message : String(error), 'bad');
      stop();
    }
  })();
  return stop;
}

/** What the converter is given: the file, and the files beside it, by name. */
async function requestOf(
  session: Session,
  path: string,
  blob: Blob,
): Promise<{ name: string; bytes: ArrayBuffer; beside: Record<string, ArrayBuffer> }> {
  const beside: Record<string, ArrayBuffer> = {};
  for (const one of siblingsOf(session.project, path)) {
    const file = session.assets.get(one);
    if (file !== undefined) beside[one.split('/').at(-1) ?? one] = await file.arrayBuffer();
  }
  return { name: path, bytes: await blob.arrayBuffer(), beside };
}
