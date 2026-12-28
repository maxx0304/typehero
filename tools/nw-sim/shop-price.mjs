/* 商店定價用的資源收支表（docs/SPEC-SHOP-V2.md §2）：只用公式算，不逐場模擬。
   引用：F2 gRef（中位學生穿多強）、F4 ttk（打一場幾秒）、F6 pEscape（打不贏的機率）、FORMULAS §7 huntCoins、UP_TABLE×COLOR_MUL（強化花費）。
   用法：node tools/nw-sim/shop-price.mjs            印收支表、買得起的週次、敏感度
         node tools/nw-sim/shop-price.mjs --out <夾>  另外輸出 price.html／price.png（有 playwright 才出 png） */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { ttk, gRef, monHp, pEscape, GEAR_BASE } from './loot-formula.mjs';
import { MONSTERS, REGIONS, regionLv } from '../../nw-data.js';
import { huntCoins } from '../../core/economy/rewards.js';
import { UP_TABLE } from '../../data/enhance.js';
import { COLOR_MUL } from '../../data/gear.js';
import { NW_V2_PARAMS as V2 } from '../../data/balance.js';
import { LESSON_COINS } from '../../data/rewards.js';

/* ── 假設（改這裡重跑）── */
const WEEKS = 14;                 // 一週一節電腦課（BALANCE-GEAR-LOOP、BALANCE-REFS 的一學期）
const NEXT_STAR_MAX = 480;        // 下一星打一場超過這個秒數就先不往上（cap 600 的 8 成）
const COLORS = ['gray', 'green', 'blue', 'purple', 'orange'];
/* 三組：data-public 打字速度落在區間內的中位數。base＝「必要強化」的顏色：[武器, 四件防具]；salvage＝一學期分解件數（BALANCE-GEAR-LOOP） */
const GROUPS = [
  { k: 'slow', name: '慢', lo: 5, hi: 8, base: ['green', 'gray'], fights: 19, wins: 17, salvage: 1 },
  { k: 'mid', name: '中', lo: 9, hi: 17, base: ['green', 'green'], fights: 30, wins: 30, salvage: 3 },
  { k: 'fast', name: '快', lo: 18, hi: 999, base: ['blue', 'blue'], fights: 43, wins: 43, salvage: 5 }
];
const EXTREME = { k: 'x', name: '極慢', lo: 0, hi: 4, base: ['gray', 'gray'], fights: 14, wins: 8, salvage: 1, stay: 2 };   // stay：停在草原★3
/* 一次性字元（第幾週, 字元）：教學三堂、主線 1-0a／1-6／3-1、測試員四項、支線 sc1／sx3／se3／se4／sv1。只有還沒領過的新同學有 */
const ONCE = [[1, 3 * LESSON_COINS + 100], [2, 100 + 60], [3, 30 + 30], [5, 40 + 50], [7, 50 + 60], [8, 100]];

/* ── 商品 ── */
export const OLD = [['悠閒', 150], ['元氣', 150], ['貓派', 300], ['狗派', 300], ['星空', 600], ['彩虹', 1000]];
export const NEW = [['悠閒', 100], ['元氣', 100], ['貓派', 250], ['狗派', 250], ['星空', 500], ['彩虹', 1000]];
const GOODS = [['灰材料', 40], ['灰通用材料', 60], ['綠材料', 200], ['保護石', 250], ['綠通用材料', 250], ['改名卡', 300]];

const rows = JSON.parse(readFileSync(new URL('../../data-public/typehero-speed-20261120.json', import.meta.url), 'utf8').replace(/^﻿/, '')).rows;
const speeds = rows.map(r => r.bestWpm || r.lastWpm).filter(v => v > 0).sort((a, b) => a - b);
const inGroup = g => speeds.filter(v => v >= g.lo && v <= g.hi);
const median = a => a[Math.floor((a.length - 1) / 2)];

const NODES = ['grass', 'forest'].flatMap(rk => [1, 2, 3, 4, 5].map(star => ({ rk, star })));
function node(wpm, { rk, star }) {
  const lv = regionLv(rk, star), g = gRef(GEAR_BASE[rk] + star, star);
  const mons = REGIONS[rk].mons.filter(k => !MONSTERS[k].wip);
  const each = mons.map(mk => {
    const T = ttk({ wpm, hp: monHp(lv, MONSTERS[mk].hpMul), g, weapon: 'staff', lv, star });
    const lose = pEscape(T, V2.cap);
    /* 輸／逃走：rewardRatio 的 u＝1（一直在打），f＝逃走前打掉的血比例 */
    return { T, lose, win: huntCoins(lv, true), loss: huntCoins(lv, true) * (V2.failBase + (1 - V2.failBase) * Math.min(.95, V2.cap / T)) };
  });
  const avg = f => each.reduce((a, x) => a + x[f], 0) / each.length;
  return { lv, T: avg('T'), win: avg('win'), loss: avg('loss') };
}

