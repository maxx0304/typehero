/* 鐵匠鋪（打造、強化）與背包裡的裝備／材料／圖紙分頁（docs/SPEC-STAGE2.md §3.6、§3.7、§3.11）。
   這支只管畫面與按鈕；怎麼扣材料、強化成本、戰力都在 nw-data.js（純函式，node 測得到）。
   跟 newworld.js 的關係：newworld.js 傳進來 ctx（存檔、提示、同步雲端存檔、任務檢查），這裡不碰全域狀態。
   ctx：{ PX, NW(), save(), saveNow(), toast, esc, sync(), after(), fast } */
import { stageOpen } from '../core/util/flags.js'; import { ensureGlowCss } from '../art/gear-glow.js'; import { lootOn } from '../core/gear/formula.js'; import { renderSalvage } from './salvage.js'; import { renderReforge } from './reforge.js'; import { reforgeOn } from '../core/gear/reforge.js'; import { isUst } from '../core/gear/ust.js';
import { MONSTERS } from '../data/monsters.js'; import { lvTag } from '../core/gear/show-lv.js';
import { REGIONS } from '../data/regions.js';
import { COLOR_NAME, COLOR_HEX, MAT_INFO } from '../data/mats.js';
import { GEAR_DEFS, GEAR_SLOTS, GEAR_MAX } from '../data/gear.js'; import { upMax } from '../data/enhance.js'; import { enhPanel, enhResult, ensureEnhCss, stoneOn } from './forge-enh.js'; import { nearFull } from '../data/loot-balance.js';
import { GIFT_WEAPONS } from '../data/weapons.js';
import {
  gearDef, gearItem, equippedItem, itemName, itemText, itemValue, itemPower, valueText, slotValue, colorRank,
  defColors
} from '../core/gear/items.js';
import { slotNote } from '../core/gear/stats.js'; import { powerLine, arrowOf } from '../core/gear/power-view.js'; import { arrowHtml, powerNumHtml } from './power-ui.js';
import {
  craftCheck, craftList, doCraft, upCheck, doUpgradeX, doEquip, gearPower
} from '../core/gear/forge.js';
import { usedText } from '../core/gear/materials.js';
import { plusHtml, itemNameHtml } from '../art/plus-tier.js'; import { mountSprites, darkDots } from '../art/card.js'; import { matIco } from './mat-icon.js'; import { UST_ID } from '../data/ust.js'; const COIN_IC = '<span style="display:inline-block;width:16px;height:16px;border-radius:50%;background:#ffd24a;border:2px solid #c8901c;box-sizing:border-box"></span>';

