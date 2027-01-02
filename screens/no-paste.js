/* 為什麼有這個檔：打字題的輸入框都要擋貼上、拖放（老師要求「直接禁用貼上」），戰鬥、標點練習、舊世界戰鬥、教學大樓共用同一套。
   只掛在打字題上；序號、回報、留言這些框要讓學生能貼。不攔 keydown：Ctrl 在戰鬥裡是閃避鍵，Ctrl+V、Shift+Insert 本來就會走 paste 事件。 */
const PASTE_TYPES = ['insertFromPaste', 'insertFromPasteAsQuotation', 'insertFromDrop', 'insertFromYank'];
let tip = null, timer = 0;

/* 整頁只有一個提示：連按只是重新計時，不會疊一堆。用 setTimeout 收，不靠動畫事件（減少動態時沒有動畫） */
function showTip() {
  const still = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  if (!tip || !tip.isConnected) {
    tip = document.createElement('div');
    tip.id = 'no-paste-tip';
    tip.setAttribute('role', 'status');
    tip.style.cssText = 'position:fixed;left:50%;top:38%;transform:translate(-50%,-50%);z-index:120;pointer-events:none;white-space:nowrap;padding:12px 22px;background:#FFF8EC;color:#1e293b;border:4px solid #e0803a;font-weight:900;font-size:1.25rem;opacity:0';
    document.body.appendChild(tip);
    void tip.offsetWidth;
  }
  tip.style.transition = still ? 'none' : 'opacity .25s';
  tip.textContent = '不可以用貼的喔';
  tip.style.opacity = '1';
  clearTimeout(timer);
  timer = setTimeout(() => {
    tip.style.opacity = '0';
    timer = setTimeout(() => { tip.remove(); }, still ? 0 : 300);
  }, 1400);
}

/**
 * 只擋掉這一下：已經打的字不清、焦點不動
 * @param {HTMLElement} inp
 * @param {() => void} [onBlock] 要另外記次數的地方用
 */
export function noPaste(inp, onBlock) {
  const block = e => { e.preventDefault(); if (onBlock) onBlock(); showTip(); };
  inp.addEventListener('paste', block);
  inp.addEventListener('drop', block);
  inp.addEventListener('beforeinput', e => { if (PASTE_TYPES.includes(/** @type {InputEvent} */ (e).inputType)) block(e); });
}
