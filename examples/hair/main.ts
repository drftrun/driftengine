/**
 * One head of hair drawn two ways out of the same locks: hair by hair, where the renderer has WebGPU, and as cards everywhere.
 *
 * A cut is a few hundred lines from root to tip. `Hair` grows sixty thousand hairs out of them on the device, and the cards
 * here are ribbons laid along the same lines, moved by the same swing. So a game picks a way for each person and each distance,
 * and what it picks from is one thing.
 */
import {
  createBounds,
  MeshBuilder,
  advanceWindField,
  computeLightMatrix,
  createEnvironment,
  createWindField,
  hairModel,
  srgbColor,
} from '@driftengine/core';
import type { MeshData, MeshHandle, ShadowCasters, WindProfile } from '@driftengine/core';
import { Hair, HairCards, HairMotion, hairRefusal, hairShell, moveShell } from '@driftengine/hair';
import type { HairLocks } from '@driftengine/hair';
import { createReadout } from '../common/readout';
import { controls, flag, openStage } from '../common/stage';

const CLEAR = srgbColor(0.52, 0.58, 0.66);
const stage = await openStage({
  directionalShadows: true,
  outputTransform: 'aces',
  sceneSamples: 4,
});
const { renderer, camera, canvas } = stage;

/** The skull: its middle, and how far its skin is from there across, up and ahead. */
const MIDDLE = [0, 1.62, 0] as const;
const SKULL = [0.078, 0.105, 0.095] as const;

// #region locks
/** Places along each lock, and how many there are. */
const STEPS = 14;
const LOCKS = 620;

/**
 * A shoulder-length cut. Every lock takes root on the skull, leaves it the way the skin faces, parts at the middle and falls,
 * kept outside the skull on its way down.
 */
function cut(): HairLocks {
  const line = new Float32Array(LOCKS * STEPS * 3);
  const out = new Float32Array(LOCKS * STEPS * 3);
  const wide = new Float32Array(LOCKS * 2);
  let lock = 0;
  for (let i = 0; lock < LOCKS; i++) {
    /* Even over a ball, and none on the face or under the ears. */
    const y = 1 - (i + 0.5) / 720;
    const turn = i * 2.399963;
    const r = Math.sqrt(Math.max(0, 1 - y * y));
    const from = [Math.cos(turn) * r, y, Math.sin(turn) * r] as const;
    if (y < -0.35) throw new Error('hair: fewer places to take root than locks');
    if (from[2] > 0.3 && y < 0.62) continue;
    const at = [from[0] * SKULL[0], y * SKULL[1], from[2] * SKULL[2]];
    const way: [number, number, number] = [
      from[0] + (from[0] < 0 ? -0.5 : 0.5),
      y * 0.6,
      from[2] * 0.6,
    ];
    const long = 0.3 + 0.05 * Math.sin(i * 1.7);
    for (let s = 0; s < STEPS; s++) {
      const o = (lock * STEPS + s) * 3;
      /* Out of the skull it is in, by as much as it is in it, and a few millimetres over. */
      const inside = Math.hypot(at[0]! / SKULL[0], at[1]! / SKULL[1], at[2]! / SKULL[2]);
      const over = 1 + Math.min(1, s / 3) * (0.05 + 0.1 * ((i * 0.618) % 1));
      if (inside < over) for (let c = 0; c < 3; c++) at[c] = (at[c]! / inside) * over;
      for (let c = 0; c < 3; c++) line[o + c] = MIDDLE[c]! + at[c]!;
      const l = Math.hypot(at[0]!, at[1]! * 0.3, at[2]!) || 1;
      out.set([at[0]! / l, (at[1]! * 0.3) / l, at[2]! / l], o);
      way[1] -= 0.5;
      const w = Math.hypot(...way);
      for (let c = 0; c < 3; c++) at[c] = at[c]! + (way[c]! / w) * (long / (STEPS - 1));
      way[0] *= 0.72;
      way[2] *= 0.72;
    }
    wide.set([0.014, 0.007], lock * 2);
    lock++;
  }
  return { steps: STEPS, line, out, wide };
}
const locks = cut();
// #endregion

