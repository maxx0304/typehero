/* 為什麼有這個檔：雲端文件裡的物件可以用任何欄位名。欄位剛好叫 toString／valueOf 又不是函式時，
   轉字串、轉數字、相加都會丟錯，一筆就讓整頁畫不出來。讀進來的地方先過這裡，後面的畫面就不用每一處各自防。
   沒有問題欄位的資料回傳原物件；類別實例（時間戳記等）不碰。 */
const RESERVED = ['toString', 'valueOf', 'toLocaleString', 'hasOwnProperty'];
const isMap = v => { const p = Object.getPrototypeOf(v); return p === null || Object.getPrototypeOf(p) === null; };

/**
 * @param {any} v
 * @returns {any}
 */
export function plain(v) {
  if (!v || typeof v !== 'object') return v;
  if (Array.isArray(v)) {
    const a = v.map(plain);
    return a.some((x, i) => x !== v[i]) ? a : v;
  }
  if (!isMap(v)) return v;
  let changed = false;
  const out = [];
  for (const [k, x] of Object.entries(v)) {
    if (RESERVED.includes(k) && typeof x !== 'function') { changed = true; continue; }
    const y = plain(x);
    if (y !== x) changed = true;
    out.push([k, y]);
  }
  return changed ? Object.fromEntries(out) : v;
}

/**
 * 學生存檔：除了上面那種欄位，zone／stat／quest 不是物件時整個拿掉，讓 normalizeNw 用預設值。
 * @param {any} d
 * @returns {any}
 */
export function plainSave(d) {
  const o = plain(d), bad = k => k in o && !(o[k] && typeof o[k] === 'object' && !Array.isArray(o[k]));
  const drop = ['zone', 'stat', 'quest'].filter(bad);
  return drop.length ? Object.fromEntries(Object.entries(o).filter(([k]) => !drop.includes(k))) : o;
}
