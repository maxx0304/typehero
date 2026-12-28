/* 背包視窗：裝備、道具、材料、圖紙、圖鑑分頁，以及稱號編輯。按 B 開關背包的鍵盤監聽也在這裡。 */
import { gearTab, bpTab } from './forge.js'; import { matsTabHtml, itemsTabHtml, bagTipHtml } from './bag-cards.js';
import { stageOpen } from '../core/util/flags.js';
import { ITEM_DEFS } from '../data/shop.js';
import { MONSTERS } from '../data/monsters.js';
import { STARTERS, LOCKED_WEAPONS } from '../data/weapons.js';
import { titleFxHtml, ensureTitleFxCss } from '../art/title-fx.js';
import { titleBadgeHtml, tierOf, CARD_CSS, equipSlotHtml, flowText, EQUIP_LEFT, EQUIP_RIGHT } from '../art/card.js';
import { PX } from '../art/px.js';
import { wordById, WORDS, wordOpen, setTitleParts } from '../core/progress/words.js';
import { WORD_GROUPS } from '../data/words.js';
import { doEquip, gearPower } from '../core/gear/forge.js'; import { mountGearTip, openGearCard } from './gear-card.js'; import { lootOn } from '../core/gear/formula.js'; import './gear-manual.js'; import { buildingOpen } from '../core/progress/unlocks.js'; import { VILLAGE } from '../data/village.js';
import { mountBest } from './bag-best.js'; import { dexInfoHtml } from './dex-info.js'; import { dexProgressText } from '../core/progress/dex.js';

