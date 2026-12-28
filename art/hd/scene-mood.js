// HD-2D 同一張場景換光：黃昏、下雨。只改顏色，不重畫；底圖、前景、魔物、主角走同一套。沒有 DOM。
import { noise } from './scene.js';

/* sky／land＝[r,g,b] 乘色（sky 是畫面最上面，往地平線漸變到 horizon）；sat＝飽和度；sun＝加亮的落日 */
export const MOODS = {
  day: { name: '白天' },
  dusk: { name: '黃昏', sky: [.66, .46, .8], horizon: [1.3, .72, .46], land: [1.06, .74, .62], sprite: [1.08, .8, .68], sat: 1.05, sun: { x: .2, y: .34, r: .5, c: [150, 70, 20] } },
  rain: { name: '下雨', sky: [.52, .58, .72], horizon: [.74, .83, .92], land: [.76, .84, .96], sprite: [.84, .9, 1], sat: .5 }
};

const tone = (d, i, m, sat) => { const l = d[i] * .3 + d[i + 1] * .59 + d[i + 2] * .11; for (let j = 0; j < 3; j++) d[i + j] = (l + (d[i + j] - l) * sat) * m[j]; };

/** img＝{w,h,data}（原地改）。horizon＝地平線在第幾列；scenery=false 代表是角色，只套乘色 */
export function relight(img, key, { horizon = 142, scenery = true } = {}) {
  const M = MOODS[key]; if (!M?.sat) return img;
  const { w, h, data: d } = img;
  for (let y = 0; y < h; y++) {
    const up = Math.min(1, Math.max(0, y / horizon)), down = Math.min(1, Math.max(0, (y - horizon) / 26));
    const m = !scenery ? M.sprite : y < horizon ? M.sky.map((v, j) => v + (M.horizon[j] - v) * up * up) : M.horizon.map((v, j) => v + (M.land[j] - v) * down);
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4; if (!d[i + 3]) continue;
      tone(d, i, m, M.sat);
      if (!scenery) continue;
      if (M.sun) { const q = 1 - Math.hypot((x - M.sun.x * w) / (M.sun.r * w), (y - M.sun.y * h) / (M.sun.r * h * .8)); if (q > 0) for (let j = 0; j < 3; j++) d[i + j] += M.sun.c[j] * q * q; }
      /* 雨天：天上壓一層不均勻的烏雲 */
      if (key === 'rain' && y < horizon - 8) { const n = noise(x * .016, y * .045) * .7 + noise(x * .06, y * .11) * .3, k = Math.max(0, n - .42) * (1 - up) * 1.4; for (let j = 0; j < 3; j++) d[i + j] *= 1 - k * .7; }
    }
  }
  return img;
}
