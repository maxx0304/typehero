/* 為什麼有這個檔：循環任務隨時會換（換一條、做完換下一條），目標單只在打贏、換日時重貼，板上可能一張符合的都沒有，學生按「帶我去」會找不到。
   完全沒有符合的單子時才免費補或換一張：不動刷新次數、目標單、每個活動需要的那一張；之後都換同一格（單子上記 k＝'loop'／'loopx'，每區自己一格），一直按「換一條」、兩區輪流打也只有這一格會變，刷不出整板新單子。 */
import { BOARD } from '../../data/board.js';
import { twDay } from '../util/time.js';
import { band, cands, ctxOf, parseId } from './rot.js';
import { loopTask, loopCardMatch } from '../progress/hard-loop.js';

/**
 * @param {any} s 只看一區的存檔拷貝（core/board/regions.js scopeNw；只讀）
 * @param {any} e ensureBoard 的結果
 * @param {number} now
 * @param {any[]|undefined} events
 * @param {number|undefined} tlim
 * @returns {any}
 */
export function withLoopCard(s, e, now, events, tlim) {
  const task = loopTask(s); if (!task || (task.rk && task.rk !== s.boardRk)) return e;
  const slots = e.board.slots, top = Math.max(1, (s.zone || {})[s.boardRk] || 0);
  /* 只有還沒打贏過的新一星符合不算數：那張今天可能鎖著（明天再來） */
  if (BOARD.keys.some(k => { const q = slots[k].id && parseId(slots[k].id); return q && loopCardMatch(task, q) && q.star <= top; })) return e;
  const all = cands(s), aim = task.star || Math.max(1, top - 1);
  const q = all.filter(c => loopCardMatch(task, c) && c.star <= top).sort((a, b) => Math.abs(a.star - aim) - Math.abs(b.star - aim) || (a.id < b.id ? -1 : 1))[0];
  const ctx = ctxOf(s, e.board, now, events, tlim), at = k => (slots[k].id ? parseId(slots[k].id) : null);
  const goal = k => { const c = at(k); return !!c && ctx.goals.some(g => g.match(c)); };
  /* 一區只用一格：有記號的那格在，就只換它或補空格，不再換第二張原本的單子 */
  const marked = BOARD.keys.find(k => slots[k].id && /^loop/.test(slots[k].k));
  /* 活動的每種魔物只要留得下一張打得到的就好，其他同種的可以換（兩個活動占掉兩種時才有單子可換） */
  const kept = new Set((events || []).map(v => BOARD.keys.filter(k => at(k) && at(k).mk === v.mk).sort((a, b) => rank(a, v) - rank(b, v))[0]));
  function rank(k, v) { return (at(k).star >= (v.minStar || 1) ? 0 : 4) + (goal(k) ? 0 : 2) + (k === marked ? 1 : 0); }
  const free = k => !!at(k) && !goal(k) && !kept.has(k);
  const cost = k => (band(s, at(k), ctx.F) === 'hard' ? 2 : 0) + ((all.find(c => c.id === slots[k].id) || {}).done ? 1 : 0);
  const empty = BOARD.keys.find(k => !slots[k].id);
  const key = !q ? undefined : marked && free(marked) ? marked : empty || (marked ? undefined : BOARD.keys.filter(free).sort((a, b) => cost(a) - cost(b))[0]);
  if (!key) {
    /* 一張都不能換：板上有打得到的符合單子就用它；沒有就把任務換成板上現有的一張（不能讓「帶我去」撲空） */
    if (BOARD.keys.some(k => at(k) && loopCardMatch(task, at(k)))) return e;
    const k = BOARD.keys.find(k => at(k) && at(k).star <= top), c = k && at(k);
    s.loop.cur = c && (s.zone || {})[c.rk] >= 1 ? `L1:${c.rk}:${c.mk}:${c.star}` : 'L3:::';
    return Object.assign({}, e, { why: e.why === 'same' ? 'loop' : e.why });
  }
  const k = key === marked ? slots[key].k : key === empty ? 'loopx' : 'loop';
  const board = Object.assign({}, e.board, { slots: Object.assign({}, slots, { [key]: { id: q.id, k, at: twDay(now), m: 0 } }) });
  return { board, changed: [...new Set([...e.changed, key])], why: e.why === 'same' ? 'loop' : e.why };
}
