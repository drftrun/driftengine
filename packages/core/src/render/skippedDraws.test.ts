/** A hole nobody can look at, said by name: a mesh that was there all along and was missing the first time it was drawn. */
import { describe, expect, it } from 'vitest';
import { SkippedDraws, THERE_FOR_FRAMES } from './skippedDraws.ts';

function watched() {
  const said: string[] = [];
  const skipped = new SkippedDraws((words) => said.push(words));
  const frames = (n: number, ...missing: object[]): void => {
    for (let i = 0; i < n; i += 1) {
      for (const mesh of missing) skipped.leftOut(mesh);
      skipped.endFrame();
    }
  };
  const mesh = (label?: string): object => {
    const one = {};
    skipped.made(one, label);
    return one;
  };
  return { said, frames, mesh };
}

describe('a mesh whose first draw was left out', () => {
  it('IS NAMED WHERE IT WAS THERE ALL ALONG, once it is drawn, with how long it was missing', () => {
    const { said, frames, mesh } = watched();
    const [teeth, tongue] = [mesh('teeth'), mesh('tongue')];
    frames(THERE_FOR_FRAMES);
    frames(3, teeth, tongue);
    expect(said).toEqual([]);
    frames(1);
    expect(said).toHaveLength(1);
    expect(said[0]).toMatch(/not drawn for 3 frames.*: teeth, tongue\. prepareMesh/);
    /* And of it no more. */
    frames(2, teeth);
    frames(2);
    expect(said).toHaveLength(1);
  });

  it('is nobody’s business where it is drawn as it is made, as a world that arrives is', () => {
    const { said, frames, mesh } = watched();
    frames(500);
    frames(20, mesh('hill'));
    frames(5);
    expect(said).toEqual([]);
  });

  it('is said to have no name where it has none, and stops being said, well after a loading screen has had its share', () => {
    const { said, frames, mesh } = watched();
    const all = Array.from({ length: 30 }, () => mesh());
    frames(THERE_FOR_FRAMES);
    for (const one of all) {
      frames(1, one);
      frames(1);
    }
    expect(said).toHaveLength(24);
    expect(said[0]).toMatch(/not drawn for 1 frame while.*MeshOptions\.label/);
    expect(said[22]).not.toMatch(/No more/);
    expect(said[23]).toMatch(/No more of this is said/);
  });

  it('names two dozen and counts the rest', () => {
    const { said, frames, mesh } = watched();
    const all = Array.from({ length: 27 }, (_, i) => mesh(`part ${i}`));
    frames(THERE_FOR_FRAMES);
    frames(1, ...all);
    frames(1);
    expect(said[0]).toMatch(/part 0, .*part 23 and 3 more/);
  });
});
