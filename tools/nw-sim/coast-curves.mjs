/* 第 3b 段珊瑚海岸：經驗／HR 曲線（docs/SPEC-COAST.md §2 的計算來源）。只讀遊戲資料、不改任何程式。
   --need model --target 300  用 hr-model.mjs 的新 hrNeed 曲線（300／400／500）算學期 HR（variants 節只在現行曲線下印）
   用法：
     node tools/nw-sim/coast-curves.mjs                          全部章節（預設：海岸 Lv20–32、每節 15 分、一學期 14 節）
     node tools/nw-sim/coast-curves.mjs exp                      只印某節：exp（經驗表）、fight（每場秒數與勝率）、route（HR 路線）、variants（調整方案）
     node tools/nw-sim/coast-curves.mjs --coast-lv 20-34         換海岸等級範圍
     node tools/nw-sim/coast-curves.mjs --n 30 --extra 60 --coast-atk 190
   模型（照 unlock-route.mjs 的做法，擴成 草原→森林→海岸 共 15 個星級階梯）：
   - 學生＝realPersonas()（真實匯出的 P25／P50／P90＋極慢 4）；沒有 data-private/profiles.json 就退回 data-public 的匿名匯出檔。
   - 每節 15 分鐘（900 秒）；每場外加 --extra 秒（委託板、結算、走路）；一天（＝一節）最多開 NW_V2.starsPerDay 個新星級。
   - 一場經驗 ＝ 現行 huntExp(該區等級) × 贏的期望（贏 1、輸 rewardRatio 保守近似）；任務的 hrExp 獎勵不算（保守）。
   - 草原／森林武器攻擊力 100（NOGEAR）／--forest-atk；海岸用 --coast-atk（預設 190；海岸裝備等級 11–15）。
     勝率是「期望」不是保證，真正的平衡要到逐場模擬（bal2b-term.mjs）與老師試玩確認。 */
import { regionLv, huntExp, hrNeed, NW_V2, rewardRatio, HR_MAX } from '../../nw-data.js';
import { REGIONS } from '../../data/regions.js';
import { simulate, DEFAULT_ASSUME } from './sim.mjs';
import { v2Rules } from './rules-v2.mjs';
import { realPersonas } from './personas.mjs';
import { build } from './hr-model.mjs';

const args = process.argv.slice(2), opt = (k, d) => { const i = args.indexOf(k); return i < 0 ? d : args[i + 1]; };
const pos = args.filter((a, i) => !a.startsWith('--') && !(i > 0 && args[i - 1].startsWith('--')));
const N = +opt('--n', 24), EXTRA = +opt('--extra', 60), COAST_ATK = +opt('--coast-atk', 190), SESSION = 900;
const CLV = String(opt('--coast-lv', '20-32')).split('-').map(Number);
const FOREST_ATK = +opt('--forest-atk', 100);
const NEED = opt('--need', 'old') === 'model' ? build(+opt('--target', 300)).need : hrNeed;   // --need model --target 300：用 hr-model.mjs 的新曲線（見 SPEC-COAST §0）
REGIONS.coast.lv = CLV;   // 假設海岸等級範圍；遊戲本身（data/regions.js）還沒填
const MONS = { grass: ['coo', 'frog', 'shroom'], forest: ['shroom', 'coo', 'wolf'], coast: ['crab', 'octo', 'frog'] };   // 海岸第 3 隻暫以泡泡蛙算血量（hpMul 1）
const A = { ...DEFAULT_ASSUME, attendDodge: 0.11, attendDef: 0.73 };
const out = [], say = s => out.push(s);
const want = pos.length ? new Set(pos) : null, show = k => !want || want.has(k);
const cum = L => { let s = 0; for (let l = 1; l < L; l++) s += hrNeed(l); return s; };   // 到 HR L 的累計經驗
const LADDER = []; for (const rk of ['grass', 'forest', 'coast']) for (let s = 1; s <= 5; s++) LADDER.push({ rk, star: s });

if (show('exp')) {
  say(`## 1. 每場經驗（現行 huntExp＝20＋3×等級；海岸等級 ${CLV[0]}–${CLV[1]}）`);
  say('| 區域 | ★1 | ★2 | ★3 | ★4 | ★5 | 等級（★1→★5） |\n|---|---|---|---|---|---|---|');
  for (const rk of ['grass', 'forest', 'coast']) say(`| ${rk} | ${[1, 2, 3, 4, 5].map(s => huntExp(regionLv(rk, s), true)).join(' | ')} | ${[1, 2, 3, 4, 5].map(s => regionLv(rk, s)).join('／')} |`);
  say(`\n獵人等級累計經驗（hrNeed＝20＋15×(HR−1)，HR_MAX＝${HR_MAX}）：${[10, 20, 30, 40, 50, 60].map(h => `HR${h}＝${cum(h)}`).join('、')}`);
  say(`純靠森林 ★5（${huntExp(regionLv('forest', 5), true)}／場）打滿 HR50 需 ${Math.ceil(cum(50) / huntExp(regionLv('forest', 5), true))} 場；純靠海岸 ★5（${huntExp(regionLv('coast', 5), true)}／場）需 ${Math.ceil(cum(50) / huntExp(regionLv('coast', 5), true))} 場。\n`);
}

