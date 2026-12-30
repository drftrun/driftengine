import type { RendererApi } from '@driftengine/core';

/** What one frame holds that is no colour. */
export interface BadPixelCount {
  readonly count: number;
  /** Some of the places, in pixels of the scene from its top left. */
  readonly at: readonly (readonly [x: number, y: number])[];
  readonly width: number;
  readonly height: number;
  /** A frame of eight bits holds no such value, so there a count of nought says nothing. */
  readonly isHdr: boolean;
}

export interface BadPixelWatch {
  /** What the next frame holds, or null where a frame keeps no colour to read. */
  look(): Promise<BadPixelCount | null>;
  /** Read every frame from here on. */
  start(): void;
  /** And no more of them: the worst there was. */
  stop(): Promise<BadPixelCount | null>;
}

/** Count the pixels of `renderer`'s frames that hold no colour. It draws nothing. */
export function watchBadPixels(renderer: RendererApi): BadPixelWatch;
