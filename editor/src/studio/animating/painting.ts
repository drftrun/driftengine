/**
 * A model's skin painted: how much each bone moves each point of it, shown in colour over the model and changed with a
 * brush, then kept as the model's file.
 *
 * The model is held as it was bound while it is painted, so that every point drawn is where its file says it is and a dot
 * can be put over it by the same matrix that places the model. The dots are drawn on a canvas of their own, every frame
 * the view may have turned, and only for the side that faces the eye: what is behind cannot be painted by accident.
 */
import type { DrftAsset, MeshData } from '@driftengine/drft';
import type { Triple } from '@driftengine/game';
import type { Session } from '../session.ts';
import { choiceField, numberField, row } from '../ui/controls.ts';
import { fill, h } from '../ui/dom.ts';
import { icon } from '../ui/icons.ts';
import { tell } from '../ui/popover.ts';
import { inWorld } from '../viewport/bones.ts';
import type { Viewport } from '../viewport/viewport.ts';
import { brushOn, fourOf, shareOf } from './weights.ts';
import type { Brush, Influences } from './weights.ts';

interface Painted {
  readonly mesh: MeshData;
  readonly skin: Influences;
  /** Where each point is on the page this frame, and whether it faces the eye. */
  readonly screen: Float32Array;
  readonly facing: Uint8Array;
}

const BRUSHES: readonly { value: Brush; label: string }[] = [
  { value: 'add', label: 'More of it' },
  { value: 'take', label: 'Less of it' },
  { value: 'smooth', label: 'Smooth' },
];

const SAID = (name: string): string =>
  name.replace(/([A-Z])/g, ' $1').replace(/^./, (one) => one.toUpperCase());

