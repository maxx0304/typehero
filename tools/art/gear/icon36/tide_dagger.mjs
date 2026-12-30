/* 浪花雙刀（魔物：彈塗魚）。照 docs/research/art/gear/tide_dagger.md 的設定單畫，要改造型先改設定單。 */
import { icon } from '../icon.mjs'; import {  ribbon, prof } from '../plate.mjs';
export const key = 'tide_dagger';
/* 中心線：握柄直，刀身一路往上彎。s＝離柄尾多遠 */
const A0 = 31, A1 = 74, GRIP = 13, LEN = 52, path = [];
for (let s = 0, x = 4.5, y = 42.5; s <= LEN; s += .5) { path.push([x, y]); const a = (A0 + (A1 - A0) * Math.max(0, (s - GRIP) / (LEN - GRIP)) ** 1.15) * Math.PI / 180; x += Math.cos(a) * .5; y -= Math.sin(a) * .5; }
const cut = (a, b) => path.slice(a * 2, b * 2 + 1), at = (s, w) => ribbon(path, () => w).hi[s * 2];
const blade = ribbon(cut(16, 52), prof([[0, 2.2], [.6, 3.4], [.69, 4.9], [.72, 2.2], [1, .3]]), prof([[0, 2.3], [.4, 3.2], [.68, 4.5], [.86, 3.4], [1, .4]]));
export const grid = () => icon([
  { ...blade, m: 'steel', r: 5, k: 3.4, tilt: [-.3, -.34], glow: { L: blade.lo, w: 1.7 } },
  { ...ribbon(cut(14, 17), () => 2.7), m: 'steel', r: 2.6, k: 1.4 },
  { ...ribbon(cut(2, 14), () => 2.1), m: 'fin', r: 2.1, k: 1.3, sd: .4, seams: [4, 7, 10].map(s => [at(s, 2.4), at(s + 2, -2.4)]) },
  { ...ribbon(cut(0, 3), prof([[0, 1.6], [1, 2.6]])), m: 'gold', r: 2.4, k: 2.4 },
  { P: [at(13, 0), at(12.5, 1.5), at(14, 6.4), at(17.5, 7.4), at(15.5, 0), at(17.5, -7.4), at(14, -6.4), at(12.5, -1.5)], m: 'gold', r: 1.6, k: 1.1 }
], 36, .75);