const CSS = `
#nw-forge{background:rgba(9,8,18,.92)}
.fg-wrap{max-width:980px;margin:0 auto;padding:12px}
.fg-top{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:10px}
.fg-body{display:grid;grid-template-columns:minmax(280px,420px) 1fr;gap:16px;align-items:start}.fg-shell .fg-big{min-height:200px}.fg-shell .fg-list,.fg-shell .fg-cells{max-height:calc(100vh - 190px);overflow-y:auto;padding:3px}
@media (max-width:720px){.fg-body{grid-template-columns:1fr}.fg-list{display:flex!important;overflow-x:auto;gap:8px!important}.fg-list>*{flex:none;min-width:170px}}
.fg-list{display:grid;gap:6px;max-height:60vh;overflow-y:auto;padding-right:4px}
.fg-row{display:flex;align-items:center;gap:8px;padding:6px 8px;background:#141030;border:3px solid #3a3070;cursor:pointer;font-weight:800;color:#fff;text-align:left;font-family:inherit;font-size:1em}
.fg-row:hover{border-color:#ffd24a}
.fg-row.on{border-color:#e8b64c;background:#231d55}
.fg-row.can{box-shadow:0 0 0 2px #ffd24a66}
.fg-row.dim{opacity:.62}
.fg-row .fg-spark{margin-left:auto;color:#ffd24a;animation:fgBlink 1s steps(2) infinite}
@keyframes fgBlink{50%{opacity:.25}}
.fg-sq{display:inline-block;width:12px;height:12px;border:2px solid #0a0714;flex:none}
.fg-big{display:grid;place-items:center;min-height:110px;background:#0e0b16;border:3px solid #0a0714;margin-bottom:8px;position:relative}
.fg-big.hit{animation:fgHit .3s steps(3) 3}
@keyframes fgHit{0%{transform:translateY(0)}50%{transform:translateY(8px) scale(.96)}100%{transform:translateY(0)}}
.fg-big.flash{animation:fgFlash .9s steps(6)}
.fg-big.gold{animation:fgGold 1.2s steps(8)}
@keyframes fgFlash{0%,100%{background:#0e0b16}30%{background:#fff7c8}60%{background:#6aa84f}}
@keyframes fgGold{0%,100%{background:#0e0b16}25%,75%{background:#ffe27a}50%{background:#fff}}
.fg-mats{display:grid;gap:4px;margin:8px 0}
.fg-mrow{display:flex;justify-content:space-between;gap:8px;padding:3px 8px;background:#141030;border:2px solid #2a2450;font-weight:800}
.fg-mrow>span{display:flex;align-items:center;gap:6px}.fg-mrow.bad{border-color:#d85a4a;color:#ffb0a0}
.fg-chip{display:inline-block;margin:2px 4px 2px 0;padding:1px 8px;background:#0a0714;border:2px solid #6a5ab0;color:#fff;font-weight:800;cursor:pointer;font-family:inherit}
.fg-chip.on{border-color:#ffd24a}
.fg-tab[aria-pressed="true"]{outline:3px solid #ffd24a}
.fg-cells{display:grid;grid-template-columns:repeat(auto-fill,minmax(64px,1fr));gap:6px}
.fg-cell{position:relative;aspect-ratio:1;display:grid;place-items:center;background:#0e0b16;border:3px solid #2a2450;cursor:pointer;padding:0}
.fg-cell canvas{max-width:80%;max-height:80%;width:auto!important;height:auto!important}
.fg-cell.on{box-shadow:0 0 0 3px #ffd24a}
.fg-cell.dim{opacity:.4;filter:grayscale(1)}
.fg-cell .fg-dot{position:absolute;right:3px;bottom:3px;width:10px;height:10px;border:2px solid #0a0714}.fg-cell .fg-lv{position:absolute;left:3px;bottom:1px;font-style:normal;font-weight:900;font-size:11px;color:#e8e8f0;text-shadow:1px 1px 0 #000,-1px -1px 0 #000,1px -1px 0 #000,-1px 1px 0 #000}
.fg-cell .fg-up{position:absolute;right:3px;top:1px;font-weight:900;font-size:12px;color:#f0eee8;text-shadow:1px 1px 0 #000,-1px -1px 0 #000,1px -1px 0 #000,-1px 1px 0 #000;font-style:normal}
.fg-cell .fg-wear{position:absolute;left:3px;top:1px;font-size:11px;font-weight:900;color:#8ec96b;text-shadow:1px 1px 0 #000}
.fg-cell.dark{overflow:visible}
/* 背包格子（傳統 RPG）：固定欄數、每格正方形，空格也畫出來。欄數 10 或 6 都能整除 60 格，最後一列一定是滿的；
   用容器寬度而不是視窗寬度判斷，因為人物卡擠在旁邊時右邊那塊會比視窗窄很多 */
.fg-wrap{container-type:inline-size}
.fg-grid{display:grid;grid-template-columns:repeat(var(--n,10),minmax(0,1fr));gap:4px;--n:10}
@container (max-width:439px){.fg-grid{--n:6}}
.fg-grid .fg-cell{border-width:3px;box-shadow:inset 0 0 0 2px #0a0714,inset 0 -4px 0 rgba(0,0,0,.35)}
.fg-grid .fg-cell .px-img{display:grid;place-items:center;line-height:0;width:100%;height:100%}
.fg-grid .fg-cell:hover{filter:brightness(1.25)}
.fg-grid .fg-cell:focus-visible{outline:3px solid #fff;outline-offset:1px;z-index:1}
.fg-grid .fg-cell.sel{box-shadow:inset 0 0 0 2px #fff,inset 0 -4px 0 rgba(0,0,0,.35)}
.fg-grid .fg-cell.on{box-shadow:0 0 0 2px #8ec96b,inset 0 0 0 2px #0a0714}
.fg-grid .fg-cell.on.sel{box-shadow:0 0 0 2px #8ec96b,inset 0 0 0 2px #fff}
.fg-empty{aspect-ratio:1;background:#0a0814;border:3px solid #1d1840;box-shadow:inset 0 3px 0 rgba(0,0,0,.45)}
@media (max-width:720px){#nw-forge .fg-top .px-btn{min-height:44px}}
/* 窄手機：第一行標題、字元、手冊、關閉，第二行分頁（::after 強迫換行），不然標題列會折成四行 */
@media (max-width:480px){#nw-forge .fg-top{gap:4px}#nw-forge .fg-top .px-btn{padding:4px 8px;font-size:14px}#nw-forge .fg-top .px-title{font-size:1.15em!important}#nw-forge .fg-top .px-text{font-size:14px;white-space:nowrap}
#nw-forge .fg-top .fg-tab{order:2}.fg-top::after{content:'';order:1;flex-basis:100%}.fg-top .fg-more{display:none}}
@media (prefers-reduced-motion:reduce){.fg-big.hit,.fg-big.flash,.fg-big.gold,.fg-row .fg-spark{animation:none}}
`;
function css() {
  if (document.getElementById('nw-forge-css')) return;
  const st = document.createElement('style'); st.id = 'nw-forge-css'; st.textContent = CSS; document.head.appendChild(st);
}

const sq = c => `<span class="fg-sq" style="background:${COLOR_HEX[c] || '#888'}"></span>`;
const SLOT_NAME = Object.fromEntries(GEAR_SLOTS);
/* 一件裝備（或一種裝備）的圖示：武器用 28×28 的武器圖、其他用 16×16 的裝備圖。mountSprites 負責換成 canvas */
export const spriteOf = (key, scale = 3) => {
  const d = gearDef(key);
  return d && d.slot === 'weapon' ? `weapon:${d.wk}:${Math.max(2, scale - 1)}` : `gear:${key}:${scale}`;
};
const sprite = (key, scale) => `<span class="px-img" data-sprite="${spriteOf(key, scale)}"></span>`;
/* 某一格的數字說明；這件的 +0 版本 */
const specText = (d, c, p) => valueText(d.slot, slotValue(d.slot, c, p, d.fixed ? d.fixed.atk : null));

