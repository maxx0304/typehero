/* 強化 +5 → +10 的花費模擬（docs/SPEC-ENHANCE-10.md §A.6；結果與建議在 docs/BALANCE-ENHANCE-10.md）。純 node、不碰遊戲程式、不連 Firebase。
   用法：
     node tools/nw-sim/enhance10.mjs [--n 20000] [--md]                 花費（兩段之一）：蒙地卡羅＋精確期望值對照
     node tools/nw-sim/enhance10.mjs --coins 125,150,225,350,550      換一組 +6～+10 的「灰色基準」字元（綠＝×2、藍＝×3）；預設＝建議值
     node tools/nw-sim/enhance10.mjs --old                              用 data/enhance.js 現行的 110/120/140/160/180 對照
     node tools/nw-sim/enhance10.mjs --combat [--n 400]                 戰鬥（兩段之二）：max5 vs max10，GEAR_CAP 1.42（§A.2；約 45 秒）
     node tools/nw-sim/enhance10.mjs --capacity [--mats 1,1,1,1,2]      各組一學期（14 節）材料與字元夠衝幾件綠色 +10（3.18.30 加）
     node tools/nw-sim/enhance10.mjs --income                           把期望花費換成「幾場森林★5、幾節課」並對照全校現況與材料
   規則（同 core/gear/enhance.js doUpgradeX）：+5→+6 80%、+6→+7 65% 失敗不變；+7→+8 50%、+8→+9 40%、+9→+10 30% 失敗時一半不變、一半降一級（最低 +6）。
   保護石：只在「會降級的那一次」自動碎掉；商店 250 字元一天 1 顆，只在 ≥+7 而且手上 0 顆才買；衝 +7 以上（hi）一天合計 3 次。 */
import { UP_TABLE } from '../../data/enhance.js';

const args = process.argv.slice(2);
const argv = (k, d) => { const i = args.indexOf(k); return i < 0 ? d : (args[i + 1] && !args[i + 1].startsWith('--') ? args[i + 1] : true); };
const has = k => args.includes(k);
const MD = has('--md');
const N = +argv('--n', has('--combat') ? 400 : 20000);

/* ── 規則表（成功率、失敗規則、材料沿用 data/enhance.js；字元只換「灰色基準」） ── */
export const SUGGEST_COINS = [110, 115, 150, 210, 300];   // 灰基準；綠＝×2＝220/230/300/420/600；藍＝×3＝330/345/450/630/900（目標：綠 +5→+10 期望約 7,000）
const coinsArg = argv('--coins', null), matsArg = argv('--mats', null);   // --mats 1,1,1,1,2：換一組 +6～+10 的材料數（預設讀 data/enhance.js）
const GREY = has('--old') ? UP_TABLE.slice(5).map(r => r.coins) : coinsArg ? String(coinsArg).split(',').map(Number) : SUGGEST_COINS;
export const STONE_PRICE = 250, HI_DAY = 3;
const ROWS = UP_TABLE.slice(5).map((r, i) => ({ r: r.r, drop: r.drop || 0, hi: !!r.hi, mats: matsArg ? +String(matsArg).split(',')[i] : r.mats, grey: GREY[i] }));   // 第 i 列＝+(5+i) → +(6+i)
const COLORS = [['灰', 1], ['綠', 2], ['藍', 3], ['紫', 4], ['橙', 5]];   // 同 data/gear.js COLOR_MUL；紫橙 +6 起材料同藍：綠色以上（mc＝'green' 對藍以上都封頂）
const coinOf = (row, mul) => row.grey * mul;

