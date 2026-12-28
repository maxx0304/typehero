/* 一鍵穿最強（學生要求，老師 2026-12-28）：算「五格各穿哪一件，總戰力最高」。純函式，戰力一律用 power-view.js 的 bodyPower，不另外寫強度公式。
   為什麼不能逐格挑最高：詞條有全身上限（超過不算分），有些又要成對才有用（燒傷＋烈焰加深、暈眩＋重擊、鋒利看武器攻擊力），
   所以先單格改進，再兩格一起換，並換幾個起點，避免卡在「單換一件不會變高」的地方。 */
import { GEAR_SLOTS } from '../../data/gear.js';
import { gearDef, gearPowerOf, itemName, itemPower, itemValue } from './items.js';
import { bodyPower } from './power-view.js';
import { levelMul } from './power.js';
import { weaponBase } from './weapons.js';
import { syncLegacy } from './legacy.js';
/** @typedef {import('../save/types.js').NwSave} NwSave */
/** @typedef {any} Item */
/** @typedef {{ s: (Item|null)[], v: number }} State */

const SLOTS = GEAR_SLOTS.map(([s]) => s);
const list = (/** @type {any} */ x) => (Array.isArray(x) ? x : []);
const slotOf = (/** @type {Item} */ it) => /** @type {any} */ (gearDef(it.k)).slot;
const kindOf = (/** @type {Item} */ it) => weaponBase(/** @type {any} */ (gearDef(it.k)).wk);
/* 一定不會比較好的先拿掉（少算很多組，不影響答案）：戰力只看底數、詞條、武器攻擊力，
   這三樣裡詞條與攻擊力一模一樣、底數又不比較高的那件沒有用。現在穿的永遠留著（同分要能留它） */
function prune(/** @type {Item[]} */ items, /** @type {(Item|null)[]} */ worn) {
  const base = (/** @type {Item} */ it) => Math.round(gearPowerOf(it.c, it.p) * levelMul(it));
  const keep = new Map();
  for (const it of items) {
    const weapon = slotOf(it) === 'weapon';
    const key = `${slotOf(it)}|${weapon ? `${kindOf(it)}|${itemValue(it)}` : ''}|${it.af && it.af.length ? JSON.stringify(it.af) : ''}`;
    const old = keep.get(key);
    if (!old || base(it) > base(old)) keep.set(key, it);
  }
  const left = new Set([...keep.values(), ...worn.filter(Boolean)]);
  return items.filter(it => left.has(it));
}

/* 同一組會被不同起點反覆算到，記下來：教室的舊電腦也要按了就好。n＝這件的編號（從 1 起，0＝空格） */
function scorer(/** @type {number} */ size) {
  const seen = new Map();
  const score = (/** @type {(Item|null)[]} */ s) => {
    let key = 0; for (let i = 0; i < 5; i++) key = key * (size + 1) + (s[i] ? s[i].n : 0);
    let v = seen.get(key);
    if (v === undefined) seen.set(key, v = bodyPower(/** @type {Item[]} */ (s)));
    return v;
  };
  score.count = () => seen.size;
  return score;
}

/* 舊資料或壞資料不能讓背包整個打不開：認不得的整件略過，壞掉的詞條只略過那一條（只影響這裡的計算，不改存檔） */
function clean(/** @type {any} */ it) {
  if (!it || typeof it !== 'object' || typeof it.id !== 'string' || !gearDef(it.k)) return null;
  const c = Array.isArray(it.af) ? { ...it, af: it.af.filter((/** @type {any} */ a) => a && Number.isFinite(a.v)) } : { ...it, af: undefined };
  return Number.isFinite(itemPower(c)) ? c : null;
}

/** 單格換到不能再高，再試兩格一起換；只接受嚴格變高，所以同分不會換。 */
function climb(/** @type {(Item|null)[]} */ start, /** @type {Item[][]} */ cands, /** @type {(s: (Item|null)[]) => number} */ score, pairs = true) {
  const s = start.slice(); let v = score(s), more = true;
  const set = (/** @type {number} */ i, /** @type {Item} */ a) => { const old = s[i]; s[i] = a; const n = score(s); if (n > v) { v = n; return true; } s[i] = old; return false; };
  while (more) {
    more = false;
    for (let i = 0; i < 5; i++) for (const a of cands[i]) if (a !== s[i] && set(i, a)) more = true;
    if (more || !pairs) continue;
    for (let i = 0; i < 5; i++) for (let j = i + 1; j < 5; j++) for (const a of cands[i]) for (const b of cands[j]) {
      const oa = s[i], ob = s[j]; if (a === oa || b === ob) continue;
      s[i] = a; s[j] = b; const n = score(s);
      if (n > v) { v = n; more = true; } else { s[i] = oa; s[j] = ob; }
    }
  }
  return { s, v };
}

/**
 * 在這批候選裡找最高的一組。worn＝現在穿的（同分時留它）。
 */
