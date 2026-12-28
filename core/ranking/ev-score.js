/* 活動排行榜的分數算法。為什麼另開一支：老師可以在活動開始後改門檻（最低星級、神準手至少幾場，2026-12-28），
   學生存檔裡舊門檻算出來的分數不能直接拿來比，學生端的榜單、自己的進度、教師端的名次要用同一套算法。
   規則：最快討伐、進步獎調高最低星級，或神準手調高至少場數，活動的 sv（分數版次）加 1，分數寫到新欄位 s{sv}。
   時間類的紀錄在版次 > 0 時也換到 b{sv}（最快）、bb{sv}（基準）、m{sv}（場數）：舊網頁只認得 best／base，
   兩個網頁同時開著、存檔合併時，舊門檻打出來的秒數才蓋不進新紀錄。
   打倒隻數（n）與正確率（accSum）保留；神準手的場數就是 n：新舊網頁都會一起加 n 和 accSum。 */

export const scoreKey = ev => ev.sv ? 's' + ev.sv : 's';
const accRuns = st => st.accSum > 0 ? st.n || 0 : 0;
/* 時間類（fastest、improve）這一版次的紀錄 */
const timeOf = (ev, st) => ev.sv
  ? { best: st['b' + ev.sv] || 0, base: st['bb' + ev.sv] || 0, n: st['m' + ev.sv] || 0 }
  : { best: st.best, base: st.base, n: st.n || 0 };

const storedOf = (ev, st) => Number.isFinite(st[scoreKey(ev)]) ? st[scoreKey(ev)] : null;
/* 從累積值算分數 */
function calc(ev, st) {
  const stored = storedOf(ev, st);
  if (ev.metric === 'kills') return st.n > 0 ? st.n : stored;
  if (ev.metric === 'acc') {
    const n = accRuns(st);
    /* 上限 100：正確率不可能更高，存檔數字兜不攏時多出來的不採計 */
    return n > 0 ? (n >= ev.minRuns ? Math.min(100, Math.round(st.accSum / n)) : null) : stored;
  }
  const t = timeOf(ev, st);
  if (ev.metric === 'fastest') return t.best > 0 ? t.best : stored;
  if (!(t.base > 0) || !(t.best > 0)) return stored;
  return t.n >= 2 ? Math.max(0, Math.round((t.base - t.best) / t.base * 100)) : null;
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
  const t = timeOf(ev, st), n = ev.metric === 'acc' ? accRuns(st) : ev.metric === 'kills' ? st.n || 0 : t.n;
  return Object.assign({}, st, { s: scoreOf(ev, st), n, best: t.best, base: t.base });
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
  const secs = Math.round(run.secs * 10) / 10, v = ev.sv || '';
  st.runs = st.n;
  if (ev.metric === 'fastest' || ev.metric === 'improve') {
    const best = v ? 'b' + v : 'best', base = v ? 'bb' + v : 'base';
    if (v) st['m' + v] = (st['m' + v] || 0) + 1;
    if (ev.metric === 'improve' && !(st[base] > 0)) st[base] = prevBest > 0 ? prevBest : secs;
    st[best] = st[best] > 0 ? Math.min(st[best], secs) : secs;
  } else if (ev.metric === 'acc') st.accSum = (st.accSum || 0) + run.accuracy * 100;
  refreshScore(ev, st);
}