/* ── 精確期望值（馬可夫鏈）：從 +5 到 +10 的期望嘗試次數、期望字元；stone＝手上永遠有保護石（下限） ── */
export function exact(mul, stone = false) {
  // 狀態 p＝5..9（10 吸收）；E[p]＝從 p 出發到 +10 的期望花費。解 5x5 線性方程。
  const S = 5, A = Array.from({ length: S }, () => new Array(S + 1).fill(0));
  for (let i = 0; i < S; i++) {
    const p = 5 + i, row = ROWS[i], c = coinOf(row, mul);
    A[i][i] += 1; A[i][S] = c;
    const fail = 1 - row.r, dropP = stone ? 0 : fail * row.drop, stay = fail - dropP;
    A[i][i] -= stay;
    if (p + 1 < 10) A[i][i + 1] -= row.r;
    if (dropP) A[i][Math.max(0, i - 1)] -= dropP;   // 掉一級，最低 +6（+6 的列 drop＝0，所以不會掉到 +5）
  }
  for (let c = 0; c < S; c++) {   // 高斯消去
    let m = c; for (let r = c + 1; r < S; r++) if (Math.abs(A[r][c]) > Math.abs(A[m][c])) m = r;
    [A[c], A[m]] = [A[m], A[c]];
    for (let r = 0; r < S; r++) if (r !== c) { const f = A[r][c] / A[c][c]; for (let k = c; k <= S; k++) A[r][k] -= f * A[c][k]; }
  }
  return A[0][S] / A[0][0];
}
const exactAttempts = (stone = false) => { const m = ROWS; const save = m.map(r => r.grey); m.forEach(r => (r.grey = 1)); const v = exact(1, stone); m.forEach((r, i) => (r.grey = save[i])); return v; };

/* ── 蒙地卡羅：一個人從 +5 衝到 +10 ──
   mode：'none' 沒有保護石；'shop' 商店每天買 1 顆（≥+7 且手上 0 顆）；'free' 另外每天白拿 free 顆（模擬任務／菁英／掉落，這裡用平均率）。
   一「天」＝一次上線：高段（hi）最多 HI_DAY 次，用完換天；+6、+7（非 hi）不限次數，算在當天。 */
function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function run(mul, mode, rnd) {
  let p = 5, tries = 0, coins = 0, mats = 0, stones = 0, bought = 0, used = 0, days = 1, hn = 0, bought_today = false, drops = 0;
  const at = new Array(5).fill(0), atCoins = new Array(5).fill(0);   // 依「當時所在等級」拆：+5/+6/+7/+8/+9
  while (p < 10) {
    const row = ROWS[p - 5];
    if (row.hi) {
      if (hn >= HI_DAY) { days++; hn = 0; bought_today = false; }
      hn++;
      if (mode !== 'none' && !stones && !bought_today && p >= 7) { stones++; bought++; coins += STONE_PRICE; atCoins[p - 5] += STONE_PRICE; bought_today = true; }
    }
    const c = coinOf(row, mul); coins += c; mats += row.mats; tries++; at[p - 5]++; atCoins[p - 5] += c;
    if (rnd() < row.r) p++;
    else if (row.drop && rnd() < row.drop) { if (stones > 0) { stones--; used++; } else { p--; drops++; } }
  }
  return { tries, coins, mats, bought, used, days, drops, at, atCoins };
}
const qt = (a, q) => { const s = a.slice().sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(q * s.length))]; };
const mean = a => a.reduce((x, y) => x + y, 0) / a.length;
export function mc(mul, mode, n = N, seed = 1) {
  const rnd = rng(seed * 7919 + mul * 31 + (mode === 'none' ? 0 : 17)), rs = [];
  for (let i = 0; i < n; i++) rs.push(run(mul, mode, rnd));
  const col = k => rs.map(r => r[k]);
  return {
    tries: mean(col('tries')), coins: mean(col('coins')), mats: mean(col('mats')), bought: mean(col('bought')), used: mean(col('used')), drops: mean(col('drops')), days: mean(col('days')),
    p50: qt(col('coins'), .5), p90: qt(col('coins'), .9), t50: qt(col('tries'), .5), t90: qt(col('tries'), .9), m50: qt(col('mats'), .5), m90: qt(col('mats'), .9), d50: qt(col('days'), .5), d90: qt(col('days'), .9),
    at: [0, 1, 2, 3, 4].map(i => mean(rs.map(r => r.at[i]))), atCoins: [0, 1, 2, 3, 4].map(i => mean(rs.map(r => r.atCoins[i])))
  };
}

