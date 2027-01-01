/* 撤退確認窗。戰鬥照常進行（不暫停）；拿不回來的反過來放：金色是「留下來」，紅框才真的撤退。
   獨立一檔：screens/battle.js 有行數上限。 */
import { openFrame } from './frame.js';

export function battleQuit({ button, root, inp, v2, isOver, isDown, retreat }) {
  let win = null;
  const close = () => { if (win) win.close(); };
  /* 戰鬥裡好幾處會把焦點放回輸入框（倒下後站起來、換題目）：窗開著時不能被搶走 */
  inp.addEventListener('focus', e => { if (win) (win.el.contains(e.relatedTarget) ? e.relatedTarget : win.el).focus({ preventScroll: true }); });
  button.addEventListener('click', () => {
    if (win || isOver()) return;
    /* 戰鬥畫面沒走 finish 就被拆掉（離開、換人）時也要收掉 */
    const gone = new MutationObserver(() => { if (!root.isConnected) close(); });
    gone.observe(document.body, { childList: true });
    win = openFrame({
      id: 'nwb-ask', size: 'S', icon: '🏃', title: '要撤退嗎？',
      body: () => `<p>${v2 ? '打掉多少血、認真打了多久，就照比例拿獎勵。' : '現在撤退只能拿到一半的獎勵。'}</p>`,
      main: () => ({ text: '留下來', hook: 'stay', do: close }),
      danger: () => ({ text: '撤退', hook: 'retreat', do: () => { close(); retreat(); } }),
      onClose: () => { win = null; gone.disconnect(); if (!isOver() && !isDown()) inp.focus(); }
    });
  });
  return { close };
}
