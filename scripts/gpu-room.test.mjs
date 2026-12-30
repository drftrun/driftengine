import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { gpuMemory, roomOnGpu, watchGpu } from '../packages/core/scripts/gpuRoom.mjs';

const card = (free, total = 16_000) => ({ total, used: total - free, free });

test('A FULL CARD IS WAITED FOR, and one that stays full is said in numbers and not filled', async () => {
  const seen = [card(400), card(900), card(6_000)];
  const said = [];
  let pauses = 0;
  await roomOnGpu({
    read: () => seen.shift(),
    pause: async () => void (pauses += 1),
    say: (line) => said.push(line),
  });
  assert.equal(pauses, 2);
  assert.equal(said.length, 1);
  assert.match(said[0], /0\.4 GB free of 15\.6/);
  await assert.rejects(
    roomOnGpu({ waitMs: 3000, read: () => card(400), pause: async () => {}, say: () => {} }),
    /Something else is drawing/,
  );
});

test('one that was opened a moment ago is counted for what it has yet to take', async () => {
  await roomOnGpu({ read: () => card(3_000), waitMs: 0, say: () => {} });
  await assert.rejects(
    roomOnGpu({ read: () => card(3_000), young: () => 1, waitMs: 0, say: () => {} }),
  );
});

test('A CARD THAT SAYS NOTHING HOLDS NOBODY BACK, nor does a chip that draws in the machine’s own memory', async () => {
  const home = mkdtempSync(path.join(tmpdir(), 'cards-'));
  try {
    assert.equal(gpuMemory(path.join(home, 'none')), null);
    const make = (name, total, used) => {
      mkdirSync(path.join(home, name, 'device'), { recursive: true });
      if (total === null) return;
      writeFileSync(path.join(home, name, 'device/mem_info_vram_total'), `${total * 1_048_576}\n`);
      writeFileSync(path.join(home, name, 'device/mem_info_vram_used'), `${used * 1_048_576}\n`);
    };
    make('card0', 512, 500);
    make('card2', null);
    assert.equal(gpuMemory(home), null);
    await roomOnGpu({ read: () => gpuMemory(home), waitMs: 0 });
    make('card1', 16_304, 681);
    assert.deepEqual(gpuMemory(home), { total: 16_304, used: 681, free: 15_623 });
  } finally {
    rmSync(home, { recursive: true, force: true });
  }
});

test('A BROWSER IS CLOSED WHEN THE CARD FILLS WHILE IT IS OPEN, once, and not for one moment of it', async () => {
  const seen = [card(5_000), card(600), card(5_000), card(600), card(500), card(400), card(300)];
  let [closed, asked] = [0, 0];
  const said = [];
  await new Promise((resolve) => {
    watchGpu(
      () => {
        closed += 1;
        setTimeout(resolve, 30);
      },
      {
        every: 2,
        read: () => ((asked += 1), seen[asked - 1] ?? card(300)),
        say: (line) => said.push(line),
      },
    );
    /* The watch keeps nobody waiting, so something else has to. */
    setTimeout(resolve, 2_000);
  });
  assert.equal(closed, 1);
  assert.equal(asked, 5);
  assert.match(said[0], /close its pages/);
});
