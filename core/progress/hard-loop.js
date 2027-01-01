/* 為什麼有這個檔：主線第 4 章「困難的挑戰」與循環任務的純函式（docs/SPEC-MAIN-HARD-LOOP.md）：存檔整理、舊存檔初始化、計數、抽題、判定。
   開放段 '3q' 沒開時全部什麼都不做、不新增任何存檔鍵。
   不 import progress/quests.js、board/rot*.js、save/normalize.js：它們都要用這個檔（會循環引用），需要主線清單的函式用參數傳進來。 */
import { HARD_ROWS, HARD_MONS, HARD_LOOP_STAGE, LOOP } from '../../data/loop.js';
import { MONSTERS } from '../../data/monsters.js';
import { REGIONS } from '../../data/regions.js';
import { HARD_UNLOCK_QUEST } from '../../data/difficulty.js';
import { stageOpen, difficultyOn } from '../util/flags.js';
import { hash32 } from '../util/hash.js';
import { twWeek } from '../util/time.js';
import { attacksOn } from '../combat/monsters.js';
import { zoneOpen } from './zones.js'; import { reachable } from './reach.js';

export const hardLoopOn = () => stageOpen(HARD_LOOP_STAGE);
const nn = x => { const v = Math.floor(+x); return Number.isFinite(v) && v >= 0 ? v : 0; };
const obj = x => !!x && typeof x === 'object' && !Array.isArray(x);
const str = x => (typeof x === 'string' ? x.slice(0, 40) : '');
const popc = n => { let c = 0; for (n = n | 0; n; n &= n - 1) c++; return c; };
const short = mk => MONSTERS[mk].name.replace(/（.*?）/g, '');
/* 困難紀錄按區域記最高星：目前只有草原與森林有欄位 */
const STAR_KEY = { grass: 'sg', forest: 'sf' };

const cleanHard = h => ({ d: Math.min(999, nn(h.d)), k: nn(h.k) & 15, sg: Math.min(5, nn(h.sg)), sf: Math.min(5, nn(h.sf)), seen: h.seen ? 1 : 0 });
const cleanLoop = l => (obj(l) ? { on: l.on ? 1 : 0, n: nn(l.n), sk: nn(l.sk), cur: str(l.cur), last: str(l.last), wk: nn(l.wk), wn: nn(l.wn) } : { on: 0, n: 0, sk: 0, cur: '', last: '', wk: 0, wn: 0 });

/* 舊存檔只記「困難勝場總數」，不記打哪隻、幾星。老師決定寧可多給：打贏過困難的人，用改版當下已打贏的星級認定。
   只在存檔裡還沒有 hard 時做一次，之後的一般勝場不會混進來 */
function initHard(nw) {
  const w = nn(nw.stat && nw.stat.hardWins), h = cleanHard({});
  if (!w) return h;
  h.d = 20; h.sg = Math.min(5, nn((nw.zone || {}).grass)); h.sf = Math.min(5, nn((nw.zone || {}).forest));
  HARD_MONS.map((mk, i) => ({ i, c: nn((nw.dex || {})[mk]) })).filter(x => x.c > 0).sort((a, b) => b.c - a.c || a.i - b.i).slice(0, Math.min(w, 4)).forEach(x => { h.k |= 1 << x.i; });
  return h;
}
/**
 * normalizeNw 的最後一步。段沒開時原樣保留（不新增、不清掉），開放後才用當時的 hardWins 初始化。
 * @param {any} o 整理中的存檔
 * @param {any} d 原始存檔
 * @returns {any}
 */
export function normalizeHardLoop(o, d) {
  if (!hardLoopOn()) return o;
  o.hard = obj(d.hard) ? cleanHard(d.hard) : initHard(o);
  o.loop = cleanLoop(d.loop);
  return o;
}