/** Show a thing's model's skin in colour, and the card that paints it. Answers how to stop. */
export function startPainting(
  session: Session,
  viewport: Viewport,
  thingId: string,
  path: string,
  done: () => void,
): () => void {
  const card = h('section', {
    class: 'brought rigging',
    attrs: { 'aria-label': 'How much each bone moves it' },
  });
  const layer = h('canvas', { class: 'paint-layer' }) as HTMLCanvasElement;
  viewport.element.append(layer, card);
  const out = [0, 0];
  let read: DrftAsset | null = null;
  let parts: Painted[] = [];
  let names: readonly string[] = [];
  let parents: readonly number[] = [];
  let joints: Triple[] = [];
  let bone = 0;
  let brush: Brush = 'add';
  let size = 40;
  let strength = 0.15;
  let touched = false;
  let pointer: [number, number] | null = null;
  let painting = false;
  let frame = 0;
  let stopped = false;

  const thing = () => viewport.scene.play.find(thingId);
  const place = (): Float32Array | null => {
    const one = thing();
    return one === undefined ? null : viewport.view.models.placeOf(one);
  };

  const stop = (): void => {
    if (stopped) return;
    stopped = true;
    cancelAnimationFrame(frame);
    card.remove();
    layer.remove();
    viewport.element.removeEventListener('pointerdown', down, true);
    viewport.element.removeEventListener('pointermove', hover);
    thing()?.memory.delete('atRest');
    viewport.bones.picked = null;
    viewport.bones.calls = {
      seen: () => null,
      pick: () => undefined,
      drag: () => undefined,
      drags: () => false,
    };
    done();
  };

  /* Every frame: the view may have turned, and a stroke may have changed what a dot says. */
  const redraw = (): void => {
    if (stopped) return;
    frame = requestAnimationFrame(redraw);
    const at = place();
    const width = viewport.element.clientWidth;
    const height = viewport.element.clientHeight;
    const scale = devicePixelRatio;
    if (layer.width !== Math.round(width * scale)) layer.width = Math.round(width * scale);
    if (layer.height !== Math.round(height * scale)) layer.height = Math.round(height * scale);
    const pen = layer.getContext('2d');
    if (pen === null || at === null) return;
    pen.setTransform(scale, 0, 0, scale, 0, 0);
    pen.clearRect(0, 0, width, height);
    const { camera } = viewport.view;
    const eye = camera.position;
    for (const part of parts) {
      const { positions, normals } = part.mesh;
      const points = positions.length / 3;
      for (let v = 0; v < points; v += 1) {
        const [x, y, z] = inWorld(
          at,
          positions[v * 3] as number,
          positions[v * 3 + 1] as number,
          positions[v * 3 + 2] as number,
        );
        /* The normal turned as the model is, without its place: a matrix of turns and one scale. */
        const nx = normals[v * 3] as number;
        const ny = normals[v * 3 + 1] as number;
        const nz = normals[v * 3 + 2] as number;
        const wx = (at[0] as number) * nx + (at[4] as number) * ny + (at[8] as number) * nz;
        const wy = (at[1] as number) * nx + (at[5] as number) * ny + (at[9] as number) * nz;
        const wz = (at[2] as number) * nx + (at[6] as number) * ny + (at[10] as number) * nz;
        const faces =
          wx * ((eye[0] as number) - x) +
            wy * ((eye[1] as number) - y) +
            wz * ((eye[2] as number) - z) >
          0;
        const seen = faces && camera.project(out, x, y, z, width, height);
        part.facing[v] = seen ? 1 : 0;
        if (!seen) continue;
        const sx = out[0] as number;
        const sy = out[1] as number;
        part.screen[v * 2] = sx;
        part.screen[v * 2 + 1] = sy;
        const share = shareOf(part.skin, v, bone);
        pen.fillStyle = heat(share);
        const dot = share > 0 ? 3 : 2;
        pen.fillRect(sx - dot / 2, sy - dot / 2, dot, dot);
      }
    }
    if (pointer !== null) {
      pen.strokeStyle = 'rgba(255, 255, 255, 0.85)';
      pen.lineWidth = 1.5;
      pen.beginPath();
      pen.arc(pointer[0], pointer[1], size, 0, Math.PI * 2);
      pen.stroke();
    }
  };

  /** One touch of the brush where the pointer is, on the points that face the eye under it. */
  const dab = (): void => {
    if (pointer === null) return;
    const [px, py] = pointer;
    for (const part of parts) {
      const under: number[] = [];
      const near: number[] = [];
      for (let v = 0; v < part.facing.length; v += 1) {
        if (part.facing[v] !== 1) continue;
        const d = Math.hypot(
          (part.screen[v * 2] as number) - px,
          (part.screen[v * 2 + 1] as number) - py,
        );
        if (d > size) continue;
        under.push(v);
        near.push(1 - d / size);
      }
      brushOn(part.skin, under, near, bone, brush, strength);
      touched ||= under.length > 0;
    }
  };

  const local = (event: PointerEvent): [number, number] => {
    const box = viewport.element.getBoundingClientRect();
    return [event.clientX - box.left, event.clientY - box.top];
  };
  const hover = (event: PointerEvent): void => {
    pointer = local(event);
  };
  /* Taken before the view turns on it: a press on the picture paints. Any other button, and a press on anything over the
     picture, a toolbar, the card or a bone, goes on to it. */
  const down = (event: PointerEvent): void => {
    if (event.button !== 0 || parts.length === 0) return;
    if (!(event.target instanceof HTMLCanvasElement)) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    painting = true;
    pointer = local(event);
    dab();
    const move = (next: PointerEvent): void => {
      pointer = local(next);
      if (painting) dab();
    };
    const up = (): void => {
      painting = false;
      removeEventListener('pointermove', move);
      removeEventListener('pointerup', up);
    };
    addEventListener('pointermove', move);
    addEventListener('pointerup', up);
  };
  viewport.element.addEventListener('pointerdown', down, true);
  viewport.element.addEventListener('pointermove', hover);

  const keep = async (): Promise<void> => {
    if (read === null) return;
    fill(card, h('p', { class: 'working' }, 'Keeping its weights…'));
    try {
      const { writeDrft } = await import('@driftengine/drft');
      const meshes = read.meshes.map((mesh) => {
        const part = parts.find((one) => one.mesh === mesh);
        if (part === undefined) return mesh;
        const { joints2: _j, weights2: _w, ...rest } = mesh;
        return { ...rest, joints: part.skin.joints, weights: part.skin.weights };
      });
      const drft = writeDrft({
        meshes,
        materials: read.materials,
        textures: read.textures,
        nodes: read.nodes,
        lights: read.lights,
        skins: read.skins,
        clips: read.clips,
      });
      const blob = new Blob([drft]);
      if (/\.drft$/i.test(path)) {
        await session.putFile(path, blob);
        session.change({
          label: 'Paint its weights',
          edits: [{ set: ['assets', path, 'size'], to: blob.size }],
        });
      } else {
        const base = path.replace(/^assets\//, '').replace(/\.[^.]+$/, '');
        const made = await session.addAsset(`${base}.drft`, blob, 'model');
        session.change({
          label: 'Paint its weights',
          edits: [
            {
              set: [...session.place, 'entities', thingId, 'components', 'model', 'file'],
              to: made,
            },
          ],
        });
      }
      tell('Its weights are kept.', 'good');
      stop();
    } catch (error) {
      tell(error instanceof Error ? error.message : String(error), 'bad');
      draw();
    }
  };

  const draw = (): void => {
    fill(
      card,
      h('header', null, icon('body', 16), h('b', null, 'How much each bone moves it')),
      h(
        'p',
        { class: 'empty' },
        'Pick a bone, then paint over the model: red is moved by it all the way, blue not at all. Every point’s shares still add up to the whole.',
      ),
      row(
        {
          label: 'Bone',
          help: 'The bone whose share is painted. A press on a bone in the view picks it too',
        },
        choiceField(
          String(bone),
          names.map((name, i) => ({ value: String(i), label: SAID(name) })),
          'Bone',
          (value) => {
            bone = Number(value);
            viewport.bones.picked = names[bone] ?? null;
          },
        ),
      ),
      row(
        {
          label: 'Brush',
          help: 'More of the bone, less of it, or each point brought toward those around it',
        },
        choiceField(brush, BRUSHES, 'Brush', (value) => (brush = value as Brush)),
      ),
      row(
        { label: 'Size', help: 'How far the brush reaches, on the screen' },
        numberField(size, { min: 5, max: 300, step: 1, unit: 'px', label: 'Size' }, (value) => {
          size = value;
        }),
      ),
      row(
        { label: 'Strength', help: 'How much one touch changes' },
        numberField(strength, { min: 0.01, max: 1, step: 0.01, label: 'Strength' }, (value) => {
          strength = value;
        }),
      ),
      h(
        'div',
        { class: 'brought-uses' },
        h(
          'button',
          { class: 'button is-small is-main', on: { click: () => void keep() } },
          'Keep it',
        ),
        h(
          'button',
          {
            class: 'button is-small',
            on: {
              click: () => {
                if (touched) tell('The weights were left as they were.');
                stop();
              },
            },
          },
          'Cancel',
        ),
      ),
    );
  };

  viewport.bones.calls = {
    seen: () => {
      const at = place();
      if (at === null || joints.length === 0) return null;
      return { names, parents, at: (j) => inWorld(at, ...(joints[j] as Triple)) };
    },
    pick: (name) => {
      const j = names.indexOf(name);
      if (j < 0) return;
      bone = j;
      viewport.bones.picked = name;
      draw();
    },
    drags: () => false,
    drag: () => undefined,
  };

  void (async () => {
    fill(card, h('p', { class: 'working' }, 'Reading the model…'));
    const blob = session.assets.get(path);
    if (blob === undefined) return stop();
    try {
      const [{ readDrft }, { convertModel, siblingsOf }] = await Promise.all([
        import('@driftengine/drft'),
        import('@driftengine/game/player'),
      ]);
      let bytes = await blob.arrayBuffer();
      if (!/\.drft$/i.test(path)) {
        const beside: Record<string, ArrayBuffer> = {};
        for (const one of siblingsOf(session.project, path)) {
          const file = session.assets.get(one);
          if (file !== undefined) beside[one.split('/').at(-1) ?? one] = await file.arrayBuffer();
        }
        bytes = await convertModel({ name: path, bytes, beside });
      }
      read = readDrft(bytes);
      const skin = read.skins[0];
      if (skin === undefined) {
        tell('This model has no skeleton to paint for. Give it one first.', 'bad');
        return stop();
      }
      names = skin.joints.map((joint) => joint.name);
      parents = skin.joints.map((joint) => joint.parent);
      joints = names.map((_, j) => boundAt(skin.inverseBind, j));
      parts = read.meshes.flatMap((mesh) =>
        mesh.joints === undefined || mesh.weights === undefined
          ? []
          : [
              {
                mesh,
                skin: fourOf(mesh.joints, mesh.weights, mesh.joints2, mesh.weights2),
                screen: new Float32Array((mesh.positions.length / 3) * 2),
                facing: new Uint8Array(mesh.positions.length / 3),
              },
            ],
      );
      thing()?.memory.set('atRest', true);
      viewport.bones.picked = names[0] ?? null;
      viewport.focusOn([thingId]);
      draw();
      redraw();
    } catch (error) {
      tell(error instanceof Error ? error.message : String(error), 'bad');
      stop();
    }
  })();
  return stop;
}

/** A share as a colour: blue where the bone does not move the point, through green, to red where it moves it all. */
function heat(share: number): string {
  const s = Math.min(1, Math.max(0, share));
  const r = s < 0.5 ? 40 : Math.round(40 + (s - 0.5) * 2 * 195);
  const g = s < 0.5 ? Math.round(70 + s * 2 * 130) : Math.round(200 - (s - 0.5) * 2 * 150);
  const b = s < 0.5 ? Math.round(210 - s * 2 * 160) : 50;
  return s === 0 ? 'rgba(60, 90, 200, 0.45)' : `rgb(${r}, ${g}, ${b})`;
}

/**
 * Where a joint was when the skin was bound: the point its inverse bind matrix carries to its own origin, which is the
 * matrix's turn undone on its move. Column-major, and the turn need not be a pure one: a bound joint may be scaled.
 */
function boundAt(inverseBind: Float32Array, joint: number): Triple {
  const m = (i: number): number => inverseBind[joint * 16 + i] as number;
  const [a, b, c, d, e, f, g, i, k] = [m(0), m(4), m(8), m(1), m(5), m(9), m(2), m(6), m(10)];
  const det = a * (e * k - f * i) - b * (d * k - f * g) + c * (d * i - e * g);
  if (Math.abs(det) < 1e-12) return [0, 0, 0];
  const t = [-m(12), -m(13), -m(14)] as const;
  /* x = R⁻¹ (−t), by the matrix of cofactors. */
  const inv = [
    (e * k - f * i) / det,
    (c * i - b * k) / det,
    (b * f - c * e) / det,
    (f * g - d * k) / det,
    (a * k - c * g) / det,
    (c * d - a * f) / det,
    (d * i - e * g) / det,
    (b * g - a * i) / det,
    (a * e - b * d) / det,
  ];
  return [
    (inv[0] as number) * t[0] + (inv[1] as number) * t[1] + (inv[2] as number) * t[2],
    (inv[3] as number) * t[0] + (inv[4] as number) * t[1] + (inv[5] as number) * t[2],
    (inv[6] as number) * t[0] + (inv[7] as number) * t[1] + (inv[8] as number) * t[2],
  ];
}
