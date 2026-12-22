/* 裝備卡（老師 2026-12-21 定案 A+C，設計稿 mock/gear-ui 的 ?v=AC、?v=ACworn）：全遊戲「一件裝備的詳情」都畫這一張，不要各畫各的。
   用在：背包格子滑鼠移上去（說明面板，沒有按鈕）、背包人物欄點一格（跳出卡片，有「穿上」「強化」）。
   要寫什麼數字在 core/gear/card.js（純函式、有單元測試）；這支只管畫。
   戰力放在圖示右邊資訊欄（金色大字）；升降＝換上去之後的總戰力差，全遊戲統一紅升綠降（變強紅 ▲、變弱綠 ▼；SPEC-GEAR-LOOP §2.6，老師 2026-12-22 確認）。
   詞條還沒有效果：槽數依品質顯示，空槽畫暗色虛線「尚未開放」。 */
import { gearCardModel, affixText } from '../core/gear/card.js';
import { gearDef, gearItem } from '../core/gear/items.js';
import { COLOR_NAME } from '../data/mats.js';
import { gearIcon, gearStars } from '../art/gear-icons.js'; import { plusHtml } from '../art/plus-tier.js';
import { spriteOf } from './forge.js'; import { affixOn } from '../core/gear/affix-flag.js'; import { affixRowHtml, emptyRowHtml, GC_AFFIX_CSS } from './gear-card-affix.js'; import { mountAffixTips } from './affix-tip.js';