const colors = {
  brown: [0.16, 0.075, 0.035],
  blonde: [0.62, 0.42, 0.19],
  black: [0.03, 0.022, 0.02],
} as const;
type Name = keyof typeof colors;
let name = flag('color', 'brown') as Name;
if (!(name in colors)) name = 'brown';
/** Fair hair hands light on from one hair to the next, and dark hair keeps it. */
const light = (of: Name): { scatter: number; backlit: number } => {
  const [r, g, b] = colors[of];
  const l = r * 0.2126 + g * 0.7152 + b * 0.0722;
  return { scatter: Math.min(1, 0.12 + l * 1.4), backlit: Math.min(0.7, 0.35 + l * 0.5) };
};

const SKIN = [0.62, 0.4, 0.3] as const;
const COAT = [0.12, 0.17, 0.24] as const;
const ball = (color: readonly [number, number, number]): MeshHandle =>
  renderer.createMesh(new MeshBuilder().addSphere([0, 0, 0], 1, [...color], 0, 40, 28).build());
const [skin, coat] = [ball(SKIN), ball(COAT)];
/** A bust out of stretched balls: where each is, and how far it reaches across, up and ahead. */
const stretched = (at: readonly number[], by: readonly number[]): Float32Array =>
  new Float32Array([by[0]!, 0, 0, 0, 0, by[1]!, 0, 0, 0, 0, by[2]!, 0, at[0]!, at[1]!, at[2]!, 1]);
const NECK = stretched([0, 1.48, -0.012], [0.05, 0.1, 0.052]);
const SHOULDERS = stretched([0, 1.35, -0.02], [0.215, 0.075, 0.085]);
const CHEST = stretched([0, 1.2, -0.015], [0.165, 0.24, 0.115]);
/** The skull as a stretched ball, on the head's own placement. */
const skull = new Float32Array(16);

// #region cards
/** The cards: two ribbons a lock, crossed, as wide as it is. A real cut has a picture of strands on them. */
function ribbons(from: HairLocks): MeshData {
  const { steps, line, out, wide } = from;
  const mesh = new MeshBuilder();
  const side = [0, 0, 0];
  const corner = (k: number, s: number, aside: number, lean: number): [number, number, number] => {
    const o = (k * steps + s) * 3;
    const a = (k * steps + Math.max(0, s - 1)) * 3;
    const b = (k * steps + Math.min(steps - 1, s + 1)) * 3;
    const way = [0, 1, 2].map((c) => line[b + c]! - line[a + c]!);
    side[0] = way[1]! * out[o + 2]! - way[2]! * out[o + 1]!;
    side[1] = way[2]! * out[o]! - way[0]! * out[o + 2]!;
    side[2] = way[0]! * out[o + 1]! - way[1]! * out[o]!;
    const l = Math.hypot(side[0], side[1], side[2]) || 1;
    const half =
      ((wide[k * 2]! * (steps - 1 - s) + wide[k * 2 + 1]! * s) / (steps - 1)) * 0.5 * aside;
    return [0, 1, 2].map(
      (c) => line[o + c]! + (side[c]! / l) * half + out[o + c]! * half * lean,
    ) as [number, number, number];
  };
  for (let k = 0; k < line.length / (steps * 3); k++)
    for (const lean of [-0.35, 0.35])
      for (let s = 0; s + 1 < steps; s++)
        mesh.addQuad(
          corner(k, s, -1, lean),
          corner(k, s, 1, lean),
          corner(k, s + 1, 1, lean),
          corner(k, s + 1, -1, lean),
          [1, 1, 1],
        );
  return mesh.build();
}
const cards = ribbons(locks);
/** The way a strand runs, which is what the hair model shades by: down the ribbon, from root to tip. */
cards.tangents = new Float32Array((cards.positions.length / 3) * 4);
for (let v = 0; v < cards.positions.length / 3; v += 4) {
  const way = [0, 1, 2].map((c) => cards.positions[(v + 3) * 3 + c]! - cards.positions[v * 3 + c]!);
  const l = Math.hypot(...way) || 1;
  for (let c = 0; c < 4; c++) cards.tangents.set([...way.map((one) => one / l), 1], (v + c) * 4);
}
const cardsHandle = renderer.createMesh(cards, { dynamic: true, dynamicColors: true });
const swinging = new HairCards(locks, cards);
// #endregion

