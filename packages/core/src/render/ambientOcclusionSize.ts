/** Half a side of the frame, for the occlusion both backends measure at half size: a frame of an odd size has one pixel more, never one less. */
export function halfOf(side: number): number {
  return Math.max(1, Math.ceil(side / 2));
}