export const enhCost = (color, to = 5) => UP_TABLE.slice(0, to).reduce((a, r) => a + r.coins, 0) * COLOR_MUL[color];
/* 場數、勝場：research/BALANCE-GEAR-LOOP.md B-main（現行掉裝制、含倒下與逃走）；F4 不含倒下，拿它算場數會偏多。
   必要支出：穿著的五格到 +5，外加換一次裝備沒退回的 20%（SALVAGE_REFUND 0.8）。+6 以上、通用材料、保護石、刷新、改名卡都算自由花用 */
const up = (c, n) => COLORS[Math.min(COLORS.length - 1, COLORS.indexOf(c) + n)];
const needOf = (g, colorUp = 0) => Math.round((enhCost(up(g.base[0], colorUp)) + 4 * enhCost(up(g.base[1], colorUp))) * 1.2);

export function ledger(g, { scale = 1, once = true, needScale = 1, colorUp = 0 } = {}) {
  const wpm = median(inGroup(g));
  let at = 0, income = 0, fightsAll = 0;
  const need = Math.round(needOf(g, colorUp) * needScale), weeks = [];
  const salv = g.salvage * (15 + 15 * COLORS.indexOf(g.base[1])) / WEEKS;
  for (let w = 1; w <= WEEKS; w++) {
    /* 一天最多開 2 顆新星（NW_V2.starsPerDay），而且下一星要打得完 */
    for (let i = 0; i < V2.starsPerDay && at < (g.stay ?? NODES.length - 1) && !(w === 1 && i === 1) && node(wpm, NODES[at + 1]).T <= NEXT_STAR_MAX; i++) at++;
    const n = node(wpm, NODES[at]), fights = g.fights / WEEKS;
    const hunt = (g.wins * n.win + (g.fights - g.wins) * n.loss) / WEEKS * scale, gift = once ? ONCE.filter(x => x[0] === w).reduce((a, x) => a + x[1], 0) * scale : 0, s = salv * scale;
    income += hunt + gift + s; fightsAll += fights;
    weeks.push({ w, rk: NODES[at].rk, star: NODES[at].star, lv: n.lv, T: n.T, fights, hunt, gift, salv: s, income: hunt + gift + s, cum: income });
  }
  /* 強化跟著進帳花：每一筆收入都照同一個比例先拿去強化，不然第 1 週的一次性字元會看起來全部能花 */
  const share = income > 0 ? Math.max(0, income - need) / income : 0;
  for (const x of weeks) { x.free = x.cum * share; x.need = x.income * (1 - share); }
  return { g, wpm, share: inGroup(g).length / speeds.length, weeks, income, need, free: income - need, fights: fightsAll };
}
/* 第幾週的累積自由字元 ≥ price（且之後不再掉回去） */
export function weekFor(L, price) {
  const i = L.weeks.findIndex(x => x.free >= price);
  return i < 0 ? null : i + 1;
}
/* 照 list 順序（便宜到貴）一個一個買，學期末的自由字元最多買幾個、剩多少 */
function buyCount(free, list) { let left = Math.max(0, free), n = 0; for (const [, p] of list) { if (left < p) break; left -= p; n++; } return n; }
/* 強化進度落後：花掉 price 等於幾週的「打怪字元」 */
const weeksOfIncome = (L, price) => price / (L.weeks.reduce((a, x) => a + x.hunt + x.salv, 0) / WEEKS);

const R = v => Math.round(v);
const table = (head, body) => [head, head.map(() => '---'), ...body].map(r => `| ${r.join(' | ')} |`).join('\n');
const wk = v => (v ? `第 ${v} 週` : '買不起');

