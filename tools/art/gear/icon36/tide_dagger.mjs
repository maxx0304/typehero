/* 浪花雙刀 36 格版。概念同設定單：整把刀是一道捲起來的浪。刀身細長上揚、刀尖收成一點；護手延伸成一道包住手指的浪（護弓）。 */
import { icon } from '../icon.mjs'; import { ribbon, prof } from '../plate.mjs';
export const key = 'tide_dagger';
const A0 = 30, A1 = 80, GRIP = 14, LEN = 57, path = [];
for (let s = 0, x = 4, y = 42.5; s <= LEN; s += .5) { path.push([x, y]); const a = (A0 + (A1 - A0) * Math.max(0, (s - GRIP) / (LEN - GRIP)) ** 1.1) * Math.PI / 180; x += Math.cos(a) * .5; y -= Math.sin(a) * .5; }
const cut = (a, b) => path.slice(a * 2, b * 2 + 1), at = (s, w) => ribbon(path, () => w).hi[Math.round(s * 2)];
const blade = ribbon(cut(17, 57), prof([[0, 1.8], [.3, 2.4], [.6, 2.6], [.7, 4.2], [.72, 1.9], [1, 0]]), prof([[0, 1.8], [.45, 2.4], [.7, 2.8], [1, 0]]));
const edge = blade.lo.map(([x, y], i) => [x + (blade.hi[i][0] - x) * .16, y + (blade.hi[i][1] - y) * .16]);
const bowGuard = [at(1, -2), at(3, -4.6), at(8, -5.8), at(13, -6.6), at(17, -5)];
export const grid = () => icon([
  /* 白刃只亮前三分之二，根部留鋼色；刀身一道短血槽。整條白從頭到尾會太工整、刀背另貼藍色會像補丁（盲測抓到） */
  { ...blade, m: 'tide', sway: .16, tex: 1, seams: [[at(21, .6), at(27, .9), at(33, 1.1), at(38, 1.2)]], trims: [{ L: edge.slice(24, -4), m: 'steel', one: 0 }] },
  { ...ribbon(bowGuard, prof([[0, .6], [.5, .8], [1, 1.3]])), m: 'gold' },
  { ...ribbon(cut(2, 14), prof([[0, 1.5], [.5, 2], [1, 1.6]])), m: 'fin', seams: [5, 8.5, 12].map(s => [at(s, 2.4), at(s + 1.5, -2.4)]) },
  { P: [at(0, .4), at(.5, 2.4), at(3, 2), at(3.4, -1.6), at(1, -2.6)], m: 'gold' },
  { P: [at(13.4, 1.4), at(14, 4.4), at(17, 7.4), at(20.6, 7), at(17.6, 4.4), at(18.4, 0), at(18, -4), at(15.6, -4.6), at(14, -1.6)], m: 'gold' }
], 36, .75);
