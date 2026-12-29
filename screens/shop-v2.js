/* 新版商店（階段 '3t'，docs/SPEC-SHOP-V2.md）：一格一格的商品，點一格看詳情再買；多一個「稱號」分頁。
   舊畫面在 screens/shop.js（階段沒開時照舊）；材料、道具的清單與買法仍用那邊的 shopList／shopBuy，由它傳進來，兩檔不互相 import。 */
import { MAT_INFO, COLOR_HEX } from '../data/mats.js';
import { ITEM_DEFS } from '../data/shop.js';
import { WORD_ROWS_SHOP } from '../data/words-shop.js';
import { titleBuy } from '../core/economy/shop-title.js';
import { titleIcon } from '../art/shop-icons.js';
import { oneAtATime } from './busy-lock.js';

const TABS = [['mat', '材料'], ['item', '道具'], ['title', '稱號']];
const CSS = `
#nw-shop{background:rgba(9,8,18,.92);overflow:hidden}
.s2-wrap{height:100vh;height:100dvh;max-width:920px;margin:0 auto;padding:12px;display:flex}
.s2-shop{flex:1;min-width:0;min-height:0;display:flex;flex-direction:column;gap:10px}
.s2-top{display:flex;gap:8px;align-items:center;flex-wrap:wrap}
.s2-top .px-title{font-size:26px;margin-right:6px}
.s2-coins{margin-left:auto;font-weight:900;font-size:18px}
.s2-top [aria-pressed="true"]{background:#e8b64c;color:#2a1a00;text-shadow:none}
.s2-body{flex:1;min-height:0;display:grid;grid-template-columns:minmax(0,1fr) 290px;grid-template-rows:minmax(0,1fr);gap:10px}
.s2-grid{overflow:auto;display:grid;grid-template-columns:repeat(auto-fill,minmax(130px,1fr));grid-auto-rows:max-content;align-content:start;gap:8px}
.s2-cell{display:flex;flex-direction:column;align-items:center;gap:3px;font:inherit;color:inherit;cursor:pointer;text-align:center;min-width:0}
.px-panel.s2-cell[aria-selected="true"]{box-shadow:inset 0 0 0 3px #e8b64c;background:#2e2660}
.s2-pic{height:48px;display:grid;place-items:center}
.s2-pic canvas,.s2-pic img{image-rendering:pixelated}
.s2-pic .mat{width:48px;height:48px}.s2-pic .item{width:40px;height:40px}
.s2-name{font-weight:900;font-size:15px;line-height:1.25}
.s2-price{font-weight:900;color:#ffd98a;font-size:14px}
.s2-tag{font-size:12px;font-weight:900;min-height:17px;color:#aab0d8}
.s2-tag.no{color:#ff9a8a}.s2-tag.has{color:#9ee07a}
.s2-info{display:flex;flex-direction:column;gap:8px;min-width:0;overflow:auto}
.s2-info h2{margin:0;font-size:22px}
.s2-info p{margin:0;font-size:14px;line-height:1.5;color:#c8ccea}
.s2-nums{display:grid;grid-template-columns:auto 1fr;gap:4px 10px;margin:0;font-size:15px}
.s2-nums dt{color:#aab0d8}.s2-nums dd{margin:0;text-align:right;font-weight:900}
.s2-info .px-btn{margin-top:auto;font-size:18px;flex:none}
@media (max-width:640px){
  .s2-wrap{padding:6px}
  .s2-shop{padding:10px;gap:8px}
  .s2-top{gap:6px}
  .s2-top .px-title{font-size:22px}
  .s2-top .px-btn{padding:6px 10px;font-size:14px}
  .s2-top [data-shop-close]{margin-left:auto;order:1}
  .s2-coins{order:2;width:100%;margin:0;text-align:right;font-size:16px}
  .s2-body{grid-template-columns:minmax(0,1fr);grid-template-rows:minmax(0,1fr) auto;gap:8px}
  .s2-grid{grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}
  .s2-cell{padding:7px 3px}
  .s2-pic{height:40px}
  .s2-pic .mat{width:32px;height:32px}
  .s2-name{font-size:13px}
  .s2-info{gap:5px}
  .s2-info h2{font-size:18px}
  .s2-nums{grid-template-columns:auto 1fr auto 1fr;gap:2px 8px;font-size:13px}
}
`;
function css() {
  if (document.getElementById('nw-shop2-css')) return;
  const s = document.createElement('style'); s.id = 'nw-shop2-css'; s.textContent = CSS; document.head.appendChild(s);
}

const USE = { renameCard: '可以改一次名字。', protectStone: '強化快掉級時，幫你擋住。' };
const UNIT = { renameCard: '張', protectStone: '顆' };
let live = null;   // 現在開著的那一個新版商店的重畫：買到一半關掉再開，做完要換成新數字

