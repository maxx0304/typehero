/* 名字：改名卡改名、第一次進新世界的名字說明。名字規則的判斷在 core/util/name-rule.js。 */
import { openFrame } from './frame.js';
import { normName } from '../core/util/name.js';
import { nameProblem } from '../core/util/name-rule.js';

/** @param {import('../app/ctx.js').NwContext} X */
export function installName(X) {
  const { C, toast, escHtml, ME } = X;

  /* ── 改名字（SPEC §8）：改了馬上生效，不用等老師。
     兩個入口：背包「改名字」用 1 張改名卡；第一次進新世界問一次「沿用還是改」，這次改不扣卡。 ── */
  const cards = () => (X.nw.items.renameCard || 0);
  /* 雲端 name、nw.name0、nwNick 都跟著換（pushCloud 一起寫），舊世界下次用新名字登入就不會被鎖 */
  function applyName(n, useCard) {
    if (useCard) X.nw.items.renameCard = cards() - 1;
    /* 記一筆在存檔裡給老師看；不寫 mg_nw_flags，免得被教師頁當成「冒名」的待處理 */
    X.nw.nameLog = (X.nw.nameLog || []).concat([{ t: Date.now(), from: ME.name, to: n, card: useCard ? 1 : 0 }]).slice(-5);
    X.nw.name0 = n; ME.name = n; ME.typed = n; X.nameBase = n;
    if (C.onRename) C.onRename(n);
  }
  function openRename(after) {
    return new Promise(res => {
      if (cards() < 1) { toast('名字已經設定好了，要有「改名卡」才能換', 3600); res(); return; }
      let win = null;
      const commit = () => {
        const n = win.el.querySelector('[data-rn]').value.trim(), err = win.el.querySelector('[data-rn-err]'), pb = nameProblem(n);
        if (pb) { err.textContent = pb; return; }
        if (normName(n) === normName(ME.name)) { err.textContent = '跟現在的名字一樣喔'; return; }
        /* 開著視窗時卡可能已經在別的分頁用掉了 */
        if (cards() < 1) { win.close(); toast('改名卡不夠了', 2600); return; }
        applyName(n, true); X.saveNwNow(); toast(`名字換好了！現在是「${n}」`, 2600); win.close(); if (after) after();
      };
      /* still：按「確定」不重畫，打到一半的字和錯誤訊息才留得住。res 只放 onClose，怎麼關都只叫一次 */
      win = openFrame({
        id: 'nw-rename', size: 'S', icon: '✏', title: '改名字', still: true, focus: '[data-rn]',
        body: () => '<p class="nwf-note">請填你想讓大家看到的名字，會出現在抓蟲榜和活動榜。<b>會用掉 1 張改名卡</b>，按「確定」名字馬上換好，想好再按。</p><input class="nwf-in" data-rn maxlength="10" placeholder="新的名字"><p class="nwf-err" data-rn-err></p>',
        /* 注音輸入選字時的 Enter 不算送出 */
        onDraw: el => el.querySelector('[data-rn]').addEventListener('keydown', e => { if (e.key === 'Enter' && !e.isComposing) commit(); }),
        main: () => ({ text: '確定', hook: 'ok', do: commit }),
        onClose: () => res()
      });
    });
  }
  /* 第一次進新世界（含已經在玩的老玩家，所以用新旗標 nameNote，不用舊的 nameSet）跳一次說明。
     旗標是 0／1，跟著 saveNwNow 合併寫入。測試機用 __NW_NOINTRO__ 關掉，要測這個再開 __NW_NICKPROMPT__。 */
  function nameFirst() {
    if (X.nw.nameNote || (window.__NW_NOINTRO__ && !window.__NW_NICKPROMPT__)) return Promise.resolve();
    return new Promise(res => {
      const win = openFrame({
        id: 'nw-namenote', size: 'S', icon: '📛', title: '你的名字', outside: false, lockClose: () => '請按「知道了」',
        body: () => `<p>你的名字已經設定好了：<b>${escHtml(ME.name)}</b>。以後不能隨便改。<br>想換名字，要用「<b>改名卡</b>」。</p>`,
        main: () => ({ text: '知道了', hook: 'ok', do: () => { X.nw.nameNote = 1; X.saveNwNow(); win.close(); res(); } })
      });
    });
  }

  Object.assign(X, { cards, openRename, nameFirst });
}
