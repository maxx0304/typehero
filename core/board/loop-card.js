/* 為什麼有這個檔：循環任務隨時會換（換一條、做完換下一條），目標單只在打贏、換日時重貼，板上可能一張符合的都沒有，學生按「帶我去」會找不到。
   完全沒有符合的單子時才免費補或換一張：不動刷新次數、目標單、活動單；之後都換同一格（單子上記 k＝'loop'，每區自己一格），一直按「換一條」、兩區輪流打也只有這一格會變，刷不出整板新單子。 */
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
  if (!q) return e;
  const ctx = ctxOf(s, e.board, now, events, tlim), evMk = (events || []).map(v => v.mk);
  const free = k => { const c = slots[k].id && parseId(slots[k].id); return !!c && !ctx.goals.some(g => g.match(c)) && !evMk.includes(c.mk); };
  const cost = k => (band(s, parseId(slots[k].id), ctx.F) === 'hard' ? 2 : 0) + ((all.find(c => c.id === slots[k].id) || {}).done ? 1 : 0);
  const key = BOARD.keys.find(k => slots[k].k === 'loop' && free(k)) || BOARD.keys.find(k => !slots[k].id) || BOARD.keys.filter(free).sort((a, b) => cost(a) - cost(b))[0];
  if (!key) return e;
  const board = Object.assign({}, e.board, { slots: Object.assign({}, slots, { [key]: { id: q.id, k: 'loop', at: twDay(now), m: 0 } }) });
  return { board, changed: [...new Set([...e.changed, key])], why: e.why === 'same' ? 'loop' : e.why };
}