// #region strands
/* Hair by hair, where there is WebGPU to grow it. Elsewhere there are the cards, and nothing of this is made. */
const refused = hairRefusal(renderer.backend);
const hair =
  refused === null ? new Hair(locks, { look: { color: colors[name], ...light(name) } }) : null;
const pass = hair === null ? -1 : renderer.registerPass(hair.pass);
let ready = false;
void hair?.ready.then(() => {
  ready = true;
});
// #endregion

/** Where the hair is, however it is drawn: the strands swing by their own motion and the cards by this one, which is the same. */
const motion = hair?.motion ?? new HairMotion(locks);
/** What casts its shadow: a ribbon a lock, for the strands as for the cards. */
const shellData = hairShell(locks);
const shell = renderer.createMesh(shellData, { dynamic: true });
const shellBounds = createBounds();

let way = flag('as', 'strands');
let blowing = flag('air', 'gusts') === 'gusts';
controls([
  {
    key: 'as',
    label: 'drawn as',
    value: way,
    options: [
      { text: 'strands', value: 'strands' },
      { text: 'cards', value: 'cards' },
    ],
    change: (value) => {
      way = value;
    },
  },
  {
    key: 'color',
    label: 'colour',
    value: name,
    options: (Object.keys(colors) as Name[]).map((one) => ({ text: one, value: one })),
    change: (value) => {
      name = value as Name;
      if (hair !== null) Object.assign(hair.look, { color: colors[name], ...light(name) });
      paint();
    },
  },
  {
    key: 'air',
    label: 'air',
    value: blowing ? 'gusts' : 'still',
    options: [
      { text: 'gusts', value: 'gusts' },
      { text: 'still', value: 'still' },
    ],
    change: (value) => {
      blowing = value === 'gusts';
    },
  },
]);

let strandsOfCards = { model: hairModel({ shift: 0.07, ...light(name) }) };
/** The cards in the colour that was picked, each lock a little of its own and darker at its root. */
function paint(): void {
  strandsOfCards = { model: hairModel({ shift: 0.07, ...light(name) }) };
  for (let v = 0; v < cards.colors.length / 3; v++) {
    const quad = Math.floor(v / 4);
    const s = (quad % (STEPS - 1)) + (v % 4 > 1 ? 1 : 0);
    const lock = Math.floor(quad / ((STEPS - 1) * 2));
    const lit = (0.45 + 0.55 * Math.min(1, s / 4)) * (0.75 + 0.35 * ((lock * 0.618) % 1));
    cards.colors.set(
      colors[name].map((one) => one * lit),
      v * 3,
    );
  }
  renderer.updateMeshColors(cardsHandle, cards.colors);
}
paint();

const wind = createWindField();
const profile: WindProfile = {
  directionX: 1,
  directionZ: 0.3,
  baseSpeed: 0.8,
  gustSpeed: 2.4,
  directionWander: 0.6,
  cycleSeconds: 30,
  phase: 0,
};
const env = createEnvironment({
  directionalDir: [0.55, 0.6, 0.45],
  directionalColor: [1.25, 1.12, 0.95],
  ambient: [0.34, 0.38, 0.46],
  ambientGround: [0.16, 0.14, 0.13],
  shadowStrength: 0.9,
});
const lightMatrix = new Float32Array(16);
env.lightViewProj = lightMatrix;

