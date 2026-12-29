/* 怪物圖自動檢查。用法：node tools/art/mon/lint.mjs <怪物…>（名字規則見 load.mjs）
   門檻出自 docs/UI-ART-SPEC.md「量測定案」「魔物定案」「亮度基準」；四隻定案圖要全過。只抓量得到的毛病，好不好看要看對照板。 */
import { load } from './load.mjs';
let bad = 0;
for (const spec of process.argv.slice(2)) {
  const im = await load(spec), { w, h, data } = im, op = (x, y) => x >= 0 && y >= 0 && x < w && y < h && data[(y * w + x) * 4 + 3] > 0;
  const rgb = (x, y) => { const i = (y * w + x) * 4; return [data[i], data[i + 1], data[i + 2]]; }, lum = c => .3 * c[0] + .59 * c[1] + .11 * c[2];
  const P = []; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (op(x, y)) P.push([x, y]);
  const xs = P.map(p => p[0]), ys = P.map(p => p[1]), W = Math.max(...xs) - Math.min(...xs) + 1, H = Math.max(...ys) - Math.min(...ys) + 1;
  const N = [[1, 0], [-1, 0], [0, 1], [0, -1]], edge = new Set(P.filter(([x, y]) => N.some(([a, b]) => !op(x + a, y + b))).map(([x, y]) => y * w + x));
  const inner = P.filter(([x, y]) => !edge.has(y * w + x)), ring2 = inner.filter(([x, y]) => N.some(([a, b]) => edge.has((y + b) * w + x + a)));
  const dark = l => l.filter(([x, y]) => lum(rgb(x, y)) < 45).length / (l.length || 1), L = P.map(([x, y]) => lum(rgb(x, y))).sort((a, b) => a - b), avg = L.reduce((a, b) => a + b, 0) / L.length, top = L[Math.floor(L.length * .9)];
  const cols = new Set(P.map(([x, y]) => rgb(x, y).join())), edgeAvg = [...edge].reduce((s, k) => s + lum(rgb(k % w, Math.floor(k / w))), 0) / edge.size;
  // 左右鏡像：身體翻過來幾乎一樣＝死板貼紙（老師退過）。只比剪影，因為光源本來就不對稱。黑框新風格不查：老師要基本姿勢，正面動物本來就對稱
  const x0 = Math.min(...xs), x1 = Math.max(...xs), mir = P.filter(([x, y]) => op(x0 + x1 - x, y)).length / P.length;
  const no = [];
  // 純黑 1 格外框（老師 2026-12-29 選的「大騎士」風格）：外框不算進亮度，內部黑線可以多一點，但色數要少
  const bold = edgeAvg < 25, li = inner.map(([x, y]) => lum(rgb(x, y))), bodyAvg = li.reduce((s, v) => s + v, 0) / (li.length || 1);
  const maxW = im.maxW || 66, maxH = im.maxH || 48;   // 原稿可以寫 maxW 放寬，但只有老師定案的才准寫
  if (W > maxW) no.push(`太寬 ${W}（小怪 40～50，大型怪最多 ${maxW}）`); if (W < 32) no.push(`太小 ${W}`); if (H > maxH) no.push(`太高 ${H}（主角 36；飛行的可以寫 maxH）`);
  if (cols.size > (bold ? 18 : 34)) no.push(`色數 ${cols.size}（最多 ${bold ? 18 : 34}）`); if (dark(ring2) > (bold ? .6 : .15)) no.push(`外框太粗：第 2 圈暗 ${Math.round(dark(ring2) * 100)}%`); if (dark(inner) > (bold ? .32 : .15)) no.push(`內部太黑 ${Math.round(dark(inner) * 100)}%`);
  if (bold) { if (bodyAvg < 55 || bodyAvg > 130) no.push(`身體平均亮 ${Math.round(bodyAvg)}（不含外框，要 55～130）`); } else if (avg < 100 || avg > 135) no.push(`平均亮 ${Math.round(avg)}（要 100～135）`); if (!bold && (top < 165 || top > 220)) no.push(`亮面 ${Math.round(top)}（要 165～220）`); if (edgeAvg > 85) no.push('外框太淺'); if (!bold && mir > .97) no.push(`左右鏡像 ${Math.round(mir * 100)}%，姿勢死板`);
  const tip = !bold && cols.size > 26 ? ['色數偏多，新怪目標 14～26'] : [];   // 只提醒：定案四隻有 25～34 色
  if (no.length) bad++;
  console.log(`${no.length ? '✗' : '✓'} ${im.name.padEnd(10)} ${W}×${H}｜色 ${cols.size}｜第2圈暗 ${Math.round(dark(ring2) * 100)}%｜內暗 ${Math.round(dark(inner) * 100)}%｜平均亮 ${Math.round(avg)}｜亮面 ${Math.round(top)}｜外框 ${Math.round(edgeAvg)}｜鏡像 ${Math.round(mir * 100)}%${no.length ? '\n    ' + no.join('；') : ''}${tip.length ? '\n    提醒：' + tip.join('；') : ''}`);
}
process.exit(bad ? 1 : 0);
