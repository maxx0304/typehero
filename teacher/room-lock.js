/* 教師頁設定：學生的組隊房間能不能上鎖（mg_config/settings.roomLock；沒設定＝可以）。
   老師發現有人被關在外面時，可以隨時關掉，已經上鎖的房間也會變成大家都能進。 */
import { db, fb } from './fb.js';
import * as P from '../svc/paths.js';
import { log, toast, errText } from './util.js';

export async function mountRoomLockSetting(box) {
  let on = true;
  try { const s = await fb.get(db, P.settingsDoc()); on = !(s.exists() && (s.data() || {}).roomLock === false); }
  catch (e) { box.innerHTML = `<div class="note bad">讀取失敗：${errText(e)}</div>`; return; }
  const paint = () => {
    box.innerHTML = `<p style="margin:0 0 6px">房主可以把房間上鎖，同學要輸入 4 個數字才能加入。現在：<b data-rl-state>${on ? '可以上鎖' : '不能上鎖'}</b></p>
      <button class="px-btn${on ? '' : ' gold'}" data-rl>${on ? '關掉上鎖功能' : '打開上鎖功能'}</button>
      <p class="dim" style="margin:6px 0 0">關掉後，已經上鎖的房間也能直接加入。</p>`;
    box.querySelector('[data-rl]').onclick = async e => {
      const b = e.currentTarget; b.disabled = true;
      try { await fb.set(db, P.settingsDoc(), { roomLock: !on }, { merge: true }); on = !on; await log('組隊房間上鎖', P.settingsDoc(), on ? '可以上鎖' : '不能上鎖'); toast('已儲存'); paint(); }
      catch (err) { b.disabled = false; toast('儲存失敗：' + errText(err), true); }
    };
  };
  paint();
}
