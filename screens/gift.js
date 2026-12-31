/* 收到禮物的彈窗、搶先體驗禮物、序號兌換視窗。序號只存雜湊，領取紀錄一人一份（mg_gift_used）。 */
import { boxIconHtml } from './box-icon.js'; import { darkDots } from '../art/card.js';
import { PX } from '../art/px.js';
import { sha256Hex, cleanCode } from '../nw-access.js';
import * as P from '../svc/paths.js'; import { playBox } from './box-roll.js'; import { hold } from '../svc/hold.js'; import { claimCode } from '../svc/gift-claim.js';

/** @param {import('../app/ctx.js').NwContext} X */
export function installGift(X) {
  const { C, escHtml, ME } = X;
  function showGift(g) {
    if (g.box) return playBox(g.box);   // 結果早就抽好存好；轉輪只是演出，結果卡取代一般的禮物卡
    return new Promise(done => {
      const sheet = document.createElement('div');
      sheet.id = 'nw-gift'; sheet.className = 'nw-sheet fixed inset-0 z-[97] grid place-items-center p-3'; sheet.style.zIndex = 97; sheet.style.background = 'rgba(9,8,18,.92)';
      sheet.innerHTML = `<style>@keyframes giftPop{0%{transform:scale(.4) rotate(-8deg)}60%{transform:scale(1.12) rotate(3deg)}100%{transform:scale(1) rotate(0)}}@keyframes giftBob{50%{transform:translateY(-6px)}}</style>
        <div class="px-panel nw-small text-center" style="animation:giftPop .5s ease-out">
          <div class="px-title" style="font-size:1.5em">🎁 收到禮物！</div>
          <div data-ico style="position:relative;display:inline-block;margin:14px auto 6px;min-width:90px;min-height:90px;animation:giftBob 1.4s ease-in-out infinite">${g.dark ? darkDots() : ''}</div>
          <div class="px-title" style="font-size:1.3em;color:#ffd98a">${escHtml(g.title)}</div>
          <p class="px-text mt-2" style="font-size:.95em">${escHtml(g.note || '')}</p>
          <div class="mt-4"><button class="px-btn gold" style="padding:8px 30px" data-ok>收下</button></div></div>`;
      const ico = sheet.querySelector('[data-ico]');
      if (g.weapon) ico.prepend(PX.canvas('weapon', g.weapon, 4, false)); else if (g.gear) ico.prepend(PX.canvas('gear', g.gear, 5, false)); else if (g.giftbox) ico.insertAdjacentHTML('afterbegin', boxIconHtml('orange', 136, 'gift')); else if (g.itemPx) ico.prepend(PX.canvas('item', g.itemPx, 4, false)); else ico.insertAdjacentHTML('afterbegin', `<span style="font-size:60px;line-height:90px">${g.icon || '🎁'}</span>`);
      sheet.addEventListener('click', e => { if (e.target.closest('[data-ok]')) { sheet.remove(); done(); } });
      document.body.appendChild(sheet);
    });
  }

  async function earlyGift() {
    if (!X.nw.starter || X.nw.giftedEarly || X.nw.gw.includes('testblade') || window.__NW_NOGIFT__) return;
    if (!X.gate().early) return;
    X.nw.giftedEarly = true;
    const g = X.applyReward({ type: 'weapon', key: 'testblade' });
    X.saveNw();
    await showGift(Object.assign({}, g, { note: '謝謝你提前來測試新世界！' + g.note }));
    X.viewHub();
    if (X.nw.gw.includes('testblade')) X.weaponTour();   // 收在信箱的話背包裡沒有可以教的
  }

  const giftHash = async raw => sha256Hex('gift:' + cleanCode(raw));
  function openGiftInput() {
    X.introOnce('gift');
    const sheet = document.createElement('div');
    sheet.className = 'nw-sheet fixed inset-0 z-[90] grid place-items-center p-3'; sheet.style.zIndex = 90; sheet.style.background = 'rgba(9,8,18,.9)';
    sheet.innerHTML = `<div class="px-panel nw-small">
      <div class="px-title" style="font-size:1.4em">🎁 兌換序號</div>
      <p class="px-text mt-1 text-sm">輸入老師給你的序號，就能領禮物。輸入的字會藏起來。</p>
      <input data-code type="password" autocomplete="new-password" autocapitalize="off" spellcheck="false" placeholder="輸入序號" class="w-full mt-3 p-3 px-panel in mono" style="color:#fff">
      <div data-err class="text-sm mt-2" style="color:#e5705f;min-height:1.3em"></div>
      <div class="flex gap-2 justify-end mt-2"><button class="px-btn" data-close>取消</button><button class="px-btn gold" data-ok style="padding:8px 22px">兌換</button></div></div>`;
    const inp = sheet.querySelector('[data-code]'), err = sheet.querySelector('[data-err]');
    let bad = 0, lockUntil = 0;
    const submit = async () => {
      if (Date.now() < lockUntil) { err.textContent = '錯太多次了，等一下再試試看'; return; }
      const raw = inp.value; if (!cleanCode(raw)) { err.textContent = '請先輸入序號'; return; }
      if (!C.online()) { err.textContent = '現在連不上網路'; return; }
      const still = hold(X), who = ME.docId, gone = () => !still() && (sheet.remove(), true);   // 按下的是誰，就只算他的
      const h = await giftHash(raw), key = h.slice(0, 16), done = () => { err.textContent = '這組序號你已經領過了'; };
      let entry = null;
      try { const s = await C.withTimeout(C.fb.get(C.db, P.giftCodesDoc()), 5000, 'gift'); entry = s.exists() ? ((s.data().codes || {})[h] || null) : null; } catch (e) { err.textContent = '讀取失敗，再試一次'; return; }
      if (gone()) return; if (!entry) { bad++; err.textContent = '序號不對喔'; if (bad >= 5) { lockUntil = Date.now() + 30000; bad = 0; } return; }
      if (X.nw.gifts.includes(key)) return done();
      if (!X.rewardOk(entry.reward)) { err.textContent = '這組序號有問題，請告訴老師'; return; }
      let got = '';
      try { got = await claimCode({ C, save: X.save, still, h, key, who, entry }); }
      catch (e) { if (!gone()) err.textContent = e.step !== 'set' ? '讀取失敗，再試一次' : e.code === 'permission-denied' ? '這組序號你已經領過了' : '送出失敗，再試一次'; return; }
      if (gone()) return; if (got === 'full') { err.textContent = '這組序號已經被領完了'; return; }
      if (X.nw.gifts.includes(key)) return done();   // 連按兩下：另一次已經發了
      if (got === 'had') { X.nw.gifts.push(key); X.saveNw(); return done(); }
      const g = X.applyReward(entry.reward);
      X.nw.gifts.push(key); X.saveNwNow();
      sheet.remove(); await showGift(g); if (!still()) return; X.viewHub();
      if (entry.reward.type === 'weapon' && X.nw.gw.includes(entry.reward.key)) X.weaponTour();
    };
    sheet.addEventListener('click', e => { if (e.target === sheet || e.target.closest('[data-close]')) sheet.remove(); else if (e.target.closest('[data-ok]')) submit(); });
    inp.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.isComposing) submit(); });
    document.body.appendChild(sheet); inp.focus();
  }

  Object.assign(X, { showGift, earlyGift, openGiftInput });
}
