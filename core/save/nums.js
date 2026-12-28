/* 為什麼有這個檔：存檔是學生端寫的雲端文件，「應該是數字」的欄位可能是任何東西，而畫面（含教師頁）直接拿來顯示與計算。
   normalizeNw 載入時在這裡整理。合法的值（含小數）原樣保留，壞值歸 0 或預設，不刪鍵（存檔是 merge 寫入）。
   獨立成檔是因為 normalize.js 有行數上限。 */
const TOP = { hr: 1, hrExp: 0, coins: 0, hunts: 0, stars: 0, bugs: 0, bugsSent: 0, swaps: 0, flags: 0 };
const MAPS = ['zone', 'dex', 'mats', 'items', 'fastest', 'used', 'wwin', 'esc'];
/* forge 裡只有這幾個是數字；重新打磨待選（rp）、日期（hd／rd）等原樣保留 */
const FORGE = ['made', 'ups', 'top', 'gift', 'hn', 'tries', 'fails', 'drops', 'saved', 'rn', 'rt'];

const isObj = x => !!x && typeof x === 'object' && !Array.isArray(x);
/** @param {any} v @param {number} def */
const num = (v, def) => {
  const x = typeof v === 'number' ? v : typeof v === 'string' && v.trim() ? Number(v) : NaN;
  return Number.isFinite(x) && x >= 0 ? x : def;
};
/* 整份都合法就回傳原物件 */
const numMap = m => {
  if (!isObj(m)) return {};
  let out = m;
  for (const k of Object.keys(m)) { const v = num(m[k], 0); if (v !== m[k]) { if (out === m) out = { ...m }; out[k] = v; } }
  return out;
};

/* 最快秒數的壞值不能歸 0：打贏時只有「比紀錄快」才更新（screens/hunt.js），0 會讓那隻魔物永遠記不到新紀錄。壞的鍵不放進新物件 */
const timeMap = m => {
  if (!isObj(m)) return {};
  const all = Object.entries(m), good = all.filter(([, v]) => num(v, 0) > 0);
  return good.length === all.length && good.every(([, v]) => typeof v === 'number') ? m : Object.fromEntries(good.map(([k, v]) => [k, Number(v)]));
};

/** 第一次要在整理委託板之前（它會讀 zone 等） @param {any} o 整理中的存檔 */
export function cleanNums(o) {
  for (const [k, def] of Object.entries(TOP)) o[k] = num(o[k], def);
  o.stat = numMap(o.stat);
  o.fastMk = timeMap(o.fastMk);
  for (const k of MAPS) o[k] = numMap(o[k]);
  /* 活動進度只有場數會直接顯示 */
  if (isObj(o.ev)) for (const [id, st] of Object.entries(o.ev)) if (isObj(st) && 'n' in st && num(st.n, 0) !== st.n) o.ev = { ...o.ev, [id]: { ...st, n: num(st.n, 0) } };
}
/** 尾端再整理一次：normalizeNw 在 cleanNums 之後還會從原存檔重新指定幾個欄位（fastMk、ev、esc），forge、bpDry 也是 cleanGear 重建的
 *  @param {any} o */
export function cleanGearNums(o) {
  cleanNums(o);
  for (const k of FORGE) if (k in o.forge) o.forge[k] = num(o.forge[k], 0);
  o.bpDry = numMap(o.bpDry);
}
