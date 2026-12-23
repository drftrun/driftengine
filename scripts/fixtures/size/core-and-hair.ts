import { createRenderer } from '@driftengine/core';
import {
  Hair,
  HairCards,
  HairMotion,
  growHairs,
  hairRefusal,
  hairShell,
  moveShell,
} from '@driftengine/hair';
export const entry = [
  createRenderer,
  Hair,
  HairCards,
  HairMotion,
  growHairs,
  hairRefusal,
  hairShell,
  moveShell,
];
