/* 存檔的鍵集合與刪鍵 diff（從 svc/save.js 拆出來：存檔層要加防蓋掉的規則，舊檔只能變小）。
   Firestore 的 setDoc(…, { merge: true }) 會把 map 往下合併：本機 delete 了 nw.mats.x，雲端的 x 還在，
   換電腦或雲端較新時 x 又回來。做法：記住「這份文件上次確定在雲端的鍵集合」（載入時是雲端那份、成功送出後是送出的那份），
   每次 push 比對：從 nw（含巢狀的 map，如 mats、ev、tm、unl、side.p…）消失的鍵，改送 deleteField()。
   不動的地方：陣列整個換掉（merge 本來就會）、值變成 null／0 的鍵（它還在，照常寫）、從沒見過的鍵（別的分頁新加的，不刪）。 */
const isMap = v => !!v && typeof v === 'object' && !Array.isArray(v) && Object.getPrototypeOf(v) === Object.prototype;
const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k) && o[k] !== undefined;

/**
 * 鍵集合：map 往下展開成同形狀的樹，其餘（數字、字串、陣列、null）記成 1。
 * @param {any} v
 * @returns {any}
 */
export function keyTree(v) {
  if (!isMap(v)) return 1;
  const t = Object.create(null);
  for (const k of Object.keys(v)) if (v[k] !== undefined) t[k] = keyTree(v[k]);
  return t;
}

/**
 * 把「上次有、現在沒有」的鍵換成 deleteField()，回傳新物件（不改傳入的 cur；沒有要刪的就回 cur 本身）。
 * 只往「兩邊都是 map」的路徑往下比；現在變成非 map（null、數字、陣列）的鍵，整個值會被寫入，不需要刪。
 * @param {any} cur 現在的值
 * @param {any} prev 上次的鍵集合（keyTree 的結果）
 * @param {() => any} del 產生 deleteField() 哨兵
 * @returns {any}
 */
export function withDeletes(cur, prev, del) {
  if (!isMap(cur) || !prev || prev === 1) return cur;
  let out = cur;
  const own = () => { if (out === cur) out = { ...cur }; return out; };
  for (const k of Object.keys(prev)) {
    if (!has(cur, k)) { if (k !== 'stash') own()[k] = del(); }   // 信箱收件匣只會變成 []，不見了＝這份存檔沒看過它，刪了就是把裝備丟掉
    else if (prev[k] !== 1 && isMap(cur[k])) {
      const sub = withDeletes(cur[k], prev[k], del);
      if (sub !== cur[k]) own()[k] = sub;
    }
  }
  return out;
}

/**
 * 刪了哪些路徑（給測試與除錯看，例 ['mats.x', 'ev.e1.s']）。
 * @param {any} cur
 * @param {any} prev
 * @param {string} [base]
 * @returns {string[]}
 */
export function deletedPaths(cur, prev, base = '') {
  const out = [];
  if (!isMap(cur) || !prev || prev === 1) return out;
  for (const k of Object.keys(prev)) {
    if (!has(cur, k)) { if (k !== 'stash') out.push(base + k); }
    else if (prev[k] !== 1 && isMap(cur[k])) out.push(...deletedPaths(cur[k], prev[k], base + k + '.'));
  }
  return out;
}
