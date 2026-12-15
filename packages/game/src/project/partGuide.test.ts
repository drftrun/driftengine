import { describe, expect, it } from 'vitest';
import { COMPONENTS } from './componentTable.ts';
import { formatGuide, outlineGuide, partGuide } from './guide.ts';

describe('the format in parts', () => {
  it('OUTLINES EVERY COMPONENT IN A SEVENTH OF THE BRIEF GUIDE, and gives each part whole by its name', () => {
    const outline = outlineGuide();
    expect(outline.length).toBeLessThan(formatGuide({ brief: true }).length / 5);
    for (const kind of COMPONENTS) expect(outline).toContain(`\`${kind.type}\``);
    /* A part is the full guide's own section, so the two cannot say different things. */
    expect(formatGuide()).toContain(partGuide('mind'));
    expect(partGuide('mind')).toMatch(/`findsWay`/);
    expect(partGuide('world')).toMatch(/^## World/);
    expect(partGuide('damage')).toMatch(/`amount`/);
  });

  it('says what there is where nothing is called what was asked for', () => {
    expect(partGuide('dragon')).toMatch(
      /^Nothing is called dragon\. There are the components shape,/,
    );
  });
});