const f0 = x => Math.round(x).toLocaleString('en-US'), f1 = x => x.toFixed(1), pc = x => Math.round(x * 100) + '%';
const out = []; const P = s => out.push(s);
const H = (t, n = 2) => P(MD ? `\n${'#'.repeat(n)} ${t}` : `\n── ${t} ──`);

/* 花費表 */
function costReport() {
  const rowsTxt = ROWS.map((r, i) => `+${5 + i}→+${6 + i}：${pc(r.r)}${r.drop ? `、失敗 ${pc(r.drop)} 降級` : ''}，灰/綠/藍 ${r.grey}/${r.grey * 2}/${r.grey * 3} 字元、${r.mats} 材料${r.hi ? '（高段，一天 3 次）' : ''}`);
  H('UP_TABLE（+6～+10）'); rowsTxt.forEach(t => P((MD ? '- ' : '  ') + t));
  H('精確期望值對照（馬可夫鏈）與蒙地卡羅（n＝' + N + '）');
  P(`期望嘗試次數：無保護石 ${f1(exactAttempts(false))}、保護石永遠有 ${f1(exactAttempts(true))}`);
  for (const [nm, mul] of COLORS) P(`  ${nm}：精確 ${f0(exact(mul))}（有石 ${f0(exact(mul, true))}）；蒙地卡羅無石 ${f0(mc(mul, 'none').coins)}`);
  for (const [nm, mul] of COLORS) {
    const a = mc(mul, 'none'), b = mc(mul, 'shop');
    H(`${nm}色（×${mul}）+5 → +10`, 3);
    if (MD) { P('| 項目 | 無保護石 | 有保護石（商店一天 1 顆，不含石價） | 有保護石（含石價 250） |'); P('|---|---|---|---|'); }
    const rowsOut = [
      ['期望嘗試次數', f1(a.tries), f1(b.tries), f1(b.tries)],
      ['期望字元', f0(a.coins), f0(b.coins - b.bought * STONE_PRICE), f0(b.coins)],
      ['p50 字元', f0(a.p50), '—', f0(b.p50)], ['p90 字元', f0(a.p90), '—', f0(b.p90)],
      ['期望材料（個）', f1(a.mats), f1(b.mats), f1(b.mats)], ['p50／p90 材料', `${f0(a.m50)}／${f0(a.m90)}`, '—', `${f0(b.m50)}／${f0(b.m90)}`],
      ['p50／p90 嘗試次數', `${a.t50}／${a.t90}`, '—', `${b.t50}／${b.t90}`],
      ['掉級次數', f1(a.drops), f1(b.drops), f1(b.drops)], ['買／用保護石', '0／0', `${f1(b.bought)}／${f1(b.used)}`, `${f1(b.bought)}／${f1(b.used)}`],
      ['最少要幾天（高段一天 3 次）p50／p90', `${a.d50}／${a.d90}`, '—', `${b.d50}／${b.d90}`]
    ];
    for (const r of rowsOut) P(MD ? `| ${r.join(' | ')} |` : `  ${r[0].padEnd(24)} ${r.slice(1).join('  |  ')}`);
    P(MD ? '\n各階段分解（無保護石；「在 +N 時花的」含掉級後回頭重衝）：' : '  各階段分解（無保護石）');
    if (MD) { P('| 在 | 嘗試 | 字元 | 佔總花費 |'); P('|---|---|---|---|'); }
    a.at.forEach((t, i) => P(MD ? `| +${5 + i}→+${6 + i} | ${f1(t)} | ${f0(a.atCoins[i])} | ${pc(a.atCoins[i] / a.coins)} |` : `    +${5 + i}→+${6 + i}  嘗試 ${f1(t)}  字元 ${f0(a.atCoins[i])}  (${pc(a.atCoins[i] / a.coins)})`));
    const late = a.atCoins.slice(3).reduce((x, y) => x + y, 0) / a.coins;   // +8 以後＝+8→+9、+9→+10 兩列？(+8 之後 = 從 +8、+9 起的嘗試) 另算 +7 起：
    const late8 = (a.atCoins[3] + a.atCoins[4] + a.atCoins[2]) / a.coins;
    P(`  後段（衝 +8 以後的三列：+7→+8、+8→+9、+9→+10）佔 ${pc(late8)}；+8→+9、+9→+10 兩列佔 ${pc(late)}`);
  }
}

