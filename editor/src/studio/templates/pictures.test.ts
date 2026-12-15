import { existsSync } from 'node:fs';
import { expect, it } from 'vitest';
import { TEMPLATES } from './index.ts';

it('every starter has its picture on the first page', () => {
  for (const { id } of TEMPLATES)
    if (id !== 'empty')
      expect(existsSync(new URL(`../../../public/templates/${id}.webp`, import.meta.url)), id).toBe(
        true,
      );
});