/* ctx 同 openShop；fns＝{ shopList, shopBuy, gemCanvas } */
export function openShopV2(ctx, opts, fns) {
  css();
  const old = document.getElementById('nw-shop'); if (old) old.remove();
  const { PX, esc } = ctx;
  const st = { tab: TABS.some(t => t[0] === opts.tab) ? opts.tab : 'mat', sel: '', armed: false, busy: false };
  const NW = () => ctx.NW();
  const sheet = document.createElement('div');
  sheet.id = 'nw-shop'; sheet.className = 'nw-sheet fixed inset-0'; sheet.style.zIndex = 88;
  sheet.innerHTML = '<div class="s2-wrap"><div class="px-panel s2-shop" data-sh></div></div>';
  const host = sheet.querySelector('[data-sh]');

  /* 三個分頁的商品整理成同一種樣子：state ∈ ''|'coins'|'limit'|'own' */
  function goods() {
    const coins = NW().coins || 0;
    if (st.tab === 'title') return WORD_ROWS_SHOP.map(r => {
      const own = (NW().words || []).includes(r.id);
      return { id: r.id, kind: 'title', name: r.w, price: r.price, use: '好看用的詞，到背包換上。', state: own ? 'own' : coins < r.price ? 'coins' : '' };
    });
    return fns.shopList(NW(), ctx.now()).filter(x => (x.kind === 'item') === (st.tab === 'item')).map(x => ({
      id: x.id, kind: x.kind, color: x.color, price: x.price, have: x.have, left: x.left,
      name: x.kind === 'item' ? ITEM_DEFS[x.id].name : (MAT_INFO[x.id] || [x.id])[0],
      unit: UNIT[x.id] || (x.kind === 'ust' ? '顆' : '個'),
      use: x.kind === 'item' ? USE[x.id] : x.kind === 'ust' ? '強化時可以代替一部分材料。' : '強化裝備會用到。',
      leftLabel: x.kind === 'mat' ? `今天${x.color === 'gray' ? '灰' : '綠'}材料還能買` : '今天還能買',
      state: x.why
    }));
  }
  function picture(it) {
    if (it.kind === 'title') { const c = titleIcon(it.id, 6); c.className = 'mat'; c.dataset.icon = it.id; return c; }
    const kind = it.kind === 'item' ? 'item' : 'mat';
    let c = null;
    try { c = PX.canvas(kind, it.id, kind === 'item' ? 4 : 6); } catch (e) { /* 這個材料還沒有圖 */ }
    if (!c) c = fns.gemCanvas(COLOR_HEX[it.color] || COLOR_HEX.gray, 6, it.kind === 'ust');
    c.removeAttribute('style'); c.className = kind; c.dataset.icon = it.id;
    return c;
  }
  const TAG = { '': '', coins: '字元不夠', limit: '今天買完了', own: '已經有了' };
  const n = v => (v || 0).toLocaleString();

  function detail(it) {
    const coins = NW().coins || 0, after = it.state ? [] : [['買完剩', `${n(coins - it.price)} 字元`]];
    const rows = it.kind === 'title'
      ? [['價錢', `${n(it.price)} 字元`], ['我的字元', n(coins)], ...after, ...(it.state === 'own' ? [] : [['可以買', '1 次']])]
      : [['現在有', `${it.have} ${it.unit}`], ['價錢', `${n(it.price)} 字元`], ...after, [it.leftLabel, `${it.left} ${it.unit}`]];
    const label = it.state === 'coins' ? `還差 ${n(it.price - coins)} 字元` : TAG[it.state];
    const btn = it.state ? `<button class="px-btn" disabled data-why="${it.state}">${label}</button>`
      : `<button class="px-btn gold" data-buy="${it.id}" ${st.busy ? 'disabled' : ''}>${it.kind !== 'title' ? `買 1 ${it.unit}` : st.armed ? '再按一次就買' : '買下來'}</button>`;
    return `<h2 class="px-title">${esc(it.name)}</h2><p>${esc(it.use)}</p><dl class="s2-nums">${rows.map(r => `<dt>${r[0]}</dt><dd>${r[1]}</dd>`).join('')}</dl>${btn}`;
  }
  /* 整塊重畫會讓焦點掉回 body，鍵盤玩家就得從村莊一路 Tab 回來。只接回原本在商店裡的焦點，別處（彈窗）的不搶 */
  const keyOf = el => (!el || !sheet.contains(el) ? '' : el.dataset.tab ? `[data-tab="${el.dataset.tab}"]` : el.dataset.cell ? `[data-cell="${el.dataset.cell}"]`
    : el.hasAttribute('data-shop-close') ? '[data-shop-close]' : el.closest('[data-info]') ? '[data-info] .px-btn' : '');
  function refocus(key) {
    if (!key) return;
    const el = host.querySelector(key);
    (el && !el.disabled ? el : host.querySelector(`[data-cell="${st.sel}"]`))?.focus({ preventScroll: true });   // 買完按鈕停用了就回到那一格
  }
  function render(lost = '') {   // lost＝按鈕停用時掉了焦點，事先記下的位置
    const a = document.activeElement, key = a === document.body ? lost : keyOf(a);
    const list = goods(), it = list.find(x => x.id === st.sel) || list[0];
    st.sel = it ? it.id : '';
    const oldGrid = host.querySelector('.s2-grid'), top = oldGrid && oldGrid.dataset.of === st.tab ? oldGrid.scrollTop : 0;
    host.innerHTML = `<div class="s2-top"><div class="px-title">商店</div>
        ${TABS.map(([k, t]) => `<button class="px-btn" data-tab="${k}" aria-pressed="${k === st.tab}">${t}</button>`).join('')}
        <span class="s2-coins px-text">字元 <b data-coins>${n(NW().coins)}</b></span>
        <button class="px-btn" data-shop-close>關閉</button></div>
      <div class="s2-body"><div class="s2-grid" data-of="${st.tab}">${list.map(x => `<button class="px-panel in s2-cell" data-cell="${x.id}" aria-selected="${x.id === st.sel}">
          <span class="s2-pic"></span><span class="s2-name">${esc(x.name)}</span><span class="s2-price">${n(x.price)} 字元</span><span class="s2-tag ${x.state === 'coins' ? 'no' : x.state === 'own' ? 'has' : ''}">${TAG[x.state]}</span></button>`).join('')}</div>
        <div class="px-panel in s2-info" data-info>${it ? detail(it) : ''}</div></div>`;
    const grid = host.querySelector('.s2-grid');
    grid.scrollTop = top;
    list.forEach((x, i) => grid.children[i].querySelector('.s2-pic').appendChild(picture(x)));
    refocus(key);
  }

  /* 跟舊畫面同一把鎖（'shop'）：關掉重開、換畫面再按都不會扣兩次。先讀雲端，再用最新的存檔判斷 */
  const buy = oneAtATime('shop', ctx.toast, async (id, isTitle) => {
    st.busy = true;
    const held = keyOf(document.activeElement);
    host.querySelectorAll('[data-buy]').forEach(b => { b.disabled = true; });
    try {
      if (ctx.sync) await ctx.sync();
      const r = isTitle ? titleBuy(NW(), id) : fns.shopBuy(NW(), id, ctx.now());
      if (!r.ok) ctx.toast(r.why === 'limit' ? '今天買完了，明天再來！' : r.why === 'coins' ? '字元還不夠喔。' : r.why === 'owned' ? '這個你已經有了。' : '這個現在買不到。', 2400);
      else {
        Object.assign(NW(), r.nw);
        const saved = ctx.saveNow();   // 後面這幾行不能等寫完才做：等的時候換人，會算到下一位身上
        const title = isTitle && WORD_ROWS_SHOP.find(x => x.id === id);
        /* 稱號不算「買材料」的支線，所以不發 buy 事件 */
        if (!isTitle && ctx.event) ctx.event('buy', { c: MAT_INFO[id] && !id.startsWith('ust_') ? MAT_INFO[id][1] : '', id });
        const fx = ctx.after ? ctx.after() : null;
        ctx.toast(title ? `買到稱號「${title.w}」了！到背包換上。` : `買到了 ${ITEM_DEFS[id] ? ITEM_DEFS[id].name : (MAT_INFO[id] || [id])[0]} ×1！`, 2200);
        if (fx && fx.note) setTimeout(() => ctx.toast(fx.note, 3600), 2300);
        await saved; }
    } catch (e) {
      console.warn('商店購買失敗', e); if (e.code !== 'switched') ctx.toast('買東西失敗了，再試一次。', 2400);
    }
    st.busy = false;
    if (document.getElementById('nw-shop') === sheet) render(held); else if (document.getElementById('nw-shop')) live?.();
  });

  sheet.addEventListener('click', e => {
    if (e.target === sheet || e.target.closest('[data-shop-close]')) { close(); return; }
    const t = e.target.closest('[data-tab]'); if (t) { st.tab = t.dataset.tab; st.sel = ''; st.armed = false; render(); return; }
    const c = e.target.closest('[data-cell]'); if (c) { st.sel = c.dataset.cell; st.armed = false; render(); return; }
    const b = e.target.closest('[data-buy]'); if (!b || b.disabled) return;
    if (st.tab !== 'title') { buy(b.dataset.buy, false); return; }
    /* 稱號不能退，所以要按兩次；手滑的連點兩下（detail 2）不算第二次 */
    if (!st.armed) { st.armed = true; render(); } else if (e.detail < 2) { st.armed = false; buy(b.dataset.buy, true); }
  });
  /* 按住 Enter 會連續觸發按鈕；焦點接回購買鍵以後，不擋就等於按住就買走 */
  sheet.addEventListener('keydown', e => { if (e.key === 'Enter' && e.repeat) e.preventDefault(); });
  const onKey = e => { if (e.key === 'Escape' && document.getElementById('nw-shop') === sheet) close(); };
  addEventListener('keydown', onKey);
  function close() { removeEventListener('keydown', onKey); sheet.remove(); if (opts.onClose) opts.onClose(); }
  document.body.appendChild(sheet);
  render(); live = () => render();
  return { close, state: st, el: sheet };
}
