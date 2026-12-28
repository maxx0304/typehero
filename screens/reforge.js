/* 鐵匠鋪的「重新打磨」分頁（docs/SPEC-REFORGE.md §7）：選裝備→點一條詞條→看費用和機會→打磨→新舊自己選。
   旗標 REFORGE_ON 開了才有分頁鈕（forge.js）。扣東西和抽結果都在 core/gear/reforge.js，這裡先存檔、才播動畫和顯示結果。
   按鈕一律用 data-rf-*：forge.js 外層也在聽點擊，名字重複會被它接走。 */
import { canReforge, reforgeCheck, reforgeOdds, doReforge, pendingOf, pendingKey, chooseReforge } from '../core/gear/reforge.js';
import { affixTip } from '../core/gear/affix-view.js';
import { AFFIX, TIER_COLOR } from '../data/affixes.js';
import { gearDef, gearItem, itemName, itemText, itemPower, equippedItem } from '../core/gear/items.js'; import { lvTag } from '../core/gear/show-lv.js';
import { totalPower, arrowOf } from '../core/gear/power-view.js';
import { COLOR_HEX } from '../data/mats.js'; import { GEAR_SLOTS } from '../data/gear.js'; import { UST_ID, UST_NAME } from '../data/ust.js';
import { mountSprites } from '../art/card.js'; import { plusHtml } from '../art/plus-tier.js'; import { matIco } from './mat-icon.js'; import { arrowHtml, powerNumHtml } from './power-ui.js';

const CSS = `
.rf-body>*{min-width:0}
.rf-wait{pointer-events:none;opacity:.7}
.rf-top{display:flex;align-items:center;gap:10px;flex-wrap:wrap;text-align:left}
.fg-shell .rf-top .fg-big{width:64px;height:64px;min-height:0;margin:0;flex:none}.rf-top canvas{max-width:56px;max-height:56px;width:auto!important;height:auto!important}
.rf-affs{display:grid;gap:4px;margin:6px 0;text-align:left}
.rf-aff{display:block;width:100%;min-height:44px;padding:3px 10px;line-height:1.35;background:#141030;border:3px solid #3a3070;color:#fff;font:inherit;font-weight:800;text-align:left;cursor:pointer}
.rf-aff.on{border-color:#ffd24a;background:#231d55}.rf-aff:disabled{opacity:.55;cursor:default}
.rf-sub{display:block;font-size:.85em;font-weight:700;color:#aab0d8}
.rf-line{display:block}.rf-line>span{margin-left:8px;font-size:.9em}
.rf-cost{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:4px;margin:4px 0;text-align:left}
.rf-act{display:flex;align-items:center;justify-content:center;gap:4px 16px;flex-wrap:wrap}
.rf-odds{margin-top:8px;text-align:left}.rf-odds summary{cursor:pointer;font-weight:900;min-height:44px;padding:10px 0;line-height:1.5}
.rf-odd{padding:6px 10px;margin-bottom:6px;background:#141030;border:2px solid #2a2450;font-weight:800}
.rf-head{display:flex;justify-content:space-between;gap:8px}
.rf-tier{display:block;font-size:.85em;font-weight:700}
.rf-two{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:8px 0;text-align:left}
.rf-col{min-width:0;padding:8px 10px;background:#141030;border:3px solid #3a3070;font-weight:800;overflow-wrap:anywhere}
.rf-pick{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:8px}
.rf-pick .px-btn{min-height:48px;width:100%}
@media (max-width:720px){.fg-shell .rf-left .fg-cells{max-height:30vh}.rf-pending .rf-left{display:none}.fg-shell .rf-body .px-btn{min-height:44px}}
@media (max-width:480px){.rf-two{grid-template-columns:1fr}}
`;
function css() {
  if (document.getElementById('nw-reforge-css')) return;
  const el = document.createElement('style'); el.id = 'nw-reforge-css'; el.textContent = CSS; document.head.appendChild(el);
}
/* 整件詞條的樣子：別條被換掉，公開的機會也就不一樣了 */
const afKey = it => (it && it.af ? it.af.map(a => `${a.k}:${a.v}`).join() : '');
/* 資料表裡有些說明用了給老師看的詞，學生畫面一律說「機會」（用詞表：core/gear 與畫面不寫那個詞） */
const plain = (/** @type {string} */ s) => s.replace(/\u6a5f\u7387/g, '機會');
const NUM = /(\d+(?:\.\d+)?)/;
/* 一種詞條的說明：數值寫成抽得到的範圍（用同一個說明句各代入最小、最大值，不同的數字併成「a～b」） */
function rangeDesc(k, min, max, lv) {
  const a = affixTip({ k, v: min }, lv).desc.split(NUM), b = affixTip({ k, v: max }, lv).desc.split(NUM);
  return plain(a.map((x, i) => x === b[i] ? x : `${x}～${b[i]}`).join(''));
}
const tierName = (k, t) => { const d = /** @type {any} */ (AFFIX)[k]; return d.tn ? d.tn[t - 1] : `${d.name}＋${t}`; };
const pctText = (/** @type {number} */ n) => n ? `${n}%` : '不到 1%';
const ECON = ['coin', 'exp', 'drop'];
/* 一條詞條的名稱、說明、數值、範圍 */
function affHtml(a, lv, esc) {
  if (!/** @type {any} */ (AFFIX)[a.k]) return `<span>${esc(a.k)}</span><span class="rf-sub">這一條不能打磨</span>`;
  const t = affixTip(a, lv);
  const more = [`數值 ${t.cur}（這一階 ${t.range}）`, ...t.facts].map(plain).join('・');
  return `<span class="rf-line"><b style="color:${t.color}">◆ ${esc(t.name)}</b><span>${esc(plain(t.desc))}</span></span><span class="rf-sub">${esc(more)}${ECON.includes(a.k) ? '<b style="color:#ffd98a">・戰力看不出全部好處</b>' : ''}</span>`;
}