/* ───────────────────────── 鐵匠鋪 ───────────────────────── */
/* 「處理中」要跨視窗記：等雲端時關掉鐵匠鋪再開、再按，不然會扣兩次。live＝現在開著的那一個的重畫 */
const gate = { busy: false }; let live = null;
export function openForge(ctx, opts = {}) {
  css();
  const old = document.getElementById('nw-forge'); if (old) old.remove();
  const { PX, esc } = ctx;
  const st = { tab: opts.tab || (lootOn() ? 'up' : 'make'), pick: null, prefer: [], upId: opts.upId || null, get busy() { return gate.busy; }, set busy(v) { gate.busy = v; }, msg: '' };
  if (st.tab === 'reforge' && !reforgeOn()) st.tab = 'up';
  const NW = () => ctx.NW();
  const sheet = document.createElement('div');
  sheet.id = 'nw-forge'; sheet.className = 'nw-sheet fixed inset-0 overflow-y-auto'; sheet.style.zIndex = 88;
  sheet.innerHTML = '<div class="px-panel nw-big fg-shell" data-fg></div>';
  const host = sheet.querySelector('[data-fg]');

  const entries = () => craftList(NW()).flatMap(x => x.vers.map(v => ({ key: x.key, def: x.def, c: v.c, ck: v.ck, can: v.ck.ok })))
    .sort((a, b) => (b.can ? 1 : 0) - (a.can ? 1 : 0));
  const pickKey = e => e.key + ':' + e.c;
  const curEntry = list => list.find(e => pickKey(e) === st.pick) || list[0] || null;

  function head() {
    const nw = NW();
    return `<div class="fg-top">
      <div class="px-title" style="font-size:1.6em">⚒ 鐵匠鋪</div>
      ${lootOn() ? '' : `<button class="px-btn fg-tab" data-tab="make" aria-pressed="${st.tab === 'make'}">⚒ 打造</button>`}
      <button class="px-btn fg-tab" data-tab="up" aria-pressed="${st.tab === 'up'}">✨ 強化</button>${reforgeOn() ? `<button class="px-btn fg-tab" data-tab="reforge" aria-pressed="${st.tab === 'reforge'}">💎 重新打磨</button>` : ''}${lootOn() ? `<button class="px-btn fg-tab" data-tab="salvage" aria-pressed="${st.tab === 'salvage'}">♻ 分解</button>` : ''}
      <span class="px-text" style="margin-left:auto;font-weight:900">🪙 <b data-coins>${nw.coins.toLocaleString()}</b> 字元</span>
      ${lootOn() ? '<button class="px-btn" data-open-manual aria-label="裝備手冊">📖<span class="fg-more"> 裝備手冊</span></button>' : ''}<button class="px-btn" data-forge-close>關閉</button></div>`;
  }

  /* 等雲端或動畫的時候學生可能切了分頁、關掉或重開：做完不蓋掉別頁，改成把現在看的那一頁照原本的選擇重畫（費用、件數才是新的） */
  const away = tab => st.tab !== tab || !host.isConnected;
  const redraw = () => {
    if (!host.isConnected) { if (live !== redraw && live) live(); return; }
    const box = () => [sheet, host, host.querySelector('[data-list]')], y = box().map(x => (x ? x.scrollTop : 0));
    render(); box().forEach((x, i) => { if (x) x.scrollTop = y[i]; });
  };
  const paint = (tab, draw) => (away(tab) ? redraw() : draw());
  const say = (tab, m) => { if (!away(tab)) st.msg = m; };
  /* 沒做成：還在那一頁就寫在畫面上，走開了用提示講 */
  const fail = (tab, what, why, moved) => { if (moved || away(tab)) ctx.toast(`${what}沒有做成：${why}沒有扣字元和材料。`, 4000); else st.msg = why; };
  const taken = () => { if (st.busy) ctx.toast('上一次還在處理中，請等一下再按。'); return st.busy; };

  /* ── 打造 ── */
  function matRows(ck) {
    const rows = [];
    const rec = ck.rec;
    if (rec.mats) rec.mats.forEach(([id, n]) => {
      const have = (NW().mats[id]) || 0, ok = have >= n, nm = (MAT_INFO[id] || [id, 'gray']);
      rows.push(`<div class="fg-mrow ${ok ? '' : 'bad'}"><span>${matIco(id, nm[1])} ${esc(nm[0])}</span><b>${have}/${n} ${ok ? '✅' : '❌'}</b></div>`);
    });
    if (rec.any) {
      const [col, n] = rec.any, pk = ck.any, ok = pk.ok;
      rows.push(`<div class="fg-mrow ${ok ? '' : 'bad'}"><span>${sq(col)} 任意${COLOR_NAME[col]}色材料</span><b>${pk.have}/${n} ${ok ? '✅' : '❌'}</b></div>`);
    }
    const ok = NW().coins >= rec.coins;
    rows.push(`<div class="fg-mrow ${ok ? '' : 'bad'}"><span>🪙 字元</span><b>${NW().coins}/${rec.coins} ${ok ? '✅' : '❌'}</b></div>`);
    return rows.join('');
  }
  function swapChips(pk) {
    if (!pk || !pk.cand || pk.cand.length < 2) return '';
    const first = Object.keys(pk.use)[0];
    return `<div class="text-sm px-text" style="margin-top:4px">會用掉：<b data-uses>${esc(usedText(pk.use))}</b>　<span style="color:#aab0d8">想換成別種，點一下：</span><br>${pk.cand.map(c => `<button class="fg-chip ${c.id === first ? 'on' : ''}" data-prefer="${c.id}">${esc(MAT_INFO[c.id][0])} ${c.have}</button>`).join('')}</div>`;
  }
  function progress(ck) {
    const rec = ck.rec; let need = 0, got = 0;
    (rec.mats || []).forEach(([id, n]) => { need += n; got += Math.min(n, NW().mats[id] || 0); });
    if (rec.any) { need += rec.any[1]; got += Math.min(rec.any[1], ck.any.have); }
    need += 1; got += Math.min(1, NW().coins / rec.coins);
    return Math.round(got / need * 100);
  }
  function renderMake() {
    const list = entries(), e0 = curEntry(list);
    st.pick = e0 ? pickKey(e0) : null;
    const nw = NW();
    /* 列表用預設的材料順序判斷「做不做得出來」；右邊這件要照孩子點的順序（st.prefer）重算 */
    const e = e0 && Object.assign({}, e0, { ck: craftCheck(nw, e0.key, e0.c, st.prefer) });
    const listHtml = list.map(x => `<button class="fg-row ${x.can ? 'can' : 'dim'} ${pickKey(x) === st.pick ? 'on' : ''}" data-craft="${pickKey(x)}">${sq(x.c)}<span>${esc(x.def.name)}</span>${x.can ? '<span class="fg-spark">✨</span>' : ''}</button>`).join('')
      || '<p class="px-text">還沒有圖紙。打倒魔物有機會掉圖紙。</p>';
    let right = '<p class="px-text">左邊選一張圖紙。</p>';
    if (st.result) right = resultHtml();
    else if (e) {
      const { def, c, ck } = e, slot = def.slot;
      const pw = ck.ok ? '' : '';
      const cur = equippedItem(nw, slot);
      right = `<div class="px-panel in">
        <div class="fg-big" data-big>${sprite(e.key, slot === 'weapon' ? 5 : 6)}</div>
        <div class="px-title" style="font-size:1.35em">${esc(def.name)} <span style="font-size:.7em">${sq(c)} ${COLOR_NAME[c]}色</span> <small style="color:#aab0d8;font-size:.55em">${SLOT_NAME[slot]}</small></div>
        <div class="px-text" style="font-weight:800">${specText(def, c, 0)}　戰力 ${powerNumHtml(itemPower({ c, p: 0 }), 18)}</div>
        <div class="text-sm" style="color:#ffd98a;margin-top:2px">${esc(slotNote(slot))}</div>
        <div class="fg-mats">${matRows(ck)}</div>
        ${ck.rec.any ? swapChips(ck.any) : ''}
        ${ck.ok ? '' : `<div class="px-bar ok" style="margin:6px 0"><i style="width:${progress(ck)}%"></i></div>`}
        <div style="margin-top:8px"><button class="px-btn gold" data-do-craft style="padding:12px 28px;font-size:1.1em" ${ck.ok ? '' : 'disabled'}>${ck.ok ? '⚒ 打造！' : esc(lackText(ck))}</button></div>
        ${st.msg ? `<p class="text-sm mt-2" style="color:#ffb0a0">${esc(st.msg)}</p>` : ''}
        <p class="text-xs mt-2" style="color:#aab0d8">打造一定會成功。做出來是 +0，之後可以強化。</p></div>`;
    }
    host.innerHTML = head() + `<div class="fg-body"><div class="fg-list" data-list>${listHtml}</div><div data-right>${right}</div></div>`;
    mountSprites(PX, host);
  }
  const lackText = ck => ck.blocked ? ck.why : ck.lack && ck.lack.length
    ? '還差 ' + ck.lack.map(l => l.what === '字元' ? `${l.short} 字元` : `${l.short} 個${l.what}`).join('、')
    : (ck.why || '現在不能做');

  function resultHtml() {
    const r = st.result, it = r.it, d = gearDef(it.k);
    const pl = powerLine(NW(), it), gain = pl.deltaTotal;   // 穿上去之後總戰力的升降（紅變強、綠變弱）
    return `<div class="px-panel in text-center" data-result>
      <div class="px-title" style="font-size:1.6em">🎉 打造完成！</div>
      <div class="fg-big flash" style="margin:8px auto;max-width:240px">${sprite(it.k, d.slot === 'weapon' ? 5 : 6)}</div>
      <div class="px-title" style="font-size:1.3em">${itemNameHtml(it, esc)} ${sq(it.c)} <small style="color:#aab0d8">${lvTag(it)}</small></div>
      <div class="px-text" style="font-weight:800">${esc(itemText(it))}　戰力 ${powerNumHtml(pl.power, 20)}</div>
      <p class="px-text mt-2" style="font-size:1.05em" data-craft-pw>要穿上嗎？${pl.arrow ? `<br>穿上後總戰力 ${arrowHtml(pl.arrow, pl.text, 20)}${pl.arrow === 'up' ? '！' : '（比現在弱）'}` : ''}</p>
      <div class="flex gap-2 justify-center mt-3 flex-wrap"><button class="px-btn ${gain > 0 ? 'gold' : ''}" data-wear="${it.id}" style="padding:10px 26px">穿上</button><button class="px-btn" data-keep>先放背包</button></div></div>`;
  }

  async function onCraft() {
    if (taken()) return;
    st.busy = true; const still = ctx.hold && ctx.hold();   // 敲打動畫那 0.9 秒也可能換人
    try {
      await ctx.sync();
      const list = entries(), e = curEntry(list);
      if (!e) return;
      const ck = craftCheck(NW(), e.key, e.c, st.prefer);
      if (!ck.ok) { fail('make', '打造', '材料或字元變少了，可能在別的視窗用掉了。再看看夠不夠。'); paint('make', renderMake); return; }
      say('make', '');
      const big = host.querySelector('[data-big]');
      if (big && !ctx.fast) { big.classList.add('hit'); await new Promise(r => setTimeout(r, 900)); } if (still && !still()) return;
      const it = doCraft(NW(), e.key, e.c, st.prefer, ctx.now ? ctx.now() : Date.now());
      if (!it) { paint('make', renderMake); return; }
      ctx.save(); ctx.saveNow();
      st.prefer = [];
      st.result = { it };
      if (ctx.event) ctx.event('craft', { k: it.k });
      const fx = ctx.after ? ctx.after() : null;
      paint('make', renderMake);
      if (fx && fx.note) ctx.toast(fx.note, 3600);
    } finally { st.busy = false; }
  }
  function onWear(id) {
    doEquip(NW(), id); ctx.save(); ctx.saveNow();
    const fx = ctx.after ? ctx.after() : null;
    st.result = null; renderMake();
    ctx.toast('穿上了！', 1800);
    if (fx && fx.note) setTimeout(() => ctx.toast(fx.note, 3600), 1900);
  }

  /* ── 強化 ── */
  const sortedItems = () => {
    const nw = NW(), worn = new Set(Object.values(nw.eq || {}).filter(Boolean));
    return nw.gear.filter(g => gearDef(g.k)).slice().sort((a, b) => (worn.has(b.id) ? 1 : 0) - (worn.has(a.id) ? 1 : 0) || itemPower(b) - itemPower(a));
  };
  function renderUp() {
    const nw = NW(), items = sortedItems();
    if (!items.find(g => g.id === st.upId)) st.upId = (nw.eq && nw.eq.weapon) || (items[0] && items[0].id) || null;
    const worn = new Set(Object.values(nw.eq || {}).filter(Boolean));
    const cells = items.map(g => `<button class="fg-cell ${g.id === st.upId ? 'on' : ''}" data-up-item="${g.id}" style="border-color:${COLOR_HEX[g.c]}" title="${esc(itemName(g))}">${sprite(g.k, 3)}<i class="fg-lv">${lvTag(g)}</i>${g.p ? `<i class="fg-up">${plusHtml(g.p)}</i>` : ''}${worn.has(g.id) ? '<span class="fg-wear">穿</span>' : ''}</button>`).join('');
    const it = gearItem(nw, st.upId), d = it && gearDef(it.k), ck = it && upCheck(nw, it.id, st.prefer);
    let right = '<p class="px-text">還沒有裝備。</p>';
    if (it && d) {
      ensureEnhCss(); const maxed = it.p >= upMax(), pl0 = n => (n ? plusHtml(n) : '+0');
      const nxt = maxed ? null : slotValue(d.slot, it.c, it.p + 1, d.fixed ? d.fixed.atk : null);      const pwA = itemPower(it), pwB = maxed ? pwA : itemPower(Object.assign({}, it, { p: it.p + 1 })), pwAr = arrowOf(pwA, pwB);   // 這件強化前後的戰力
      const cost = ck.cost;
      right = `<div class="px-panel in text-center">
        <div class="fg-big" data-big>${sprite(it.k, d.slot === 'weapon' ? 5 : 6)}</div>
        <div class="px-title" style="font-size:1.35em">${esc(d.name)} ${sq(it.c)}</div>
        <div class="px-title" style="font-size:1.6em" data-pl>${maxed ? `${pl0(it.p)}（最高）` : `${pl0(it.p)} → ${pl0(it.p + 1)}`}</div>
        <div class="px-text" style="font-weight:800">${maxed ? esc(itemText(it)) : `${esc(itemText(it))} → ${esc(valueText(d.slot, nxt).replace(/^[^\d+]*/, ''))} <b style="color:#ff6b5e">▲</b>`}</div>
        <div class="px-text" data-up-power style="font-weight:900;font-size:1.15em">戰力 ${powerNumHtml(pwA, 20)}${maxed ? '' : ` → ${powerNumHtml(pwB, 20)} ${arrowHtml(pwAr.arrow, pwAr.text, 17)}`}</div>
        ${maxed ? `<p class="px-text mt-2">${upMax() > 5 ? '已經強化到最高 +10 了！' : '已經強化到最高了！+6 以上要等之後開放。'}</p>` : `
        <div class="fg-mats" style="text-align:left">
          <div class="fg-mrow ${nw.coins >= cost.coins ? '' : 'bad'}"><span>${COIN_IC} 字元 × ${cost.coins}</span><b>有 ${nw.coins} ${nw.coins >= cost.coins ? '✅' : '❌'}</b></div>
          <div class="fg-mrow ${ck.any.have + ck.ust.n >= cost.mats ? '' : 'bad'}"><span>${ck.any.id ? matIco(ck.any.id, (MAT_INFO[ck.any.id] || [0, it.c])[1]) : matIco(UST_ID[it.c] || '', it.c)} ${ck.any.label ? esc(ck.any.label) : COLOR_NAME[it.c] + '色以上的任意材料'} × ${cost.mats}</span><b>有 ${ck.any.have} ${ck.any.ok ? '✅' : ck.any.have + ck.ust.n >= cost.mats ? '＋通用材料' : '❌'}</b></div>${ck.ust.max ? `<div class="fg-mrow" data-ust><span>${matIco(UST_ID[ck.ust.color] || '', ck.ust.color)} 通用材料（${COLOR_NAME[ck.ust.color]}色以上）：最多代替 ${ck.ust.max} 個</span><b>有 ${ck.ust.have}${ck.ust.n ? `・這次用 ${ck.ust.n}` : ''}</b></div>` : `<div class="fg-mrow" data-ust style="opacity:.7"><span>通用材料這一級不能代替，要打${ck.any.label ? '到「' + esc(ck.any.label) + '」' : '魔物'}</span></div>`}</div>
        ${swapChips(ck.any)}
        <div style="margin-top:8px"><button class="px-btn gold" data-do-up style="padding:12px 28px;font-size:1.1em" ${ck.ok ? '' : 'disabled'}>${ck.ok ? '✨ 強化！' : ck.limit ? esc(ck.why) : esc(lackText(ck))}</button></div>
        ${enhPanel(nw, ck, st, esc)}`}
        ${st.msg ? `<p class="text-sm mt-2" style="color:#ffb0a0">${esc(st.msg)}</p>` : ''}</div>`;
    }
    host.innerHTML = head() + `<div class="fg-body"><div><div class="label mb-1 px-text">選一件裝備（有「穿」的是現在穿著的）</div><div class="fg-cells" data-list>${cells}</div></div><div data-right>${right}</div></div>`;
    mountSprites(PX, host);
  }
  async function onUp() {
    if (taken()) return;
    st.busy = true;
    const id = st.upId, prefer = st.prefer.slice(), useStone = st.useStone;   // 按下的是哪一件、用什麼材料，在等雲端之前就定下來
    const was = gearItem(NW(), id), name = was ? gearDef(was.k).name : '', moved = () => st.upId !== id;   // 等的時候改點別件：訊息不能算在那件頭上，要講是哪一件
    try {
      await ctx.sync();
      const nw = NW(), it0 = gearItem(nw, id);
      if (!it0) { fail('up', `${name}強化`, '找不到那件裝備了。', moved()); paint('up', renderUp); return; }
      const ck = upCheck(nw, it0.id, prefer);
      if (!ck.ok) { fail('up', `${name}強化`, '材料或字元變少了，可能在別的視窗用掉了。再看看夠不夠。', moved()); paint('up', renderUp); return; }
      say('up', '');
      const r = doUpgradeX(nw, it0.id, prefer, { useStone: stoneOn({ useStone }, ck.stoneHave | 0), now: ctx.now ? ctx.now() : Date.now() }), it = r.it;
      ctx.save(); ctx.saveNow(); if (st.upId === id) st.prefer = [];   // 先存、之後才播動畫：重整不能重擲
      if (ctx.event) ctx.event('up', { p: it.p });
      const fx = ctx.after ? ctx.after() : null;
      paint('up', renderUp);
      const big = !away('up') && !moved() && host.querySelector('[data-big]');   // 中途改點別件，閃光不要播在那件上
      const er = enhResult(r);
      if (big && !ctx.fast) big.classList.add(er.cls);
      ctx.toast(r.out === 'ok' ? (it.p === 5 ? `${itemName(it)}！花邊變成金色，閃閃發亮！` : `${name}：${er.text} ${itemText(it)}`) : `${name}：${er.text}`, 2800);
      if (fx && fx.note) setTimeout(() => ctx.toast(fx.note, 3600), 2900);
    } finally { st.busy = false; }
  }

  const render = () => (st.tab === 'up' ? renderUp() : st.tab === 'reforge' ? renderReforge({ host, head, ctx, st, spriteOf, redraw }) : st.tab === 'salvage' ? renderSalvage({ host, head, ctx, st, spriteOf, redraw }) : renderMake());
  sheet.addEventListener('click', e => {
    if (e.target === sheet || e.target.closest('[data-forge-close]')) { close(); return; }
    const t = e.target.closest('[data-tab]'); if (t) { st.tab = t.dataset.tab; st.result = null; st.prefer = []; st.msg = ''; render(); return; }
    const c = e.target.closest('[data-craft]'); if (c) { st.clicked = true; st.pick = c.dataset.craft; st.prefer = []; st.result = null; st.msg = ''; renderMake(); return; }
    const pf = e.target.closest('[data-prefer]'); if (pf) { st.prefer = [pf.dataset.prefer]; render(); return; }
    if (e.target.closest('[data-do-craft]')) { onCraft(); return; }
    const w = e.target.closest('[data-wear]'); if (w) { onWear(w.dataset.wear); return; }
    if (e.target.closest('[data-keep]')) { st.result = null; renderMake(); return; }
    const ui = e.target.closest('[data-up-item]'); if (ui) { st.upId = ui.dataset.upItem; st.prefer = []; st.msg = ''; renderUp(); return; }
    if (e.target.closest('[data-stone-toggle]')) { st.useStone = st.useStone === false; renderUp(); return; }
    if (e.target.closest('[data-do-up]')) { onUp(); }
  });
  const onKey = e => { if (e.key === 'Escape' && document.getElementById('nw-forge') === sheet) { if (document.getElementById('nw-tour') || document.getElementById('nw-intro') || document.getElementById('nw-gift')) return; close(); } };
  addEventListener('keydown', onKey);
  function close() { removeEventListener('keydown', onKey); sheet.remove(); if (opts.onClose) opts.onClose(); }
  document.body.appendChild(sheet);
  render(); live = redraw;
  return { close, state: st, el: sheet };
}