/* 三條曲線並排：現行（data/enhance.js）、暫定（250/300/450/700/1100）、建議 */
function curveCompare() {
  const save = ROWS.map(r => r.grey);
  const CURVES = [['現行 110/120/140/160/180', [110, 120, 140, 160, 180]], ['暫定 125/150/225/350/550', [125, 150, 225, 350, 550]], ['建議 ' + SUGGEST_COINS.join('/'), SUGGEST_COINS]];
  H('三條曲線並排（灰色基準；綠＝×2、藍＝×3）');
  if (MD) { P('| 曲線（灰基準） | 綠每次 +6…+10 | 綠期望（無石） | 綠期望（商店石，含石價） | 後段佔（+7→+8 起） | 灰期望 | 藍期望 | 綠 p50／p90 |'); P('|---|---|---|---|---|---|---|---|'); }
  for (const [nm, cs] of CURVES) {
    ROWS.forEach((r, i) => (r.grey = cs[i]));
    const g = mc(2, 'none'), gs = mc(2, 'shop'), gy = mc(1, 'none'), b = mc(3, 'none');
    const late = (g.atCoins[2] + g.atCoins[3] + g.atCoins[4]) / g.coins;
    const cells = [nm, cs.map(x => x * 2).join('/'), f0(g.coins), f0(gs.coins), pc(late), f0(gy.coins), f0(b.coins), `${f0(g.p50)}／${f0(g.p90)}`];
    P(MD ? `| ${cells.join(' | ')} |` : '  ' + cells.join('  |  '));
  }
  ROWS.forEach((r, i) => (r.grey = save[i]));
}

