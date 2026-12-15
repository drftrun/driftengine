/**
 * Marks: a stain, a scorch, a poster, a painted sign, laid on whatever a thing points at. A mark with a picture is laid into
 * the colour of what it lands on; one without is a colour projected onto it from the depth already drawn.
 *
 * Pointed by the thing's own turn: it marks along its down, so one on the floor is as it is placed and one on a wall is
 * turned to face it. **Eight pictures at a time**, the eight nearest whoever looks, because the engine carries eight in
 * every lit draw; a colour mark has no such limit and costs a draw of its own.
 */
import { BASE_DECAL_TILE, DecalProjector } from '@driftengine/core';
import type { BaseDecal, Camera, RendererApi } from '@driftengine/core';
import { linearColor } from '../runtime/math.ts';
import type { Play } from '../runtime/play.ts';
import type { Thing } from '../runtime/thing.ts';
import { decodable } from './images.ts';
import type { AssetSource } from './images.ts';

/** How many pictures a frame lays: the engine's own count. */
const MOST = 8;

interface Laid {
  readonly center: [number, number, number];
  readonly halfExtents: [number, number, number];
  readonly forward: [number, number, number];
  readonly up: [number, number, number];
  image: number;
  opacity: number;
}

export class Marks {
  private readonly projectors = new Map<string, DecalProjector>();
  /** Each picture as the browser decoded it, null where it could not be, and absent until asked. */
  private readonly pictures = new Map<string, ImageBitmap | null>();
  private readonly reading = new Set<string>();
  private readonly slots: Laid[] = Array.from({ length: MOST }, () => ({
    center: [0, 0, 0],
    halfExtents: [0.5, 0.5, 0.25],
    forward: [0, -1, 0],
    up: [0, 0, -1],
    image: 0,
    opacity: 1,
  }));
  private readonly laid: BaseDecal[] = [];
  private readonly near: Thing[] = [];
  private readonly images: ImageBitmap[] = [];
  /** The picture each laid mark showed last frame, to know when the images handed over have to change. */
  private readonly shown: ImageBitmap[] = [];
  private readonly color: [number, number, number] = [1, 1, 1];

  constructor(
    private readonly renderer: RendererApi,
    private readonly source: AssetSource,
  ) {}

  /** Before the draws they land on: the pictures nearest the eye laid into the colour of what is under them. */
  lay(play: Play, eye: Camera): void {
    this.near.length = 0;
    for (const thing of play.having('decal'))
      if (thing.shown && this.pictureOf(thing.text('decal', 'picture')) !== null)
        this.near.push(thing);
    if (this.near.length > MOST) {
      /* More than can be laid: the nearest. A sort, which is rare enough not to be every frame's cost. */
      const [ex, ey, ez] = eye.position as unknown as [number, number, number];
      const far = (one: Thing): number => (one.x - ex) ** 2 + (one.y - ey) ** 2 + (one.z - ez) ** 2;
      this.near.sort((a, b) => far(a) - far(b));
      this.near.length = MOST;
    }
    /* The images first, and only when which ones changed: handing them over uploads them. */
    let changed = this.near.length !== this.shown.length;
    for (let i = 0; i < this.near.length && !changed; i += 1)
      changed = this.pictureOf((this.near[i] as Thing).text('decal', 'picture')) !== this.shown[i];
    if (changed) {
      this.shown.length = 0;
      this.images.length = 0;
      for (const thing of this.near) {
        const picture = this.pictureOf(thing.text('decal', 'picture')) as ImageBitmap;
        this.shown.push(picture);
        if (!this.images.includes(picture)) this.images.push(picture);
      }
      this.renderer.setBaseDecalImages(this.images);
    }
    this.laid.length = 0;
    for (let i = 0; i < this.near.length; i += 1) {
      const thing = this.near[i] as Thing;
      const slot = this.slots[i] as Laid;
      posed(thing, slot.center, slot.halfExtents, slot.forward, slot.up);
      slot.image = this.images.indexOf(this.shown[i] as ImageBitmap);
      slot.opacity = thing.number('decal', 'opacity');
      this.laid.push(slot);
    }
    this.renderer.setBaseDecals(this.laid);
  }

