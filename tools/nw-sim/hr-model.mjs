/* HR 整體經驗模型（docs/SPEC-COAST.md 第 0 章的計算來源）。只讀遊戲資料、不改任何程式；輸入參數就印出「照公式算的表」。
   老師定案（2026-12-21）：玩家「一直跟著最新目標打」（每階段都打當時最新開放的區域與最高星）到 HR50 約 500 場打贏。
   核心想法：只有一個基準量——「在冒險最前線打一場」的經驗 e(ℓ)。其他全部由它與少數係數算出：
     最前線等級   ℓ(hr)   ＝ hr ＋ δ                         （HR12 的人在打 Lv14 左右）
     每場經驗     e(lv)   ＝ a ＋ b·lv                       （現行 huntExp：a=20、b=3，不改，魔物經驗不用遷移）
     每級要幾場   F(hr)   ＝ Fold(hr) · m(hr)                 Fold＝現行 hrNeed ÷ e(ℓ)（現行曲線等於幾場）；
                          m＝1（HR≤keep，早期解鎖路線不動）、之後 1 ＋ (M−1)·t^pow（t 由 0 長到 1）；
                          M 由「目標總場數」反推（解一次線性方程式），所以 Σ F(hr)＝target（HR1→HR_MAX，預設 300）
     升級所需     hrNeed(hr) ＝ round5( F(hr) · e(ℓ(hr)) )
     魔物討伐經驗 mon(lv) ＝ round( e(lv) · hpMul^γ · 難度倍率 )   （γ 預設 0＝跟現行一樣不看魔物血量）
     任務經驗     quest   ＝ round5( k[種類] · e(ℓ_ref) )          （ℓ_ref＝任務預期被完成時的最前線等級）
   用法：
     node tools/nw-sim/hr-model.mjs                      全部章節（par hr region mon quest fights compat）
     node tools/nw-sim/hr-model.mjs hr region            只印某幾節
     node tools/nw-sim/hr-model.mjs --full               HR 表印每一級（實作時當查表）
     node tools/nw-sim/hr-model.mjs --target 500 --keep 12 --pow 1.5 --delta 2 --hrmax 50 --fps 2.9 --cap-lv 56
   --target＝目標總場數（預設 300）；--keep＝HR 幾級以內照現行（預設 12，星圖台 Lv12 以前的解鎖路線不動）；--pow＝後段變貴的彎度（1＝線性、越大越晚才變貴）；
   --fps＝一般玩家（P50）每 15 分鐘一節打幾場（coast-curves.mjs：P50 每場約 220–280 秒＋外加 60 秒 → 約 2.9 場）；
   --cap-lv＝目前開放的區域最高魔物等級（56＝全部區域開放；只開到海岸＝32），用來算「卡在最高等級」時的場數。 */
import { pathToFileURL } from 'node:url';
import { hrNeed as hrNeedOld, huntExp as huntExpOld } from '../../nw-data.js';
import { REGIONS } from '../../data/regions.js';
import { MONSTERS } from '../../data/monsters.js';
import { DIFFICULTIES } from '../../data/difficulty.js';

const args = process.argv.slice(2), opt = (k, d) => { const i = args.indexOf(k); return i < 0 ? d : args[i + 1]; };
const pos = args.filter((a, i) => !a.startsWith('--') && !(i > 0 && args[i - 1].startsWith('--')));
const want = pos.length ? new Set(pos) : null, show = k => !want || want.has(k);
export const PAR = {
  delta: +opt('--delta', 2), a: +opt('--a', 20), b: +opt('--b', 3), hrMax: +opt('--hrmax', 50), gamma: +opt('--gamma', 0),
  fps: +opt('--fps', 2.9), capLv: +opt('--cap-lv', 56), round: +opt('--round', 5),
  target: +opt("--target", 300), keep: +opt('--keep', 12), pow: +opt('--pow', 1.5)
};
/* 任務種類係數：任務經驗 ＝ k × 「完成時最前線一場的經驗」。由現行資料反推：主線 0.7～0.8（2-1 40÷50、2-8 60÷86）、教學 1.3（1-1 30÷23）、支線 0.4～1.0 */
export const K_KIND = { tutorial: 1.3, main: 0.8, milestone: 1.0, sideEasy: 0.4, sideHard: 0.8, weekly: 0.4, eliteKill: 0.5 };
/* 區域等級：草原、森林用 data/regions.js；海岸／火山是規格提案（遊戲內還沒填）；後三區照 HR 對齊的建議（參考，之後再定） */
export const REGION_LV = { grass: REGIONS.grass.lv, forest: REGIONS.forest.lv, coast: [20, 32], volcano: [30, 42], snow: [40, 48], sky: [46, 52], abyss: [50, 56] };
const REGION_ORDER = ['grass', 'forest', 'coast', 'volcano', 'snow', 'sky', 'abyss'];

