/* 防禦新公式（純解析，不跑模擬）：node tools/nw-sim/defence-formula.mjs
   受傷順序：魔物一招 hit → 先扣固定防禦（S×防禦點，且最多扣掉 hit 的 50%）→ 再乘 (1−百分比減傷，上限 50%) */
process.argv.push('--only', 'none');
const { defOf } = await import('./gear-spec.mjs');
export const S = 0.03, FLAT_MAX = 0.5, PCT_MAX = 0.5;
export const monHit = (lv, mul = 1) => Math.max(4, Math.round((6 + 0.9 * lv) * mul));
export function takeDamage(hit, defPts, pct = 0, dmgMul = 1) {   // dmgMul＝難度傷害倍率（一般 1、困難 1.3）：係數跟著乘，困難防禦才不會變弱
  const flat = Math.min(hit * FLAT_MAX, S * dmgMul * defPts);
  return Math.max(1, (hit - flat) * (1 - Math.min(PCT_MAX, pct)));   // 回傳期望值（小數）；實作用「小數部分以機率進位」(stochastic rounding)，期望值不變，低等級才不會被四捨五入吃掉
}
const ARM = ['helm', 'armor', 'gloves', 'boots'], f = (x, d = 1) => x.toFixed(d), p = x => (x * 100).toFixed(1) + '%';
const old = (d, l) => Math.min(.18, d / (d + 30 * l + 100));
const set = (c, lv, r, pl) => ARM.reduce((s, sl) => s + defOf(sl, { c, lv, r, p: pl }), 0);
if (process.argv[1].endsWith('defence-formula.mjs')) {
  console.log(`每點防禦扣 ${S} 點傷害（一般；困難 ×1.3＝0.039）；固定扣除 ≤ 一招的 ${FLAT_MAX * 100}%；百分比減傷 ≤ ${PCT_MAX * 100}%\n`);
  console.log('| 格 | 一招（一般／困難×1.3） | 裝備（整身 4 件，骰 50） | 防禦點 | 扣掉 | 一般：實際減傷（舊公式） | 困難：實際減傷 |\n|---|---|---|---|---|---|---|');
  const cells = [['草原★1', 1, 1], ['草原★3', 7, 3], ['草原★5', 12, 5], ['森林★1', 10, 6], ['森林★5', 22, 10]];
  for (const [n, L, gl] of cells) for (const [lab, c, pl] of [['灰 +0', 'gray', 0], ['藍 +5', 'blue', 5], ['橙 +10', 'orange', 10]]) {
    const d = set(c, gl, 50, pl), h = monHit(L), H = monHit(L, 1.3), a = takeDamage(h, d), b = takeDamage(H, d, 0, 1.3);
    console.log(`| ${n}(Lv${L}) | ${h}／${H} | ${lab} | ${d} | ${f(Math.min(h * .5, S * d))} | ${p(1 - a / h)}（${p(old(d, L))}） | ${p(1 - b / H)} |`);
  }
  console.log('\n錯位（森林★5 一招 26／困難 34；各裝備等級的橙 +5 整身）：\n\n| 裝備等級 | 防禦點 | 一般減傷 | 困難減傷 |\n|---|---|---|---|');
  for (const gl of [1, 5, 6, 10]) { const d = set('orange', gl, 50, 5); console.log(`| Lv${gl} | ${d} | ${p(1 - takeDamage(26, d) / 26)} | ${p(1 - takeDamage(34, d, 0, 1.3) / 34)} |`); }
  // 困難「節奏開」：HM.dmgMul=1.4（battle 內變數）；森林★5 一招實測約 49（c.base 已含 dmgMul，係數要另乘一次）
  console.log('\n困難節奏開（HM.dmgMul=1.4，森林★5 一招≈49）：\n\n| 情形 | 防禦點 | 百分比減傷 | 固定扣除 | 49 → | 實際總減傷 |\n|---|---|---|---|---|---|');
  for (const [lab, d, pc] of [['橙 +10（防禦 111）', 111, 0], ['橙 +10 骰滿（116）', 116, 0], ['防禦滿＋減傷 20%（138）', 138, .20]]) { const a = takeDamage(49, d, pc, 1.4); console.log(`| ${lab} | ${d} | ${p(pc)} | ${f(Math.min(49 * .5, S * 1.4 * d))} | ${f(a)} | ${p(1 - a / 49)} |`); }
  console.log('\n最壞情形（森林★5，橙 +10 骰滿；堅固＋厚甲＝群組 +22 點；百分比減傷 raw 20%）：\n\n| 情形 | 防禦點 | 百分比減傷 | 一般 26 → | 實際總減傷 | 困難 34 → | 實際總減傷 |\n|---|---|---|---|---|---|---|');
  const base = set('orange', 10, 100, 10);
  for (const [lab, add, pc] of [['沒詞條', 0, 0], ['防禦滿', 22, 0], ['百分比減傷 10%', 0, .10], ['防禦滿＋減傷 20%', 22, .20], ['理論極限（防禦滿＋減傷 50%）', 22, .50]]) {
    const d = base + add, a = takeDamage(26, d, pc), b = takeDamage(34, d, pc, 1.3);
    console.log(`| ${lab} | ${d} | ${p(pc)} | ${f(a)} | ${p(1 - a / 26)} | ${f(b)} | ${p(1 - b / 34)} |`);
  }
}