/**
 * @param {{ host: HTMLElement, head: () => string, ctx: any, st: any, spriteOf: (k: string, n?: number) => string }} o  st.rfId＝選的裝備、st.rfI＝選的第幾條
 * @returns {void}
 */
export function renderReforge(o) {
  css();
  const { host, head, ctx, st, spriteOf } = o;
  const nw = ctx.NW(), esc = ctx.esc, now = ctx.now ? ctx.now() : Date.now(), pend = pendingOf(nw);
  const worn = new Set(Object.values(nw.eq || {}).filter(Boolean));
  const list = nw.gear.filter(g => { const c = canReforge(g); return c.ok || (gearDef(g.k) || {}).wip; })
    .sort((a, b) => (worn.has(b.id) ? 1 : 0) - (worn.has(a.id) ? 1 : 0) || itemPower(b) - itemPower(a));
  if (pend) { st.rfId = pend.id; st.rfI = pend.i; }
  else if (!list.some(g => g.id === st.rfId)) { st.rfId = list[0] ? list[0].id : null; st.rfI = null; }
  const it = gearItem(nw, st.rfId);
  const sprite = (g, n) => `<span class="px-img" data-sprite="${spriteOf(g.k, n)}"></span>`;
  const cells = list.map(g => `<button class="fg-cell ${g.id === st.rfId ? 'on' : ''}" data-rf-item="${g.id}" style="border-color:${COLOR_HEX[g.c]}" title="${esc(itemName(g))}" ${pend ? 'disabled' : ''}>${sprite(g, 3)}<i class="fg-lv">${lvTag(g)}</i>${g.p ? `<i class="fg-up">${plusHtml(g.p)}</i>` : ''}${worn.has(g.id) ? '<span class="fg-wear">穿</span>' : ''}</button>`).join('');
  const msg = st.msg ? `<p class="text-sm mt-2" style="color:#ffb0a0" data-rf-msg>${esc(st.msg)}</p>` : '';
  const right = !it ? `<div class="px-panel in text-center"><p class="px-text">沒有可以打磨的裝備。有詞條的綠色以上裝備才能打磨。</p>${msg}</div>`
    : pend ? resultHtml(nw, it, pend, worn.has(it.id), esc, sprite, msg) : pickHtml(o, nw, it, now, sprite, msg);
  host.innerHTML = head() + `<div class="fg-body rf-body ${pend ? 'rf-pending' : ''} ${st.rfWait ? 'rf-wait' : ''}"><div class="rf-left"><div class="label mb-1 px-text">選一件裝備（有「穿」的是現在穿著的）</div><div class="fg-cells" data-list>${cells}</div></div><div data-right>${right}</div></div>`;
  mountSprites(ctx.PX, host);
  if (st.rfWait) lock(host);
  if (!host.dataset.rf) { host.dataset.rf = '1'; host.addEventListener('click', e => onClick(o, e)); }
}