/* ── 第 4 章 ── */
const hardOf = nw => nw.hard || cleanHard({});
const doneOf = nw => (nw.quest && nw.quest.done) || [];
const unlocked = nw => doneOf(nw).includes(HARD_UNLOCK_QUEST);
/** @param {any} nw */
export const hardHold = nw => !(hardLoopOn() && difficultyOn() && unlocked(nw));
/* 主線 h 列的判斷（core/progress/quests.js 的 MAIN_FN 併進去） */
const TEST = {
  'h-1': nw => ((nw.stat && nw.stat.hardWins) || 0) >= 1,
  'h-2': nw => hardOf(nw).d >= 20,
  'h-3': nw => popc(hardOf(nw).k) >= 3,
  'h-4': nw => hardOf(nw).sg >= 3,
  'h-5': nw => hardOf(nw).sf >= 1,
  'h-6': nw => hardOf(nw).sf >= 3,
  'h-7': nw => hardOf(nw).sf >= 5
};
const PROG = { 'h-2': nw => `擋閃 ${Math.min(20, hardOf(nw).d)}／20`, 'h-3': nw => `${Math.min(3, popc(hardOf(nw).k))}／3 種` };
export const HARD_FN = Object.fromEntries(HARD_ROWS.map(r => [r.id, Object.assign({ hold: hardHold, test: TEST[r.id] }, PROG[r.id] ? { prog: PROG[r.id] } : {})]));
export const hardDone = nw => HARD_ROWS.filter(r => doneOf(nw).includes(r.id)).length;
export const hardLeft = nw => (hardHold(nw) ? [] : HARD_ROWS.filter(r => !doneOf(nw).includes(r.id)));
export const nextHard = nw => hardLeft(nw)[0] || null;

/* ── 循環任務：抽題 ──
   cur 的格式：樣板:區域:魔物:星級（例 L1:grass:coo:2），用不到的欄位留空 */
const hardRegions = nw => Object.keys(STAR_KEY).filter(rk => hardOf(nw)[STAR_KEY[rk]] >= 1 && zoneOpen(nw, rk));
const openRegions = nw => Object.keys(REGIONS).filter(rk => !REGIONS[rk].wip && zoneOpen(nw, rk) && ((nw.zone || {})[rk] || 0) >= 1);
const monsOf = rk => REGIONS[rk].mons.filter(mk => MONSTERS[mk] && !MONSTERS[mk].wip);
const starOf = (nw, rk) => Math.max(1, ((nw.zone || {})[rk] || 0) - 1);
/**
 * 解析 cur；格式壞掉、區域關了、困難開關關了都回 null（呼叫端重抽，不加 n）。
 * @param {any} nw
 * @param {string} cur
 * @returns {{ t: string, rk: string, mk: string, star: number, hard: boolean }|null}
 */