function search(/** @type {Item[][]} */ cands, /** @type {(Item|null)[]} */ worn, /** @type {(s: (Item|null)[]) => number} */ score) {
  const top = cands.map(c => c.reduce((m, a) => (!m || itemPower(a) > itemPower(m) ? a : m), /** @type {Item|null} */ (null)));
  const now = worn.map((w, i) => (w && cands[i].includes(w) ? w : top[i]));   // 空格子（或穿的不在候選裡）有東西就先穿
  /* 起點：現在穿的、每格戰力最高、「把某一種詞條堆最多」（三格以上要一起換才有用的組合，單換、雙換走不到）。
     起點只做便宜的單格改進，兩格一起換只做在最高的那一個與現在這一套上 */
  const starts = [now, top];
  const keys = new Set(); cands.forEach(c => c.forEach(a => (a.af || []).forEach((/** @type {any} */ x) => keys.add(x.k))));
  for (const k of keys) {
    const val = (/** @type {Item} */ a) => (a.af || []).reduce((/** @type {number} */ n, /** @type {any} */ x) => n + (x.k === k ? x.v : 0), 0);
    starts.push(cands.map((c, i) => c.reduce((m, a) => (val(a) > val(m) ? a : m), /** @type {Item} */ (top[i]))));
  }
  const rough = starts.map(s => climb(s, cands, score, false));
  const lead = rough.reduce((m, r) => (r.v > m.v ? r : m));
  let best = climb(rough[0].s, cands, score);
  if (lead !== rough[0]) { const r = climb(lead.s, cands, score); if (r.v > best.v) best = r; }
  /* 同分換回原本那件：換回後可能又有更高的組合，所以反覆到兩邊都穩定（這樣套用完再算一次一定是 0 件） */
  for (let again = true; again;) {
    again = false;
    for (let i = 0; i < 5; i++) {
      const w = worn[i]; if (!w || best.s[i] === w || !cands[i].includes(w)) continue;
      const s = best.s.slice(); s[i] = w;
      if (score(s) >= best.v) { best = climb(s, cands, score); again = true; }
    }
  }
  return best;
}

/**
 * 「別種武器更強」的提示用的便宜找法：拿剛算好的防具配那一種的每把武器，挑最高的再做單格改進。
 * 不求最高，只求快；回傳的一定是真的穿得出來的一套，所以不會誤報，只可能少提示。學生點那把穿上後再按一鍵，才會算到最高。
 */
function peek(/** @type {Item[][]} */ cands, /** @type {(Item|null)[]} */ base, /** @type {number} */ wi, /** @type {(s: (Item|null)[]) => number} */ score) {
  let lead = base, v = -Infinity;
  for (const w of cands[wi]) { const s = base.slice(); s[wi] = w; const n = score(s); if (n > v) { v = n; lead = s; } }
  return climb(lead, cands, score, false);
}

/**
 * 最強的一套。
 * eq：各格該穿的 id（沒東西可穿的格子維持原值）；from／to：現在與換後總戰力；changes：要換的格子；
 * other：別種武器配起來總戰力更高時回傳那一把（不自動換，換武器種類＝換玩法）；
 * evals：實際算了幾組戰力（測試用它盯住速度，不看機器快慢）。
 * @param {NwSave|any} nw
 * @returns {{ eq: Record<string, string|null>, from: number, to: number, changes: string[], other: { id: string, name: string, pw: number }|null, evals: number }}
 */
export function bestSet(nw) {
  const items = /** @type {Item[]} */ (list(nw && nw.gear).map(clean).filter(Boolean)).map((it, i) => ({ ...it, n: i + 1 }));
  const score = scorer(items.length);
  const eqNow = (nw && nw.eq) || {};
  const worn = SLOTS.map(slot => items.find(it => it.id === eqNow[slot] && slotOf(it) === slot) || null);
  const useful = prune(items, worn), bySlot = SLOTS.map(slot => useful.filter(it => slotOf(it) === slot));
  const wi = SLOTS.indexOf('weapon'), kind = worn[wi] ? kindOf(worn[wi]) : null;
  const only = (/** @type {string|null} */ k) => bySlot.map((c, i) => (i === wi && k ? c.filter(it => kindOf(it) === k) : c));
  const best = search(only(kind), worn, score);
  /** @type {Record<string, string|null>} */ const eq = {}, changes = [];
  SLOTS.forEach((slot, i) => {
    eq[slot] = best.s[i] ? /** @type {Item} */ (best.s[i]).id : (eqNow[slot] || null);
    if (eq[slot] !== (eqNow[slot] || null)) changes.push(slot);
  });
  let other = null;
  const top = best.v;
  /** @type {(State & { k: string })|null} */ let lead = null;
  if (kind) for (const k of new Set(bySlot[wi].map(kindOf))) {
    if (k === kind) continue;
    const r = peek(only(k), best.s, wi, score);
    if (!lead || r.v > lead.v) lead = { ...r, k };
  }
  if (lead) {
    /* 便宜找法沒贏，只替分數最高的那一種多做一次兩格一起換：成對詞條要這樣才找得到 */
    const r = lead.v > top ? lead : climb(lead.s, only(lead.k), score);
    if (r.v > top) { const it = /** @type {Item} */ (r.s[wi]); other = { id: it.id, name: itemName(it), pw: r.v }; }
  }
  const from = score(worn);
  return { eq, from, to: best.v, changes, other, evals: score.count() };
}

/**
 * 照表穿（一鍵穿上與「換回剛剛的」共用）。null＝那格脫掉（原本就是空的）；裝備已經不在或格子不對＝保留現在那格。
 * @param {NwSave} nw
 * @param {Record<string, string|null>} ids
 */
export function applyEq(nw, ids) {
  for (const [slot, id] of Object.entries(ids)) {
    if (id === null) { nw.eq[slot] = null; continue; }
    const it = list(nw.gear).find((/** @type {any} */ g) => g && g.id === id);
    if (it && gearDef(it.k) && slotOf(it) === slot) nw.eq[slot] = id;
  }
  syncLegacy(nw);
}