/* 等雲端的時候整塊鎖住（含鍵盤）：不然改點別條會讓學生以為磨的是後來點的那條 */
function lock(host) {
  host.querySelectorAll('.rf-body button').forEach(b => { /** @type {HTMLButtonElement} */ (b).disabled = true; });
  const at = host.querySelector('[data-rf-go]') || host.querySelector('.rf-pick');
  if (at) at.matches('button') ? at.textContent = '處理中…' : at.insertAdjacentHTML('afterend', '<p class="px-text mt-2">處理中…</p>');
}

/* 圖、名稱、攻擊力、戰力排一列：大圖太高會把詞條和按鈕擠出 1366×768 的畫面 */
function topHtml(it, esc, sprite) {
  return `<div class="rf-top"><div class="fg-big" data-big>${sprite(it, gearDef(it.k).slot === 'weapon' ? 3 : 4)}</div><div class="px-title" style="font-size:1.3em">${esc(itemName(it))}</div><div class="px-text" style="font-weight:800">${esc(itemText(it))}　戰力 ${powerNumHtml(itemPower(it), 18)}</div></div>`;
}

function pickHtml(o, nw, it, now, sprite, msg) {
  const { ctx, st } = o, esc = ctx.esc, lv = it.lv || 1, title = topHtml(it, esc, sprite);
  const can = canReforge(it);
  if (!can.ok) return `<div class="px-panel in text-center">${title}<p class="px-text mt-2">${esc(can.why)}</p>${msg}</div>`;
  const affs = it.af.map((a, i) => `<button class="rf-aff ${st.rfI === i ? 'on' : ''}" data-rf-aff="${i}" aria-pressed="${st.rfI === i}" ${/** @type {any} */ (AFFIX)[a.k] ? '' : 'disabled'}>${affHtml(a, lv, esc)}</button>`).join('');
  const sel = st.rfI != null && it.af[st.rfI] && /** @type {any} */ (AFFIX)[it.af[st.rfI].k] ? st.rfI : null;
  const hint = GEAR_SLOTS.some(([s]) => { const w = equippedItem(nw, s); return w && w.p < 5; }) ? '<p class="text-xs mt-2" style="color:#ffd98a">先把裝備強化到 +5 比較划算喔。</p>' : '';
  let act = '<p class="px-text mt-2">點一條想換掉的詞條。</p>';
  if (sel != null) {
    const ck = reforgeCheck(nw, it.id, sel, now), { cost, mat } = ck, okC = nw.coins >= cost.coins, matName = /** @type {any} */ (UST_NAME)[mat.color];
    st.rfSeen = { id: it.id, i: sel, af: afKey(it), coins: cost.coins, mat: mat.id };   // 學生看到什麼，按下去就只做那個
    const odds = reforgeOdds(it, sel).map(g => `<div class="rf-odd" data-rf-odd="${g.k}"><div class="rf-head"><span>${esc(/** @type {any} */ (AFFIX)[g.k].name)}</span><b>機會 <span data-rf-pct>${pctText(g.pct)}</span></b></div><span class="rf-sub" style="color:#fff">${esc(rangeDesc(g.k, g.min, g.max, lv))}</span>${g.tiers.map(t => `<span class="rf-tier" style="color:${TIER_COLOR[t.t - 1]}">抽到這種時，${esc(tierName(g.k, t.t))}（${t.min === t.max ? t.min : `${t.min}～${t.max}`}）：${pctText(t.pct)}</span>`).join('')}</div>`).join('');
    act = `${msg}<div class="rf-cost">
        <div class="fg-mrow ${okC ? '' : 'bad'}" data-rf-cost="coins"><span>🪙 字元 × ${cost.coins}</span><b>有 ${nw.coins} ${okC ? '✅' : '❌'}</b></div>
        <div class="fg-mrow ${mat.id ? '' : 'bad'}" data-rf-cost="mat"><span>${matIco(/** @type {any} */ (UST_ID)[mat.color], mat.color)} ${matName} × 1${mat.id ? '' : '（更高顏色也可以）'}</span><b>有 ${mat.have} ${mat.id ? '✅' : '❌'}</b></div></div>
      <div class="rf-act"><div><div class="px-text" data-rf-left style="font-weight:800">今天還可以打磨 ${ck.left} 次</div><p class="text-xs" style="color:#ffd98a">不管要不要換，都會用掉字元和材料</p></div>
      <button class="px-btn gold" data-rf-go style="padding:10px 28px;font-size:1.1em;min-height:44px" ${ck.ok ? '' : 'disabled'}>${ck.ok ? '💎 重新打磨' : esc(ck.why)}</button></div>${hint}
      ${odds ? `<details class="rf-odds" data-rf-odds ${st.rfClosed ? '' : 'open'}><summary>可能抽到（不會抽到和原本一模一樣的）</summary>${odds}</details>` : ''}`;
  }
  return `<div class="px-panel in text-center">${title}<div class="rf-affs">${affs}</div>${act}${sel == null ? msg : ''}</div>`;
}