/* 收入換算 */
function incomeReport() {
  /* 收入模型：森林★5 huntCoins(lv,win)＝(20+6·lv)；現況森林★5 約 152 字元／場（core/economy/rewards.js）；困難 ×1.5。
     每節場數：整體 2.9 場（使用者／hr-model 口徑）；各組用 bal2b-term v23 的 1.4／2.2／3.2 場（慢／中／快）。
     學期（14 節）字元收入與綠材料來源取自 bal2b-term 重跑：慢 2276、中 3904、快 5682 字元；綠來源 32／70／108、花在 +1～+5 的 20／25／24、期末剩 11／46／84。 */
  const FOREST = 152, PER_LESSON = 2.9;
  H('收入換算（森林★5 ≈ 152 字元／場；一般／困難×1.5；每節約 2.9 場）');
  const target = (nm, mul) => ({ nm, a: mc(mul, 'none'), b: mc(mul, 'shop') });
  const ts = COLORS.map(([nm, mul]) => target(nm, mul));
  if (MD) { P('| 顏色 | 期望總花費（無石） | 森林★5 一般場數 | 困難場數 | 節數（2.9 場／節，一般） | 節數（困難） | p90 花費 | p90 一般場數／節數 |'); P('|---|---|---|---|---|---|---|---|'); }
  for (const t of ts) {
    const c = t.a.coins, g = c / FOREST, h = c / (FOREST * 1.5), q = t.a.p90, qg = q / FOREST;
    P(MD ? `| ${t.nm} | ${f0(c)} | ${f0(g)} | ${f0(h)} | ${f1(g / PER_LESSON)} | ${f1(h / PER_LESSON)} | ${f0(q)} | ${f0(qg)} 場／${f1(qg / PER_LESSON)} 節 |` : `  ${t.nm}：${f0(c)} 字元＝一般 ${f0(g)} 場（${f1(g / PER_LESSON)} 節）／困難 ${f0(h)} 場（${f1(h / PER_LESSON)} 節）；p90 ${f0(q)}＝${f0(qg)} 場`);
  }
  /* 全校現況（來自老師／教師頁：HR 中位 4、打過 5 場以上 35%、最高 101 場、HR30 學生字元存量 9,167）：誰負擔得起 */
  { const STOCK = 9167, rnd = rng(99), tot = [], totS = []; for (let i = 0; i < N; i++) { tot.push(run(2, 'none', rnd).coins); totS.push(run(2, 'shop', rnd).coins); }
    const le = (a, x) => a.filter(v => v <= x).length / a.length;
    H('全校現況：誰負擔得起（綠色一件 +5→+10）', 3);
    P(`存量 ${STOCK}（HR30）一次投入：無石 ${pc(le(tot, STOCK))} 的人衝得完、有商店石（含石價）${pc(le(totS, STOCK))}；` + [['5 場（約 760 字元）', 5 * FOREST], ['20 場（約 3,040）', 20 * FOREST], ['46 場（期望）', 46 * FOREST], ['101 場（全校最高）', 101 * FOREST]].map(([nm, x]) => `${nm}：衝到 +10 的機率 ${pc(le(tot, x))}`).join('；'));
  }
  H('各組收入 vs 一件綠色 +5→+10（收入取 bal2b-term 重跑；扣掉打造＋+1～+5 強化之後的剩餘才是「可以拿來衝高段」的）', 3);
  const G = ts[1], S = mc(2, 'shop');
  /* 欄：每節字元收入＝學期收入÷14；已花（打造＋強化 +1～+5）、期末剩；綠材料來源／已花／期末剩（同一份 term 輸出，見 docs/BALANCE-ENHANCE-10.md 附錄） */
  const GROUPS = [['慢（P25）', 2276, 2253, 41, 32, 20, 11], ['中（P50）', 3904, 2840, 1108, 70, 25, 46], ['快（P90）', 5682, 2840, 2842, 108, 24, 84]];
  if (MD) { P('| 組 | 每節字元收入 | 期末剩（已扣 +1～+5） | 一件綠 +10 期望 | 全收入去衝要幾節 | 只用「期末剩」夠幾件 | 每節綠材料來源 | 期末剩綠材料 | 一件要綠材料（無石／有石） | 材料夠幾件 |'); P('|---|---|---|---|---|---|---|---|---|---|'); }
  for (const [nm, inc, , left, src, , lm] of GROUPS) {
    const r = [nm, f0(inc / 14), f0(left), f0(G.a.coins), f1(G.a.coins / (inc / 14)), f1(left / G.a.coins), f1(src / 14), lm, `${f0(G.a.mats)}／${f0(S.mats)}`, f1(lm / G.a.mats) + '～' + f1(lm / S.mats)];
    P(MD ? `| ${r.join(' | ')} |` : '  ' + r.join('  |  '));
  }
  P(MD ? '\n材料單價（商店）：灰 40／天 3 個、綠 200／天 1 個、強化石（綠色補材料）250／天 1 個。一件綠色 +10 需要綠材料約 ' + f0(S.mats) + '～' + f0(G.a.mats) + ' 個：全買要 ' + f0(S.mats * 200) + '～' + f0(G.a.mats * 200) + ' 字元＋' + f0(S.mats) + '～' + f0(G.a.mats) + ' 天，所以材料掉落才是主來源（慢組一學期綠材料只來源 32 個）。' : '  材料：見上');
}

