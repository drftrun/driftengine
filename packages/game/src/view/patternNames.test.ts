import { expect, it } from 'vitest';

import { PATTERNS as DRAWN } from '@driftengine/assets';
import { PATTERNS as SAID } from '../project/patternNames.ts';

it('EVERY PATTERN A FILE CAN NAME IS ONE THAT IS DRAWN, and the other way round', () => {
  expect(SAID).toEqual(DRAWN);
});
