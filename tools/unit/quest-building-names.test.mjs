import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { MAIN_QUESTS } from '../../core/progress/quests.js';
import { VILLAGE } from '../../data/village.js';

test('任務列「去村莊的『…』」：每個任務指到的建築都查得到名字', () => {
  const names = new Map(VILLAGE.buildings.concat(VILLAGE.hiddenBuildings).map(b => [b.id, b.name]));
  for (const q of MAIN_QUESTS) if (q.building) assert.ok(names.get(q.building), `${q.id} ${q.building}`);
  assert.equal(names.get('shop'), '商店');
  assert.match(readFileSync(new URL('../../screens/board.js', import.meta.url), 'utf8'), /BLD_NAME = Object\.fromEntries\(VILLAGE\.buildings/);
});
