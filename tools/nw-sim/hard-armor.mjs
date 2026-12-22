/* 困難 Lv+10 對「防禦公式」的影響（docs/SPEC-HARD-TEMPO.md §8.5）。
   防禦數字取自 spec/affix-pool 的 docs/GEAR-SPEC.md §3 表（整身 4 件，骰 50）；公式 cut＝min(18%, D÷(D＋30×魔物Lv＋100))。
   用法：node tools/nw-sim/hard-armor.mjs */
const D = { '灰+0': [5, 11, 18, 21, 27, 34], '綠+3': [5, 14, 24, 28, 38, 47], '藍+5': [6, 19, 32, 39, 51, 64], '紫+5': [8, 25, 40, 47, 65, 80], '橙+5': [11, 32, 53, 64, 85, 106], '橙+10滿': [12, 34, 58, 70, 92, 116] };
const COLS = [['草原★1', 1], ['草原★3', 7], ['草原★5', 12], ['森林★1', 10], ['森林★3', 16], ['森林★5', 22]];
const cut = (d, L, k = 30) => Math.min(0.18, d / (d + k * L + 100));
const pc = x => (x * 100).toFixed(1) + '%';
const mons = L => 6 + 0.9 * L;
console.log('| 整身 | ' + COLS.map(([n]) => n).join(' | ') + ' |\n|---|' + COLS.map(() => '---').join('|') + '|');
for (const [g, ds] of Object.entries(D)) console.log(`| ${g} 一般→困難(Lv+10) | ` + COLS.map(([, L], i) => `${pc(cut(ds[i], L))}→${pc(cut(ds[i], L + 10))}`).join(' | ') + ' |');
console.log('\n一招（倍率 1.0）實際傷害：沒防禦 → 橙+5 有防禦；一般 vs 困難 Lv+10（不含血／傷倍率）：');
console.log('| | ' + COLS.map(([n]) => n).join(' | ') + ' |\n|---|' + COLS.map(() => '---').join('|') + '|');
const row = (name, f) => console.log(`| ${name} | ` + COLS.map(([, L], i) => f(L, i)).join(' | ') + ' |');
row('一般 沒防禦→橙+5', (L, i) => `${mons(L).toFixed(1)}→${(mons(L) * (1 - cut(D['橙+5'][i], L))).toFixed(1)}`);
row('困難Lv+10 沒防禦→橙+5（分母用新等級）', (L, i) => `${mons(L + 10).toFixed(1)}→${(mons(L + 10) * (1 - cut(D['橙+5'][i], L + 10))).toFixed(1)}`);
row('困難Lv+10 沒防禦→橙+5（分母仍用原等級）', (L, i) => `${mons(L + 10).toFixed(1)}→${(mons(L + 10) * (1 - cut(D['橙+5'][i], L))).toFixed(1)}`);
console.log('\n同等裝備在困難下「分母」三種寫法的減傷（橙+5／藍+5）：');
console.log('| 寫法 | ' + COLS.map(([n]) => n).join(' | ') + ' |\n|---|' + COLS.map(() => '---').join('|') + '|');
for (const [name, f] of [['① 30×(Lv+10)（不調整）', L => 30 * (L + 10)], ['② 30×Lv（分母仍用原等級，推薦）', L => 30 * L], ['③ 30×(Lv+5)', L => 30 * (L + 5)], ['④ 15×(Lv+10)', L => 15 * (L + 10)]])
  console.log(`| ${name} | ` + COLS.map(([, L], i) => { const cc = k => Math.min(0.18, k / (k + f(L) + 100)); return `${pc(cc(D['橙+5'][i]))}／${pc(cc(D['藍+5'][i]))}`; }).join(' | ') + ' |');
