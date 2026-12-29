import { createRenderer } from '@driftengine/core';
import { PersonBody, Skeleton, createPose, sampleClip } from '@driftengine/animation';
export const entry = [createRenderer, Skeleton, createPose, sampleClip, PersonBody];
