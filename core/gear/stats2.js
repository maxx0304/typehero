/* 詞條與新防禦進五格加總（gearStats 旗標開時用）。只接「純數值」詞條：鋒利／強襲／神聖的攻擊力、堅固／厚甲、強健／壯碩、穩盾、護盾；
   其餘戰鬥行為類詞條（暴擊、吸血、燒傷、冰凍…）第一階段只存資料與顯示，不在這裡。上限都經過 affix-sum.js 的 capEffect。 */
import { sumAffix } from './affix-sum.js';
/**
 * @param {any} s gearStats 組到一半的物件（def＝四件防具基底防禦點數合計）
 * @param {any[]} items 穿著的裝備
 */
export function withAffixes(s, items) {
  const a = sumAffix(items);
  s.atk = Math.round((s.atk + a.atkFlat) * (1 + a.atkPct / 100));
  s.def = Math.round((s.def || 0) + a.def); s.hp = s.hp + Math.round(a.hp); s.barrier = Math.round(a.barrier);
  s.shield = Math.round((s.shield + a.shield) * 100) / 100;
  return s;
}