/* ───────────────────────── 背包裡的分頁 ───────────────────────── */
const SORTS = [['color', '顏色'], ['slot', '種類'], ['new', '最新']];
export function sortGear(nw, how) {
  const slotIdx = it => GEAR_SLOTS.findIndex(s => s[0] === (gearDef(it.k) || {}).slot);
  return nw.gear.filter(g => gearDef(g.k)).slice().sort((a, b) => {
    if (how === 'slot') return slotIdx(a) - slotIdx(b) || colorRank(b.c) - colorRank(a.c) || b.p - a.p;
    if (how === 'new') return (b.t || 0) - (a.t || 0) || (a.id > b.id ? 1 : -1);
    return colorRank(b.c) - colorRank(a.c) || b.p - a.p || slotIdx(a) - slotIdx(b);
  });
}
/* 材料在哪裡掉、能做什麼（點材料格子顯示） */
export function matSources(id) {
  const from = [];
  Object.entries(MONSTERS).forEach(([mk, m]) => {
    if (m.wip || !(m.drops || []).some(x => x[0] === id)) return;   // wip 暫代魔物還沒開放，名字不能出現在材料來源
    const rg = Object.values(REGIONS).filter(r => !r.wip && (r.mons || []).includes(mk)).map(r => r.name);
    from.push(`${rg.join('、') || '？'}的${m.name.replace(/（.*?）/g, '')}`);
  });
  const uses = [];
  const info = MAT_INFO[id] || [id, 'gray'];
  Object.values(GEAR_DEFS).forEach(d => {
    if (d.wip) return;   // wip 暫代裝備不列在「可以做」
    Object.entries(d.ver).forEach(([c, rec]) => {
      if ((rec.mats || []).some(([m]) => m === id) || (rec.any && rec.any[0] === info[1] && !uses.includes(d.name + '(' + c + ')'))) uses.push(d.name);
    });
  });
  return { from, uses: [...new Set(uses)] };
}
export function bpSources(id) {
  const from = [];
  Object.entries(MONSTERS).forEach(([mk, m]) => { if (!m.wip && (m.rare || []).some(x => x[0] === id)) from.push(`${m.name.replace(/（.*?）/g, '')}有機會掉`); });
  if (!from.length) {
    if (['bp_cloth_hat', 'bp_cloth_vest', 'bp_cloth_gloves', 'bp_cloth_shoes'].includes(id)) from.push('第一次進鐵匠鋪，鐵匠會送你');
    else if (Object.keys(MAT_INFO).includes(id)) from.push('主線任務「討伐草原任何 ★3 的魔物」的獎勵');
  }
  return from.join('、');
}

