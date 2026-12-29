/**
 * What a particle hides and what it adds, apart: flat cards of one colour each over one background, so that every pixel is a sum
 * that can be done by hand.
 *
 *     /particleCover.html?transform=none          the numbers as they are blended
 *     /particleCover.html?transform=srgb          each pass grades itself, since nothing after it does
 *     /particleCover.html?transform=srgb&hdr=1    blended as light and graded once at the end
 *
 * The first row is one picture under the three blends and at three covers, then an image that is multiplied already: its edge, which
 * only glows, its core, which hides all, and half of each. The second is the same in fog, with a soft edge against a wall and a mote.
 * The third is smoke and sparks. `scripts/particle-cover-check.mjs` reads them all. Nothing under `src/` may import this.
 */
import {
  Camera,
  MeshBuilder,
  createEnvironment,
  createRenderer,
} from '../../packages/core/src/index';
import type {
  ParticleBlend,
  ParticleHandle,
  ParticleInstances,
  ParticleMaterial,
} from '../../packages/core/src/index';
import { DEV_RENDERER, askedQuality } from './askedQuality';

const COLUMNS = 8;
const CELL = 0.9;
const CARD = 0.4;
type Rgba = readonly [number, number, number, number];
/* An ordinary picture at half its opacity, and three pixels of a flame multiplied already. */
const PICTURE: Rgba = [204, 102, 51, 128];
const EDGE: Rgba = [102, 51, 26, 0];
const CORE: Rgba = [204, 102, 51, 255];
const HALF: Rgba = [102, 51, 26, 128];
const COLOUR = [0.8, 0.4, 0.2] as const;
const BLACK = [0, 0, 0] as const;

interface Card {
  readonly name: string;
  readonly blend: ParticleBlend;
  readonly material?: ParticleMaterial;
  readonly image?: Rgba;
  readonly multiplied?: boolean;
  readonly cover?: number | readonly [number, number];
  readonly colour?: readonly [number, number, number];
  readonly opacity?: number;
  readonly age?: number;
  readonly fog?: boolean;
  readonly soft?: number;
  /** A cover of the particle's own, over its batch's. */
  readonly own?: number;
}
const both = 'premultiplied';
const CARDS: readonly Card[] = [
  { name: 'alpha', blend: 'alpha', image: PICTURE },
  { name: 'cover 1', blend: both, image: PICTURE },
  { name: 'cover 0', blend: both, image: PICTURE, cover: 0 },
  { name: 'additive', blend: 'additive', image: PICTURE },
  { name: 'cover 0.5', blend: both, image: PICTURE, cover: 0.5, opacity: 0.5 },
  { name: 'edge', blend: both, image: EDGE, multiplied: true },
  { name: 'core', blend: both, image: CORE, multiplied: true },
  { name: 'half', blend: both, image: HALF, multiplied: true },
  { name: 'a quarter old', blend: both, image: PICTURE, cover: [0, 1], age: 0.25 },
  { name: 'fog alpha', blend: 'alpha', image: PICTURE, fog: true },
  { name: 'fog cover 1', blend: both, image: PICTURE, fog: true },
  { name: 'fog cover 0.5', blend: both, image: PICTURE, cover: 0.5, fog: true },
  { name: 'fog edge', blend: both, image: EDGE, multiplied: true, fog: true },
  { name: 'fog core', blend: both, image: CORE, multiplied: true, fog: true },
  { name: 'soft', blend: both, image: CORE, multiplied: true, soft: 0.2 },
  { name: 'mote', material: 'mote', blend: both, colour: COLOUR, opacity: 0.5, cover: 0.5 },
  { name: 'smoke', material: 'smoke', blend: both, colour: COLOUR, opacity: 0.5, cover: 0.5 },
  {
    name: 'fog smoke',
    material: 'smoke',
    blend: both,
    colour: COLOUR,
    opacity: 0.5,
    cover: 0.5,
    fog: true,
  },
  { name: 'spark', material: 'spark', blend: both, colour: COLOUR, opacity: 0.1, cover: 0 },
  { name: 'spark additive', material: 'spark', blend: 'additive', colour: COLOUR, opacity: 0.1 },
  {
    name: 'fog spark',
    material: 'spark',
    blend: both,
    colour: COLOUR,
    opacity: 0.1,
    cover: 0,
    fog: true,
  },
  {
    name: 'fog spark additive',
    material: 'spark',
    blend: 'additive',
    colour: COLOUR,
    opacity: 0.1,
    fog: true,
  },
  { name: 'dark spark', material: 'spark', blend: both, colour: BLACK, opacity: 0.5 },
  {
    name: 'fog dark spark',
    material: 'spark',
    blend: both,
    colour: BLACK,
    opacity: 0.5,
    fog: true,
  },
  { name: 'own 0', blend: both, image: PICTURE, cover: 1, own: 0, opacity: 0.5 },
  { name: 'own 1', blend: both, image: PICTURE, cover: [0, 0.5], own: 1, fog: true },
  { name: 'own in alpha', blend: 'alpha', image: PICTURE, own: 0 },
];

