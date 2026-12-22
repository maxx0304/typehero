/* 困難難度的「強度線」確定性模型（不跑模擬、沒有隨機：手速只用 慢 7／中 11／快 25.7 字/分 三個代表值，各算一個確定值）。
   公式＝docs/research/FORMULAS-BALANCE.md F2 g_ref、F4 TTK、F7 受傷速率，加 GEAR-SPEC §2.2 減傷。
     TTK        T＝F4（該手速、該裝備打完這隻要幾秒）
     被考次數   E＝出招率×(T−6)×(1＋交錯機率)；出招率＝1／max(atkInterval(Lv)×iv，讀條×durMul＋minGap)，咕咕鳥間隔 ×0.6，炎牙狼後半場間隔減半
     預期總傷害 W＝E×c×d×(1−減傷)；c＝每次被考的打中機率（真實 .45／中間值 .29／認真 .12），d＝(6＋0.9Lv)×招式倍率×dmgMul
     承受上限   U＝3×100（倒下 3 次才輸；每次回滿血）
     壓力比     ρ＝W÷U；時間壓力 T÷600（超過 10 分鐘魔物逃走）
     通過率對應（簡單線性）：pass(ρ)＝clamp((1.05−ρ)÷(1.05−0.35), 0, 1)；pass(T)＝clamp((600−T)÷(600−450), 0, 1)；通過率＝兩者較小。
       即 ρ≤0.35（受傷不到上限三分之一）全過、ρ≥1.05（預期傷害超過上限）過不了，中間線性；T≤450 秒不受時間影響、T≥600 過不了。
   各格比較的是相對關係（困難約為一般的一半），不是精確百分比；對應規則的兩個端點（0.35、1.05）用既有逐場模擬 24 格勝率校一次（`calib`，只掃這兩個數，沒有新模擬）。
   用法：node tools/nw-sim/hard-line.mjs [calib|table|solve [dmg|hp] [--hp 1.5] [--dmg 1.15] [--target 0.5]] */
import { BAL, MONSTERS, ATTACKS_V2, ATTACK_DMG, regionLv, atkInterval, castTime } from '../../nw-data.js';
import { ttk, gRef, monHp } from './loot-formula.mjs';

