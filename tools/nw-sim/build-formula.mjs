/* 流派公式表（純解析，不跑模擬）：node tools/nw-sim/build-formula.mjs
   依據 docs/research/FORMULAS-BALANCE.md：F4（TTK 與題數）、F7（受傷速率）；詞條數值見 docs/GEAR-SPEC.md §5.4。
   場景：森林★5 咕咕鳥（Lv22）、困難模式（血 ×1.5、出招間隔 12.5 秒、重壓比例 35%）、橙 Lv10 +10 骰滿。 */
const TAU = 5, NQ0 = (282 - 11) / TAU;           // 每題約 5 秒；一般難度 ≈ 54 題打倒（F4：TTK−T0 ≈ 題數×每題秒）
const NQ = NQ0 * 1.5, T = 11 + (282 - 11) * 1.5;  // 困難血 ×1.5
const IV = 12.5, CASTS = T / IV, SLAM = .35, SUCC = .76;   // 失誤率 24%（中位手速，假設）
const BLOCKS = CASTS * SLAM * SUCC, DODGES = CASTS * (1 - SLAM) * SUCC;
const DEF0 = 116, HP0 = 124, MLV = 22, cut = d => Math.min(.18, d / (d + 30 * MLV + 100));
const waitCycle = (cd, p) => cd + TAU * (1 / p - .5);       // 每次攻擊 p 機率、冷卻 cd 秒：平均兩次觸發的間隔
const f = (x, d = 2) => x.toFixed(d);
export function build(b) {
  const E = 1 + (.05 + b.crit / 100) * (.5 + b.critd / 100);                       // 暴擊期望
  const nBurn = b.burnP ? T / waitCycle(10, b.burnP / 100) : 0, burn = nBurn * .0015 * (1 + (b.burnD || 0) / 100);   // 魔物血比例
  const counter = Math.min(8, BLOCKS) * ((b.counter || 0) / 100) / NQ;               // 反擊＝v%×一題平均傷害（血/題數）
  const extra = Math.min(.08, burn + counter);                                        // 追加傷害合計 ≤ 魔物血 8%
  const gPeak = b.dodge + b.guard + b.exec, gExp = Math.min(1, DODGES / NQ) * b.dodge + Math.min(1, BLOCKS / NQ) * b.guard + .5 * b.exec;  // %
  const first = b.first / 100 / NQ;
  const Opeak = (1 + Math.min(12, gPeak) / 100) * E * (1 + b.first / 100 / NQ) / (1 - extra);
  const Oexp = (1 + gExp / 100) * E * (1 + first) / (1 - extra);
  const def = DEF0 + b.D, c = cut(def), rate0 = 1 - cut(DEF0);
  const sS = b.slowS || 0, slowUp = sS ? Math.min(1, 8 / waitCycle(12, .15)) : 0, slow = 1 - slowUp * (1 - 1 / (1 + sS / 100));
  const frzN = b.freezeP ? T / waitCycle(25, b.freezeP / 100) : 0, frz = T / (T + frzN * 1.5);   // 冰凍：每次攻擊 p%，與暈眩共用冷卻 25 秒，每次出招計時 +1.5 秒
  const stunN = Math.min(BLOCKS, BLOCKS * (b.stunP || 0) / 100), stun = T / (T + stunN * (2.5 + (b.stunT || 0)));
  const rate = (1 - c) / rate0 * (1 - (b.avoid || 0) / 100) * slow * stun * frz;
  const Trel = 1 / Oexp, Dm = Trel * rate, hpEff = HP0 + b.H + (b.heal || 0), risk = Dm * HP0 / hpEff;
  return { frz, E, Opeak, Oexp, Trel, rate, Dm, hpEff, risk, c, extra, burn, counter, first, nBurn, slowUp, slow, stun };
}
export const BUILDS = {
  速刷: { crit: 10, critd: 10, first: 50, dodge: 6, guard: 0, exec: 5, D: 6, H: 4, avoid: 0, heal: 0, coin: 10, drop: 6, exp: 3 },
  穩守: { crit: 0, critd: 0, first: 0, dodge: 0, guard: 6, exec: 0, counter: 30, D: 22, H: 16, avoid: 3, heal: 12 },
  回血續戰: { crit: 4, critd: 4, first: 0, dodge: 0, guard: 0, exec: 5, D: 12, H: 8, avoid: 0, heal: 20 },
  控場: { crit: 0, critd: 0, first: 0, dodge: 0, guard: 0, exec: 5, burnP: 20, burnD: 40, slowS: 40, freezeP: 9, stunP: 50, D: 14, H: 8, avoid: 1.5, heal: 0 }
};
if (process.argv[1].endsWith('build-formula.mjs')) {
  console.log(`場景：森林★5 困難，題數 Nq≈${f(NQ, 0)}，TTK≈${f(T, 0)} 秒，每場擋 ${f(BLOCKS, 1)} 次、閃 ${f(DODGES, 1)} 次\n`);
  console.log('| 流派 | 暴擊期望 | 輸出峰值 | 輸出期望 | 打倒時間（相對） | 受傷速率（相對） | 每場被打（相對） | 有效血量 | 倒下風險（相對，越低越穩） |\n|---|---|---|---|---|---|---|---|---|');
  for (const [k, b] of Object.entries(BUILDS)) { const r = build(b); console.log(`| ${k} | ×${f(r.E, 3)} | ×${f(r.Opeak)} | ×${f(r.Oexp, 3)} | ${f(r.Trel, 3)} | ${f(r.rate, 3)} | ${f(r.Dm, 3)} | ${f(r.hpEff, 0)} | ${f(r.risk, 3)} |`); }
  const x = build(BUILDS.控場); console.log(`\n控場：燒傷觸發 ${f(x.nBurn, 1)} 次、燒傷占血 ${f(x.burn * 100, 2)}%；緩速覆蓋 ${f(x.slowUp * 100, 1)}%、出招速率 ×${f(x.slow, 3)}；暈眩出招速率 ×${f(x.stun, 3)}；冰凍出招速率 ×${f(x.frz, 3)}`);
  const y = build(BUILDS.穩守); console.log(`穩守：反擊占血 ${f(y.counter * 100, 2)}%`);
  console.log(`先手：每題占比 1/Nq → 一般 ${f(1 / NQ0 * 100, 2)}%，+50% → TTK −${f(.5 / NQ0 * 100, 2)}%（Nq=${f(NQ0, 0)}）；草原★1 Nq≈${f((133 - 11) / TAU, 0)} → ${f(.5 / ((133 - 11) / TAU) * 100, 2)}%`);
}