/* 品質色亮、中、暗三階（中＝data/mats.js 的 COLOR_HEX）；bg 是卡片底（深色，不用純白） */
const Q = {
  gray: ['#d0d6dc', '#9aa3ad', '#586068', '#c4cad2', '#1c1b26'], green: ['#a8dc8c', '#6aa84f', '#2e5a22', '#8fcf72', '#12240f'],
  blue: ['#9fd0f6', '#3f9be0', '#1c4a7a', '#7fbcf0', '#0f1c33'], purple: ['#d6b4f4', '#a06ad8', '#4e2a7e', '#c9a0f0', '#1f1236'],
  orange: ['#ffc46a', '#e8701a', '#7a3208', '#ffa24a', '#2a1608'], gold: ['#fff2a8', '#ffe14d', '#8a6a10', '#ffe27a', '#26200a']
};
export const GEAR_CARD_CSS = `
${Object.entries(Q).map(([k, [hi, md, dk, tx, bg]]) => `.gq-${k}{--hi:${hi};--md:${md};--dk:${dk};--tx:${tx};--bg1:${bg}}`).join('')}
.gc{position:relative;width:340px;max-width:100%;background:var(--bg1);color:#f0eee8;border:4px solid #0a0714;box-shadow:inset 0 0 0 3px var(--md),inset 3px 3px 0 3px var(--hi),inset -3px -3px 0 3px var(--dk),0 4px 0 rgba(0,0,0,.5);padding:12px 13px;text-align:left;font-size:14px}
.gc svg{display:inline-block;vertical-align:middle;flex:none}
.gc-pwr{margin-top:5px;display:flex;align-items:baseline;gap:4px 8px;flex-wrap:wrap;border-top:2px dashed var(--dk);padding-top:4px}
.gc-pwr .lb{font-size:14px;font-weight:900;color:#ffe9a8}.gc-pwr .big{font-size:28px;line-height:1;font-weight:900;color:#ffd24a;text-shadow:2px 2px 0 #000;letter-spacing:1px}
.gc-pwr .ar{font-size:17px;font-weight:900;white-space:nowrap}.gc-pwr.up .ar{color:#ff6b5e}.gc-pwr.dn .ar{color:#6fcf6f}.gc-pwr .on{font-size:12px;color:#b8b4d8;font-weight:700}
.gc-stars{display:flex;gap:2px;justify-content:center;margin-bottom:6px}
.gc-nm{text-align:center;font-weight:900;font-size:18px;color:var(--tx);text-shadow:2px 2px 0 #000}
.gc-sub{text-align:center;font-size:12px;color:var(--hi);margin:2px 0 8px}
.gc-cap{display:inline-block;margin-left:6px;font-weight:900;color:#0a0714;background:var(--md);border:2px solid #0a0714;box-shadow:inset 2px 2px 0 var(--hi);padding:0 6px}
.gc-top{display:flex;gap:10px;border-top:3px solid var(--dk);padding-top:9px}
.gc-slot{width:80px;height:80px;flex:none;background:#0a0714;border:3px solid #0a0714;box-shadow:inset 0 0 0 2px var(--md),inset 2px 2px 0 2px var(--hi);display:flex;align-items:center;justify-content:center}
.gc-slot canvas{max-width:64px;max-height:64px;width:auto!important;height:auto!important}
.gc-req{font-size:12px;line-height:1.75;color:#b8b4d8}.gc-req b{color:#ffe9a8}
.gc-blk{border-top:3px dashed var(--dk);margin-top:8px;padding-top:7px}
.gc-chip{display:inline-block;font-weight:900;font-size:12px;padding:0 8px;border:2px solid #0a0714;color:#0a0714;margin-bottom:4px}
.gc-chip.base{background:#b8b4d8;box-shadow:inset 2px 2px 0 #e8e6f8}.gc-chip.enh{background:#6ad0ff;box-shadow:inset 2px 2px 0 #c8f0ff}
.gc-chip.pre{background:var(--md);box-shadow:inset 2px 2px 0 var(--hi)}.gc-chip.suf{background:var(--hi);box-shadow:inset 2px 2px 0 #fff}
.gc-vrow{display:flex;justify-content:space-between;align-items:center;gap:6px;font-weight:700;font-size:14px}
.gc-vrow .v b{font-size:18px;color:#fff}.gc-vrow .bs{font-size:12px;color:#b8b4d8}.gc-vrow .bs b{color:#e8e6f8}.gc-vrow .en{font-weight:900;color:#6ad0ff}
.gc-ln{display:flex;align-items:center;gap:8px;padding:4px 0;font-size:14px;font-weight:700;line-height:1.3}
.gc-ln .t{flex:1}.gc-ln .t small{display:block;font-size:11.5px;color:#9a96c0;font-weight:400}
.gc-ln.em{border:3px dashed #3a3070;background:#0a0714;color:#5a5690;padding:4px 8px;margin:3px 0;font-size:12.5px;justify-content:center}
.gc-rsv{border:3px dashed #2a2450;color:#4a4680;font-size:11px;text-align:center;padding:3px;margin-top:8px;font-weight:700}
.gc-btns{display:flex;gap:8px;margin-top:10px}.gc-btns .px-btn{flex:1}
.gc-btns .px-btn[disabled]{opacity:.55;cursor:default}
#nw-gear-card{position:fixed;inset:0;z-index:96;display:grid;place-items:center;padding:12px;background:rgba(9,8,18,.82);overflow-y:auto}${GC_AFFIX_CSS}`;
/** 只注入一次 */
export function ensureGearCardCss() {
  if (typeof document === 'undefined' || document.getElementById('nw-gear-card-css')) return;
  mountAffixTips();
  const st = document.createElement('style'); st.id = 'nw-gear-card-css'; st.textContent = GEAR_CARD_CSS; document.head.appendChild(st);
}