function report() {
  const Ls = GROUPS.map(g => ledger(g)), X = ledger(EXTREME);
  const all = [...Ls, X];
  console.log('## 三組（data-public，' + speeds.length + ' 人）\n');
  console.log(table(['組', '速度區間（字/分）', '代表速度', '人數占比'], all.map(L => [L.g.name, L.g.hi > 99 ? `≥${L.g.lo}` : `${L.g.lo}～${L.g.hi}`, L.wpm, `${R(L.share * 100)}%`])));
  console.log('\n## 學期收支（14 週，新同學）\n');
  console.log(table(['組', '場數', '打怪字元', '一次性', '分解', '總收入', '必要強化', '自由字元', '每週自由'], all.map(L => {
    const s = f => R(L.weeks.reduce((a, x) => a + x[f], 0));
    return [L.g.name, R(L.fights), s('hunt'), s('gift'), s('salv'), R(L.income), L.need, R(L.free), R(L.free / WEEKS)];
  })));
  for (const L of Ls) {
    console.log(`\n## ${L.g.name}組逐週\n`);
    console.log(table(['週', '打哪裡', '場數', '收入', '必要', '累積自由'], L.weeks.map(x => [x.w, `${x.rk === 'grass' ? '草原' : '森林'}★${x.star}`, x.fights.toFixed(1), R(x.income), R(x.need), R(x.free)])));
  }
  console.log('\n## 分段（平均每週：收入／必要／自由）\n');
  const PHASES = [['新手（1～4 週）', 1, 4], ['中期（5～9 週）', 5, 9], ['後期（10～14 週）', 10, 14]];
  console.log(table(['組', ...PHASES.map(x => x[0])], all.map(L => [L.g.name, ...PHASES.map(([, a, z]) => { const part = L.weeks.filter(x => x.w >= a && x.w <= z); const av = f => R(part.reduce((t, x) => t + x[f], 0) / part.length); return `${av('income')}／${av('need')}／${av('income') - av('need')}`; })])));
  console.log('\n## 必要強化的算法（5 格到 +5 ×1.2）\n');
  console.log(table(['組', '武器色', '防具色', '字元'], all.map(L => [L.g.name, ...L.g.base, L.need])));
  console.log('\n## 第幾週買得起（單買一件）\n');
  console.log(table(['稱號', '舊價', '建議價', '慢 舊→新', '中 舊→新', '快 舊→新', '花掉＝中組幾週打怪收入'], NEW.map(([n, p], i) => [n, OLD[i][1], p, ...Ls.map(L => `${wk(weekFor(L, OLD[i][1]))} → ${wk(weekFor(L, p))}`), weeksOfIncome(Ls[1], p).toFixed(1)])));
  const sum = a => a.reduce((s, x) => s + x[1], 0);
  console.log(`\n全買：舊 ${sum(OLD)}、建議 ${sum(NEW)}。一學期（從便宜的買起）能買幾個：`);
  console.log(table(['組', '舊價', '建議價'], all.map(L => [L.g.name, buyCount(L.free, OLD), buyCount(L.free, NEW)])));
  console.log('\n## 現有商品放在同一張表上\n');
  console.log(table(['品名', '價格', '中組幾週自由字元', '中組幾週打怪收入', '中組第幾週'], GOODS.map(([n, p]) => [n, p, (p / (Ls[1].free / WEEKS)).toFixed(1), weeksOfIncome(Ls[1], p).toFixed(2), wk(weekFor(Ls[1], p))])));
  console.log('\n## 敏感度：收入 ×0.7／×1.0／×1.3（建議價）\n');
  const sens = [];
  for (const [label, o] of [['收入 −30%、強化照舊', { scale: .7 }], ['收入 −30%、強化也少三成', { scale: .7, needScale: .7 }], ['基準', {}], ['收入 +30%、強化照舊', { scale: 1.3 }], ['收入 +30%、強化也多三成', { scale: 1.3, needScale: 1.3 }], ['沒有一次性（舊同學）', { once: false }], ['裝備高一色也強化到 +5', { colorUp: 1 }]])
    for (const g of GROUPS) { const L = ledger(g, o); sens.push([label, g.name, R(L.free), buyCount(L.free, NEW), buyCount(L.free, OLD), wk(weekFor(L, NEW[0][1])), wk(weekFor(L, NEW[5][1]))]); }
  console.log(table(['情境', '組', '自由字元', '可買(建議價)', '可買(舊價)', `${NEW[0][1]} 字元`, `${NEW[5][1]} 字元`], sens));
  return Ls;
}