const rnd = (x, m = 1) => Math.round(x / m) * m;
export const front = hr => hr + PAR.delta;
export const e = lv => PAR.a + PAR.b * lv;
const Fold = hr => hrNeedOld(hr) / e(front(hr));
const tOf = hr => hr <= PAR.keep ? 0 : (hr - PAR.keep) / (PAR.hrMax - 1 - PAR.keep);
const base = (() => { let s0 = 0, s1 = 0; for (let h = 1; h < PAR.hrMax; h++) { s0 += Fold(h); s1 += h > PAR.keep ? Fold(h) * Math.pow(tOf(h), PAR.pow) : 0; } return { s0, s1 }; })();
/** 給定目標總場數，回傳 { M, F, need }：M＝後段倍率（目標總場數反推，線性方程式一次解出）、F(hr)＝每級幾場、need(hr)＝升級所需經驗 */
export const build = target => {
  const M = 1 + (target - base.s0) / base.s1;
  const F = hr => Fold(hr) * (hr <= PAR.keep ? 1 : 1 + (M - 1) * Math.pow(tOf(hr), PAR.pow));
  return { M, F, need: hr => hr <= PAR.keep ? hrNeedOld(hr) : Math.max(5, rnd(F(hr) * e(front(hr)), PAR.round)) };
};
const CUR = build(PAR.target);
export const M = CUR.M, Fof = CUR.F, hrNeed = CUR.need;
export const monExp = (lv, hpMul = 1, mul = 1) => Math.round(e(lv) * Math.pow(hpMul, PAR.gamma) * mul);
export const questExp = (kind, lvRef, mul = 1) => rnd(K_KIND[kind] * e(lvRef) * mul, 5);
const cum = (need, L) => { let s = 0; for (let l = 1; l < L; l++) s += need(l); return s; };
const lvOf = (rk, star) => Math.round(REGION_LV[rk][0] + (REGION_LV[rk][1] - REGION_LV[rk][0]) * (star - 1) / 4);
const regionOfLv = l => { let r = 'grass'; for (const k of REGION_ORDER) if (REGION_LV[k][0] <= l) r = k; return r; };
const fightsOf = (h, mul = 1, cap = PAR.capLv) => hrNeed(h) / (e(Math.min(front(h), cap)) * mul);
const totalFights = (L, mul = 1, cap = PAR.capLv) => { let f = 0; for (let h = 1; h < L; h++) f += fightsOf(h, mul, cap); return f; };
const out = [], say = s => out.push(s);

if (show('par')) say(`## 參數\n目標總場數 ${PAR.target}（HR1→HR${PAR.hrMax}，跟著最前線打、全勝）、δ=${PAR.delta}、e(lv)=${PAR.a}+${PAR.b}·lv、γ=${PAR.gamma}、HR≤${PAR.keep} 照現行、後段彎度 pow=${PAR.pow}、後段倍率 M=${M.toFixed(3)}（HR${PAR.hrMax - 1} 時「每級幾場」是現行的 ${M.toFixed(2)} 倍）、取整 ${PAR.round}、每節 ${PAR.fps} 場（P50）、目前最高魔物等級 ${PAR.capLv}\n任務係數 k：${Object.entries(K_KIND).map(([k, v]) => `${k}=${v}`).join('、')}\n`);

