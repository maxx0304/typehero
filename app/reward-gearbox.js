/* REWARD 表的「隨機裝備箱」一列（type:'gearbox'，key＝箱子顏色 green／blue／purple／orange；運動會活動與老師信箱用）。
   開出時才抽（core/gear/gearbox.js）；一封信／一階只會呼叫一次 apply（信箱靠 nw.mail、活動靠 st.got 擋重複）。
   領之前呼叫端要先確認背包放得下（full）：信箱 screens/mail.js、活動 app/store.js 的 grant 都會擋，放不下就不領、不抽，下次再來。 */
import { addLoot } from '../core/gear/loot.js';
import { openBox, boxOk, boxLabel, boxPool } from '../core/gear/gearbox.js';
import { gearDef, itemName, itemText } from '../core/gear/items.js';
import { GIFT_WEAPONS } from '../data/weapons.js';
import { GEAR_MAX } from '../data/gear.js';

/** @param {import('./ctx.js').NwContext} X */
export const gearboxReward = X => ({
  known: r => boxOk(r.key),
  apply: r => {
    const have = new Set(X.nw.gear.map(g => g.k)), drop = openBox(r.key, have, Math.random);
    const it = drop && addLoot(X.nw, drop, X.now());
    if (!it || it === 'full') return { icon: '🎁', title: '裝備箱打不開', note: `裝備已經 ${GEAR_MAX} 件了。` };
    const d = gearDef(it.k), base = d.slot === 'weapon' ? { weapon: d.wk, dark: !!GIFT_WEAPONS[d.wk] } : { gear: it.k };
    return Object.assign(base, { box: { color: r.key, k: it.k, lv: it.lv, fresh: !have.has(it.k), pool: boxPool(r.key) }, title: `開箱！${itemName(it)}`, note: `${boxLabel(r.key).slice(2)}開出來了：${itemText(it)}。到背包的裝備格點一下就能穿上。` });
  },
  label: r => boxLabel(r.key),
  full: n => X.nw.gear.length + n > GEAR_MAX
});