const ICON_OF = { weapon: 'atk', helm: 'hp', armor: 'def', gloves: 'def', boots: 'dodge' };
/* 戰力放在圖示右邊資訊欄：金色大字＋升降箭頭（紅變強、綠變弱，持平不畫）；穿在身上的那件寫「（穿著中）」不畫箭頭 */
const powerHtml = m => {
  const pw = m.power, cls = pw.mode === 'worn' ? 'worn' : pw.arrow === 'down' ? 'dn' : pw.arrow || 'eq';
  return `<div class="gc-pwr ${cls}" data-gc-power="${cls}"><span class="lb">戰力</span><span class="big" data-gc-pw>${pw.to}</span>${pw.mode === 'worn' ? '<span class="on">（穿著中）</span>' : pw.arrow ? `<span class="ar" data-gc-arrow="${pw.arrow}">${pw.text}</span>` : ''}</div>`;
};
const affixBlk = (b, kind, name, esc) => {
  const on = affixOn(), rows = (on ? Array.from({ length: Math.max(b.slots, b.list.length) }, (_, i) => i) : [0, 1]).map(i => { const a = b.list[i];
    if (a && on) return affixRowHtml(a, esc);
    return a ? `<div class="gc-ln">${gearIcon('combo', 2)}<div class="t">${esc(affixText(a))}<small>之後開放效果</small></div></div>` : emptyRowHtml(on ? kind : 'closed', on ? '空槽' : '尚未開放'); }).join('');
  return `<div class="gc-blk" data-gc-${kind}><span class="gc-chip ${kind}">${name} ${b.have}/${b.slots}</span>${rows}</div>`;
};

/**
 * 一張裝備卡。
 * @param {any} nw
 * @param {any} it
 * @param {(s: string) => string} esc
 * @param {{ buttons?: boolean, canUp?: boolean, upNote?: string }} [opts]
 * @returns {string}
 */
export function gearCardHtml(nw, it, esc, opts = {}) {
  ensureGearCardCss();
  const m = gearCardModel(nw, it); if (!m) return '';
  const af = m.affix, st = m.stat;
  const btns = opts.buttons ? `<div class="gc-btns"><button class="px-btn ${m.isWorn ? '' : 'gold'}" data-gc-wear="${esc(it.id)}" ${m.isWorn ? 'disabled' : ''}>${m.isWorn ? '已穿上' : '穿上'}</button><button class="px-btn" data-gc-up="${esc(it.id)}" ${opts.canUp ? '' : `disabled title="${esc(opts.upNote || '')}"`}>強化</button></div>` : '';
  return `<div class="gc gq-${m.c}" data-gear-card="${esc(it.id)}">
  <div class="gc-stars" data-gc-stars="${m.stars}" aria-label="強化 ${m.p}">${gearStars(m.stars)}</div>
  <div class="gc-nm">${esc(m.name)}${m.p ? ` (${plusHtml(m.p)})` : ''}</div>
  <div class="gc-sub">（${COLOR_NAME[m.c] || ''}色裝備・${m.slotName}）<span class="gc-cap" data-gc-cap>詞條 ${af.have}/${af.cap}</span></div>
  <div class="gc-top"><div class="gc-slot"><span class="px-img" data-sprite="${spriteOf(it.k, 4)}"></span></div>
   <div class="gc-req"><div>裝備等級 <b data-gc-lv>Lv ${m.lv}</b></div><div>部位　<b>${m.slotName}</b></div><div>強化　<b>${m.p}/${m.upMax}</b></div>${powerHtml(m)}</div></div>
  <div class="gc-blk"><div class="gc-vrow"><span class="gc-chip base">基底</span><span class="v">${gearIcon(ICON_OF[m.slot] || 'atk', 2)} ${st.label} <b data-gc-total>${st.total}</b></span></div>
   <div class="gc-vrow"><span class="bs">基底 <b>${st.base}</b></span><span><span class="gc-chip enh">強化</span> <span class="en">+${st.enh}</span></span></div>
   ${st.def != null ? `<div class="gc-vrow" data-gc-def><span class="bs">防禦</span><span class="v"><b>${st.def}</b></span></div>` : ''}</div>
  ${affixBlk(af.pre, 'pre', '前綴', esc)}${affixBlk(af.suf, 'suf', '後綴', esc)}
  ${affixOn() ? '' : '<div class="gc-rsv">之後開放</div>'}${btns}</div>`;
}

/**
 * 跳出一張卡（人物欄點一格）。點外面關閉；「穿上」「強化」交給呼叫端（沿用原本的穿上、鐵匠鋪強化）。
 * @param {{ nw: any, id: string, esc: (s: string) => string, mount: (el: HTMLElement) => void, canUp: boolean, upNote?: string, onWear: (id: string) => void, onUp: (id: string) => void }} o
 */
