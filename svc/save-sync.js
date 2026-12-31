/* 存檔「誰比較新、這個分頁能不能寫」的判斷（svc/save.js 用）。為什麼不能只比 savedAt：那是各台電腦自己的時鐘，
   時鐘快的電腦，舊的本機存檔會一直蓋掉雲端的新進度。所以另外在本機記一份同步紀錄（只留在這台電腦，不上雲端）：
     b＝上次確定和雲端一樣的 savedAt；s＝最近送出過、還不確定有沒有到的 savedAt；l＝紀錄對應的本機 savedAt。
   l 跟本機存檔對不上＝本機是舊版程式寫的（沒有紀錄），改用「本機時間換算成伺服器時間」比。
   兩個分頁：最後載入的分頁把自己的代號寫進 localStorage，代號不是自己的就停止寫入；localStorage 用不了就照舊。 */
import { LS } from './paths.js';

const FUTURE_MS = 10 * 60 * 1000;   // 比伺服器時間超前這麼多的舊時間戳，一定是那台電腦時鐘快寫出來的

export function createSync(storage) {
  const tab = Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  const get = k => { try { return storage.getItem(k); } catch (e) { return null; } };
  const put = (k, v) => { try { storage.setItem(k, v); } catch (e) { /* 存不了就照舊版的比法 */ } };
  const recKey = id => LS.nwSave(id) + '_base', tabKey = id => LS.nwSave(id) + '_tab';

  /** @returns {{ b?: number, s?: number[], l?: number, n?: number }|null} */
  const rec = id => { try { return JSON.parse(get(recKey(id)) || 'null'); } catch (e) { return null; } };
  const patch = (id, p) => put(recKey(id), JSON.stringify(Object.assign({ s: [] }, rec(id), p)));
  /** 雲端現在這份是不是「本機以它為底」的（自己確定過或自己送的） */
  const mine = (id, at) => { const r = rec(id); return !!r && (r.b === at || (r.s || []).includes(at)); };
  /** 本機有還沒確定送到雲端的改動 */
  const dirty = (id, local) => { const r = rec(id); return !!(r && local && r.l === local.savedAt && r.b !== local.savedAt); };

  return {
    claim: id => put(tabKey(id), tab),
    /** 本機的信箱收件匣沒看過雲端那份（save-stash.js）；v 有給＝改，沒給＝查 */
    blind: (id, v) => { if (v === undefined) return !!(rec(id) || {}).n; if (v || (rec(id) || {}).n) patch(id, { n: v ? 1 : 0 }); return v; },
    owns: id => { const v = get(tabKey(id)); return !v || v === tab; },
    tabKey, mine, dirty,
    /** 本機有改過（還沒確定送到） */
    local: (id, at) => patch(id, { l: at }),
    sent: (id, at) => patch(id, { s: [...((rec(id) || {}).s || []).slice(-7), at] }),
    acked: (id, at) => patch(id, { b: at }),
    /** 本機與雲端一樣了 */
    same: (id, at) => patch(id, { b: at, l: at, s: [] }),
    /** 載入時要不要用本機那份（雲端讀得到才需要問） */
    useLocal(id, local, cloud, skew, now) {
      if (!cloud) return true;
      if (!local) return false;
      const l = local.savedAt || 0, c = cloud.savedAt || 0, r = rec(id);
      if (l === c) return false;
      if (r && r.l === l) return r.b !== l && (mine(id, c) || l > c);
      /* 雲端那份的時間在未來＝也是快鐘直接寫的：兩邊用同一種時間比 */
      if (c > now + FUTURE_MS) return l > c;
      /* 本機時間先換成伺服器時間再判斷是不是「未來」：時鐘現在還快著的電腦，沒送出的進度不能因此丟掉 */
      return l + skew <= now + FUTURE_MS && l + skew > c;
    }
  };
}
