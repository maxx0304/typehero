/* 浪花法杖（留給深海區，只用海洋元素）。照 docs/research/art/gear/tide_staff.md 的設定單畫，要改造型先改設定單。 */
import { icon } from '../icon.mjs'; import {  ribbon, prof } from '../plate.mjs';
export const key = 'tide_staff';
/* 中心線：直的杖身 → 微微上彎 → 順時針捲成鉤 */
const S1 = 27, S2 = 34, TURN = 218, END = S2 + 8.6 * TURN * Math.PI / 180, path = [], C = [34.2, 21.2];
for (let s = 0, x = 4.5, y = 44; s <= END; s += .5) { path.push([x, y]); const a = (s < S1 ? 47 : s < S2 ? 47 + (s - S1) / (S2 - S1) * 30 : 77 - (s - S2) / (END - S2) * TURN) * Math.PI / 180; x += Math.cos(a) * .5; y -= Math.sin(a) * .5; }
const cut = (a, b) => path.slice(a * 2, b * 2 + 1), at = (s, w) => ribbon(path, () => w).hi[Math.round(s * 2)];
const wave = (a, b, h) => ({ P: [at(a, 0), at(a + (b - a) * .55, h * .8), at(b + 1, h + 3), at(b + .4, h * .45), at(b + 1.5, 0)], m: 'sea', r: 3.4, k: 2, tips: [{ P: [at(b - 3.4, h - 1), at(b - 2, h + 5), at(b + 4, h + 5), at(b + 3, h - 1)], m: 'foam' }] });
const [T, R, B, L] = [[0, -6.2], [4.3, 0], [0, 6.2], [-4.3, 0]].map(([x, y]) => [C[0] + x, C[1] + y]), M = [C[0] - .6, C[1] - .6];
const facet = (P, tilt) => ({ P, m: 'foam', r: 1, k: .3, g: 'gem', tilt });
export const grid = () => icon([
  wave(44.5, 51.5, 5.2), wave(37, 45, 7.6), wave(28.5, 36.5, 7.4),
  { ...ribbon(cut(0, 66), prof([[0, .9], [.35, 1.1], [.55, 2.3], [.75, 1.8], [1, .7]])), m: 'bone', r: 2.6, k: 2.8 },
  { ...ribbon(cut(25, 28), () => 2.3), m: 'gold', r: 2, k: 1.6 }, { ...ribbon(cut(0, 3), () => 2), m: 'gold', r: 1.8, k: 1.8 },
  { P: [T, M, L], m: 'foam', g: 'gem', one: 1 }, { P: [T, R, M], m: 'foam', g: 'gem', one: 2 }, { P: [L, M, B], m: 'foam', g: 'gem', one: 3 }, { P: [M, R, B], m: 'foam', g: 'gem', one: 4 }
], 36, .75);