/* ── 戰鬥（§A.2）：max5 vs max10；同一組亂數種子配對 ── */
async function combat() {
  const { slotValue, MONSTERS } = await import('../../nw-data.js');
  const { simulate, DEFAULT_ASSUME } = await import('./sim.mjs');
  const { v2Rules } = await import('./rules-v2.mjs');
  const CN = ['gray', 'green', 'blue'];
  const stats = parts => { const v = s => { const x = parts[s]; return x ? slotValue(s, CN[x.c], x.p) : 0; }; const w = parts.weapon; return { atk: w ? slotValue('weapon', CN[w.c], w.p) : 100, elem: (w && w.elem) || null, hp: v('helm'), cut: v('armor'), shield: v('gloves'), warn: v('boots') }; };
  const all = (c, p, weapon) => ({ weapon: weapon || { c, p }, helm: { c, p }, armor: { c, p }, gloves: { c, p }, boots: { c, p } });
  const GEARS = { none: {}, max5: all(1, 5, { c: 2, p: 5, elem: 'fire' }), max10: all(1, 10, { c: 2, p: 10, elem: 'fire' }), b10: all(2, 10, { c: 2, p: 10, elem: 'fire' }) };
  const GEAR = Object.fromEntries(Object.entries(GEARS).map(([k, v]) => [k, stats(v)]));
  const PERS = { p10: 4.3, p25: 7, p50: 11, p90: 25.7, p97: 45 }, ACC = { p10: .95, p25: .95, p50: .97, p90: .98, p97: .99 };
  const MON = { 'coo★1': ['grass', 'coo', 1], 'frog★3': ['grass', 'frog', 3], 'shroom★5': ['grass', 'shroom', 5], 'wolf★5': ['forest', 'wolf', 5] };
  const WEAPONS = ['staff', 'dagger', 'bow', 'sword'];   // 四種武器各 N/4 場
  const over = { gCap: 1.42 };
  const base = { ...DEFAULT_ASSUME, attendDodge: .11, attendDef: .73, cpmFloor: .3, sigmaB: .2, rules: v2Rules({ flow: 'none', over }) };
  H('戰鬥平衡重跑（V2 規則、GEAR_CAP 1.42；每格 ' + N + ' 場＝四種武器各 ' + N / 4 + '）');
  if (MD) { P('| 魔物 | 手速 | none 勝率／秒 | max5 | max10 | b10（藍全+10） |'); P('|---|---|---|---|---|---|'); }
  const results = {};
  for (const [mn, [rk, m, star]] of Object.entries(MON)) for (const [pn, wpm] of Object.entries(PERS)) {
    const cells = [];
    for (const gk of ['none', 'max5', 'max10', 'b10']) {
      let win = 0, secs = 0, downs = 0, k = 0;
      for (const w of WEAPONS) for (let i = 0; i < N / 4; i++, k++) {
        const r = simulate({ wpm, acc: ACC[pn] * 100, tier: 'B', weapon: w }, m, rk, star, .5, 1000 + i * 13 + WEAPONS.indexOf(w) * 100003, base, { gear: GEAR[gk], weapon: w });
        if (r.result === 'win') { win++; secs += r.secs; } downs += r.downs;
      }
      cells.push({ win: win / k, secs: win ? secs / win : NaN, downs: downs / k });
    }
    results[`${mn}|${pn}`] = cells;
    const fmt = c => `${pc(c.win)}／${Number.isFinite(c.secs) ? Math.round(c.secs) : '--'}s`;
    P(MD ? `| ${mn} | ${pn}（${wpm}） | ${cells.map(fmt).join(' | ')} |` : `  ${mn.padEnd(9)} ${pn.padEnd(4)} ${cells.map(fmt).join('  ')}`);
  }
  let maxGain = 0, maxFast = 0;
  for (const [k, c] of Object.entries(results)) { maxGain = Math.max(maxGain, c[2].win - c[1].win); if (Number.isFinite(c[1].secs) && Number.isFinite(c[2].secs)) maxFast = Math.max(maxFast, 1 - c[2].secs / c[1].secs); }
  P(`\nmax10 相對 max5：勝率最多多 ${Math.round(maxGain * 100)}pp、贏的秒數最多快 ${Math.round(maxFast * 100)}%`);
  P('裝備數值（atk／hp／cut／shield／warn）：' + Object.entries(GEAR).map(([k, g]) => `${k}＝${g.atk}／${g.hp}／${g.cut}／${g.shield}／${g.warn}`).join('；'));
}

/* 一學期可衝幾件綠色 +5→+10：取 bal2b-term 重跑的學期收入與期末剩餘（扣掉打造與 +1～+5 之後），兩種上限取小：
   材料（綠色以上，期末剩 11／46／84；每件期望材料見下）與字元（期末剩；另列「整學期收入全砸」的上限）。 */