if (show('hr')) {
  say('## A. HR 表：每級所需經驗與場數（新 vs 現行）');
  say('| HR | 最前線等級 | e（最前線一場） | 新 F（每級幾場） | 新 hrNeed | 現行 | 新累計經驗 | 現行累計 | 新累計場數 |\n|---|---|---|---|---|---|---|---|---|');
  const rows = [], pick = args.includes('--full') ? null : new Set([1, 2, 3, 5, 8, 10, 12, 15, 20, 25, 30, 35, 40, 45, 49]);
  for (let h = 1; h < PAR.hrMax; h++) if (!pick || pick.has(h)) rows.push(`| ${h}→${h + 1} | ${front(h)} | ${e(front(h))} | ${(hrNeed(h) / e(front(h))).toFixed(2)} | ${hrNeed(h)} | ${hrNeedOld(h)} | ${cum(hrNeed, h + 1)} | ${cum(hrNeedOld, h + 1)} | ${Math.round(totalFights(h + 1))} |`);
  say(rows.join('\n'));
  say(`\n累計到 HR30：新 ${cum(hrNeed, 30)}（${Math.round(totalFights(30))} 場）／現行 ${cum(hrNeedOld, 30)}；到 HR40：新 ${cum(hrNeed, 40)}（${Math.round(totalFights(40))} 場）／現行 ${cum(hrNeedOld, 40)}；到 HR${PAR.hrMax}：新 ${cum(hrNeed, PAR.hrMax)}（${Math.round(totalFights(PAR.hrMax))} 場）／現行 ${cum(hrNeedOld, PAR.hrMax)}\n`);
}

if (show('region')) {
  say('## B. 場數怎麼分配到各區域（每一級 HR 依它的最前線等級歸屬區域；全勝、一般難度）');
  say('| 區域 | 等級範圍 | 歸屬的 HR | 場數 | 佔總場數 | 一場經驗（★1→★5） | 區域總經驗 |\n|---|---|---|---|---|---|---|');
  const acc = {}; for (let h = 1; h < PAR.hrMax; h++) { const r = regionOfLv(front(h)); (acc[r] ||= { f: 0, x: 0, h0: h, h1: h }); acc[r].f += hrNeed(h) / e(front(h)); acc[r].x += hrNeed(h); acc[r].h1 = h + 1; }
  const tot = totalFights(PAR.hrMax);
  for (const r of REGION_ORDER) if (acc[r]) say(`| ${r} | ${REGION_LV[r][0]}–${REGION_LV[r][1]} | HR${acc[r].h0}→${acc[r].h1} | ${Math.round(acc[r].f)} | ${(100 * acc[r].f / tot).toFixed(0)}% | ${e(lvOf(r, 1))}→${e(lvOf(r, 5))} | ${acc[r].x} |`);
  say(`\n合計 ${Math.round(tot)} 場。（歸屬以「最前線等級≥該區起點」判斷：一個人在區域邊界附近兩區交替打，所以邊界兩側的場數可以互相流動。）\n`);
}

if (show('mon')) {
  say('## C. 魔物討伐經驗（一般難度；γ=0 時與魔物血量無關）');
  say('| 區域 | 魔物 | ★1 | ★2 | ★3 | ★4 | ★5 | 等級（★1→★5） | 現行 huntExp（僅草原／森林） |\n|---|---|---|---|---|---|---|---|---|');
  const MK = { grass: ['coo', 'frog', 'shroom'], forest: ['shroom', 'coo', 'wolf'], coast: ['crab', 'octo'], volcano: ['lava'], snow: ['crane'], sky: ['dragon'], abyss: ['ink'] };
  for (const rk of REGION_ORDER) for (const mk of MK[rk]) {
    const m = MONSTERS[mk] || {}, lvs = [1, 2, 3, 4, 5].map(s => lvOf(rk, s));
    say(`| ${rk} | ${mk}（hp×${m.hpMul ?? '?'}） | ${lvs.map(l => monExp(l, m.hpMul || 1)).join(' | ')} | ${lvs.join('／')} | ${rk === 'grass' || rk === 'forest' ? lvs.map(l => huntExpOld(l, true)).join('／') : '—'} |`);
  }
  say(`\n難度倍率接口：最終經驗 ＝ round(基準 × DIFFICULTIES[mode].rewardMul)；目前 normal=${DIFFICULTIES.normal.rewardMul}、hard=${DIFFICULTIES.hard.rewardMul}（data/difficulty.js）。輸了依 rewardRatio 打折（不在這支腳本）。\n`);
}