export function parseTask(nw, cur) {
  const [t, rk = '', mk = '', s = ''] = String(cur || '').split(':'), star = +s || 0, hard = t === 'H1' || t === 'H2';
  if (t === 'L3' || (t === 'L4' && attacksOn())) return { t, rk: '', mk: '', star: 0, hard };
  if (!(['L1', 'L2', 'H1', 'H2'].includes(t)) || !REGIONS[rk]) return null;
  if (hard ? !(difficultyOn() && unlocked(nw) && hardRegions(nw).includes(rk)) : !openRegions(nw).includes(rk)) return null;
  if ((t === 'L1' || t === 'H2') && !monsOf(rk).includes(mk)) return null;
  if (!hard && !(Number.isInteger(star) && star >= 1 && star <= 5)) return null;
  return { t, rk, mk: t === 'L1' || t === 'H2' ? mk : '', star: hard ? 0 : star, hard };
}
/* 用學生 id 與條數做雜湊、不用亂數：兩個分頁會抽到同一條。樣板與魔物避開上一條與剛換掉的那條（只剩一種可選時放寬） */
function draw(nw, seed, skip) {
  const L = nw.loop, h = hash32(`${seed}:loop:${L.n}:${L.sk}`), h2 = hash32(`${seed}:loop:${L.n}:${L.sk}:p`);
  const hr = hardRegions(nw), rs = openRegions(nw);
  /* 換過就不出困難題：打不過的人不會一直卡在同一條 */
  const hard = L.sk === 0 && L.n % LOOP.hardEvery === LOOP.hardEvery - 1 && ((nw.stat && nw.stat.hardWins) || 0) >= 1 && difficultyOn() && unlocked(nw) && hr.length > 0;
  const tpls = hard ? ['H1', 'H2'] : [...(rs.length ? ['L1', 'L2'] : []), 'L3', ...(attacksOn() ? ['L4'] : [])];
  const old = skip.map(c => String(c || '').split(':'));
  const free = tpls.filter(t => !old.some(o => o[0] === t)), pool = free.length ? free : tpls, t = pool[h % pool.length];
  if (t === 'L3' || t === 'L4') return `${t}:::`;
  const regions = hard ? hr : rs;
  if (t === 'L2' || t === 'H1') { const rk = regions[h2 % regions.length]; return `${t}:${rk}::${t === 'L2' ? starOf(nw, rk) : ''}`; }
  const all = regions.flatMap(rk => monsOf(rk).map(mk => ({ rk, mk }))), other = all.filter(x => !old.some(o => o[2] === x.mk)), list = other.length ? other : all, x = list[h2 % list.length];
  return `${t}:${x.rk}:${x.mk}:${t === 'L1' ? starOf(nw, x.rk) : ''}`;
}
/** 現在這一條（沒開、沒抽或解析不出來回 null） */
export const loopTask = nw => (hardLoopOn() && nw.loop && nw.loop.on ? parseTask(nw, nw.loop.cur) : null);
/**
 * 開啟循環（第 1～3 章必做的主線做完）與補抽。回有沒有改存檔。
 * @param {any} nw
 * @param {any[]} mains MAIN_QUESTS
 * @param {string} seed 學生 id
 * @returns {boolean}
 */
export function ensureLoop(nw, mains, seed) {
  if (!hardLoopOn()) return false;
  if (!nw.loop) nw.loop = cleanLoop(null);
  const L = nw.loop; let changed = false;
  if (!L.on) {
    if (!mains.every(q => q.ch > 3 || q.soft || (q.hold && q.hold(nw)) || doneOf(nw).includes(q.id))) return false;
    L.on = 1; changed = true;
  }
  if (!parseTask(nw, L.cur)) { L.cur = draw(nw, seed, [L.last]); changed = true; }
  return changed;
}
/** 換一條：免費、不限次；換過的這一條號不再出困難題 */
export function swapLoop(nw, seed) {
  if (!loopTask(nw)) return false;
  const L = nw.loop; L.sk++; L.cur = draw(nw, seed, [L.last, L.cur]); return true;
}
/** 主線那邊整理完之後：記下「第 4 章的補發看過了」並開循環。回有沒有改 */
export function settleHardLoop(nw, mains, seed, now) {
  if (!hardLoopOn()) return false;
  if (!nw.hard) nw.hard = cleanHard({});
  const first = !nw.hard.seen; nw.hard.seen = 1;
  /* 存的週在未來（用過快轉的時鐘）：改回這週並算領滿。now 只在對過伺服器時間時才傳：時鐘往回撥不能拿來改週 */
  const late = !!(now && nw.loop && nw.loop.wk > twWeek(now)); if (late) { nw.loop.wk = twWeek(now); nw.loop.wn = LOOP.perWeek; }
  return ensureLoop(nw, mains, seed) || first || late;
}

/* ── 打完一場 ── */
/* 老師 2026-12-31：有用閃避或防禦就算，不管有沒有成功。react＝每一招多久才按換線／舉盾，-1＝沒按 */
const usedBlocks = res => Math.max((+res.dodgeOk || 0) + (+res.defOk || 0), (Array.isArray(res.react) ? res.react : []).filter(x => x >= 0).length);
const matches = (task, res) => {
  if (task.t === 'L3') return (+res.accuracy || 0) >= LOOP.acc;
  if (task.t === 'L4') return usedBlocks(res) >= LOOP.blocks;
  if (res.rk !== task.rk || (task.mk && res.mk !== task.mk)) return false;
  return task.hard ? res.diff === 'hard' : res.star >= task.star;
};
const grayOf = mk => (((MONSTERS[mk] || {}).drops || []).find(x => x[2] === 'gray') || [])[0];
/* 台灣時間週一換週。只有新的週比存的大才歸 0：時鐘調回去不會重置 */
const weekUsed = (nw, now) => (twWeek(now) > nw.loop.wk ? 0 : nw.loop.wn);
/**
 * 打完一場：困難計數＋循環判定。要在 checkQuests 之前呼叫（用這場開打前就有的那一條），跟那一場同一次存檔。
 * @param {any} nw
 * @param {any} res 戰鬥結果
 * @param {boolean} win
 * @param {boolean} elite
 * @param {number} now 伺服器校正時間
 * @param {string} seed
 * @returns {{ n: number, paid: boolean, mat: string, coins: number }|null} 這場完成的循環任務
 */