const head = new Float32Array(16);
/** The skull, the neck and the shoulders, which hair is kept out of: two ends and how thick, seven numbers each. */
const solids = new Float32Array([
  ...[0, 1.61, 0, 0, 1.61, 0, 0.09],
  ...[0, 1.54, -0.01, 0, 1.42, -0.015, 0.05],
  ...[-0.15, 1.35, -0.02, 0.15, 1.35, -0.02, 0.075],
]);
const casters: ShadowCasters = (sink) => {
  sink.mesh(skin, skull);
  sink.mesh(coat, SHOULDERS);
  sink.mesh(coat, CHEST);
  sink.mesh(shell, head);
};

const readout = createReadout(renderer, 1);
const says = {
  strands: hair === null ? '' : `${hair.count.toLocaleString('en')} hairs out of ${LOCKS} locks`,
  cards: `${(cards.indices?.length ?? 0) / 3} triangles of cards out of ${LOCKS} locks${refused === null ? '' : ' · no WebGPU here'}`,
};
let said = '';

let time = 0;
let last = -1;
stage.run({
  render() {
    const now = performance.now();
    const dt = last < 0 ? 1 / 60 : Math.min(0.1, (now - last) / 1000);
    last = now;
    time += dt;
    profile.baseSpeed = blowing ? 0.8 : 0;
    profile.gustSpeed = blowing ? 2.4 : 0;
    advanceWindField(wind, profile, time, dt, 1);

    /* The head looks from side to side, and quickly enough for its hair to follow late. */
    const yaw = 0.75 * Math.sin(time * 1.5) * Math.min(1, time);
    const [c, s] = [Math.cos(yaw), Math.sin(yaw)];
    head.set([c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]);
    for (let i = 0; i < 3; i++)
      for (let r = 0; r < 4; r++) skull[i * 4 + r] = head[i * 4 + r]! * SKULL[i]!;
    skull.set([MIDDLE[0], MIDDLE[1], MIDDLE[2], 1], 12);

    camera.position[0] = 0.3;
    camera.position[1] = 1.62;
    camera.position[2] = 0.58;
    camera.lookAt(0.02, 1.53, 0);
    camera.updateMatrices(canvas.height > 0 ? canvas.width / canvas.height : 1);

    const isStrands = way === 'strands' && hair !== null && ready;
    // #region frame
    /* Before the frame: where the hair is now, and what the eye sees of it. */
    const air = [wind.velocityX, 0, wind.velocityZ];
    if (hair !== null) hair.move(head, dt, solids, air);
    else motion.step(head, dt, solids, air);
    if (isStrands) hair.see(camera, env, canvas.height);
    else if (swinging.move(motion, cards))
      renderer.updateMesh(cardsHandle, cards.positions, cards.normals);
    if (motion.hasMoved) {
      moveShell(shellData, locks, motion, undefined, shellBounds);
      renderer.updateMesh(shell, shellData.positions, shellData.normals, shellBounds);
    }
    // #endregion

    env.shadowDepthSpan = computeLightMatrix(
      env.directionalDir,
      0,
      1.5,
      0,
      0.6,
      renderer.shadowMapSize,
      lightMatrix,
    );
    renderer.beginShadowPass(lightMatrix, 'dynamic');
    renderer.drawShadowCasters(casters);
    renderer.endShadowPass();

    renderer.beginFrame(CLEAR);
    renderer.bindMeshPass(camera, env);
    renderer.drawMesh(coat, SHOULDERS);
    renderer.drawMesh(coat, CHEST);
    renderer.drawMesh(skin, NECK);
    renderer.drawMesh(skin, skull);
    // #region draw
    /* And in it, after everything solid: the hairs, or the cards of the same cut. */
    if (isStrands) renderer.drawPass(pass);
    else {
      renderer.setMaterial(strandsOfCards);
      renderer.drawMesh(cardsHandle, head);
      renderer.setMaterial(null);
    }
    // #endregion
    const say = isStrands ? says.strands : says.cards;
    if (say !== said) readout.set(0, (said = say));
    readout.draw(time);
    renderer.endFrame();
  },
});
