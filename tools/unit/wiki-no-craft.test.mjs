/* 維修 M4（docs/maintenance/BUGS.md）：掉裝備開著（正式站預設）時鐵匠鋪不能打造，圖鑑不能再叫學生打造。 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { howText, sourceText } from '../../screens/wiki-ui.js';
import { buildItemIndex } from '../../data/items.js';

test('怎麼拿：不寫打造，而且每件武器、裝備都還有話可說', () => {
  for (const it of buildItemIndex().filter(x => x.kind === 'gear' || x.kind === 'weapon')) {
    const how = howText(it.sources);
    assert.ok(how, `${it.key} 怎麼拿是空的`);
    assert.doesNotMatch(how, /打造（|打造：|^打造/, `${it.key}：${how}`);
  }
  assert.doesNotMatch(sourceText({ type: 'craft', bp: 'bp_cloth_hat' }), /打造：/);
});

test('旗標關著（舊版可打造）時照原本的寫', () => {
  globalThis.location = { hostname: 'localhost' };
  globalThis.window = { __NW_LOOT__: false };
  try {
    assert.match(howText([{ type: 'craft', gear: 'cloth_hat', bp: 'bp_cloth_hat' }]), /^打造（/);
  } finally { delete globalThis.window; delete globalThis.location; }
});

test('圖鑑的說明文字：叫人打造的句子都要看旗標', () => {
  for (const f of ['wiki-items.js', 'wiki-guide.js']) {
    const src = readFileSync(new URL(`../../screens/${f}`, import.meta.url), 'utf8');
    for (const line of src.split('\n').filter(l => /鐵匠鋪.*打造|可以打造/.test(l) && !/^\s*(\/\*|\/\/)/.test(l)))
      assert.match(line, /lootOn\(\)/, `${f}: ${line.trim()}`);
  }
});
