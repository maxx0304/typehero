/* 任務：主線檢查（checkQuests）、支線事件入口（sideEv）、補算與自選綠材料的排隊視窗、任務面板在 quest-panel.js。 */
import { openFrame } from './frame.js'; import { stashTrim, brokeNote } from '../core/gear/stash.js'; import { MAIN_QUESTS } from '../core/progress/quests.js';
import { syncUnlocks } from '../core/progress/unlocks.js';
import { applyQuestReward, sideEvent, greenChoices, moveGreen } from '../core/progress/side.js';
import { sideOn } from '../core/util/flags.js';
import { MAT_INFO } from '../data/mats.js';
import { installQuestPanel } from './quest-panel.js'; import { settleHardLoop } from '../core/progress/hard-loop.js'; import { healFuture } from '../core/save/heal-future.js'; import { settleStarterGreen } from '../core/progress/starter-green.js';

/** @param {import('../app/ctx.js').NwContext} X */
export function installQuests(X) {
  const { toast, escHtml } = X;
  let sgTold = '', pendingCatch = [], queueOf = ''; const mine = () => { if (queueOf !== X.ME.docId) { queueOf = X.ME.docId; pendingCatch = []; if (X.pendingGreen) X.pendingGreen.length = 0; } };   // 排隊中的彈窗是上一位的就丟掉（自選綠材料先前已自動給他，不會少拿）

  /* 等級夠、段有開的建築記成「解開了還沒慶祝」。任務獎勵的經驗也可能讓等級跳上去，所以每個任務前都算一次 */
  /* 第 2、3 章的新任務：舊存檔第一次進來（questV 0→1）已經達成的，不要連跳一串通知，收進 pendingCatch 用一個視窗列出（獎勵照發）。
     pendingGreen＝「自選綠材料」已經先自動給了庫存最少的，視窗讓孩子換成想要的 */
  const NEW_MAIN = new Set(MAIN_QUESTS.filter(q => q.ch >= 2 && !q.unlock).map(q => q.id));
  function checkQuests() { mine();
    const got = [], first = !X.nw.questV;
    let unl = syncUnlocks(X.nw).length; const hSeen = !!(X.nw.hard && X.nw.hard.seen);   // 第 4 章第一次判定就完成的，跟舊存檔補發用同一個視窗
    const award = q => {
      X.nw.quest.done.push(q.id);
      const r = applyQuestReward(X.nw, q.reward);
      X.pendingGreen.push(...r.green);
      if ((first && NEW_MAIN.has(q.id)) || (q.side4 && !hSeen)) pendingCatch.push(q); else got.push(q);
    };
    /* early：計數類任務（1-3）排在要等級的解鎖任務後面，下面的 break 會讓它永遠輪不到；先單獨檢查，達標就給 */
    for (const q of MAIN_QUESTS) if (q.early && q.test && !X.nw.quest.done.includes(q.id) && !(q.hold && q.hold(X.nw)) && q.test(X.nw)) award(q);
    for (const q of MAIN_QUESTS) {
      if (X.nw.quest.done.includes(q.id)) continue;
      if (!q.test || (q.hold && q.hold(X.nw))) continue;   // 沒有 test＝新舊快取混用（資料列比判斷函式新），跳過，不能讓人進不了村
      unl += syncUnlocks(X.nw).length;
      if (!q.test(X.nw)) { if (q.soft) continue; break; }
      award(q);
    }
    unl += syncUnlocks(X.nw).length;
    if (first) X.nw.questV = 1; got.sort((a, b) => !!a.side4 - !!b.side4); const t = X.trustedNow ? X.trustedNow() : 0;   // 結算的提示先講原本的主線
    const sg = settleStarterGreen(X.nw), broke = stashTrim(X.nw); if (broke.length) setTimeout(() => X.showGift({ icon: '🎒', title: '信箱滿了', note: brokeNote(broke) }), 600); if (sg === 'full' && sgTold !== X.ME.docId) { sgTold = X.ME.docId; setTimeout(() => toast('背包滿了！到鐵匠鋪分解幾件裝備，就能拿到你的綠色初心武器', 4200), 1200); } else if (sg === 'given') setTimeout(() => toast('🎁 主線獎勵：綠色的初心武器放進背包了！', 3800), 1200); if ([sg === 'given' || sg === 'has', healFuture(X.nw, t), settleHardLoop(X.nw, MAIN_QUESTS, X.ME.docId, t)].some(Boolean) || got.length || unl || first || pendingCatch.length || broke.length) X.saveNw();
    if (pendingCatch.length || X.pendingGreen.length) setTimeout(flushPending, 600);
    return got;
  }
  /* 支線／每週：事件送進 nw-side.js，完成的一次最多跳 2 則，其餘併成一句；自選綠材料排隊等視窗 */
  function sideNotify(got) {
    if (!got || !got.length) return; mine();
    X.saveNw();
    got.slice(0, 2).forEach((g, i) => setTimeout(() => toast(`${g.id ? '支線完成：' : ''}${g.t}　獎勵：${g.rewardText}`, 3400), i * 3500));
    if (got.length > 2) setTimeout(() => toast(`還有 ${got.length - 2} 個任務完成了，按 J 打開任務看看`, 3400), 7000);
    got.forEach(g => X.pendingGreen.push(...g.green));
    setTimeout(flushPending, 400);
  }
  function sideEv(type, e) { if (!X.nw || !sideOn()) return []; const got = sideEvent(X.nw, type, e, X.now()); sideNotify(got); return got; }
  function flushPending() { mine();
    if (document.getElementById('nw-qcatch') || document.getElementById('nw-pickgreen')) return;
    if (pendingCatch.length) {
      const list = pendingCatch; pendingCatch = [];
      const win = openFrame({
        id: 'nw-qcatch', size: 'S', icon: '📌', title: '新的任務，你已經做到了！', short: '你已經做到了！',
        body: () => `<p class="nwf-note">你之前就做到了這些，獎勵已經放進背包：</p><div class="nwf-rows">${list.map(q => `<div><span>✅ ${escHtml(q.t)}</span><small>${escHtml(q.rewardText)}</small></div>`).join('')}</div>`,
        main: () => ({ text: '知道了', hook: 'x', do: () => win.close() }),
        onClose: () => flushPending()
      });
      return;
    }
    if (X.pendingGreen.length) {
      const auto = X.pendingGreen.shift(), opts = greenChoices(X.nw);
      if (!opts.length) return;
      let pick = auto;
      const opt = o => `<button type="button" class="nwf-opt" data-pick="${o.id}" data-qpick="${o.id}" aria-pressed="${o.id === pick}"><b>${escHtml(MAT_INFO[o.id][0])}</b><small>有 ${X.nw.mats[o.id] || 0}</small></button>`;
      /* 先點卡片換選擇，按「就選這個」才真的換；關掉＝留著已經先放的那個 */
      const win = openFrame({
        id: 'nw-pickgreen', size: 'M', icon: '🟩', title: '選一個綠色材料',
        body: () => `<p class="nwf-note">任務獎勵：想要哪一種？不選也可以，已經先幫你放了一個（<b>${escHtml(MAT_INFO[auto] ? MAT_INFO[auto][0] : '')}</b>）。</p><div class="nwf-opts">${opts.map(opt).join('')}</div>`,
        main: () => ({ text: '就選這個', hook: 'x', do: () => { if (pick !== auto) { moveGreen(X.nw, auto, pick); X.saveNw(); toast(`拿到 ${MAT_INFO[pick][0]} ×1`, 2400); } win.close(); } }),
        onClick: e => { const c = /** @type {any} */ (e.target).closest('[data-pick]'); if (c) { pick = c.dataset.pick; win.redraw(); } },
        onClose: () => flushPending()
      });
    }
  }

  installQuestPanel(X);
  Object.assign(X, { checkQuests, sideNotify, sideEv, flushPending });
}
