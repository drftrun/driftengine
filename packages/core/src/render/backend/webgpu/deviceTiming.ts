/**
 * Whether a device's work is to be timed: what the profile asks (`RenderQuality.gpuTiming`), apart from what the device can.
 *
 * **The device is given `timestamp-query` wherever the adapter offers it**, so timing switched on while the game runs finds
 * a device that can, where asking for it only when timing was on at creation left a device that could not. The feature
 * attaches nothing by itself. What attaches stamps to a pass is asked for here: the renderer says it when it is made and
 * again on a live change, and every part that times its own work, the GPU-driven pass, the field's composer and a probe's
 * bake, reads this as well as the feature. **What it gives up** is a part made before timing was switched on, which goes on
 * untimed until it is made again; the frame's own timer follows the switch at once.
 */

const ASKED = new WeakMap<GPUDevice, boolean>();

/** Say whether this device's work is to be timed. */
export function setTimingAsked(device: GPUDevice, asked: boolean): void {
  ASKED.set(device, asked);
}

/** Whether this device's work is to be timed: asked for, and a device that can. */
export function timingAsked(device: GPUDevice): boolean {
  return ASKED.get(device) === true && device.features?.has('timestamp-query') === true;
}