const personas = realPersonas().list.slice(0, 3); personas.push(['極慢（4）', { ...personas[0][1], wpm: 4 }]);
function stats(p, seed0) {
  return LADDER.map(({ rk, star }, li) => {
    let secs = 0, wins = 0, n = 0;
    const gear = rk === 'coast' ? { atk: COAST_ATK } : rk === 'forest' ? { atk: FOREST_ATK } : {};
    for (const mk of MONS[rk]) for (let i = 0; i < N; i++) {
      const r = simulate({ ...p, weapon: ['staff', 'bow', 'dagger', 'crossbow'][i % 4] }, mk, rk, star, 0.5, seed0 * 100003 + li * 9973 + i * 7 + MONS[rk].indexOf(mk) * 131, { ...A, rules: v2Rules({ flow: 'none' }) }, { gear });
      secs += r.secs; n++; if (r.result === 'win') wins++;
    }
    return { rk, star, secs: secs / n, win: wins / n };
  });
}
const rows = personas.map(([name, p], i) => ({ name, wpm: p.wpm, st: stats(p, i + 1) }));
if (show('fight')) {
  say(`## 2. 每場平均秒數與勝率（海岸武器攻擊力 ${COAST_ATK}、森林 ${FOREST_ATK}、草原沒有裝備；各 ${N}×3 場）`);
  say('| 玩家型 | 字/分 | ' + ['草原', '森林', '海岸'].map(r => [1, 2, 3, 4, 5].map(s => r + '★' + s).join(' | ')).join(' | ') + ' |');
  say('|---|---|' + '---|'.repeat(15));
  rows.forEach(r => say(`| ${r.name} | ${r.wpm} | ` + r.st.map(x => `${Math.round(x.secs)}s ${Math.round(x.win * 100)}%`).join(' | ') + ' |'));
  say('');
}

const LOSS = rewardRatio(false, 0, 0, 0.7);   // 輸的保守期望（打掉 7 成血、有在打字）
export function route(st, { coastMul = 1, hrMax = HR_MAX, maxSess = 2000 } = {}) {
  const reached = {}, tab = [];
  let exp = 0, hr = 1, top = 0, fights = 0, session = 1, t = 300, newToday = 0;
  const expOf = (i, win) => huntExp(regionLv(LADDER[i].rk, LADDER[i].star), true) * (LADDER[i].rk === 'coast' ? coastMul : 1) * (win + (1 - win) * LOSS);
  while (session <= maxSess && hr < hrMax) {
    const cap = newToday >= NW_V2.starsPerDay ? Math.max(0, top - 1) : top, i = fights < 2 ? 0 : Math.min(LADDER.length - 1, cap);
    const dur = st[i].secs + EXTRA;
    if (t + dur > session * SESSION) { session++; t = (session - 1) * SESSION; newToday = 0; continue; }
    t += dur; fights++; exp += expOf(i, st[i].win);
    if (i === top && top < LADDER.length - 1 && st[i].win > 0.5) { top++; newToday++; }
    while (hr < hrMax && exp >= NEED(hr)) { exp -= NEED(hr); hr++; if (hr % 10 === 0 || hr === 12) reached['HR' + hr] = { session, fights }; }
    tab.push([session, hr]);
  }
  const atSess = n => { let h = 1; for (const [s, hh] of tab) if (s <= n) h = hh; return h; };
  return { reached, atSess, fights, top };
}
const cell = x => x ? `${x.fights} 場／第 ${x.session} 節` : '—';
if (show('route')) {
  say('## 3. 到 HR 30／40／50 要幾場、第幾節（現行經驗、HR_MAX＝50）');
  say('| 玩家型 | HR12 | HR20 | HR30 | HR40 | HR50 | 14 節後 HR | 28 節後 HR | 56 節後 HR |\n|---|---|---|---|---|---|---|---|---|');
  rows.forEach(r => { const o = route(r.st); say(`| ${r.name}（${r.wpm}） | ${['HR12', 'HR20', 'HR30', 'HR40', 'HR50'].map(k => cell(o.reached[k])).join(' | ')} | ${o.atSess(14)} | ${o.atSess(28)} | ${o.atSess(56)} |`); });
  say('\n（一學期≈14 節；28＝加上在家玩一倍；56＝一整年。「—」＝在 2000 節內沒到。）\n');
}

if (show('variants') && opt('--need', 'old') !== 'model') {
  say('## 4. 調整方案比較（到上限的場數／節；沒到的列 14 節與 56 節後的 HR）');
  const variants = [['A 現行（係數 1.0，HR_MAX 50）', { coastMul: 1 }], ['B 海岸經驗 ×0.7', { coastMul: 0.7 }], ['C 海岸經驗 ×0.5', { coastMul: 0.5 }], ['D HR_MAX 60（經驗不變）', { hrMax: 60 }], ['E HR_MAX 60＋海岸 ×0.7', { hrMax: 60, coastMul: 0.7 }]];
  say('| 方案 | ' + rows.map(r => r.name).join(' | ') + ' |\n|---|' + rows.map(() => '---|').join(''));
  for (const [nm, o] of variants) {
    const mx = o.hrMax || HR_MAX;
    say(`| ${nm} | ` + rows.map(r => { const x = route(r.st, o), y = x.reached['HR' + mx]; return y ? `HR${mx}：${y.fights} 場／${y.session} 節` : `14 節 HR${x.atSess(14)}、56 節 HR${x.atSess(56)}`; }).join(' | ') + ' |');
  }
  say(`\n累計經驗：HR50＝${cum(50)}、HR60＝${cum(60)}、HR70＝${cum(70)}。海岸 ★5（Lv${regionLv('coast', 5)}）一場 ${huntExp(regionLv('coast', 5), true)}，是森林 ★5 的 ${(huntExp(regionLv('coast', 5), true) / huntExp(regionLv('forest', 5), true)).toFixed(2)} 倍。\n`);
}
console.log(out.join('\n'));