export function afterHardLoop(nw, res, win, elite, now, seed) {
  /* 贏了就算，打多快都一樣；至少自己打對 1 個字，擋掉組隊裡整場掛機的人。輸的場次仍要有在打字才算擋閃次數 */
  if (!hardLoopOn() || !res.valid || elite) return null;
  if (win ? !(+res.cor >= 1) : (+res.live || 0) / Math.max(+res.secs || 0, 60) < LOOP.uMin) return null;
  if (res.diff === 'hard') {
    const h = nw.hard || (nw.hard = cleanHard({}));
    h.d = Math.min(999, h.d + (+res.dodgeOk || 0) + (+res.defOk || 0));
    if (win) {
      const i = HARD_MONS.indexOf(res.mk); if (i >= 0) h.k |= 1 << i;
      const key = STAR_KEY[res.rk]; if (key && reachable(nw, res.rk, res.star)) h[key] = Math.max(h[key], Math.min(5, nn(res.star)));
    }
  }
  const task = loopTask(nw);
  if (!win || !task || !matches(task, res)) return null;
  const L = nw.loop, wk = twWeek(now);
  if (wk > L.wk) { L.wk = wk; L.wn = 0; }
  const out = { n: ++L.n, paid: L.wn < LOOP.perWeek, mat: '', coins: 0 };
  if (out.paid) {
    L.wn++; out.mat = grayOf(res.mk) || grayOf('coo'); out.coins = LOOP.coins;
    nw.mats[out.mat] = (nw.mats[out.mat] || 0) + 1; nw.coins += out.coins;
  }
  L.last = L.cur; L.sk = 0; L.cur = ''; L.cur = draw(nw, seed, [L.last]);
  return out;
}

/* ── 給畫面的字 ── */
export function taskText(task) {
  if (!task) return '';
  const r = task.rk ? REGIONS[task.rk].name : '', m = task.mk ? short(task.mk) : '';
  return { L1: `打贏${m}（★${task.star} 以上）`, L2: `打贏${r} ★${task.star} 以上的魔物`, L3: '打贏 1 場，字打對 95% 以上', L4: '打贏 1 場，用閃避或防禦共 5 次（沒成功也算）', H1: `困難打贏${r}的魔物`, H2: `困難打贏${m}` }[task.t];
}
export const loopRewardText = (nw, now) => (weekUsed(nw, now) < LOOP.perWeek ? `灰色材料 ×1、字元 ×${LOOP.coins}` : '這週的獎勵拿滿了');

