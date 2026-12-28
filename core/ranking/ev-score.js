/* 活動排行榜的分數算法。為什麼另開一支：老師可以在活動開始後改指標、魔物、星級、至少幾場（2026-12-28），
   學生存檔裡舊規則算出來的分數不能直接拿來比（打倒 5 隻不能變成「5 秒」），學生端的榜單、自己的進度、教師端的名次要用同一套算法。
   規則：改了指標／魔物／星級，活動的 sv（分數版次）加 1，分數寫到新欄位 s{sv}；
   時間類（fastest、improve）從改的那刻重新累積，打倒隻數（n）與正確率（accSum／an）保留。 */

export const scoreKey = ev => ev.sv ? 's' + ev.sv : 's';
/* 學生還沒照新版次打過：舊魔物／舊指標的時間紀錄不能沿用 */
const stale = (ev, st) => (st.v || 0) !== (ev.sv || 0);
/* 正確率累積了幾場。舊資料沒有 an：以前只有神準手會寫 accSum，場數就是 n */
const accRuns = (st, n) => Number.isFinite(st.an) ? st.an : st.accSum > 0 ? n || 0 : 0;
/* 這一版次算分用的場數 */
const timeRuns = (ev, st) => stale(ev, st) ? 0 : Number.isFinite(st.m) ? st.m : st.n || 0;

const storedOf = (ev, st) => !stale(ev, st) && Number.isFinite(st[scoreKey(ev)]) ? st[scoreKey(ev)] : null;
/* 從累積值算分數 */
function calc(ev, st) {
  const stored = storedOf(ev, st);
  if (ev.metric === 'kills') return st.n > 0 ? st.n : stored;
  if (ev.metric === 'acc') {
    const an = accRuns(st, st.n);
    return an > 0 ? (an >= ev.minRuns ? Math.round(st.accSum / an) : null) : stored;
  }
  if (stale(ev, st)) return null;
  if (ev.metric === 'fastest') return st.best > 0 ? st.best : stored;
  if (!(st.base > 0) || !(st.best > 0)) return stored;
  return timeRuns(ev, st) >= 2 ? Math.max(0, Math.round((st.base - st.best) / st.base * 100)) : null;
}

/**
 * 照活動「現在」的規則算這位學生的分數；還沒有分數回 null。
 * 沒改過計分規則的活動照舊用存檔裡的分數（只有神準手要重算：老師可能只改了至少打幾場）
 * @param {any} ev
 * @param {any} st
 * @returns {number|null}
 */
export function scoreOf(ev, st) {
  if (!st) return null;
  return !ev.sv && ev.metric !== 'acc' ? storedOf(ev, st) : calc(ev, st);
}

/**
 * 給畫面與榜單看的進度：s 是現在的分數、n 是算分用的場數
 * @param {any} ev
 * @param {any} st
 * @returns {any}
 */
export function viewOf(ev, st) {
  if (!st) return st;
  const old = stale(ev, st), n = ev.metric === 'acc' ? accRuns(st, st.n) : ev.metric === 'improve' ? timeRuns(ev, st) : st.n || 0;
  return Object.assign({}, st, { s: scoreOf(ev, st), n, best: old ? 0 : st.best, base: old ? 0 : st.base });
}

/* 把算出來的分數寫回雲端查詢用的欄位。回傳有沒有改到 */
export function refreshScore(ev, st) {
  const key = scoreKey(ev), v = calc(ev, st);
  /* 沒分數就不新增欄位；原本有、現在不夠格（至少幾場調高）寫 null，不能 delete 鍵 */
  if (v === null && !Number.isFinite(st[key])) return false;
  if (st[key] === v) return false;
  st[key] = v;
  return true;
}

/**
 * 打贏一場後更新排行榜的累積值與分數（st 已經把 n 加 1，直接改它）
 * @param {any} ev
 * @param {any} st
 * @param {any} run
 * @param {number|undefined} prevBest
 */
export function addRankRun(ev, st, run, prevBest) {
  const n0 = st.n - 1, secs = Math.round(run.secs * 10) / 10;
  /* 換走神準手之後 n 還會增加：先把累積正確率的場數記死，換回來才不會灌水 */
  if (ev.sv) {
    if (st.accSum > 0 && !Number.isFinite(st.an)) st.an = n0;
    if (stale(ev, st)) Object.assign(st, { v: ev.sv, best: 0, base: 0, m: 0 });
    st.m = (st.m || 0) + 1;
  }
  st.runs = st.n;
  if (ev.metric === 'fastest') st.best = st.best > 0 ? Math.min(st.best, secs) : secs;
  else if (ev.metric === 'improve') {
    if (!(st.base > 0)) st.base = prevBest > 0 ? prevBest : secs;
    st.best = st.best > 0 ? Math.min(st.best, secs) : secs;
  } else if (ev.metric === 'acc') {
    if (ev.sv || Number.isFinite(st.an)) st.an = accRuns(st, n0) + 1;
    st.accSum = (st.accSum || 0) + run.accuracy * 100;
  }
  refreshScore(ev, st);
}
