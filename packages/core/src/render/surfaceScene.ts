/**
 * The scene's surface clock and weather, decided once for both backends: the four numbers the lit
 * stage reads as `uSurfaceScene`. Each backend only uploads them, so the two cannot disagree about
 * what a wetness of 1.4 means — it means 1, as a share of lit windows past one means all of them.
 */
import type { Environment } from './environment.ts';
import { resolveShelter, type Shelter } from './falling.ts';
import { WEATHER_ROWS } from './shaders/flat/weatherRows.ts';

const SHELTER_ROW = new Float32Array(4);
/** `uWeather`, four numbers a row. */
export const WEATHER_FLOATS = WEATHER_ROWS * 4;

const unit = (value: number | undefined): number => Math.min(1, Math.max(0, value ?? 0));

/**
 * `uWeather`'s rows: how hard it rains on the ground, how much of it holds water and how much snow lies, then where none of it
 * reaches. Answers whether there is any.
 */
export function resolveWeather(env: Environment, shelter: Shelter, out: Float32Array): boolean {
  out[0] = unit(env.rain);
  out[1] = unit(env.puddles) * unit(env.wetness);
  out[2] = unit(env.snow);
  resolveShelter(shelter, SHELTER_ROW);
  out.set(SHELTER_ROW, 4);
  /* An orthographic matrix has no fourth row to speak of. */
  const m = shelter.matrix;
  for (let row = 0; row < 3; row++)
    for (let k = 0; k < 4; k++) out[8 + row * 4 + k] = m[k * 4 + row] as number;
  return (out[0] as number) + (out[1] as number) + (out[2] as number) > 0;
}

/** Fill `out`: seconds on the caller's clock, wetness, the lit share, the late share. */
export function resolveSurfaceScene(env: Environment, out: Float32Array): void {
  out[0] = env.surfaceTime ?? 0;
  out[1] = unit(env.wetness);
  out[2] = unit(env.litWindows);
  out[3] = unit(env.lateWindows);
}
