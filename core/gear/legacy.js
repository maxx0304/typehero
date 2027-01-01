import { GEAR_SLOTS } from '../../data/gear.js'; import { fillOwned, okGear } from './rescue.js'; import { GEAR_KEEP_MAX } from '../../data/loot-balance.js'; import { cleanStash } from './stash.js';
import { GIFT_WEAPONS, STARTERS } from '../../data/weapons.js';
import { equippedItem, gearDef, gearItem } from './items.js';
import { gearFields } from './fields.js';
/** @typedef {import('../save/types.js').NwSave} NwSave */

/* ── 舊存檔搬移與整理（normalizeNw 呼叫）──
   舊格式：starter（初心武器）、gw（老師送的武器）、equip（現在拿哪把，''＝初心武器）。
   用 gearV 旗標只搬一次：本機舊存檔比雲端新而被選中時，沒有 gear 就搬會把做好的裝備洗掉（SPEC §3.10）。
   gearV 是 1 卻沒有 gear：不重搬，只放一把初心武器、console.warn，老師可以用信件補。 */
/**
 * @param {NwSave} o
 * @param {any} d
 * @returns {void}
 */
export function cleanGear(o, d) {
  const emptyEq = () => ({ weapon: null, helm: null, armor: null, gloves: null, boots: null }); const old = d.gearV !== 1;   // 不是 1 但已經有裝備＝不是舊格式（rescue.js）
  o.forge = Object.assign({ made: 0, ups: 0, top: 0, gift: 0 }, (d.forge && typeof d.forge === 'object' && !Array.isArray(d.forge)) ? d.forge : {});
  o.bpDry = (d.bpDry && typeof d.bpDry === 'object' && !Array.isArray(d.bpDry)) ? d.bpDry : {};
  { const lp = (d.lootPity && typeof d.lootPity === 'object') ? d.lootPity : {}, c = x => { const v = Math.floor(+x); return Number.isFinite(v) && v >= 0 ? Math.min(v, 9999) : 0; }; o.lootPity = { purple: c(lp.purple), orange: c(lp.orange) }; }   // 隱性保底計數（loot.js）；舊存檔沒有＝0
  const starterItem = () => (STARTERS[o.starter] ? { id: 'g0', k: 'w_' + o.starter, c: 'gray', p: 0, t: 0, s: 1 } : null);
  if (old && !(Array.isArray(d.gear) && d.gear.some(okGear))) {
    o.gear = []; o.eq = emptyEq();
    const s = starterItem(); if (s) { o.gear.push(s); o.eq.weapon = s.id; }
    for (const k of o.gw) {
      if (!gearDef(k)) continue;
      const it = { id: 'gw_' + k, k, c: 'green', p: 0, t: 0 }; o.gear.push(it);
      if (o.equip === k) o.eq.weapon = it.id;
    }
    o.gearV = 1;
  } else {
    o.gear = Array.isArray(d.gear) ? d.gear.filter(okGear).slice(0, GEAR_KEEP_MAX) : null;
    if (!o.gear) {
      console.warn('裝備資料不見了：只放一把初心武器，老師可以用信件補發');
      const s = starterItem(); o.gear = s ? [s] : [];
    } if (old) { fillOwned(o, starterItem()); o.gearV = 1; }
    o.eq = Object.assign(emptyEq(), (d.eq && typeof d.eq === 'object') ? d.eq : {});
    for (const [slot] of GEAR_SLOTS) { const it = gearItem(o, o.eq[slot]), df = it && gearDef(it.k); if (!df || df.slot !== slot) o.eq[slot] = null; }
    if (!o.eq.weapon) { const s = (old && o.gear.find(g => g.k === o.equip)) || o.gear.find(g => gearDef(g.k).slot === 'weapon' && g.s) || o.gear.find(g => gearDef(g.k).slot === 'weapon'); if (s) o.eq.weapon = s.id; }
  }
  if (d.stash !== undefined) /** @type {any} */ (o).stash = cleanStash(d.stash, o.gear); o.gear = o.gear.map(gearFields);   // 兩條路（搬舊檔、整理新檔）都走這裡，新建的初心武器與老師送的武器也補上 lv／r
  syncLegacy(o);
}
/* 舊欄位照寫：還開著舊分頁的學生、教師頁舊程式不會壞。equip＝穿著的老師送的武器（沒有就 ''）；gw＝擁有的老師送的武器 */
/**
 * @param {NwSave} nw
 * @returns {void}
 */
export function syncLegacy(nw) {
  const w = equippedItem(nw, 'weapon');
  nw.equip = (w && Object.prototype.hasOwnProperty.call(GIFT_WEAPONS, w.k)) ? w.k : '';
  const gw = []; (nw.gear || []).forEach(g => { if (Object.prototype.hasOwnProperty.call(GIFT_WEAPONS, g.k) && !gw.includes(g.k)) gw.push(g.k); });
  nw.gw = gw;
}
