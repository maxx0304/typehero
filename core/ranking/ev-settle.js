/* 「不用再打一場」的結算與學生自己的進度文字。為什麼另開一支：老師可以在活動開始後改要求（2026-12-28），
   調低目標、刪加階段之後，已經累積夠的人要在下次檢查活動（進村、開佈告欄、打完一場）就領到，
   不能只靠 applyRun 那個「這一場剛好跨過門檻」的判斷。
   st 會被直接改；已經領過的記號（done、cw、got、evDone）只會增加，所以不會重領。 */
import { clsMatch, phaseOf, scoreText, sportsState } from './events.js';
import { claimSports } from './sports.js';
import { refreshScore, viewOf } from './ev-score.js';

/**
 * @param {any[]} events
 * @param {any} all  存檔的 nw.ev
 * @param {{ cls: string, t: number, evDone: string[], grant: (items: any[]) => any[]|null }} o
 * @returns {{ gifts: any[], changed: boolean }}
 */
export function settleEvents(events, all, o) {
  const gifts = [];
  let changed = false;
  for (const e of events) {
    const st = all[e.id];
    if (!st || st.gone || !(st.n >= 1) || !clsMatch(e, o.cls) || phaseOf(e, o.t) === 'soon') continue;
    if (e.type === 'hunt' && !st.done && st.n >= e.goal) {
      const g = o.grant(e.items);
      if (!g) continue;
      st.done = 1; changed = true;
      g.forEach(x => gifts.push(Object.assign({}, x, { note: `「${e.title}」達標！${x.note || ''}` })));
    } else if (e.type === 'sports' && sportsState(e, st).pending.length) {
      const before = (st.got || []).length;
      gifts.push(...claimSports(e, st, o.grant));
      if (st.got.length > before) changed = true;
    } else if (e.type === 'classwar' && st.n >= e.per && !o.evDone.includes(e.id + '|' + o.cls)) {
      o.evDone.push(e.id + '|' + o.cls); changed = true;
    } else if (e.type === 'ranking') {
      if (e.sv && st.accSum > 0 && !Number.isFinite(st.an)) st.an = st.n;
      if (refreshScore(e, st)) changed = true;
    }
  }
  return { gifts, changed };
}

/* 學生自己的進度，給佈告欄顯示。cwDone＝存檔的 evDone 裡已經有這個活動（老師調高每人隻數後，達標過的人仍算達標） */
export function progressOf(e, st, cwDone) {
  const n = st.n || 0;
  const out = { n, done: !!st.done, cw: !!st.cw, s: Number.isFinite(st.s) ? st.s : null, joined: n > 0 };
  if (e.type === 'hunt') { out.goal = e.goal; out.text = st.done ? '已達標' : `${Math.min(n, e.goal)} / ${e.goal} 隻`; }
  else if (e.type === 'sports') {
    const ss = sportsState(e, st);
    Object.assign(out, { stages: ss.rows, next: ss.next, left: ss.left, allDone: ss.allDone, waiting: ss.pending.length > 0 });
    out.text = `已打贏 ${n} 場${ss.next ? `，再 ${ss.left} 場有下一份獎勵` : '，獎勵全部領完了！'}`;
  } else if (e.type === 'classwar') {
    out.goal = e.per; out.mineReached = n >= e.per || cwDone;
    out.text = out.mineReached && n < e.per ? '你已經達標了' : `你打倒了 ${Math.min(n, e.per)} / ${e.per} 隻`;
  } else if (e.type === 'ranking') {
    const v = viewOf(e, st);
    out.n = v.n || 0; out.s = Number.isFinite(v.s) ? v.s : null;
    out.text = out.s !== null ? scoreText(e, out.s) : (n ? '還沒有分數' : '還沒參加');
  } else out.text = '';
  return out;
}
