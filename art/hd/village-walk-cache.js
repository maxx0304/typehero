// 算好的村莊圖存在瀏覽器裡（IndexedDB），第二次進村直接拿。任何一步失敗都當作沒有，照常重算。
const NAME = 'typehero-village-walk', STORE = 'art';
const db = () => new Promise((ok, no) => { const r = indexedDB.open(NAME, 1); r.onupgradeneeded = () => r.result.createObjectStore(STORE); r.onsuccess = () => ok(r.result); r.onerror = r.onblocked = () => no(r.error); });
const run = async (mode, f) => {
  const d = await db();
  try { return await new Promise((ok, no) => { const t = d.transaction(STORE, mode), r = f(t.objectStore(STORE)); t.oncomplete = () => ok(r && r.result); t.onerror = t.onabort = () => no(t.error); }); }
  finally { d.close(); }
};
/* 只放一筆（固定鍵），版本不同就丟掉重存，舊版不會一直堆著 */
export const loadCache = ver => run('readonly', s => s.get('one')).then(v => (v && v.ver === ver ? v.items : null)).catch(() => null);
export const saveCache = (ver, items) => run('readwrite', s => s.put({ ver, items }, 'one')).catch(() => {});