  /** After the opaque world: the colour marks, projected onto what is already drawn. */
  draw(play: Play): void {
    for (const thing of play.having('decal')) {
      if (!thing.shown || thing.text('decal', 'picture') !== '') continue;
      let projector = this.projectors.get(thing.id);
      if (projector === undefined) {
        projector = new DecalProjector({
          center: [0, 0, 0],
          halfExtents: [0.5, 0.5, 0.25],
          forward: [0, -1, 0],
          up: [0, 0, -1],
        });
        this.projectors.set(thing.id, projector);
      }
      const slot = this.slots[0] as Laid;
      posed(thing, slot.center, slot.halfExtents, slot.forward, slot.up);
      projector.setPose(slot.center, slot.forward, slot.up);
      projector.setSize(slot.halfExtents);
      linearColor(thing.text('decal', 'color'), this.color);
      projector.setColor(this.color);
      projector.opacity = thing.number('decal', 'opacity');
      projector.softness = thing.number('decal', 'softness');
      this.renderer.drawDecal(projector);
    }
  }

  /** A picture by its file, read the first time it is asked for: null until it is there, or where it cannot be. */
  private pictureOf(path: string): ImageBitmap | null {
    if (path === '') return null;
    const known = this.pictures.get(path);
    if (known !== undefined) return known;
    if (!this.reading.has(path)) {
      this.reading.add(path);
      void this.read(path);
    }
    return null;
  }

  private async read(path: string): Promise<void> {
    try {
      const blob = await this.source.read(path);
      if (blob === null) {
        this.pictures.set(path, null);
        return;
      }
      /* At the size every mark's picture is laid at: the engine takes a square of BASE_DECAL_TILE and no other. */
      const tile = BASE_DECAL_TILE;
      const read = await createImageBitmap(await decodable(path, blob), {
        resizeWidth: tile,
        resizeHeight: tile,
        resizeQuality: 'high',
      });
      /*
       * Turned across, as it is read: the engine lays a picture's right along up × forward, which from the side the mark
       * is seen from is its left, and a sign came out written backwards.
       */
      const canvas = new OffscreenCanvas(tile, tile);
      const pen = canvas.getContext('2d');
      if (pen === null) {
        this.pictures.set(path, read);
        return;
      }
      pen.scale(-1, 1);
      pen.drawImage(read, -tile, 0);
      read.close();
      this.pictures.set(path, canvas.transferToImageBitmap());
    } catch {
      this.pictures.set(path, null);
    }
  }

  /** A file put over another of the same name: its picture is read again. */
  renew(path: string): void {
    this.pictures.get(path)?.close();
    this.pictures.delete(path);
    this.reading.delete(path);
    this.shown.length = 0;
  }

  dispose(): void {
    for (const picture of this.pictures.values()) picture?.close();
    this.pictures.clear();
    this.projectors.clear();
  }
}

/** Where a thing's mark is and which way it points: along the thing's down, its picture's top towards its forward. */
function posed(
  thing: Thing,
  center: [number, number, number],
  half: [number, number, number],
  forward: [number, number, number],
  up: [number, number, number],
): void {
  const m = thing.node.worldMatrix;
  const size = thing.components.get('decal')?.['size'] as unknown as
    readonly [number, number, number] | undefined;
  const [w, l, d] = size ?? [1, 1, 0.5];
  const sy = Math.hypot(m[4] as number, m[5] as number, m[6] as number) || 1;
  const sz = Math.hypot(m[8] as number, m[9] as number, m[10] as number) || 1;
  center[0] = m[12] as number;
  center[1] = m[13] as number;
  center[2] = m[14] as number;
  forward[0] = -(m[4] as number) / sy;
  forward[1] = -(m[5] as number) / sy;
  forward[2] = -(m[6] as number) / sy;
  up[0] = -(m[8] as number) / sz;
  up[1] = -(m[9] as number) / sz;
  up[2] = -(m[10] as number) / sz;
  half[0] = w / 2;
  half[1] = l / 2;
  half[2] = d / 2;
}