if (show('quest')) {
  say('## D. 任務經驗（種類係數 × 最前線一場經驗；一般難度）');
  const Q = [
    ['1-1 討伐泡泡蛙 ★1', 'tutorial', lvOf('grass', 1), 30], ['1-2 討伐咕咕鳥 ★1', 'tutorial', lvOf('grass', 1), 30],
    ['2-1 走進迷霧森林', 'main', lvOf('forest', 1), 40], ['2-5 到商店買材料', 'sideEasy', lvOf('forest', 2), 20], ['2-8 森林 ★5（開放海岸）', 'milestone', lvOf('forest', 5), 60],
    ['3-3 三格綠色裝備', 'main', 24, 60], ['3-5 四種初心武器', 'sideEasy', 22, 40],
    ['側 sc2 湊 4 個炎牙', 'sideHard', lvOf('forest', 3), 50], ['側 sh3 森林 3 種魔物', 'sideHard', lvOf('forest', 3), 40], ['側 sx2 比最快紀錄還快', 'sideHard', lvOf('forest', 3), 40],
    ['側 se1 商店買灰材料', 'sideEasy', lvOf('forest', 2), 30], ['側 sv2/sv3 小地圖／圖鑑', 'sideEasy', lvOf('grass', 3), 20], ['每週委託（森林期）', 'weekly', lvOf('forest', 3), 20],
    ['【海岸】4-1 走進珊瑚海岸', 'main', lvOf('coast', 1)], ['【海岸】4-2 打倒機械蟹', 'main', lvOf('coast', 1)], ['【海岸】4-3 打破護盾 3 次', 'sideHard', lvOf('coast', 2)],
    ['【海岸】4-4 水屬性打倒機械蟹', 'main', lvOf('coast', 3)], ['【海岸】4-5 打倒海盜章魚 ★3', 'main', lvOf('coast', 3)], ['【海岸】4-6 穿 3 件海岸裝備', 'sideHard', lvOf('coast', 4)], ['【海岸】4-7 海岸 ★5（開放下一區）', 'milestone', lvOf('coast', 5)],
    ['每週委託（海岸期）', 'weekly', lvOf('coast', 3)]
  ];
  say('| 任務 | 種類 | 參考等級 | 公式經驗 | 現行 | 佔該 HR 升級（新／舊曲線） |\n|---|---|---|---|---|---|');
  let coastSum = 0;
  for (const [nm, k, lv, old] of Q) { const x = questExp(k, lv), hr = Math.max(1, lv - PAR.delta); if (nm.startsWith('【海岸】')) coastSum += x; say(`| ${nm} | ${k} | ${lv} | **${x}** | ${old ?? '—'} | ${(100 * x / hrNeed(hr)).toFixed(0)}%／${(100 * x / hrNeedOld(hr)).toFixed(0)}%（HR${hr} 新要 ${hrNeed(hr)}） |`); }
  const span = cum(hrNeed, 33) - cum(hrNeed, 22);
  say(`\n護欄：一章任務經驗合計 ≤ 該章 HR 區間累計經驗的 15%。海岸章 7 題合計 ${coastSum}，海岸區間（HR22→32）新累計 ${span}，佔 ${(100 * coastSum / span).toFixed(1)}%。\n`);
}