function resultHtml(nw, it, pend, isWorn, esc, sprite, msg) {
  const lv = it.lv || 1, next = { ...it, af: it.af.map((a, j) => j === pend.i ? { k: pend.k, v: pend.v } : a) };
  const A = itemPower(it), B = itemPower(next), ar = arrowOf(A, B);
  let total = '';
  if (isWorn) {
    const C = totalPower(nw), D = totalPower(nw, { [gearDef(it.k).slot]: next }), at = arrowOf(C, D);
    total = `<div class="px-text" data-rf-total style="font-weight:900">總戰力 ${powerNumHtml(C, 18)} → <span data-rf-d>${powerNumHtml(D, 18)}</span> ${arrowHtml(at.arrow, at.text, 16)}</div>${B > A && C === D ? '<p class="text-xs" style="color:#ffd98a">全身已經到上限，多的不算</p>' : ''}`;
  }
  return `<div class="px-panel in text-center" data-rf-result data-rf-key="${esc(pendingKey(nw))}">
    ${topHtml(it, esc, sprite)}
    <div class="rf-two"><div class="rf-col" data-rf-old><div class="px-text">目前的</div>${affHtml(it.af[pend.i], lv, esc)}</div><div class="rf-col" data-rf-next><div class="px-text">打磨後</div>${affHtml({ k: pend.k, v: pend.v }, lv, esc)}</div></div>
    <div class="px-text" style="font-weight:900">這件戰力 ${powerNumHtml(A, 18)} → ${powerNumHtml(B, 18)} ${arrowHtml(ar.arrow, ar.text, 16)}</div>${total}
    <div class="rf-pick"><button class="px-btn" data-rf-keep>留下目前的</button><button class="px-btn" data-rf-new>換成新的</button></div>${msg}</div>`;
}