const REG = { grass: ['coo', 'frog', 'shroom'], forest: ['shroom', 'coo', 'wolf'] };
export const TP10 = {   // 與 combat-tempo.mjs 的 TEMPO10 同一份數字（那個檔一 import 就會跑模擬，所以這裡留一份）
  mild: { iv: { grass: [0.92, 0.88, 0.84, 0.80, 0.78], forest: [0.95, 0.93, 0.91, 0.90, 0.88] }, durMul: 0.80, chainP: { grass: [0, 0, 0.10, 0.15, 0.20], forest: [0, 0, 0, 0.05, 0.10] }, minGap: 3 },
  std: { iv: { grass: [0.82, 0.78, 0.74, 0.70, 0.66], forest: [0.88, 0.85, 0.82, 0.80, 0.78] }, durMul: 0.65, chainP: { grass: [0, 0.10, 0.20, 0.25, 0.30], forest: [0, 0.05, 0.10, 0.15, 0.15] }, minGap: 2.5 }
};
const cutOf = (d, L) => Math.min(0.18, d / (d + 30 * L + 100));
const usable = mk => MONSTERS[mk].attacks.filter(a => a.type === 'defend' ? ATTACKS_V2[mk].includes('slam') : ATTACKS_V2[mk].some(k => k !== 'slam'));
const mulAvg = mk => usable(mk).reduce((s, a) => s + a.mul, 0) / usable(mk).length * (ATTACK_DMG[mk] || 1);
export const PAR = { lo: 0.35, hi: 1.05 };   // 通過率對應的兩個端點（calib 校準）
/* cfg：lv 加成、hp／dmg 倍率、tp 節奏（null＝無）、baseLvCut（減傷分母用原等級）；gear：{ g 輸出倍率, D 整身防禦 }；c：被打到機率 */
export function winRate(rk, star, cfg, wpm, c, gear = { g: 1, D: 0 }, par = PAR) {
  const L0 = regionLv(rk, star), L = L0 + (cfg.lv || 0), mons = REG[rk]; let pass = 0, T1 = 0, W1 = 0;
  for (const mk of mons) {
    const m = MONSTERS[mk], quick = m.spKey === 'quick', rage = m.spKey === 'rage', tp = cfg.tp;
    const T = ttk({ wpm, hp: monHp(L, m.hpMul, (typeof cfg.hp === 'object' ? cfg.hp[rk] : cfg.hp) || 1), g: gear.g, lv: L, star });
    const iv = tp ? tp.iv[rk][star - 1] * (cfg.ivS || 1) : 1, ev = 1 + (tp ? tp.chainP[rk][star - 1] : 0), dur = castTime(L, 'B') * (quick ? 0.75 : 1) * (tp ? tp.durMul : 1);
    const ivl = r => Math.max(atkInterval(L, 'B') * (quick ? 0.6 : 1) * r * iv, tp ? dur + tp.minGap : 0);
    const rate = (rage ? 0.5 / ivl(1) + 0.5 / ivl(0.5) : 1 / ivl(1)) * ev;
    const cut = cutOf(gear.D, cfg.baseLvCut ? L0 : L), d = Math.max(4, (BAL.atkBase + BAL.atkPerLv * L) * mulAvg(mk) * (cfg.dmg || 1) * (1 - cut));
    const W = rate * Math.max(0, T - 6) * c * d, rho = W / (3 * BAL.playerHp);
    pass += Math.min(Math.max(0, Math.min(1, (par.hi - rho) / (par.hi - par.lo))), Math.max(0, Math.min(1, (600 - T) / 150))) / mons.length; T1 += T / mons.length; W1 += W / mons.length;
  }
  return { win: pass, ttk: T1, hurt: W1 };
}
const avg5 = (rk, cfg, wpm, c, gear, par = PAR) => [1, 2, 3, 4, 5].reduce((s, st) => s + winRate(rk, st, cfg, wpm, c, gear, par).win, 0) / 5;
export const CFG = {
  normal: { lv: 0 }, now: { lv: 0, hp: 1.5, dmg: 1.3 }, l10r: { lv: 10, baseLvCut: true }, l10s: { lv: 10, hp: 1.5, dmg: 1.3, baseLvCut: true },
  mild: { lv: 10, hp: 1.2, dmg: 1.0, tp: TP10.mild, baseLvCut: true }, std: { lv: 10, hp: 1.3, dmg: 1.15, tp: TP10.std, baseLvCut: true }
};
const WPM = { 慢: 7, 中: 11, 快: 25.7 }, CC = { real: 0.45, mid: 0.29, keen: 0.12 };
/* 校準用：既有逐場模擬（中間值注意率、無裝備、五星平均）的勝率 */
const SIM = [['normal', 'grass', 7, 1.00], ['normal', 'forest', 7, 0.93], ['now', 'grass', 7, 0.93], ['now', 'forest', 7, 0.66], ['l10r', 'grass', 7, 0.96], ['l10r', 'forest', 7, 0.76], ['l10s', 'grass', 7, 0.70], ['l10s', 'forest', 7, 0.30], ['mild', 'grass', 7, 0.86], ['mild', 'forest', 7, 0.53], ['std', 'grass', 7, 0.74], ['std', 'forest', 7, 0.33],
  ['normal', 'grass', 11, 1.00], ['normal', 'forest', 11, 1.00], ['now', 'forest', 11, 0.95], ['l10r', 'forest', 11, 0.96], ['l10s', 'grass', 11, 0.98], ['l10s', 'forest', 11, 0.74], ['mild', 'forest', 11, 0.89], ['std', 'grass', 11, 0.93], ['std', 'forest', 11, 0.70], ['l10s', 'forest', 25.7, 0.99], ['std', 'forest', 25.7, 0.99], ['std', 'grass', 25.7, 1.00]];
export function calib() {
  let best = null;
  for (let lo = 0.1; lo <= 0.7; lo += 0.05) for (let hi = lo + 0.3; hi <= 1.8; hi += 0.05) {
    let e = 0; for (const [n, rk, w, y] of SIM) e += (avg5(rk, CFG[n], w, CC.mid, { g: 1, D: 0 }, { lo, hi }) - y) ** 2;
    if (!best || e < best.e) best = { lo, hi, e };
  }
  return best;
}
const pc = x => Math.round(x * 100) + '%';
if (process.argv[1] && process.argv[1].endsWith('hard-line.mjs')) {
  const mode = process.argv[2] || 'table';
  if (mode === 'calib') {
    const b = calib(); PAR.lo = b.lo; PAR.hi = b.hi; console.log(`校準：端點 ρ_lo＝${b.lo.toFixed(2)}、ρ_hi＝${b.hi.toFixed(2)}，24 格均方根誤差 ${(Math.sqrt(b.e / SIM.length) * 100).toFixed(1)} 個百分點\n`);
    console.log('| 組 | 區域 | 手速 | 逐場模擬（既有輸出） | 解析模型 |\n|---|---|---|---|---|');
    for (const [n, rk, w, y] of SIM) console.log(`| ${n} | ${rk === 'grass' ? '草原' : '森林'} | ${w} | ${pc(y)} | ${pc(avg5(rk, CFG[n], w, CC.mid, { g: 1, D: 0 }))} |`);
  }
}