if (show('fights')) {
  say(`## E. 一般玩家（P50）到各 HR 的場數（跟著最前線打；最高等級 ≤ capLv＝${PAR.capLv}；全勝）`);
  say(`| 難度經驗倍率 | HR20 | HR30 | HR40 | HR${PAR.hrMax} | 到 HR${PAR.hrMax} 約幾節（每節 ${PAR.fps} 場） |\n|---|---|---|---|---|---|`);
  for (const [nm, mul] of [['一般 ×1', 1], ['×1.5', 1.5], ['困難 ×2', 2]]) say(`| ${nm} | ${Math.round(totalFights(20, mul))} 場 | ${Math.round(totalFights(30, mul))} 場 | ${Math.round(totalFights(40, mul))} 場 | ${Math.round(totalFights(PAR.hrMax, mul))} 場 | ${(totalFights(PAR.hrMax, mul) / PAR.fps).toFixed(0)} 節 |`);
  say(`\n只開到海岸（capLv 32，HR30 之後最前線沒有更高的魔物）：一般 ×1 到 HR30 ${Math.round(totalFights(30, 1, 32))} 場、HR40 ${Math.round(totalFights(40, 1, 32))} 場、HR50 ${Math.round(totalFights(PAR.hrMax, 1, 32))} 場；困難 ×2 到 HR50 ${Math.round(totalFights(PAR.hrMax, 2, 32))} 場。`);
  let f0 = 0; for (let h = 1; h < 50; h++) f0 += hrNeedOld(h) / e(Math.min(front(h), PAR.capLv));
  say(`（對照：現行 hrNeed、同樣 capLv＝${PAR.capLv}，一般難度到 HR50 ＝ ${Math.round(f0)} 場；到 HR30 ＝ ${Math.round((() => { let f = 0; for (let h = 1; h < 30; h++) f += hrNeedOld(h) / e(Math.min(front(h), PAR.capLv)); return f; })())} 場。）\n`);
}

