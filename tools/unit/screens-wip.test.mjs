/* wip 暫代內容（batch-1 C/D）還沒開放：學生畫面不能出現暫代魔物／裝備／圖紙的名字。
   百科剪影由 nw60 守；這裡守鐵匠鋪圖紙分頁、材料來源、圖紙來源與魔物登場頁。 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { bpSources, bpTab, matSources } from '../../screens/forge.js';
import { monIntros } from '../../screens/intro-mon.js';
import { dexInfoHtml } from '../../screens/dex-info.js';
import { MONSTERS } from '../../data/monsters.js';
import { GEAR_DEFS } from '../../data/gear.js';
import { MAT_INFO } from '../../data/mats.js';
import { eliteBase } from '../../core/combat/elite.js';
import { regionBox } from '../../screens/board-map.js';
import { BIGMAP } from '../../data/bigmap.js';
import { giftType } from '../../teacher/gifts.js';

const wipNames = [
  ...Object.values(MONSTERS).filter(m => m.wip).map(m => m.name.replace(/（.*?）/g, '')),
  ...Object.values(GEAR_DEFS).filter(d => d.wip).map(d => d.name.replace(/（.*?）/g, '')),
];

test('wip 暫代內容存在（這支測試的前提）', () => {
  assert.ok(wipNames.length >= 16, `wip 名稱只有 ${wipNames.length} 個，資料表可能已正式開放，要改這支測試`);
});

test('圖紙分頁不列 wip 暫代圖紙', () => {
  const html = bpTab({ NW: () => ({ bp: [] }), esc: s => String(s) });
  assert.ok(!html.includes('暫代'), '圖紙分頁出現暫代字樣');
  for (const n of wipNames) assert.ok(!html.includes(n), `圖紙分頁出現 ${n}`);
});

test('材料來源與「可以做」不提 wip 魔物與裝備', () => {
  for (const id of Object.keys(MAT_INFO)) {
    const s = matSources(id);
    const text = [...s.from, ...s.uses].join('、');
    assert.ok(!text.includes('暫代'), `${id} 的來源出現暫代：${text}`);
    for (const n of wipNames) assert.ok(!text.includes(n), `${id} 的來源出現 ${n}：${text}`);
  }
});

test('圖紙來源不提 wip 魔物', () => {
  for (const id of Object.keys(MAT_INFO).filter(k => k.startsWith('bp_'))) {
    const text = bpSources(id);
    for (const n of wipNames) assert.ok(!text.includes(n), `${id} 的來源出現 ${n}：${text}`);
  }
});

test('魔物登場頁不建 wip 魔物', () => {
  const intros = monIntros();
  for (const [mk, m] of Object.entries(MONSTERS)) {
    if (m.wip) assert.ok(!intros['mon_' + mk], `${mk} 不該有登場頁`);
    else assert.ok(intros['mon_' + mk], `${mk} 應該有登場頁`);
  }
});

test('圖鑑資料頁不開 wip 魔物、也不寫 wip 區域', () => {
  for (const [mk, m] of Object.entries(MONSTERS)) {
    const html = dexInfoHtml(mk, 50);
    if (m.wip) assert.equal(html, '', `${mk} 不該有資料頁`);
    else for (const n of ['珊瑚海岸', '熔岩火山', '冰封雪原', '天空遺跡', '深淵裂谷']) assert.ok(!html.includes(n), `${mk} 資料頁出現 ${n}`);
  }
});

test('菁英不挑 wip 魔物（舊存檔 dex 有值也一樣）', () => {
  const onlyWip = { zone: { grass: 5, forest: 5 }, dex: { cat: 9, qilin: 9 } };
  assert.equal(eliteBase(onlyWip, 20000), null);
  const mixed = { zone: { grass: 5 }, dex: { coo: 3, cat: 9 } };
  assert.equal(eliteBase(mixed, 20000).mk, 'coo');
});

test('地圖選取框不算 wip 魔物的點位', () => {
  for (const rk of ['grass', 'forest']) {
    const pts = Object.entries(BIGMAP.spots)
      .filter(([k]) => k.startsWith(rk + ':') && !(MONSTERS[k.slice(rk.length + 1)] || {}).wip)
      .map(([, p]) => p);
    const s = BIGMAP.sites[rk]; pts.push(s, [s[0], s[1] + 22]);
    const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]), m = 14;
    assert.deepEqual(regionBox(rk), {
      x: Math.min(...xs) - m, y: Math.min(...ys) - m,
      w: Math.max(...xs) - Math.min(...xs) + 2 * m, h: Math.max(...ys) - Math.min(...ys) + 2 * m,
    });
  }
});

test('教師送禮清單不列 wip 材料、圖紙、裝備', () => {
  for (const type of ['mat', 'bp', 'gear']) {
    const g = giftType(type);
    if (!g) continue;   // 掉裝備旗標開著時圖紙禮物整類拿掉（teacher/gifts.js）
    const opts = g.pick();
    for (const o of opts) {
      assert.ok(!o.label.includes('暫代'), `${type} 清單出現 ${o.label}`);
      for (const n of wipNames) assert.ok(!o.label.includes(n), `${type} 清單出現 ${n}`);
    }
  }
});