export function openGearCard(o) {
  const old = document.getElementById('nw-gear-card'); if (old) old.remove();
  const it = gearItem(o.nw, o.id); if (!it || !gearDef(it.k)) return;
  const ed = document.createElement('div'); ed.id = 'nw-gear-card';
  ed.innerHTML = gearCardHtml(o.nw, it, o.esc, { buttons: true, canUp: o.canUp, upNote: o.upNote });
  ed.addEventListener('click', e => {
    const t = /** @type {Element} */ (e.target);
    if (t === ed) { ed.remove(); return; }
    const w = t.closest('[data-gc-wear]:not([disabled])'), u = t.closest('[data-gc-up]:not([disabled])');
    if (w) { ed.remove(); o.onWear(it.id); } else if (u) { ed.remove(); o.onUp(it.id); }
  });
  document.body.appendChild(ed); o.mount(ed);
}

/**
 * 背包整張面板掛滑鼠與鍵盤焦點的說明面板：格子移上去就出這件的卡（沒有按鈕；點格子還是直接穿上）。事件委派，格子重畫也不用重掛。
 * @param {HTMLElement} sheet
 * @param {() => any} getNw
 * @param {(s: string) => string} esc
 * @param {(el: HTMLElement) => void} mount
 * @param {(cell: HTMLElement) => string|null} [other]  材料／道具格子的內容
 */
export function mountGearTip(sheet, getNw, esc, mount, other) {
  const tip = document.createElement('div'); tip.setAttribute('data-gear-tip', ''); tip.hidden = true;
  // 不吃滑鼠：蓋到的格子照樣指得到、點得到。跟著游標走（老師 2026-12-22「我要絲滑的手感」，做法同 Minecraft 的道具說明）
  tip.style.cssText = 'position:fixed;left:0;top:0;z-index:120;pointer-events:none;will-change:transform';
  sheet.appendChild(tip);
  /** @type {Element|null} */ let cur = null; let w = 0, h = 0;
  const hide = () => { tip.hidden = true; cur = null; };
  /* 優先放游標左邊（右邊還沒看的格子不會被蓋住），放不下才放右邊 */
  const place = (x, y) => {
    const left = x - w - 18 >= 4 ? x - w - 18 : Math.max(4, Math.min(innerWidth - w - 4, x + 18));
    tip.style.transform = `translate3d(${Math.round(left)}px,${Math.round(Math.max(4, Math.min(innerHeight - h - 4, y - 40)))}px,0)`;
  };
  const show = (cell, x, y) => {
    if (cell !== cur) {   // 同一格不重畫
      const nw = getNw(); let html = other ? other(cell) : null;
      if (html == null) { const it = gearItem(nw, cell.dataset.equip); if (!it || !gearDef(it.k)) { hide(); return; } html = gearCardHtml(nw, it, esc) + '<div style="margin-top:4px;padding:3px 8px;background:#12081e;border:2px solid #aab0d8;color:#e8ecff;font-size:12px;font-weight:900;text-align:center">按右鍵：固定這張卡，看詞條說明</div>'; }
      tip.innerHTML = html; tip.hidden = false; mount(tip); cur = cell; w = tip.offsetWidth; h = tip.offsetHeight;
    }
    place(x, y);
  };
  const cellOf = e => e.target instanceof Element ? e.target.closest('[data-equip],[data-mat],[data-item]') : null;
  const gap = e => e.target instanceof Element && e.target.matches('.fg-grid');   // 格子之間的小縫：框留著，不閃
  sheet.addEventListener('mousemove', e => { const c = cellOf(e); if (c) show(c, e.clientX, e.clientY); else if (cur && gap(e)) place(e.clientX, e.clientY); else hide(); });
  sheet.addEventListener('mouseleave', hide);
  sheet.addEventListener('focusin', e => { const c = cellOf(e); if (c && c.matches(':focus-visible')) { const r = c.getBoundingClientRect(); show(c, r.left, r.top + 40); } else hide(); });
  sheet.addEventListener('focusout', hide);
  sheet.addEventListener('wheel', hide, { passive: true });
  sheet.addEventListener('click', hide);
}
