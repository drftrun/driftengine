/**
 * A title in solid letters, cut from a font's own outlines: each rises by itself, turns in the light and
 * throws a shadow. Type another into the address bar as `?words=`, or drop a `.ttf` or `.otf` on the page.
 *
 * The font is a Latin cut of Roboto Slab Bold, fourteen kilobytes, read by the engine as it is.
 */
import {
  MeshBuilder,
  buildGlyphMesh,
  computeLightMatrix,
  createEnvironment,
  layOutText,
  readFont,
  srgbColor,
} from '@driftengine/core';
import type { LetterStyle, MeshHandle, ShadowCasters, Vec3 } from '@driftengine/core';
import { controls, flag, openStage } from '../common/stage';

const stage = await openStage({ outputTransform: 'agx', sceneSamples: 4 });
const { renderer, camera, canvas } = stage;

// #region font
const file = await fetch(new URL('./RobotoSlab-Bold-latin.ttf', import.meta.url));
let font = readFont(await file.arrayBuffer());
// #endregion

const WORDS = flag('words', 'Solid\nletters').replaceAll('\\n', '\n');
const CUTS: Record<string, Pick<LetterStyle, 'bevel' | 'bevelSteps'>> = {
  round: { bevel: 0.025, bevelSteps: 4 },
  straight: { bevel: 0.025, bevelSteps: 1 },
  none: { bevel: 0 },
};
let cut = flag('cut', 'round');

interface Standing {
  readonly mesh: MeshHandle;
  readonly x: number;
  readonly y: number;
  readonly model: Float32Array;
}
let letters: Standing[] = [];
let width = 1;
let height = 1;

// #region letters
/** Lay the words out, and make each letter a mesh of its own that can move by itself. */
function write(): void {
  for (const mesh of new Set(letters.map((letter) => letter.mesh))) renderer.disposeMesh(mesh);
  const laid = layOutText(font, WORDS, { size: 1.5, lineHeight: 1.05, baseline: 'bottom' });
  const style: LetterStyle = {
    size: 1.5,
    depth: 0.22,
    ...CUTS[cut],
    color: srgbColor(0.96, 0.93, 0.86),
    sideColor: srgbColor(0.82, 0.22, 0.12),
  };
  /* One mesh for each glyph, however many times it comes. */
  const cutOnce = new Map<number, MeshHandle>();
  letters = laid.letters.map(({ glyph, x, y }) => {
    const mesh = cutOnce.get(glyph) ?? renderer.createMesh(buildGlyphMesh(font, glyph, style));
    cutOnce.set(glyph, mesh);
    return { mesh, x, y, model: new Float32Array(16) };
  });
  width = laid.width;
  height = laid.height;
}
// #endregion
write();

controls([
  {
    key: 'cut',
    label: 'bevel',
    value: cut,
    options: Object.keys(CUTS).map((name) => ({ text: name, value: name })),
    change: (name) => {
      cut = name;
      write();
    },
  },
]);
addEventListener('dragover', (event) => event.preventDefault());
addEventListener('drop', (event) => {
  event.preventDefault();
  const dropped = event.dataTransfer?.files[0];
  void dropped?.arrayBuffer().then((bytes) => {
    font = readFont(bytes);
    write();
    time = 0;
  });
});

const floor = renderer.createMesh(
  new MeshBuilder().addBox([0, -0.1, 0], [60, 0.1, 60], srgbColor(0.2, 0.33, 0.42)).build(),
);
const still = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
const SUN: Vec3 = [-0.45, 0.62, 0.64];
const env = createEnvironment({
  directionalDir: SUN,
  directionalColor: [2.6, 2.4, 2.1],
  ambient: [0.34, 0.4, 0.55],
  ambientGround: [0.12, 0.12, 0.16],
  fogColor: srgbColor(0.16, 0.27, 0.36),
  fogDensity: 0.03,
  shadowStrength: 0.9,
});
const lightMatrix = new Float32Array(16);
env.lightViewProj = lightMatrix;
const casters: ShadowCasters = (sink) => {
  for (const { mesh, model } of letters) sink.mesh(mesh, model);
};

let time = 0;

/** Where a letter is a while after its turn came: it springs up out of the floor and settles. */
function stand(letter: Standing, index: number, seconds: number): void {
  const since = Math.max(seconds - 0.25 - index * 0.07, 0);
  const spring = 1 - Math.exp(-since * 4.5) * Math.cos(since * 9);
  const turn = (1 - Math.min(spring, 1.4)) * 1.2 + Math.sin(seconds * 0.9 + index * 0.55) * 0.1;
  const [c, s] = [Math.cos(turn), Math.sin(turn)];
  letter.model.set([c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0]);
  /* About its own middle and not its left edge, which is where a glyph's origin is. */
  letter.model.set([letter.x, (letter.y + 0.12) * spring - (1 - spring) * 2.6, 0, 1], 12);
}

stage.run({
  simulate(dt) {
    time += dt;
  },
  render() {
    letters.forEach((letter, index) => stand(letter, index, time));
    renderer.setOutputExposure(1);

    camera.fovYDeg = 34;
    const far = Math.max(width * (canvas.height / canvas.width), height * 1.15) * 1.75 + 1;
    const sway = Math.sin(time * 0.22) * 0.5;
    camera.position[0] = Math.sin(sway) * far;
    camera.position[1] = height * 0.7;
    camera.position[2] = Math.cos(sway) * far;
    camera.lookAt(0, height * 0.47, 0);

    env.shadowDepthSpan = computeLightMatrix(
      SUN,
      0,
      height / 2,
      0,
      Math.max(width, height) * 0.75 + 1,
      renderer.shadowMapSize,
      lightMatrix,
    );
    renderer.beginShadowPass(lightMatrix);
    renderer.drawShadowCasters(casters);
    renderer.endShadowPass();

    renderer.beginFrame(env.fogColor);
    renderer.bindMeshPass(camera, env);
    renderer.drawMesh(floor, still);
    for (const { mesh, model } of letters) renderer.drawMesh(mesh, model);
    renderer.endFrame();
  },
});