/* ── 委託板的目標 ── */
const hardGoal = nw => { const q = hardLeft(nw)[0]; return q && q.hardT ? { kind: 'hard', text: q.t, rk: q.hardT.rk, mk: '', star: q.hardT.star, hard: true } : null; };
const loopGoal = nw => {
  const k = loopTask(nw); if (!k) return null;
  return { kind: 'loop', text: taskText(k), rk: k.rk, mk: k.mk, star: k.hard ? Math.max(1, hardOf(nw)[STAR_KEY[k.rk]]) : k.star, hard: k.hard };
};
/** 主線做完之後的「現在的任務」：循環是主行（跟村莊任務條一樣）、第 4 章排第二（sub：委託板上方的小字） */
export function extraGoalOf(nw) {
  const g = hardLoopOn() ? loopGoal(nw) || hardGoal(nw) : null;
  const sub = g && g.kind === 'loop' && hardLeft(nw).length ? `🔥 困難挑戰 ${hardDone(nw)}／${HARD_ROWS.length}` : '';
  return g ? { text: g.text, sub, building: 'board', match: x => !!g.rk && g.rk === x.rk && (!g.mk || g.mk === x.mk) && (g.kind === 'loop' && g.hard ? true : g.star === x.star) } : null;
}
/**
 * 目標單的後半：主線、活動之後接第 4 章，最多 2 張（core/board/rot-goal.js 與 tools/nw-sim/board.mjs 共用）。
 * @param {any} nw
 * @param {any[]} out 已經排好的目標
 * @param {{ open: (id: string) => boolean, best: (list: any[]) => any, parseId: (id: string) => any, isHardBand: (q: any) => boolean }} k
 * @returns {any[]}
 */
export function addExtraGoals(nw, out, k) {
  if (!hardLoopOn()) return out;
  for (const g of [hardGoal(nw)]) {   // 循環不當目標單：它的單子由 core/board/loop-card.js 放，不能參與「整板打完」
    if (!g || !g.rk || out.length >= 2) continue;
    const rk = g.rk, star = Math.min(g.star || 1, Math.min(5, ((nw.zone || {})[rk] || 0) + 1));
    const list = (g.mk ? [g.mk] : REGIONS[rk].mons).map(mk => k.parseId(`${rk}:${mk}:${star}`)).filter(q => k.open(q.id));
    if (!list.length) continue;
    const q = k.best(list);
    if (out.some(o => o.id === q.id) || (k.isHardBand(q) && out.some(o => k.isHardBand(k.parseId(o.id))))) continue;   // 板上最多 1 張挑戰單
    out.push({ id: q.id, kind: g.kind, why: star === g.star ? 'target' : 'path', diff: g.hard ? 'hard' : '', match: x => x.rk === rk && x.star === star && (!g.mk || x.mk === g.mk) });
  }
  return out;
}
/** 這張單子打贏算不算這一條循環任務（L3／L4 打誰都算） */
export const loopCardMatch = (task, c) => !task.rk || (c.rk === task.rk && (!task.mk || c.mk === task.mk) && (task.hard || c.star >= task.star));
/**
 * 委託板的標籤（只改畫面）：循環任務一定要有一張掛「任務目標」；難度在一般時，困難的目標改掛「選困難才算」。
 * @param {any} nw
 * @param {any[]} cards
 * @param {any[]} _goals
 * @param {string} [diff] 委託板現在選的難度
 */
export function markLoopCards(nw, cards, _goals, diff) {
  const task = loopTask(nw);
  if (task) {
    const want = task.hard ? 'hard' : 'quest', hit = cards.filter(c => loopCardMatch(task, c));
    if (task.rk) hit.forEach(c => { if (!c.tag || c.tag === 'path') c.tag = want; });
    const c = (task.rk ? hit : cards).some(x => x.tag === want) ? null : hit.find(x => !x.tag) || hit[0];
    if (c) { if (c.tag === 'event') c.both = true; c.tag = want; }
  }
  if (diff && diff !== 'hard') cards.forEach(c => { if (c.tag === 'hard') c.tag = 'hardoff'; });
  return cards;
}

/* ── 教師頁 ── */
/** 主線沒有「現在的任務」時寫什麼 */
export const teacherQuestText = nw => (hardLoopOn() && nw.loop && nw.loop.on ? `循環任務（做完 ${nw.loop.n} 條）・困難挑戰 ${hardDone(nw)}／${HARD_ROWS.length}` : '全部完成');
/** 「完成 x／y」：段沒開時第 4 章不算進分母 */
export const questTotal = (nw, mains) => { const l = mains.filter(q => !q.side4 || hardLoopOn()), off = mains.filter(q => !l.includes(q)).map(q => q.id); return `${doneOf(nw).filter(id => !off.includes(id)).length} / ${l.length}`; };   // 分子照舊數存檔裡的紀錄（含已拿掉的舊任務），段沒開時數字跟以前一樣
