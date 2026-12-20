/**
 * The shapes and sizes of screen a game can be seen in while it is made: a shape alone, filled as large as the view allows,
 * or a device at its own size in CSS pixels, scaled to fit, so that words and buttons stand where they would on it.
 */

export interface Frame {
  readonly id: string;
  readonly label: string;
  readonly width: number;
  readonly height: number;
  /** Laid out at its own size and scaled, rather than only shaped. */
  readonly device: boolean;
  /** A touch screen: a game played in it draws its stick and buttons. */
  readonly touch: boolean;
}

const shape = (id: string, label: string, width: number, height: number): Frame => ({
  id,
  label,
  width,
  height,
  device: false,
  touch: false,
});
const device = (id: string, label: string, width: number, height: number, touch = true): Frame => ({
  id,
  label,
  width,
  height,
  device: true,
  touch,
});

/** Shapes first, then devices, each upright and on its side. */
export const FRAMES: readonly Frame[] = [
  shape('16:9', 'Wide, 16:9', 16, 9),
  shape('9:16', 'Tall, 9:16', 9, 16),
  shape('4:3', '4:3', 4, 3),
  shape('3:4', '3:4', 3, 4),
  shape('21:9', 'Cinema, 21:9', 21, 9),
  shape('1:1', 'Square, 1:1', 1, 1),
  device('phone', 'Phone, upright', 393, 852),
  device('phone-side', 'Phone, on its side', 852, 393),
  device('small-phone', 'Small phone, upright', 360, 740),
  device('small-phone-side', 'Small phone, on its side', 740, 360),
  device('tablet', 'Tablet, upright', 820, 1180),
  device('tablet-side', 'Tablet, on its side', 1180, 820),
  device('laptop', 'Laptop', 1366, 768, false),
  device('desktop', 'Desktop, full HD', 1920, 1080, false),
];

/** The sizes a game's screens are made for and looked at in: what the panel and the agent name, and the frame of each. */
export type SeenAt = 'desk' | 'phone' | 'upright';
const SEEN: Readonly<Record<SeenAt, string>> = {
  desk: 'desktop',
  phone: 'phone-side',
  upright: 'phone',
};
export const frameOf = (size: SeenAt): Frame =>
  FRAMES.find((one) => one.id === SEEN[size]) as Frame;
export const sizeOf = (frame: Frame | null): SeenAt | null =>
  (Object.keys(SEEN) as SeenAt[]).find((one) => SEEN[one] === frame?.id) ?? null;

/** Where a frame stands in a room of a size, a margin from its edges: its size as laid out, its scale, and its corner. */
export function placeFrame(
  frame: Frame,
  room: { readonly width: number; readonly height: number },
  margin = 20,
): {
  readonly width: number;
  readonly height: number;
  readonly scale: number;
  readonly left: number;
  readonly top: number;
} {
  const across = Math.max(1, room.width - margin * 2);
  const down = Math.max(1, room.height - margin * 2);
  const fit = Math.min(across / frame.width, down / frame.height);
  const [width, height, scale] = frame.device
    ? [frame.width, frame.height, fit]
    : [Math.floor(frame.width * fit), Math.floor(frame.height * fit), 1];
  return {
    width,
    height,
    scale,
    left: Math.round((room.width - width * scale) / 2),
    top: Math.round((room.height - height * scale) / 2),
  };
}