/* 圖紙分頁：學會的亮、沒學會的灰＋哪裡拿 */
export function bpTab(ctx) {
  const nw = ctx.NW(), esc = ctx.esc;
  if (!stageOpen('2b')) {
    const rows0 = nw.bp.map(id => { const [nm, c] = MAT_INFO[id] || [id, 'gray']; return `<div class="px-panel in"><span style="color:${COLOR_HEX[c]}">📜</span> ${esc(nm)}</div>`; });
    return `<h3 class="text-lg mb-2">圖紙</h3>${rows0.length ? `<div class="grid gap-2" style="grid-template-columns:repeat(auto-fill,minmax(200px,1fr))">${rows0.join('')}</div>` : '<p class="px-text">還沒有圖紙。打倒魔物有機會掉。</p>'}`;
  }
  const wipBps = new Set(Object.values(GEAR_DEFS).filter(d => d.wip).map(d => d.bp));   // wip 暫代裝備的圖紙不列（沒學會的灰格也會洩漏名字）
  const ids = Object.keys(MAT_INFO).filter(id => id.startsWith('bp_') && !wipBps.has(id));
  const learned = ids.filter(id => nw.bp.includes(id)), unknown = ids.filter(id => !nw.bp.includes(id));
  const row = (id, ok) => { const [nm, c] = MAT_INFO[id]; return `<div class="px-panel in" style="${ok ? '' : 'opacity:.5;filter:grayscale(1)'}"><span style="color:${COLOR_HEX[c]}">📜</span> <b>${esc(nm)}</b>${ok ? '' : `<div class="text-xs" style="color:#aab0d8">${esc(bpSources(id))}</div>`}</div>`; };
  return `<h3 class="text-lg mb-2">圖紙</h3>${learned.length ? `<div class="grid gap-2" style="grid-template-columns:repeat(auto-fill,minmax(200px,1fr))">${learned.map(id => row(id, true)).join('')}</div>` : '<p class="px-text">還沒有圖紙。打倒魔物有機會掉。</p>'}
    ${unknown.length ? `<h3 class="text-sm mt-4 mb-2" style="color:#aab0d8">還沒學會的（灰色）</h3><div class="grid gap-2" style="grid-template-columns:repeat(auto-fill,minmax(200px,1fr))">${unknown.map(id => row(id, false)).join('')}</div>` : ''}
    <p class="text-xs mt-3" style="color:#aab0d8">圖紙學會了就不會用掉，同一張可以做很多件。</p>`;
}
/* 裝備分頁：4 欄格子（顏色邊框、右上小點、右下 +N），點一下就穿上。排序：顏色（預設）／種類／最新 */
export function gearTab(ctx, sort, sel) {
  css(); ensureGlowCss();   // 背包不一定先逛過鐵匠鋪，樣式要在這裡補上，不然格子是光禿禿的圖
  const nw = ctx.NW(), esc = ctx.esc, items = sortGear(nw, sort || 'color');
  const worn = new Set(Object.values(nw.eq || {}).filter(Boolean));
  /* 選中的格子要在算 cells 之前就決定（下面 detail 也用同一個 s） */
  const s = items.find(g => g.id === sel) || items.find(g => worn.has(g.id) && (gearDef(g.k) || {}).slot === 'weapon') || items[0];
  const cells = items.map(g => { const d = gearDef(g.k), dark = !!(d.wk && GIFT_WEAPONS[d.wk]);
    return `<button class="fg-cell gl-${g.c} ${worn.has(g.id) ? 'on' : ''} ${s && s.id === g.id ? 'sel' : ''} ${dark ? 'dark' : ''}" data-equip="${g.id}" data-gear-k="${g.k}" title="${esc(itemName(g))}：${esc(itemText(g))}（點一下穿上）" style="border-color:${COLOR_HEX[g.c]}">${sprite(g.k, 3)}${dark ? darkDots() : ''}<i class="fg-dot" style="background:${COLOR_HEX[g.c]}"></i><i class="fg-lv">${lvTag(g)}</i>${g.p ? `<i class="fg-up">${plusHtml(g.p)}</i>` : ''}${worn.has(g.id) ? '<span class="fg-wear">穿</span>' : ''}</button>`; }).join('');
  const empties = Array.from({ length: Math.max(0, GEAR_MAX - items.length) }, () => '<div class="fg-empty" aria-hidden="true"></div>').join('');
  const grid = `<div class="fg-wrap"><div class="fg-grid" data-gear-cells>${cells}${empties}</div></div>`;
  /* 2b 還沒開放：只有武器，不顯示排序與說明；總戰力照樣顯示（老師 2026-12-22：戰力不受 2b 限制） */
  if (!stageOpen('2b')) return { html: `<h3 class="text-lg mb-2">裝備背包 <small style="color:#aab0d8;font-size:.6em">總戰力 ${powerNumHtml(gearPower(nw), 18)}</small></h3>${grid}`, current: s ? s.id : null };
  return { html: `<h3 class="text-lg mb-2">裝備背包 <small style="color:#aab0d8;font-size:.6em">${items.length}/${GEAR_MAX} 件　總戰力 ${powerNumHtml(gearPower(nw), 18)}</small>${lootOn() && items.length >= nearFull(GEAR_MAX) ? '<small style="color:#ffd98a;font-size:.6em">　🎒 快滿了，去鐵匠鋪「分解」整理</small>' : ''}</h3>
    <div class="flex gap-2 items-center mb-2 text-sm px-text" data-sorts>排序：${SORTS.map(([k, n]) => `<button class="fg-chip ${(sort || 'color') === k ? 'on' : ''}" data-sort="${k}">${n}</button>`).join('')}</div>
    ${grid}${items.length ? '' : '<p class="px-text mt-2">還沒有裝備。</p>'}`, current: s ? s.id : null };
}