if (show('compat')) {
  say('## F. 遷移：已存檔學生怎麼辦（只往上或不變、不降級）');
  let lo = 0, hi = 0, same = 0, maxR = 0; for (let h = 1; h < 50; h++) { const d = hrNeed(h) - hrNeedOld(h); if (d < 0) lo++; else if (d > 0) hi++; else same++; maxR = Math.max(maxR, hrNeed(h) / hrNeedOld(h)); }
  say(`HR 1–49 共 49 級：新需求較少 ${lo} 級、較多 ${hi} 級、相同 ${same} 級；最貴那一級是現行的 ${maxR.toFixed(2)} 倍。`);
  say('\n| 學生 | 選項 A：不動（hr、hrExp 照舊） | 選項 B：hr 不動、hrExp 依進度比例換算（建議） | 選項 C：依累計經驗重算 hr |\n|---|---|---|---|');
  for (const [nm, hr, hx] of [['HR12，進度 150', 12, 150], ['HR20，進度 150', 20, 150], ['HR30，進度 0', 30, 0], ['HR30，進度 228（約過半）', 30, 228], ['HR30，進度 440（快升級）', 30, 440], ['HR40，進度 300', 40, 300]]) {
    const A = `${hx}／${hrNeed(hr)}＝${(100 * hx / hrNeed(hr)).toFixed(0)}%（舊 ${(100 * hx / hrNeedOld(hr)).toFixed(0)}%）`, Bn = Math.round(hx * hrNeed(hr) / hrNeedOld(hr));
    const cumOld = cum(hrNeedOld, hr) + hx; let h2 = 1; while (h2 < PAR.hrMax && cum(hrNeed, h2 + 1) <= cumOld) h2++;
    say(`| ${nm} | ${A} | hrExp→${Bn}／${hrNeed(hr)}（進度 ${(100 * hx / hrNeedOld(hr)).toFixed(0)}% 不變） | HR${h2}${h2 < hr ? '（**降級，禁止**）' : ''} |`);
  }
  say('\n結論：`addHrExp` 的迴圈只會 hr++、不會 hr--。選項 C 會讓累計經驗相同的人掉級（HR30 學生 6670 經驗在新曲線只到 HR' + (() => { const c = cum(hrNeedOld, 30); let h = 1; while (cum(hrNeed, h + 1) <= c) h++; return h; })() + '），**不能用**。選項 A 最簡單但學生的進度條會突然縮短（HR30 約過半 → 少 25%）；選項 B 保持 hr、進度百分比不變、hrExp 只會變大或不變（因為新 hrNeed ≥ 舊），推薦。HR≤' + PAR.keep + ' 的 hrNeed 完全沒變，所以建築解鎖時程（Lv2–12）完全不變。');
}
if (show('compare')) {
  say('## G. 300／400／500 三個版本對照（全勝、一般難度、跟著最前線打；cap＝全部區域開放）');
  const T = [300, 400, 500].map(t => ({ t, ...build(t) }));
  const fa = (v, h0, h1) => { let f = 0; for (let h = h0; h < h1; h++) f += v.need(h) / e(front(h)); return f; };
  say('| 項目 | 現行曲線 | 300 | 400 | 500 | 全校現況（正式站，92 人玩過新世界） |\n|---|---|---|---|---|---|');
  const curF = (h0, h1) => { let f = 0; for (let h = h0; h < h1; h++) f += hrNeedOld(h) / e(front(h)); return Math.round(f); };
  say(`| 後段倍率 M（HR49 每級場數是現行幾倍） | 1 | ${T.map(v => v.M.toFixed(2)).join(' | ')} | — |`);
  for (const [h0, h1, note] of [[1, 10, '中位 HR4、p75 HR7、p90 HR10；63 人 HR1–5'], [10, 20, '6–10 級 21 人、11–15 級 5 人、16–20 級 1 人'], [20, 30, '≥21 級 2 人（最高 HR30＝101 場）'], [30, 40, '無'], [40, 50, '無']]) say(`| HR${h0}→${h1} 場數 | ${curF(h0, h1)} | ${T.map(v => Math.round(fa(v, h0, h1))).join(' | ')} | ${note} |`);
  say(`| HR1→50 累計場數 | ${curF(1, 50)} | ${T.map(v => Math.round(fa(v, 1, 50))).join(' | ')} | 場數中位 3、p75 7、p90 16；≥50 場 2 人、≥100 場 1 人 |`);
  say(`| HR50 累計經驗 | ${cum(hrNeedOld, 50)} | ${T.map(v => { let s = 0; for (let h = 1; h < 50; h++) s += v.need(h); return s; }).join(' | ')} | — |`);
  say(`| HR30 累計經驗／場數 | 6670／${curF(1, 30)} | ${T.map(v => { let s = 0; for (let h = 1; h < 30; h++) s += v.need(h); return `${s}／${Math.round(fa(v, 1, 30))}`; }).join(' | ')} | 最高 HR30、約 101 場 |`);
  say(`| HR50 困難 ×2 | ${Math.round(curF(1, 50) / 2)} | ${T.map(v => Math.round(fa(v, 1, 50) / 2)).join(' | ')} | — |`);
  say('\n各版各區域的場數分配（區域歸屬同 §B）：\n\n| 區域 | 現行 | 300 | 400 | 500 |\n|---|---|---|---|---|');
  for (const r of REGION_ORDER) { const cell = need => { let f = 0; for (let h = 1; h < PAR.hrMax; h++) if (regionOfLv(front(h)) === r) f += need(h) / e(front(h)); return Math.round(f); }; say(`| ${r}（Lv${REGION_LV[r].join('–')}） | ${cell(hrNeedOld)} | ${T.map(v => cell(v.need)).join(' | ')} |`); }
  say('\n現行曲線的區域場數是「如果以後開了這些區域、玩家一路跟著最前線打」的假設值；實際上現行最高只開到森林。\n');
}
if (import.meta.url ===pathToFileURL(process.argv[1]).href) console.log(out.join('\n'));
