/* 通用「轉輪開獎」的排程（純函式，不碰畫面；畫面在 screens/loot-roll.js）。
   結果由呼叫端先抽好；這裡只決定圖示怎麼排、每格停多久，所以動畫播不播完、被略過、頁面中途關掉，都不影響抽到什麼。 */

export const ROLL_TICKS = 28;   // 準星前進的格數

/**
 * 每格之間的等待（毫秒）：一開始很快像在捲，越後面越慢，最後幾格明顯一格一格跳；嚴格遞增，總和約等於 totalMs。
 * @param {number} [totalMs]
 * @param {number} [ticks]
 * @returns {number[]}
 */
export function rollDelays(totalMs = 3400, ticks = ROLL_TICKS) {
  const raw = Array.from({ length: ticks }, (_, i) => 0.12 + Math.pow(i / Math.max(1, ticks - 1), 3));
  const k = totalMs / raw.reduce((a, b) => a + b, 0), out = [];
  raw.forEach((w, i) => { let d = Math.round(w * k); if (i && d <= out[i - 1]) d = out[i - 1] + 1; out.push(d); });
  return out;
}

/**
 * 轉輪上的 id 序列：第 stop 格（準星停的那格）一定是 resultId，其餘從 poolIds 隨機取、相鄰盡量不重複；兩側各留 pad 格。
 * @param {string[]} poolIds
 * @param {string} resultId
 * @param {() => number} rnd  回 0～1
 * @param {number} [ticks]
 * @param {number} [pad]
 * @returns {{ strip: string[], stop: number }}
 */
export function rollStrip(poolIds, resultId, rnd, ticks = ROLL_TICKS, pad = 3) {
  const src = poolIds.length ? poolIds : [resultId], len = ticks + pad + 1, stop = ticks, strip = [];
  const pick = () => src[Math.floor(rnd() * src.length) % src.length];
  for (let i = 0; i < len; i++) { let k = pick(); for (let t = 0; t < 6 && src.length > 1 && k === strip[i - 1]; t++) k = pick(); strip.push(k); }
  strip[stop] = resultId;
  for (const j of [stop - 1, stop + 1]) if (src.length > 1 && strip[j] === resultId) strip[j] = src.find(k => k !== resultId);
  return { strip, stop };
}
