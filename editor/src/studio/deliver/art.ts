/** Pictures of a game at the sizes others ask for: icons, covers and the images a store wants. */
import { viewable } from '../ui/preview.ts';
import type { Session } from '../session.ts';

export interface ArtOptions {
  /** Words over the picture: the game's name, for a cover. */
  readonly title?: string;
  readonly type?: 'image/png' | 'image/jpeg' | 'image/webp';
  /** Only the words, on nothing: the logo a library lays over its own picture. */
  readonly bare?: boolean;
}

async function bitmapOf(blob: Blob): Promise<ImageBitmap | null> {
  try {
    return await createImageBitmap(blob);
  } catch {
    /* A browser makes no bitmap of an SVG that has no size of its own. */
    const url = URL.createObjectURL(blob);
    try {
      const image = new Image(1024, 1024);
      image.src = url;
      await image.decode();
      return await createImageBitmap(image, { resizeWidth: 1024, resizeHeight: 1024 });
    } catch {
      return null;
    } finally {
      URL.revokeObjectURL(url);
    }
  }
}

/** The image a setting names, as the project holds it. */
async function named(session: Session, setting: 'icon' | 'cover'): Promise<ImageBitmap | null> {
  const path = session.project.game.settings[setting];
  const blob = typeof path === 'string' ? session.assets.get(path) : undefined;
  return blob === undefined || typeof path !== 'string'
    ? null
    : bitmapOf(await viewable(path, blob, 2560).catch(() => blob));
}

function cover(
  context: OffscreenCanvasRenderingContext2D,
  image: ImageBitmap,
  width: number,
  height: number,
): void {
  const scale = Math.max(width / image.width, height / image.height);
  const [w, h] = [image.width * scale, image.height * scale];
  context.drawImage(image, (width - w) / 2, (height - h) / 2, w, h);
}

/** Words broken into the fewest lines that fit, at the largest size that fits them. */
function fitted(
  context: OffscreenCanvasRenderingContext2D,
  text: string,
  width: number,
  height: number,
): { lines: string[]; size: number } {
  const words = text.split(/\s+/);
  for (let size = Math.round(height); size > 8; size = Math.floor(size * 0.94)) {
    context.font = `800 ${size}px Archivo, system-ui, sans-serif`;
    const lines: string[] = [];
    let line = '';
    for (const word of words) {
      const next = line === '' ? word : `${line} ${word}`;
      if (context.measureText(next).width <= width) line = next;
      else {
        if (line !== '') lines.push(line);
        line = word;
      }
    }
    lines.push(line);
    if (
      lines.length * size * 0.98 <= height &&
      lines.every((one) => context.measureText(one).width <= width)
    )
      return { lines, size };
  }
  return { lines: [text], size: 8 };
}

/** One picture: the scene behind, and the words in the part of it a store leaves alone. */
export async function picture(
  scene: ImageBitmap | null,
  width: number,
  height: number,
  options: ArtOptions = {},
): Promise<Blob> {
  await document.fonts.load('800 40px Archivo').catch(() => undefined);
  const canvas = new OffscreenCanvas(width, height);
  const context = canvas.getContext('2d');
  if (context === null) throw new Error('This browser cannot draw a picture.');
  if (options.bare !== true) {
    context.fillStyle = '#101216';
    context.fillRect(0, 0, width, height);
    if (scene !== null) cover(context, scene, width, height);
  }
  if (options.title !== undefined && options.title !== '') {
    const tall = height > width * 1.15;
    const [w, h] =
      options.bare === true
        ? [width * 0.96, height * 0.9]
        : [width * (tall ? 0.84 : 0.8), height * (tall ? 0.26 : 0.46)];
    const { lines, size } = fitted(context, options.title, w, h);
    const total = lines.length * size * 0.98;
    const top =
      options.bare === true
        ? (height - total) / 2
        : tall
          ? height * 0.1
          : height - total - height * 0.12;
    if (options.bare !== true) {
      const shade = context.createLinearGradient(
        0,
        tall ? 0 : height,
        0,
        tall ? height * 0.5 : height * 0.3,
      );
      shade.addColorStop(0, '#000000a8');
      shade.addColorStop(1, '#00000000');
      context.fillStyle = shade;
      context.fillRect(0, 0, width, height);
    }
    context.textAlign = 'center';
    context.textBaseline = 'top';
    context.fillStyle = '#ffffff';
    context.shadowColor = '#000000b0';
    context.shadowBlur = size * 0.16;
    context.shadowOffsetY = size * 0.03;
    lines.forEach((line, i) => context.fillText(line, width / 2, top + i * size * 0.98));
  }
  return canvas.convertToBlob({ type: options.type ?? 'image/png', quality: 0.92 });
}

/** The scene as it is in the middle of the screen now, or the cover somebody chose. */
export async function keyArt(
  session: Session,
  shot: (width: number, height: number) => Promise<Blob | null>,
): Promise<ImageBitmap | null> {
  const chosen = await named(session, 'cover');
  if (chosen !== null) return chosen;
  const blob = await shot(2560, 1440);
  return blob === null ? null : bitmapOf(blob);
}

/** The icon somebody chose, or one made of the game's colour, its picture and its first letter. */
export async function iconOf(
  session: Session,
  size: number,
  art: ImageBitmap | null,
  type: ArtOptions['type'] = 'image/png',
): Promise<Blob> {
  const chosen = await named(session, 'icon');
  const canvas = new OffscreenCanvas(size, size);
  const context = canvas.getContext('2d');
  if (context === null) throw new Error('This browser cannot draw a picture.');
  if (chosen !== null) {
    cover(context, chosen, size, size);
    return canvas.convertToBlob({ type, quality: 0.94 });
  }
  const accent = String(session.project.game.settings['accent'] ?? '#f5a524');
  context.fillStyle = accent;
  context.fillRect(0, 0, size, size);
  if (art !== null) {
    context.globalAlpha = 0.92;
    cover(context, art, size, size);
    context.globalAlpha = 1;
    const shade = context.createLinearGradient(0, 0, 0, size);
    shade.addColorStop(0, '#00000010');
    shade.addColorStop(1, '#000000b0');
    context.fillStyle = shade;
    context.fillRect(0, 0, size, size);
  }
  await document.fonts.load('800 40px Archivo').catch(() => undefined);
  const letter = [...session.project.game.name.trim()][0]?.toUpperCase() ?? 'D';
  context.font = `800 ${size * 0.62}px Archivo, system-ui, sans-serif`;
  context.textAlign = 'center';
  context.textBaseline = 'alphabetic';
  context.fillStyle = '#ffffff';
  context.shadowColor = '#00000080';
  context.shadowBlur = size * 0.05;
  context.fillText(letter, size / 2, size * 0.73);
  return canvas.convertToBlob({ type, quality: 0.94 });
}
