/* 新世界存檔層：mg_scores/{docId}.nw（雲端）＋ localStorage（本機，鍵 LS.nwSave(docId)）。「載入（本機／雲端擇新）、存檔、立刻存檔」
   所有外部相依（Firebase 介面、登入者、網路、逾時、儲存空間、計時器、時間、normalize）由 createSave(deps) 傳入，node 就能測。
   保護進度的三條規則（docs/research/HEALTH-CHECK.md H1、M2、M4、H4）：
     1. 這位學生這次還沒成功讀過雲端（確定沒有文件也算讀到）之前，雲端、本機都不寫。
     2. 誰比較新看本機的同步紀錄，不只比各台電腦自己的時鐘（svc/save-sync.js）。
     3. 沒寫成功的，連回來先讀雲端再補寫；同一台電腦另開分頁後，舊分頁停止寫入。 */
import { scoreDoc, LS } from './paths.js';
import { keyTree, withDeletes } from './save-keys.js';
import { createSync } from './save-sync.js'; import { keepStash } from './save-stash.js';
export { keyTree, withDeletes, deletedPaths } from './save-keys.js';

const RETRY_MS = 20000;

/**
 * @typedef {object} SaveDeps
 * @property {{ get: Function, set: Function, deleteField: () => any }} fb  svc/fb.js 的介面（測試放假的）
 * @property {any} db  學生機的 Firestore 實例（fb 的第一個參數）
 * @property {() => { docId: string, className: string, seat: any, name: string }} me  目前登入者（ME）
 * @property {() => boolean} online
 * @property {<T>(p: Promise<T>, ms: number, tag: string) => Promise<T>} withTimeout
 * @property {{ getItem: (k: string) => string|null, setItem: (k: string, v: string) => void }} storage
 * @property {(raw: any) => any} normalize  通常是 core/save/normalize.js 的 normalizeNw
 * @property {(nw: any, me: any) => any} [extra]  跟著存檔一起寫的頂層欄位
 * @property {() => boolean} [delKeys]  刪鍵 diff 開不開（預設讀旗標由呼叫端傳；沒給＝開）
 * @property {() => number} [now]
 * @property {(fn: () => void, ms: number) => any} [setTimer]
 * @property {(h: any) => void} [clearTimer]
 * @property {number} [delayMs]  save() 的合併寫入延遲，預設 800（跟舊版一樣）
 * @property {(...a: any[]) => void} [warn]
 * @property {() => void} [onDenied]  雲端規則拒收（學生要看得到提示）
 * @property {() => number} [skew]  伺服器時間減本機時間（毫秒）
 * @property {(ok: boolean) => void} [onState]  開始存不到／又存得到了
 * @property {() => void} [onStale]  別台電腦有更新的進度，已經換成那一份
 */
/**
 * @param {SaveDeps} deps
 */