/* HR 對應：HR h 的人在打 Lv≈h+2（hr-model.mjs δ＝2）：HR10→草原★5（Lv12）、HR20→森林★5（Lv22）、HR30→也放森林★5（超過目前最高一般關卡）。
   裝備：無／預期（HR10 綠+3、HR20 藍+5、HR30 紫+5，GEAR-SPEC §3 森林欄防禦；g＝g_ref）／高一階 +5（HR10 藍+5、HR20 紫+5、HR30 橙+5；輸出 ×1.11＝品質倍率 ×1.06＋強化） */
const HRS = [[10, 'grass', 5, 24, 32], [20, 'forest', 5, 64, 80], [30, 'forest', 5, 80, 106]];
const gears = (rk, star, hr) => { const [, , , De, Dh] = HRS.find(x => x[0] === hr), ge = gRef(regionLv(rk, star) + (hr === 30 ? 10 : 0), star); return [['無', { g: 1, D: 0 }], ['預期', { g: ge, D: De }], ['高一階+5', { g: ge * 1.11, D: Dh }]]; };
const cfgOf = (H, D, tp = TP10.std) => ({ lv: 10, hp: H, dmg: D, tp, baseLvCut: true });
if (process.argv[1] && process.argv[1].endsWith('hard-line.mjs') && ['table', 'solve', 'hr'].includes(process.argv[2] || 'table')) {
    const b0 = calib(); PAR.lo = b0.lo; PAR.hi = b0.hi; const mode = process.argv[2] || "table", arg = k => { const i = process.argv.indexOf(k); return i < 0 ? null : +process.argv[i + 1]; };
  let H = arg('--hp') ?? 1.3, D = arg('--dmg') ?? 1.15; const C = CC[process.argv.includes('--att') ? process.argv[process.argv.indexOf('--att') + 1] : 'mid'];
  if (mode === 'solve') {   // 解 --var（hp 或 dmg）：中位學生、HR20 預期裝備、森林★5 困難勝率 ＝ 目標（預設 50%）；另一個倍率用 --hp／--dmg 固定
    const tgt = arg('--target') ?? 0.5, ge = gears('forest', 5, 20)[1][1], v = process.argv.includes('dmg') ? 'dmg' : 'hp'; let lo = 1, hi = 8;
    const f = x => winRate('forest', 5, v === 'hp' ? cfgOf(x, D) : cfgOf(H, x), 11, C, ge).win;
    for (let i = 0; i < 40; i++) { const mid = (lo + hi) / 2; (f(mid) > tgt ? lo = mid : hi = mid); }
    if (v === 'hp') H = (lo + hi) / 2; else D = (lo + hi) / 2; console.log(`解出 ${v === 'hp' ? 'hpMul' : 'dmgMul'}＝${((lo + hi) / 2).toFixed(2)}（另一個倍率 hp ${H.toFixed(2)}／dmg ${D.toFixed(2)}，節奏＝標準表）\n`);
  }
  console.log(`（端點 ρ_lo＝${PAR.lo}、ρ_hi＝${PAR.hi}；hpMul ${H.toFixed(2)}、dmgMul ${D}；被打到機率 c＝${C}）\n`);
  console.log('| HR | 節點 | 手速 | 裝備 | 一般勝率 | 困難勝率（溫和） | 困難勝率（hp×' + H.toFixed(2) + '、dmg×' + D + '、標準節奏） | 困難／一般 |\n|---|---|---|---|---|---|---|---|');
  for (const [hr, rk, st] of HRS) for (const [wn, w] of Object.entries(WPM)) for (const [gn, g] of gears(rk, st, hr)) {
    const n = winRate(rk, st, CFG.normal, w, C, g).win, m = winRate(rk, st, CFG.mild, w, C, g).win, h = winRate(rk, st, cfgOf(H, D), w, C, g).win;
    console.log(`| HR${hr} | ${rk === 'grass' ? '草原' : '森林'}★${st} | ${wn}（${w}） | ${gn} | ${pc(n)} | ${pc(m)} | ${pc(h)} | ${n > 0 ? (h / n).toFixed(2) : '-'} |`);
  }
  console.log('\n五星平均（中位 11 字/分，預期裝備＝該 HR 的裝備）：');
  for (const [hr, rk] of HRS.map(x => [x[0], x[1]])) { const g = gears(rk, 5, hr)[1][1]; console.log(`- HR${hr} 裝備、${rk === 'grass' ? '草原' : '森林'}：一般 ${pc(avg5(rk, CFG.normal, 11, C, g))}、困難 ${pc(avg5(rk, cfgOf(H, D), 11, C, g))}`); }
}

