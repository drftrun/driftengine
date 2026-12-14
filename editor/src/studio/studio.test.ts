import { expect, it } from 'vitest';
import { saidIn } from './studio.ts';

it('a sentence comes along behind the # or in the address, and nothing else is taken for one', () => {
  const said = (hash: string, search = ''): string | undefined => saidIn({ hash, search });
  expect(said('#say=A%20boat%2C%20and%20fog')).toBe('A boat, and fog');
  expect(said('', '?say=A+race')).toBe('A race');
  expect(said('#say=Here', '?say=There')).toBe('Here');
  expect(said('#say=%20', '?say=')).toBeUndefined();
  expect(said('#project=0b0d5c1e-0000-4000-8000-000000000000')).toBeUndefined();
  expect(said(`#say=${'x'.repeat(900)}`)).toHaveLength(600);
});
