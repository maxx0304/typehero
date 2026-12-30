/* 人物與怪物共用的調亮曲線（老師 2026-12-29 選的「再亮一點」）：暗部提得多、亮部提得少，黑框不動，才不會像蒙一層霧。
   海岸以後的怪物在 tools/art/mon/from-image.py 轉圖時就套好了，不要再套一次。 */
const G = 1.4;
export function lift({ w, h, data, ...rest }) {
  const d = new Uint8ClampedArray(data);
  for (let i = 0; i < d.length; i += 4) {
    const l = d[i] * .3 + d[i + 1] * .59 + d[i + 2] * .11;
    if (!d[i + 3] || l < 18) continue;
    const k = Math.max(1, Math.min(255 * (l / 255) ** (1 / G) / l, 252 / Math.max(d[i], d[i + 1], d[i + 2])));
    for (let j = 0; j < 3; j++) d[i + j] *= k;
  }
  return { ...rest, w, h, data: d };
}