/** @param {import('../app/ctx.js').NwContext} X */
export function installBag(X) {
  const { C, toast, escHtml, ME } = X;
  let bagSort = 'color';
  let bagSel = null;
  let bagDex = '';
  function bagBody(tab) {
    if (tab === 'equip') {
      const gt = gearTab(X.forgeCtx(), bagSort, bagSel); bagSel = gt.current;
      return gt.html;   // 格子下面本來有「裝備說明」和「現在的武器」，老師 2026-12-17 說不需要了；之後要放別的東西從這裡接
    }
    if (tab === 'items' || tab === 'mats') { gearTab(X.forgeCtx(), bagSort, bagSel); return (tab === 'items' ? itemsTabHtml : matsTabHtml)(X.nw, escHtml); }   // 同一套格子；gearTab 只為了注入格子樣式
    if (tab === 'bp') return bpTab(X.forgeCtx());
    const mons = Object.entries(MONSTERS).filter(([, m]) => !m.wip).map(([k, m]) =>   /* wip 暫代魔物不進圖鑑（不然多 8 格？？？） */ `<div class="px-panel in text-center" data-dex="${(X.nw.dex[k] || 0) ? k : ''}" style="padding:6px;${(X.nw.dex[k] || 0) ? 'cursor:pointer;' : ''}${bagDex === k ? 'outline:3px solid #e8b64c' : ''}"><div class="px-img" data-sprite="monster:${k}:3" style="${(X.nw.dex[k] || 0) ? '' : 'filter:grayscale(1) brightness(.35)'}"></div>
      <div class="text-sm font-bold">${(X.nw.dex[k] || 0) ? m.name : '？？？'}</div><div class="text-xs" style="color:#aab0d8">${dexProgressText(X.nw.dex[k] || 0)}</div></div>`).join('');
    const own = Object.entries(STARTERS).map(([k, st]) => `<div class="px-panel in text-center" style="padding:6px;${k === X.nw.starter ? 'outline:3px solid #e8b64c' : ''}"><div class="px-img" data-sprite="weapon:${k}:3"></div><div class="text-sm font-bold">${st.kind}</div></div>`).join('');
    const locked = LOCKED_WEAPONS.map(([k, n, seg]) => `<div class="px-panel in text-center" style="padding:6px"><div class="px-img" data-sprite="weapon:${k}:3" style="filter:grayscale(1) brightness(.4)"></div><div class="text-sm font-bold" style="color:#aab0b8">🔒 ${n}</div><div class="text-xs" style="color:#aab0d8">施工中</div></div>`).join('');
    const dm = bagDex && MONSTERS[bagDex] && (X.nw.dex[bagDex] || 0) ? MONSTERS[bagDex] : null;
    const dinfo = dm ? dexInfoHtml(bagDex, X.nw.dex[bagDex] || 0) : '<p class="text-xs mt-2" style="color:#aab0d8">點一隻打倒過的魔物看資料。打倒 1 次開第一層、10 次開第二層、50 次資料全開！</p>';
    return `<h3 class="text-lg mb-2">魔物圖鑑</h3><div class="grid gap-2" style="grid-template-columns:repeat(auto-fill,minmax(min(110px,100%),1fr))">${mons}</div>${dinfo}
      <h3 class="text-lg mt-4 mb-2">武器圖鑑</h3><div class="grid gap-2" style="grid-template-columns:repeat(auto-fill,minmax(min(110px,100%),1fr))">${own}${locked}</div>`;
  }

  function syncTitle() { if (C.setTitle) C.setTitle(X.nw.title || '', (X.nw.titleParts || []).length); }

  function closeBag() { const b = document.getElementById('nw-bag'); if (b) b.remove(); }

  const titleLine = () => X.nw.title ? titleBadgeHtml(PX, X.nw, escHtml, 2) : `${PX.badge(1, 2)} <span style="color:#aab0d8">還沒有稱號・點我拚一個</span>`;

  function openTitleEditor(after) {
    X.introOnce('title'); ensureTitleFxCss();
    const ed = document.createElement('div');
    ed.id = 'nw-title'; ed.className = 'fixed inset-0 z-[88] grid place-items-center p-4'; ed.style.background = 'rgba(9,8,18,.88)';
    let parts = X.nw.titleParts.filter(id => X.nw.words.includes(id));
    const draw = () => {
      const names = parts.map(id => wordById(id).w);
      const slots = [0, 1, 2].map(i => parts[i] ? `<button class="px-btn gold" data-rm="${i}" title="點一下拿掉">${escHtml(names[i])} ✕</button>` : `<span class="px-panel in" style="padding:8px 14px;color:#6d6a90">空格</span>`).join('');
      const groups = WORD_GROUPS.map(g => {
        const cells = WORDS.filter(x => x.g === g && (wordOpen(x) || X.nw.words.includes(x.id))).map(x => X.nw.words.includes(x.id)
          ? `<button class="px-btn" data-add="${x.id}" ${parts.includes(x.id) || parts.length >= 3 ? 'disabled' : ''}>${escHtml(x.w)}</button>`
          : `<div class="px-panel in" style="padding:5px 9px;opacity:.55;filter:grayscale(1)"><b class="px-text">🔒 ${escHtml(x.w)}</b><div class="text-xs" style="color:#aab0d8">${escHtml(x.how)}</div></div>`).join('');
        return `<div class="px-text mt-3 mb-1" style="color:#ffd98a">${g}詞條</div><div class="flex flex-wrap gap-2">${cells}</div>`;
      }).join('');
      ed.querySelector('[data-box]').innerHTML = `
        <div class="px-title" style="font-size:1.4em">自己拚稱號</div>
        <p class="text-xs mb-2" style="color:#aab0d8">選 1～3 個詞條，順序就是你點的順序。解鎖的才能用，灰色的看條件。</p>
        <div class="px-panel in text-center" style="padding:12px;font-size:1.5em">${PX.badge(tierOf(parts.length), 3)} ${titleFxHtml(parts, `<b class="px-title" style="display:inline">${names.length ? escHtml(names.join('')) : '（還沒選）'}</b>`, names.join(''))}</div>
        <div class="flex gap-2 flex-wrap items-center mt-2">${slots}<button class="px-btn" data-clear style="margin-left:auto">清空</button></div>
        ${groups}
        <div class="text-right mt-4"><button class="px-btn gold" data-ok>完成</button></div>`;
    };
    ed.innerHTML = '<div class="px-panel nw-small" data-box></div>';
    ed.addEventListener('click', e => {
      const add = e.target.closest('[data-add]'), rm = e.target.closest('[data-rm]');
      if (add && parts.length < 3 && !parts.includes(add.dataset.add)) parts.push(add.dataset.add);
      else if (rm) parts.splice(+rm.dataset.rm, 1);
      else if (e.target.closest('[data-clear]')) parts = [];
      else if (e.target.closest('[data-ok]') || e.target === ed) {
        setTitleParts(X.nw, parts); syncTitle(); X.saveNw(); ed.remove(); if (after) after(); return;
      } else return;
      draw();
    });
    document.body.appendChild(ed);
    draw();
  }

  function openBackpack(tab) {
    closeBag(); const qp = /** @type {any} */ (document.getElementById('nw-quests')); if (qp && qp._close) qp._close();
    const TABS = [['equip', '⚔', '裝備背包'], ['items', '🧪', '道具'], ['mats', '📦', '材料'], ['bp', '📜', '圖紙'], ['dex', '📖', '圖鑑'], ['mail', '✉', '信箱']].filter(t => !(lootOn() && t[0] === 'bp'));   // 掉裝備旗標開（預設）＝沒有打造，圖紙沒用了（老師 2026-12-17）
    const sheet = document.createElement('div');
    sheet.id = 'nw-bag'; sheet.className = 'nw-sheet fixed inset-0 z-[75] overflow-y-auto'; sheet.style.background = 'rgba(9,8,18,.9)';
    sheet.innerHTML = `<style>
      ${CARD_CSS}
      .bp-title{display:block;width:100%;text-align:center;padding:6px 8px;background:#0a0714;border:3px solid #6a5ab0;color:#fff;font-weight:900;cursor:pointer}
      .bp-title:hover{border-color:#ffd24a}
      .bp-cell{aspect-ratio:1;display:grid;place-items:center;background:#0e0b16;border:3px solid #2a2450;position:relative}
      .bp-cell.on{border-color:#e8b64c} [data-card] .bp-slot.on{cursor:pointer}
      .bp-cell.dark{overflow:visible}
    </style><div class="nwb-box"><div class="px-panel nw-big">
      <div class="flex items-center justify-between mb-3"><div class="px-title text-2xl">🎒 背包</div><button class="px-btn" data-bag-close>關閉（B）</button></div>
      <div class="flex gap-3 flex-wrap items-start">
        <div class="px-panel in" style="width:340px;max-width:100%;padding:12px" data-card></div>
        <div class="flex-1" style="min-width:min(280px,100%)"><div class="flex gap-2 flex-wrap mb-2">${TABS.map(([k, i, n]) => `<button class="px-btn" data-bag-tab="${k}" style="position:relative">${i} ${n}${k === 'mail' ? `<i data-bagdot style="display:${X.mailCount > 0 ? 'block' : 'none'};position:absolute;top:-5px;right:-5px;width:14px;height:14px;background:#d83a3a;border:2px solid #0a0714"></i>` : ''}</button>`).join('')}</div>
          <div class="px-panel in" style="min-height:360px" data-body></div></div></div></div></div>`;
    const slot = (k, n) => equipSlotHtml(X.nw, k, n); const wear = id => { if (!Object.values(X.nw.eq).includes(id)) best.forget(); doEquip(X.nw, id); bagSel = id; X.saveNw(); const fx = X.afterGear(); renderCard(); render('equip'); if (fx.note) toast(fx.note, 3600); };
    const best = mountBest({ X, sheet, redraw: () => { renderCard(); render(bagTab); } });
    const renderCard = () => {
      const c = sheet.querySelector('[data-card]');
      c.innerHTML = `<div class="text-center px-text" style="font-size:1.25em;font-weight:900">${escHtml(ME.name)}</div>
        ${X.cards() > 0 ? `<button class="px-btn mt-1" data-name-edit style="display:block;width:100%" title="名字會顯示在抓蟲榜上">✏ 改名字　用 1 張改名卡（有 ${X.cards()} 張）</button>`
          : '<p class="text-xs mt-1" style="color:#8a86b0">名字已經設定好了。想換名字，要用「改名卡」。</p>'}
        <button class="bp-title mt-1" data-title-edit title="點一下編輯稱號">${titleLine()}</button>
        <div class="flex gap-1 mt-1" style="align-items:stretch"><div class="text-center" data-bag-power style="flex:1;min-width:0;display:flex;flex-wrap:wrap;gap:0 6px;align-items:center;justify-content:center;background:#0a0714;border:3px solid #3a3070;padding:3px 6px;font-weight:900;color:#ffe9a8">總戰力 <b style="color:#ffd24a;font-size:1.7em;text-shadow:2px 2px 0 #000;letter-spacing:1px">${gearPower(X.nw)}</b></div><div data-best style="width:148px;flex:none"></div></div><div data-best-note></div>${flowText(X.nw) ? `<div class="px-text text-sm mt-1" data-bag-flow style="color:#8ec96b">裝備打法：${flowText(X.nw)}</div>` : ''}
        <div class="flex items-center justify-between gap-1 mt-3" style="padding-bottom:34px;position:relative"><div data-best-side style="position:absolute;right:0;bottom:34px;width:72px"></div>
          <div class="flex flex-col" style="gap:52px">${EQUIP_LEFT.map(([k, n]) => slot(k, n)).join('')}</div>
          <div class="px-img" data-hero style="background:#0e0b16;padding:6px;border:3px solid #0a0714"></div>
          <div class="flex flex-col" style="gap:52px;align-self:flex-start">${EQUIP_RIGHT.map(([k, n]) => slot(k, n)).join('')}</div>
        </div>
        <div class="flex gap-2 mt-2 flex-wrap justify-center"><button class="px-btn" data-bag-act="creator">💇 改造型</button>${lootOn() ? '<button class="px-btn" data-open-manual>📖 裝備手冊</button>' : ''}</div>
        <p class="text-xs mt-2" style="color:#aab0d8">${lootOn() ? '打贏魔物會掉裝備，穿上去角色會跟著變。' : stageOpen('2b') ? '到鐵匠鋪打造裝備，穿上去角色會跟著變。' : '頭盔、盔甲、護手、護腳要等鐵匠鋪開張才能穿，穿上去角色會跟著變。'}</p>`;
      X.mountSprites(c); best.draw();
      c.querySelector('[data-hero]').replaceChildren(PX.hero(X.myHero(), 5));
    };
    let bagTab = 'equip'; const render = t => {
      bagTab = t;
      sheet.querySelectorAll('[data-bag-tab]').forEach(b => b.setAttribute('aria-pressed', b.dataset.bagTab === t));
      const body = sheet.querySelector('[data-body]');
      body.innerHTML = bagBody(t);
      X.mountSprites(body); best.tab(t);
    };
    sheet.addEventListener('click', e => {
      if (e.target === sheet || e.target.closest('[data-bag-close]')) { closeBag(); return; }
      if (best.click(e)) return;
      const t = e.target.closest('[data-bag-tab]');
      if (t && t.dataset.bagTab === 'mail') { X.openMail(); return; }   // 信箱是獨立視窗，跟郵筒打開的是同一個
      if (t) { render(t.dataset.bagTab); return; }
      const dx = e.target.closest('[data-dex]');
      if (dx && dx.dataset.dex) { bagDex = dx.dataset.dex; render('dex'); X.sideEv('dex', { mk: bagDex }); return; }
      if (e.target.closest('[data-name-edit]')) { X.openRename(renderCard); return; }
      if (e.target.closest('[data-title-edit]')) { openTitleEditor(renderCard); return; }
      const so = e.target.closest('[data-sort]');
      if (so) { bagSort = so.dataset.sort; render('equip'); return; }
      const eq = e.target.closest('[data-equip]'); if (eq) { wear(eq.dataset.equip); if (e.detail === 0) { const nb = sheet.querySelector(`[data-equip="${bagSel}"]`); if (nb) nb.focus(); } return; }   // 鍵盤操作（Enter／空白鍵）重畫後把焦點放回同一格，不然要從頭 Tab
      const ws = e.target.closest('[data-card] .bp-slot.on'); if (ws && X.nw.eq[ws.dataset.slot]) { const fo = buildingOpen(X.nw, VILLAGE.buildings.find(b => b.id === 'forge')); openGearCard({ nw: X.nw, id: X.nw.eq[ws.dataset.slot], esc: escHtml, mount: X.mountSprites, canUp: fo, upNote: '鐵匠鋪還沒開', onWear: wear, onUp: id => { closeBag(); X.openForgeUI({ upId: id }); } }); return; }   // 人物欄點一格：跳出那件的裝備卡（老師 2026-12-21 定案 A+C）；強化＝到鐵匠鋪的強化頁、選好這件
      const it = e.target.closest('[data-item]');
      if (it) {   // 只有改名卡、兌換券能用；其他道具指著看說明
        if (it.dataset.item === 'renameCard') X.openRename(() => { renderCard(); render('items'); });
        else if (it.dataset.item === 'weaponVoucher') X.openVoucher(() => render('items'));
        return;
      }
      const a = e.target.closest('[data-bag-act]');
      if (a) { closeBag(); X.viewCreator(false); }
    });
    mountGearTip(sheet, () => X.nw, escHtml, X.mountSprites, c => bagTipHtml(X.nw, c, escHtml)); document.body.appendChild(sheet);
    sheet.addEventListener('contextmenu', e => { const c = e.target instanceof Element && e.target.closest('[data-equip]'); if (!c) return; e.preventDefault(); const t = sheet.querySelector('[data-gear-tip]'); if (t) t.hidden = true; const fo = buildingOpen(X.nw, VILLAGE.buildings.find(b => b.id === 'forge')); openGearCard({ nw: X.nw, id: c.dataset.equip, esc: escHtml, mount: X.mountSprites, canUp: fo, upNote: '鐵匠鋪還沒開', onWear: wear, onUp: id => { closeBag(); X.openForgeUI({ upId: id }); } }); });   // 右鍵：固定的裝備卡（詞條可以指著看）
    renderCard();
    render(tab || 'equip');
    X.introOnce('bag');
  }
  addEventListener('keydown', e => {
    const k = e.key.toLowerCase();
    if (/INPUT|TEXTAREA|SELECT/.test((e.target && e.target.tagName) || '') || X.root.classList.contains('hidden') || !X.nw) return;
    if (k === 'b' && ['hub', 'board', 'room'].includes(X.view)) { document.getElementById('nw-bag') ? closeBag() : openBackpack('equip'); }
    if (k === 'escape') { const ne = document.getElementById('nw-rename') || document.getElementById('nw-mail'); if (ne) { if (!ne.dataset.first) ne.remove(); return; } const nt = document.getElementById('nw-notice'); if (nt && nt._esc) { nt._esc(); return; } const te = document.getElementById('nw-title'); if (te) te.querySelector('[data-ok]').click(); else closeBag(); }
  });

  Object.assign(X, { syncTitle, openBackpack });
}