function capacityReport() {
  const G = [['慢 P25', 2276, 41, 11], ['中 P50', 3904, 1108, 46], ['快 P90', 5682, 2842, 84]];
  const a = mc(2, 'none'), b = mc(2, 'shop');
  H('一學期可衝幾件綠色 +10（材料列：' + ROWS.map(r => r.mats).join('／') + '）', 3);
  P(`每件期望：無石 ${f0(a.coins)} 字元＋${f1(a.mats)} 材料；商店石 ${f0(b.coins)} 字元（含石價）＋${f1(b.mats)} 材料`);
  P('組｜期末剩字元｜期末剩綠材料｜材料夠幾件（無石／有石）｜字元夠幾件（剩餘／整學期收入全砸）（無石／有石）｜瓶頸');
  P('各色一件 +5→+10（材料規則：+6 起藍／紫／橙都收「綠色以上」，灰、綠照裝備顏色）：');
  for (const [nm, mul] of COLORS) { const x = mc(mul, 'none'), y = mc(mul, 'shop'); P(`  ${nm}（×${mul}）：無石 ${f0(x.coins)} 字元＝森林★5 ${f0(x.coins / 152)} 場（${f1(x.coins / 152 / 2.9)} 節）、商店石 ${f0(y.coins)}；材料 ${f1(x.mats)}／${f1(y.mats)}；一學期整收入全砸（慢／中／快）${G.map(g => f1(g[1] / x.coins)).join('／')} 件、中組期末剩字元 ${f1(1108 / x.coins)} 件`); }
  /* 真實規則（core/gear/up-mat.js）：魔物掉的裝備 +6 起用「那隻魔物的第 1 種材料」（咕咕羽毛／泡泡黏液／蘑菇傘 灰 2～4 個、炎牙狼的狼毛 綠 2～3 個，每場都掉），
     強化石補不了（core/gear/ust.js：p≥4 的魔物裝備不能補）。所以材料＝「打那隻魔物幾場」，而字元也是打同一批場次賺的：同一隻魔物打 N 場，材料 N×3、字元 N×152。 */
  P('指定魔物材料模型（每場該魔物約 3 個第 1 種材料；字元每場約 152）：');
  const FIGHTS = [['慢 P25', 1.4 * 14], ['中 P50', 2.2 * 14], ['快 P90', 3.2 * 14]];
  for (const [nm, mul] of COLORS.slice(1, 4)) { const x = mc(mul, 'none'), y = mc(mul, 'shop'); P(`  ${nm === '綠' ? '綠' : nm}：一件要打 ${f0(x.mats / 3)}～${f0(y.mats / 3)} 場取材料、${f0(x.coins / 152)}～${f0(y.coins / 152)} 場賺字元（同一批場次）→ 瓶頸＝${x.mats / 3 < x.coins / 152 ? '字元' : '材料'}（材料只佔字元場數的 ${f0(100 * (x.mats / 3) / (x.coins / 152))}%）；一學期共約 ${FIGHTS.map(f => f0(f[1])).join('／')} 場（慢／中／快）→ 整學期全打同一隻最多 ${FIGHTS.map(f => f1(f[1] * 152 / x.coins)).join('／')} 件`); }
  for (const [nm, inc, left, lm] of G) {
    const mA = lm / a.mats, mB = lm / b.mats, cA = left / a.coins, cB = left / b.coins, iA = inc / a.coins, iB = inc / b.coins;
    P([nm, f0(left), lm, `${f1(mA)}／${f1(mB)}`, `${f1(cA)}／${f1(cB)}（全砸 ${f1(iA)}／${f1(iB)}）`, Math.min(mA, mB) < Math.min(cA, cB) ? '材料' : '字元'].join('｜'));
  }
}

(async () => {
  if (has('--combat')) await combat();
  else if (has('--capacity')) capacityReport();
  else if (has('--income')) incomeReport();
  else { curveCompare(); costReport(); }
  console.log(out.join('\n'));
})();