export function createSave(deps) {
  const { fb, db, me, online, withTimeout, storage, normalize, extra } = deps;   // extra：榮譽碑排序欄位，算法在 app/store.js
  const now = deps.now || (() => Date.now());
  const setTimer = deps.setTimer || ((fn, ms) => setTimeout(fn, ms));
  const clearTimer = deps.clearTimer || (h => clearTimeout(h));
  const delKeysOn = deps.delKeys || (() => true);
  const delayMs = deps.delayMs === undefined ? 800 : deps.delayMs;
  const warn = deps.warn || ((...a) => console.warn(...a));
  const sync = createSync(storage);

  /** @type {any} */ let NW = null;
  let timer = 0, retry = 0, failed = false, flying = 0, flyingAt = 0;
  let owner = '', open = false;   // owner：NW 是誰的（換人登入後，前一位的計時器不能寫進新文件）
  const seen = new Set();         // 這一頁曾經讀到過雲端的學生
  /* 每個 await 之後都要確認還是同一次載入的同一位（含 A→B→A）：gen 每次 load 加一，epoch 換人才加一 */
  let gen = 0, epoch = 0;
  const token = () => ({ id: me().docId, gen }), fresh = t => t.gen === gen && t.id === me().docId;
  const switched = () => Object.assign(new Error('nw-switched'), { code: 'switched' });
  /* 每份文件「上次確定在雲端」的鍵集合；seq 讓慢的舊請求不會把它蓋回舊的 */
  /** @type {Map<string, { tree: any, seq: number }>} */
  const known = new Map();
  let seqSent = 0;

  const localKey = () => LS.nwSave(me().docId);
  const path = () => scoreDoc(me().docId);
  const setKnown = (id, tree, seq) => { const k = known.get(id); if (!k || seq >= k.seq) known.set(id, { tree, seq }); };
  const blocked = () => ((!open || owner !== me().docId) ? 'unread' : (sync.owns(owner) ? '' : 'other-tab'));
  const state = ok => { if (failed === ok) { failed = !ok; if (deps.onState) deps.onState(ok); } };
  const later = () => { if (!retry) retry = setTimer(() => { retry = 0; if (failed) push(); }, RETRY_MS); };
  const stamp = () => { NW.savedAt = Math.max(now(), (NW.savedAt || 0) + 1); };   // 只能往前：時間倒退的話，syncGear 會把舊雲端換回來

  const readLocal = () => { try { return JSON.parse(storage.getItem(localKey()) || 'null'); } catch (e) { return null; } };
  const writeLocal = () => { try { storage.setItem(localKey(), JSON.stringify(NW)); } catch (e) { /* 空間滿了就只存雲端 */ } };

  /** 讀雲端存檔文件的快照（失敗會丟錯，呼叫端自己 try/catch，跟舊版各處一樣）。 */
  const readSnap = async (ms, tag) => {
    const t = token(), s = await withTimeout(fb.get(db, path()), ms, tag);
    if (!fresh(t)) throw switched();   // 換人了：這份回覆作廢，呼叫端照讀取失敗處理
    return s;
  };
  const nwOf = s => (s.exists() ? (s.data().nw || null) : null);
  /** 雲端的 nw（沒有文件或沒有 nw 回 null）。 */
  const readCloud = async (ms, tag) => nwOf(await readSnap(ms, tag));

  /** 載入：本機與雲端挑一份。ready：時差算好了沒（一起等）。again：同一次進村的重試，不重新搶寫入權（不然會一直蓋掉另一個分頁） */
  async function load(ready, again) {
    const id = me().docId;
    if (id !== owner) { epoch++; flying = 0; failed = false; }
    gen++; const t = token(); open = false; owner = id; clearTimer(timer); timer = 0;
    if (!again) sync.claim(id);   // 先搶代號再讀本機：舊分頁之後就寫不進來
    const local = readLocal();
    let cloud = null, read = false, pend = false;
    if (online()) {
      try {
        const s = await readSnap(5000, 'nw-load');
        /* 斷線時 SDK 可能拿快取回答，裡面可能沒有 nw：不能當成全新學生 */
        if (!(s.metadata && s.metadata.fromCache)) { cloud = nwOf(s); read = true; pend = !!(s.metadata && s.metadata.hasPendingWrites); }
      } catch (e) { warn('新世界讀取失敗', e); }
    }
    await ready;
    if (!fresh(t)) throw switched();
    const mineFirst = !read || sync.useLocal(id, local, cloud, deps.skew ? deps.skew() : 0, now());
    const blind = sync.blind(id), kept = mineFirst ? keepStash(local, cloud, blind) : null, got = normalize(kept ? Object.assign({}, local, { stash: kept }) : mineFirst ? local : cloud);   // 本機贏了也不能蓋掉它沒看過的信箱
    const can = read || (seen.has(id) && !!local);
    /* 有 extra、沒有 onState 的是已上線的舊版 app/store.js：它不看 verified()，回傳的話沒讀到的人會像新學生、之後又不存 */
    if (!can && extra && !deps.onState) throw new Error('nw-unread');
    NW = got; open = can;
    if (!read) { if (open) { failed = true; sync.blind(id, got.stash === undefined || blind); } return NW; }   // 這次沒讀到：之後第一次寫之前要先看雲端
    seen.add(id); failed = false;
    if (!cloud) return NW;
    setKnown(id, keyTree(cloud), 0);   // 雲端讀到了才有「雲端現在有哪些鍵」可比
    if (!sync.owns(id)) return NW;     // 讀的時候被另一個分頁接手了：本機、紀錄、雲端都不能碰
    /* pend：讀到的內容含還沒送到伺服器的寫入，不能記成已確認 */
    sync.blind(id, got.stash === undefined); if (kept) writeLocal(); if (!mineFirst) { writeLocal(); if (pend) sync.local(id, NW.savedAt || 0); else sync.same(id, cloud.savedAt || 0); }
    else if (sync.dirty(id, local)) { failed = true; push(); }   // 上次沒送到的，這次補寫
    else { if (!pend) sync.acked(id, cloud.savedAt || 0); sync.local(id, local.savedAt || 0); }
    return NW;
  }

  /** 把較新的雲端存檔換成目前的（syncGear 那種「別的分頁先存了」的情況）。 */
  function adopt(cloud) {
    NW = normalize(cloud); owner = me().docId; open = true;
    setKnown(owner, keyTree(cloud), ++seqSent);   // 序號往前：還在路上的舊請求回來時不能把鍵集合蓋回舊的
    if (sync.owns(owner)) { writeLocal(); sync.same(owner, cloud.savedAt || 0); sync.blind(owner, NW.stash === undefined); }
    return NW;
  }

  /* 真正寫一次。成功與否以 SDK 的回覆為準：6 秒逾時只代表還沒回，SDK 連上後會自己送 */
  function write() {
    const m = me(), id = m.docId, seq = ++seqSent, at = NW.savedAt || 0;
    const ep = epoch, sent = keyTree(NW);   // 送出當下的鍵集合（之後 NW 還會變，成功後才記下來）
    const k = known.get(id);
    const nw = (delKeysOn() && k) ? withDeletes(NW, k.tree, () => fb.deleteField()) : NW;
    sync.sent(id, at); flying++; flyingAt = at;
    let req;
    try { req = Promise.resolve(fb.set(db, path(), Object.assign({ className: m.className, seat: m.seat, name: m.name, nwTitle: NW.title || '', nwTitleN: (NW.titleParts || []).length, nwCls: m.className, nwEvDone: NW.evDone || [], nwNick: m.name || '', nw }, extra ? extra(NW, m) : {}), { merge: true })); } catch (e) { req = Promise.reject(e); }
    req.then(() => { setKnown(id, sent, seq); sync.acked(id, at); if (sent.stash) sync.blind(id, false); if (ep === epoch) { flying--; if (NW && at === NW.savedAt) state(true); } }, () => { if (ep === epoch) flying--; });   // 換人後才回來的：那位的紀錄照記，目前這位的狀態不能動
    return withTimeout(req, 6000, 'nw-save')
      .then(() => ({ ok: true }))
      .catch(e => { warn('新世界存檔失敗', e); const code = (e && e.code) || 'timeout'; if (ep !== epoch) return { ok: false, code }; if (code === 'permission-denied') { if (deps.onDenied) deps.onDenied(); } else { state(false); later(); } return { ok: false, code }; });
  }

  /* 之前沒寫成功：先看雲端，別台電腦存了更新的就不蓋；上一次的請求其實到了就不重送 */
  async function resume() {
    if (flying) { if (flyingAt !== NW.savedAt) return write(); later(); return { ok: false, code: 'pending' }; }
    let s; try { s = await readSnap(5000, 'nw-resume'); } catch (e) { if (e && e.code === 'switched') return { ok: false, code: 'switched' }; later(); return { ok: false, code: 'offline' }; }
    const meta = s.metadata || {};
    if (meta.fromCache || meta.hasPendingWrites) { later(); return { ok: false, code: 'pending' }; }
    const why = blocked(); if (why) return { ok: false, code: why };
    const c = nwOf(s), at = c ? (c.savedAt || 0) : 0;
    if (c && at === NW.savedAt) { sync.acked(owner, at); state(true); return { ok: true }; }
    if (c && !sync.mine(owner, at) && at > (NW.savedAt || 0)) { adopt(c); state(true); if (deps.onStale) deps.onStale(); return { ok: false, code: 'stale' }; }
    const kept = c && keepStash(NW, c, sync.blind(owner)); if (kept) { NW.stash = kept; writeLocal(); } if (c) sync.blind(owner, NW.stash === undefined); return write();
  }

  /** 寫雲端（merge）。回傳的 Promise 一定成功解決（失敗只 warn）；結果放在回傳值 { ok, code }：登出要確定存到了才能清本機。 */
  function push() {
    if (!NW) return Promise.resolve({ ok: true });
    const why = blocked(); if (why) return Promise.resolve({ ok: false, code: why });
    if (!online()) { state(false); later(); return Promise.resolve({ ok: false, code: 'offline' }); }
    return failed ? resume() : write();
  }

  /* 本機那份跟著目前的存檔走；不能寫（沒讀到、換人了、被別的分頁接手）就什麼都不做 */
  function keep() {
    clearTimer(timer); timer = 0;
    if (blocked()) return false;
    stamp(); writeLocal(); sync.local(owner, NW.savedAt);
    return true;
  }
  /** 一般存檔：寫本機、800ms 後合併寫雲端。 */
  function save() { if (keep()) timer = setTimer(() => { timer = 0; push(); }, delayMs); }
  /** 領信、領獎這種「領了就不能反悔」的事：不等延遲，馬上寫雲端。 */
  const saveNow = () => (keep() ? push() : Promise.resolve({ ok: false, code: blocked() }));
  /** 回到網路上、要關分頁：只把「還在等的」或「沒寫成功的」送出去，沒有就不寫 */
  function flush() {
    if (!timer && !failed) return Promise.resolve({ ok: true });
    clearTimer(timer); timer = 0;
    return push();
  }

  return {
    load, save, saveNow, push, flush, adopt, readCloud, readSnap, readLocal, localKey, path,
    nw: () => NW, loadNo: () => gen,   // loadNo：第幾次載入（svc/hold.js 用）
    /** 這位學生的進度讀到了沒（沒讀到不能寫） */
    verified: () => open && owner === me().docId,
    /** 這個分頁還能不能寫（別的分頁接手後是 false） */
    owns: () => sync.owns(me().docId),
    tabKey: () => sync.tabKey(me().docId),
    /** 測試與除錯用：目前記著的雲端鍵集合 */
    knownTree: () => (known.get(me().docId) || {}).tree || null
  };
}
