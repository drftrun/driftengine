import type { MeshHandle, RendererApi } from '@driftengine/core';

/** One of the two draws of a pair. */
export interface SurfaceDraw {
  /** `MeshOptions.label`, or null where the mesh was made without one. */
  readonly label: string | null;
  /** Which mesh it is, counted from 1 in the order they were made. */
  readonly number: number;
  /** The label, or the mesh's number and where in the game it was made, and which instance it is. */
  readonly name: string;
}

/** Two surfaces in one plane, facing one way, over the same ground. */
export interface SurfaceFinding {
  readonly a: SurfaceDraw;
  /** The same draw as `a` where a mesh overlaps itself. */
  readonly b: SurfaceDraw;
  /** The middle of their largest overlap, in the world. */
  readonly position: readonly [number, number, number];
  /** How much they overlap, in square world units. */
  readonly area: number;
  /** The layer both are drawn on. */
  readonly depthLayer: number;
  /** How many times these two meshes met like this in the frame; `area` is the largest of them. */
  readonly times: number;
  /** All of it in words, with what to do about it. */
  readonly message: string;
}

export interface SurfaceOptions {
  /** How far apart two planes may be and still tie, in world units. A thousandth unless said. */
  readonly tolerance?: number;
  /** The least overlap worth reporting, in square world units. A hundredth unless said. */
  readonly minArea?: number;
  /** Triangles read of a frame before it stops and says how many it did not. Two million unless said. */
  readonly maxTriangles?: number;
  /** Pairs that are meant, by label; `'*'` is any mesh. */
  readonly allow?: readonly (readonly [string, string])[];
  /** Told of each pair once. The console unless given. */
  readonly report?: (finding: SurfaceFinding) => void;
}

export interface SurfaceWatch {
  /** Look at the next frame, and answer with everything in it, said before or not. */
  look(): Promise<{
    readonly findings: readonly SurfaceFinding[];
    readonly triangles: number;
    readonly unseen: number;
  }>;
  /** A pair that is meant: labels, `'*'`, or the meshes themselves. */
  allow(one: string | MeshHandle, other: string | MeshHandle): void;
}

export function watchSurfaces(renderer: RendererApi, options?: SurfaceOptions): SurfaceWatch;
