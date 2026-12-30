/* 裝備種類清單：設計新裝備前先跑，挑比較少的那種。node tools/art/gear/count.mjs
   現有的從遊戲資料數；海岸 8 件還沒進資料表，從 docs/SPEC-COAST-V2.md §4 的表讀。 */
import { readFileSync } from 'node:fs';
import { GEAR_DEFS } from '../../../data/gear.js'; import { LOOT_GEAR } from '../../../data/gear-loot.js';
import { STARTERS } from '../../../data/weapons.js'; import { weaponBase } from '../../../nw-data.js';
import { ASSIGNED, WEAPON_REF } from '../../../art/weapon-ref.js';
const SLOT = { helm: '頭盔', armor: '盔甲', gloves: '護手', boots: '護腳' }, KIND = Object.fromEntries(Object.entries(STARTERS).map(([k, v]) => [k, v.kind]));
const now = {}, wip = {}, coast = {}, add = (o, k, n) => (o[k] = o[k] || []).push(n);
for (const d of Object.values({ ...LOOT_GEAR, ...GEAR_DEFS })) add(d.wip ? wip : now, d.slot === 'weapon' ? KIND[weaponBase(d.wk)] || weaponBase(d.wk) : SLOT[d.slot], d.name);
const spec = readFileSync(new URL('../../../docs/SPEC-COAST-V2.md', import.meta.url), 'utf8');
for (const m of spec.matchAll(/^\| `(shore_c_\w+|tide_\w+)` \| (\S+) \| (\S+) \|/gm)) add(coast, m[3], m[2]);
const table = (t, names) => {
  console.log(`\n### ${t}\n| 種類 | 遊戲裡有 | 加海岸後 | 暫代未開放 | 遊戲裡有哪些 |\n|---|---|---|---|---|`);
  names.map(n => [n, now[n] || [], coast[n] || [], wip[n] || []]).sort((a, b) => a[1].length + a[2].length - b[1].length - b[2].length).forEach(([n, a, b, c]) => console.log(`| ${n} | ${a.length} | ${a.length + b.length} | ${c.length} | ${a.join('、')} |`));
};
table('武器', Object.values(KIND)); table('防具', Object.values(SLOT));
console.log('\n### 武器細分外型\n| 種類 | 用過 | 還沒用過 |\n|---|---|---|');
for (const k of Object.keys(KIND)) { const u = new Set(Object.values(ASSIGNED[k])); console.log(`| ${KIND[k]} | ${WEAPON_REF[k].filter(r => u.has(r.id)).map(r => r.name).join('、')} | ${WEAPON_REF[k].filter(r => !u.has(r.id)).map(r => r.name).join('、') || '都用過了'} |`); }