/* ── 一張圖：左邊價格表、右邊三組累積自由字元 ── */
function page(Ls) {
  const W = 760, H = 560, L0 = 90, B = 60, T = 20;
  const top = Math.ceil(Math.max(1200, ...Ls.map(L => L.free)) / 500) * 500;
  const x = w => L0 + (W - L0 - 70) * (w - 1) / (WEEKS - 1), y = v => H - B - (H - B - T) * Math.max(0, v) / top;
  const col = ['#c2410c', '#1d4ed8', '#15803d'];
  const grid = Array.from({ length: top / 500 + 1 }, (_, i) => i * 500).map(v => `<line x1="${L0}" x2="${W - 70}" y1="${y(v)}" y2="${y(v)}" stroke="#ddd"/><text x="${L0 - 10}" y="${y(v) + 7}" text-anchor="end">${v}</text>`).join('');
  const marks = [...new Set(NEW.map(g => g[1]))].map(p => `<line x1="${L0}" x2="${W - 70}" y1="${y(p)}" y2="${y(p)}" stroke="#888" stroke-dasharray="6 6"/><text x="${W - 62}" y="${y(p) + 7}" fill="#555">${p}</text>`).join('');
  const lines = Ls.map((L, i) => `<polyline fill="none" stroke="${col[i]}" stroke-width="6" points="${L.weeks.map(k => `${x(k.w)},${y(k.free)}`).join(' ')}"/>`).join('');
  const axis = [1, 3, 5, 7, 9, 11, 14].map(w => `<text x="${x(w)}" y="${H - B + 30}" text-anchor="middle">${w}</text>`).join('');
  return `<!doctype html><meta charset="utf-8"><style>body{margin:0;padding:28px;font-family:"Noto Sans TC","Microsoft JhengHei",sans-serif;background:#fff;color:#111;width:1344px}
h1{font-size:38px;margin:0 0 16px}h2{font-size:26px;margin:0 0 10px}.r{display:flex;gap:30px}table{border-collapse:collapse;font-size:26px}td,th{border:2px solid #999;padding:9px 14px;text-align:center}th{background:#eee}td.n{background:#fff3c4;font-weight:900}
svg text{font-size:21px}.k{font-size:25px;margin-top:6px}.k b{margin-right:22px}p{font-size:27px;line-height:1.55;margin:18px 0 0}</style>
<h1>稱號價格建議（字元）</h1><div class="r"><div><table><tr><th>稱號</th><th>舊</th><th>建議</th><th>慢</th><th>中</th><th>快</th></tr>
${NEW.map(([n, p], i) => `<tr><th>${n}</th><td>${OLD[i][1]}</td><td class="n">${p}</td>${Ls.map(L => `<td>${weekFor(L, p) || '—'}</td>`).join('')}</tr>`).join('')}
</table><div style="font-size:22px;margin-top:8px">慢／中／快欄＝第幾週買得起（單買一件）</div></div>
<div><h2>扣掉必要強化後，手上可以花的字元</h2><svg width="${W}" height="${H}">${grid}${marks}${lines}${axis}<text x="${(L0 + W - 70) / 2}" y="${H - 6}" text-anchor="middle">第幾週</text></svg>
<div class="k">${Ls.map((L, i) => `<b style="color:${col[i]}">■ ${L.g.name}（${L.wpm} 字/分）</b>`).join('')}</div></div></div>
<p>中等的新同學第 ${weekFor(Ls[1], NEW[0][1])} 週就買得起第一個，一學期約買得到 ${buyCount(Ls[1].free, NEW)} 個，彩虹要存到第 ${weekFor(Ls[1], NEW[5][1])} 週。<br>
前提：中組以<b>全綠裝</b>強化到 +5 就停。換成藍色裝備也強化到 +5，就幾乎沒有多的字元。<br>
這是公式估算。老同學沒有新手字元，一學期大約只買得到 ${buyCount(ledger(GROUPS[1], { once: false }).free, NEW)} 個。</p>`;
}

async function main() {
  const Ls = report();
  const i = process.argv.indexOf('--out');
  if (i < 0) return;
  const dir = process.argv[i + 1]; mkdirSync(dir, { recursive: true });
  writeFileSync(`${dir}/price.html`, page(Ls));
  let pw;
  const req = createRequire(import.meta.url);
  for (const m of ['playwright', '/opt/node22/lib/node_modules/playwright']) { try { pw = req(m); break; } catch { /* 下一個 */ } }
  if (!pw) { console.error('沒有 playwright，只輸出 html'); return; }
  const b = await pw.chromium.launch(), p = await b.newPage({ viewport: { width: 1400, height: 700 } });
  await p.goto(pathToFileURL(`${dir}/price.html`).href);
  await p.screenshot({ path: `${dir}/price.png`, fullPage: true });
  await b.close();
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main();
