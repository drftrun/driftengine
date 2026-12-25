/** The manual's samples of movements made from poses. */
import { type Movement, evenTime } from '@driftengine/animator';

// #region even
/** The same poses with nothing sudden between them, and the frame at which a step in it is heard now. */
export function smoothed(movement: Movement, step: number): { movement: Movement; step: number } {
  const { movement: even, shows } = evenTime(movement);
  return { movement: even, step: shows.findIndex((moment) => moment >= step) };
}
// #endregion
