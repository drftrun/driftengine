import {
  Crowd,
  checkMovement,
  makeMovement,
  personRig,
  readRecordings,
} from '@driftengine/animator';
export const entry = [personRig, makeMovement, checkMovement, Crowd, readRecordings];
