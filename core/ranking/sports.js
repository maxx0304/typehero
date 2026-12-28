/* 運動會（type:'sports'）的純函式：階段整理、進度、達標領獎。欄位說明見 core/ranking/events.js 檔頭。
   不碰畫面、Firebase、存檔：領獎用呼叫端傳進來的 grant（svc/events-io.js 傳 app/store.js 的 grant）。 */
import { EVENT_DEFAULTS } from '../../data/events.js';

/* 運動會的階段：只留 n 是正整數、items 是陣列的，依場數由小到大排，場數相同的只留第一個，最多 maxStages 階。
   不合法就整個丟掉（normalizeEvent 會回 null）；舊活動沒有這個欄位，不受影響。 */
/**
 * @param {any} raw
 * @returns {{ n: number, items: any[] }[]}
 */
export function sportsStages(raw) {
  if (!Array.isArray(raw)) return [];
  const out = raw.filter(x => x && Number.isInteger(x.n) && x.n >= 1 && x.n <= 999 && Array.isArray(x.items))
    .map(x => Object.assign({ n: x.n, items: x.items.filter(i => i && typeof i === 'object') }, x.k !== undefined && { k: x.k })).sort((a, b) => a.n - b.n);
  return out.filter((x, i) => !i || x.n !== out[i - 1].n).slice(0, EVENT_DEFAULTS.sports.maxStages);
}
/* 運動會進度：st＝學生在這個活動的紀錄（n 場、got 已領的階的鍵：k，舊活動沒有 k 就是索引）。
   回 { n, rows［{ i, n, items, got, reached }］, pending（達標還沒領的階索引）, next（下一個還沒達標的階，沒有 null）, left（離下一階還差幾場）, allDone } */
/**
 * @param {any} ev
 * @param {any} st
 * @returns {{ n: number, rows: any[], pending: number[], next: any, left: number, allDone: boolean }}
 */
export function sportsState(ev, st) {
  const n = Math.max(0, (st && st.n) | 0), got = st && Array.isArray(st.got) ? st.got : [];
  const rows = (ev.stages || []).map((s, i) => ({ i, n: s.n, items: s.items, k: s.k !== undefined ? s.k : i, got: got.includes(s.k !== undefined ? s.k : i), reached: n >= s.n }));
  const next = rows.find(r => !r.reached && !r.got) || null;   // 老師調高場數後，領過的階不能再叫學生去打
  return { n, rows, pending: rows.filter(r => r.reached && !r.got).map(r => r.i), next, left: next ? next.n - n : 0, allDone: rows.length > 0 && rows.every(r => r.got) };
}

/* 打贏一場之後：達標還沒領的階，由小到大一階一階領。領成功才記進 st.got（同一階永遠只領一次）；
   grant(items) 回 gift 陣列、或 null（背包放不下、有不認得的東西）→ 停在這一階，下一場打贏再試，不跳過也不重發。
   st 會被直接改（呼叫端已經複製過）。回 gift 陣列。 */
/**
 * @param {any} ev
 * @param {any} st
 * @param {(items: any[]) => any[]|null} grant
 * @returns {any[]}
 */
export function claimSports(ev, st, grant) {
  const gifts = [];
  st.got = Array.isArray(st.got) ? st.got.slice() : [];
  for (const i of sportsState(ev, st).pending) {
    const g = grant(ev.stages[i].items);
    if (!g) break;
    st.got.push(ev.stages[i].k !== undefined ? ev.stages[i].k : i);
    g.forEach(x => gifts.push(Object.assign({}, x, { note: `「${ev.title}」打贏 ${ev.stages[i].n} 場！${x.note || ''}` })));
  }
  return gifts;
}