async function onClick(o, e) {
  const { ctx, st } = o;
  if (st.tab !== 'reforge' || !(e.target instanceof Element)) return;
  const t = /** @type {Element} */ (e.target);
  if (t.closest('[data-rf-odds] summary')) { st.rfClosed = /** @type {HTMLDetailsElement} */ (t.closest('details')).open; return; }
  if (st.rfWait) return;
  const item = t.closest('[data-rf-item]');
  if (item) { st.rfId = /** @type {HTMLElement} */ (item).dataset.rfItem; st.rfI = null; st.msg = ''; renderReforge(o); return; }
  const aff = t.closest('[data-rf-aff]');
  if (aff) { st.rfI = +(/** @type {HTMLElement} */ (aff).dataset.rfAff || 0); st.msg = ''; renderReforge(o); return; }
  const go = t.closest('[data-rf-go]'), take = t.closest('[data-rf-new]');
  if (!(go || take || t.closest('[data-rf-keep]'))) return;
  if (st.busy) { ctx.toast('上一次還在處理中，請等一下再按。'); return; }
  /* 要做哪一件、哪一條、選哪一筆，在等雲端之前就定下來 */
  const want = st.rfSeen, seen = /** @type {HTMLElement | null} */ (t.closest('[data-rf-result]'))?.dataset.rfKey;
  st.busy = true; st.rfWait = true; st.msg = '';
  renderReforge(o);
  try { await (go ? polish(o, want) : choose(o, !!take, seen)); }
  finally {
    st.busy = false; st.rfWait = false;
    if (away(o)) o.redraw?.();   // 等的時候切走或關掉了：不蓋掉別頁，只把現在看的那一頁換成新數字
    else { renderReforge(o); o.host.querySelector('[data-rf-msg]')?.scrollIntoView({ block: 'nearest' }); }   // 沒做成的原因要讓學生看到
  }
}
const away = o => o.st.tab !== 'reforge' || !o.host.isConnected;
/* 沒做成：還在這一頁就寫在畫面上，走開了用提示講（訊息不要跑到別的分頁上） */
const fail = (o, what, why, here = why) => { if (away(o)) o.ctx.toast(`${what}沒有做成：${why}。沒有扣字元和材料。`, 4000); else o.st.msg = here; };

async function polish(o, want) {
  const { host, ctx, st } = o;
  await ctx.sync();
  const nw = ctx.NW(), now = ctx.now ? ctx.now() : Date.now();
  const ck = reforgeCheck(nw, want.id, want.i, now), a = ck.it && ck.it.af && ck.it.af[want.i];
  if (pendingOf(nw)) { fail(o, '重新打磨', ck.why); return; }
  if (!a || afKey(ck.it) !== want.af || ck.cost.coins !== want.coins || ck.mat.id !== want.mat) { fail(o, '重新打磨', '裝備或材料剛剛有變動', '裝備或材料剛剛有變動，沒有扣字元和材料。請看清楚，再確認一次。'); return; }
  if (!doReforge(nw, want.id, want.i, { now })) { fail(o, '重新打磨', ck.why); return; }
  ctx.save(); ctx.saveNow();   // 先存、之後才給看：重整不能重抽，也不會扣了沒結果
  const big = st.tab === 'reforge' && host.querySelector('[data-big]');
  if (big && !ctx.fast) { big.classList.add('hit'); await new Promise(res => setTimeout(res, 900)); }
}
async function choose(o, take, seen) {
  const { ctx } = o;
  await ctx.sync();
  const r = chooseReforge(ctx.NW(), take, seen);
  if (!r) { fail(o, '剛剛的選擇', '已經在別的地方選好了'); return; }
  ctx.save(); ctx.saveNow();
  const fx = ctx.after ? ctx.after() : null;
  ctx.toast(r.changed ? '換好了！' : '留下原本的詞條。', 2400);
  if (fx && fx.note) setTimeout(() => ctx.toast(fx.note, 3600), 2500);
}