function one(at: readonly [number, number], card: Card): ParticleInstances {
  return {
    positions: new Float32Array([at[0], at[1], 0]),
    sizes: new Float32Array([CARD]),
    spins: new Float32Array(1),
    colors: new Float32Array(card.colour ?? [1, 1, 1]),
    alphas: new Float32Array([card.opacity ?? 1]),
    ages: new Float32Array([card.age ?? 0]),
    seeds: new Float32Array(1),
    velocities: new Float32Array(3),
    ...(card.own === undefined ? {} : { covers: new Float32Array([card.own]) }),
    count: 1,
    capacity: 1,
  };
}

async function main(): Promise<void> {
  const canvas = document.getElementById('canvas') as HTMLCanvasElement;
  const stats = document.getElementById('stats') as HTMLElement;
  const { renderer, backend } = await createRenderer(canvas, askedQuality(), DEV_RENDERER);
  renderer.resize();
  const camera = new Camera();
  camera.fovYDeg = 45;
  camera.near = 0.1;
  camera.far = 40;
  camera.position[2] = 5;
  camera.lookAt(0, 0, 0);
  camera.updateMatrices(canvas.width / canvas.height);
  /* White from everywhere and no sun, so what is lit is its own colour. */
  const clear = createEnvironment({ ambient: [1, 1, 1], directionalColor: [0, 0, 0] });
  /* A tenth of what is there lost to every metre, and half of it at the five the cards are from the eye. */
  const fogged = createEnvironment({
    ambient: [1, 1, 1],
    directionalColor: [0, 0, 0],
    fogMode: 'linear',
    fogNear: 0,
    fogFar: 10,
    fogColor: [0.5, 0.6, 0.7],
  });
  const images = new Map<Rgba, ReturnType<typeof renderer.createSurfaceTexture>>();
  for (const image of [PICTURE, EDGE, CORE, HALF]) {
    const pixels = new Uint8ClampedArray(4 * 4 * 4);
    for (let i = 0; i < pixels.length; i += 1) pixels[i] = image[i % 4] as number;
    /* The edge as a bitmap and the rest as pixels: the two ways a colour under no alpha gets here whole. */
    const given = new ImageData(pixels, 4, 4);
    const source =
      image === EDGE ? await createImageBitmap(given, { premultiplyAlpha: 'none' }) : given;
    images.set(image, renderer.createSurfaceTexture(source));
  }
  const drawn: { batch: ParticleHandle; data: ParticleInstances; card: Card }[] = [];
  const cells: Record<string, number[]> = {};
  const seen = new Float32Array(2);
  const pixelOf = (x: number, y: number, z: number): number[] => {
    camera.project(seen, x, y, z, 1, 1);
    return [...seen];
  };
  CARDS.forEach((card, i) => {
    const at = [
      ((i % COLUMNS) - (COLUMNS - 1) / 2) * CELL,
      (1 - Math.floor(i / COLUMNS)) * CELL,
    ] as const;
    const texture = card.image === undefined ? undefined : images.get(card.image);
    const batch = renderer.createParticles(1, {
      material: card.material ?? 'sprite',
      blend: card.blend,
      fog: card.fog === true,
      coreGain: 2,
      softDepth: card.soft ?? 0,
      premultipliedImage: card.multiplied === true,
      ...(card.cover === undefined ? {} : { cover: card.cover }),
      ...(texture === undefined ? {} : { texture }),
    });
    drawn.push({ batch, data: one(at, card), card });
    cells[card.name] = [...pixelOf(at[0], at[1], 0), at[0], at[1]];
  });
  /* A wall a tenth of a metre behind the one with a soft edge, and where to read it over the card. */
  const [, , x, y] = cells['soft'] as [number, number, number, number];
  const wall = renderer.createMesh(
    new MeshBuilder()
      .addQuad([-0.5, -0.5, 0], [0.5, -0.5, 0], [0.5, 0.5, 0], [-0.5, 0.5, 0], [0.3, 0.3, 0.3])
      .build(),
  );
  const behind = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, -0.1, 1]);
  cells['wall'] = pixelOf(x, y + 0.46, -0.1);

  let frames = 0;
  const frame = (): void => {
    renderer.beginFrame([0.2, 0.4, 0.6]);
    renderer.bindMeshPass(camera, clear);
    renderer.drawMesh(wall, behind);
    for (const { batch, data, card } of drawn)
      renderer.drawParticles(batch, data, camera, card.fog === true ? fogged : clear, 0);
    renderer.endFrame();
    if (++frames === 30) Object.assign(globalThis, { cells, drawnFor: backend });
    requestAnimationFrame(frame);
  };
  frame();
  stats.textContent = `${backend} · hides and shines · ${location.search}`;
}

void main();