/* 第三版（老師：一關 3～4 分鐘）：血量只守 TTK 180～240 秒（草原 ×1.5、森林 ×1.2），難度靠傷害＋間隔＋連擊。
   node tools/nw-sim/hard-line.mjs v3 [--dmg 1.3] ：每個區域解出「間隔縮放 ivS」使 中位手速＋預期裝備＋該 HR 的★5 通過率＝50%，再印對照表與 TTK */
if (process.argv[2] === 'v3') {
  const b = calib(); PAR.lo = b.lo; PAR.hi = b.hi; const C = CC.mid, dI = process.argv.indexOf('--dmg'), D = dI < 0 ? 1.3 : +process.argv[dI + 1];
  const HP = { grass: 1.4, forest: 1.2 }, sol = {};
  for (const [hr, rk] of [[10, 'grass'], [20, 'forest']]) {
    const ge = gears(rk, 5, hr)[1][1]; let lo = 0.3, hi = 1.2;
    for (let i = 0; i < 40; i++) { const mid = (lo + hi) / 2; (winRate(rk, 5, { lv: 10, hp: HP, dmg: D, tp: TP10.std, ivS: mid, baseLvCut: true }, 11, C, ge).win < 0.5 ? lo = mid : hi = mid); }
    sol[rk] = (lo + hi) / 2;
  }
  console.log(`hp 草原×${HP.grass}／森林×${HP.forest}、dmg×${D}；解出間隔縮放 ivS 草原 ${sol.grass.toFixed(2)}、森林 ${sol.forest.toFixed(2)}（乘在標準表的 iv 上）\n`);
  const H = rk => ({ lv: 10, hp: HP, dmg: D, tp: TP10.std, ivS: sol[rk], baseLvCut: true });
  console.log('| HR | 節點 | 手速 | 裝備 | 一般通過率 | 困難通過率 | 困難 TTK（秒；一般） |\n|---|---|---|---|---|---|---|');
  for (const [hr, rk, st] of HRS) for (const [wn, w] of Object.entries(WPM)) for (const [gn, g] of gears(rk, st, hr)) {
    const n = winRate(rk, st, CFG.normal, w, C, g), h = winRate(rk, st, H(rk), w, C, g);
    console.log(`| HR${hr} | ${rk === 'grass' ? '草原' : '森林'}★${st} | ${wn}（${w}） | ${gn} | ${pc(n.win)} | ${pc(h.win)} | ${Math.round(h.ttk)}（${Math.round(n.ttk)}） |`);
  }
  console.log('\n各星級（中位 11 字/分、預期裝備；HR10 草原、HR20 森林）：\n\n| 區域★ | 一般通過率／TTK | 困難通過率／TTK | 困難出招間隔（秒，咕咕鳥除外取蛙） |\n|---|---|---|---|');
  for (const [hr, rk] of [[10, 'grass'], [20, 'forest']]) for (const st of [1, 2, 3, 4, 5]) {
    const g = gears(rk, 5, hr)[1][1], n = winRate(rk, st, CFG.normal, 11, C, g), h = winRate(rk, st, H(rk), 11, C, g), L = regionLv(rk, st) + 10;
    console.log(`| ${rk === 'grass' ? '草原' : '森林'}★${st} | ${pc(n.win)}／${Math.round(n.ttk)}s | ${pc(h.win)}／${Math.round(h.ttk)}s | ${Math.max(atkInterval(L, 'B') * TP10.std.iv[rk][st - 1] * sol[rk], castTime(L, 'B') * TP10.std.durMul + TP10.std.minGap).toFixed(1)}（一般 ${atkInterval(L - 10, 'B').toFixed(1)}） |`);
  }
}
