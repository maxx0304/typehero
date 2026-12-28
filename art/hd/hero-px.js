// 格子版主角（戰鬥側身，面向左）：34×39，角色高約 35 格，畫面上放大 2 倍。
// 底層身體＋頭髮，再疊頭盔、盔甲、手套、靴子、武器。每一格的顏色都是手擺的，只有最外一圈描邊是自動的。
import { INK, R, PIECES } from './hero-px-gear.js';

export const PW = 34, PH = 39;
const DARK = new Map(Object.values(R).flatMap(ramp => ramp.map(c => [c, ramp[ramp.length - 1]])));
const P = (x, y, ramps, rows) => ({ x, y, ramps, rows });
/* 手腳的落點：動作只要移這幾個點 */
export const AT = { handF: [5, 21], handR: [21, 24], footF: [8, 31], footR: [20, 30] };

const legs = P(9, 28, [R.pants], [
  '...1122##2233...',
  '..1122#..#2233..',
  '..112#....#223..',
  '.112#......#233.']);
const shoe = P(0, 0, [R.leather, R.cord, ['#d0904c']], [
  '.xbbc.',
  '.1223.',
  '.abbc.',
  '.1223.',
  '112233',
  '444444']);
const torso = P(11, 16, [R.linen, R.leather, [R.gold[0], R.gold[1], R.skin[2]]], [
  '..11zz22....',
  '.112zz2233..',
  '.11#1z31#33.',
  '.11#1131#33.',
  '.11#1131#33.',
  '.11#1131#33.',
  '..aaaxaabbc.',
  '..bbbybbbbc.',
  '..1131131233',
  '.11131131233',
  '.11131#31233',
  '.1113.#.1233',
  '..11...#.23.']);
const armF = P(7, 18, [R.linen, R.skin], [
  '...#112',
  '..#1123',
  '.#1123#',
  'aab##..',
  'ab#....']);
const armR = P(20, 18, [R.linen, R.skin], [
  '2#..',
  '23#.',
  '223#',
  '.23#',
  '.233',
  '.ab#',
  '.abc']);
const fist = P(0, 0, [R.skin], [
  '111.',
  '1123',
  '1#23',
  '.33.']);
/* 臉：眉、兩格高的眼睛，不畫鼻子嘴巴 */
const face = f => P(11, 9, [R.skin, R.eye, ['#f6caa0']], [
  '12222223',
  '23333332',
  '2cc32cc3',
  'ac11ac13',
  'xbx1ab13',
  '1xx11123',
  f ? '..1x123.' : '.1x11223',
  f ? '...233..' : '..2333..']);
const HAIR = {
  short: P(9, 3, [R.hairM, ['#d4964e']], [
    '.....a..1.....',
    '...1a.1a12....',
    '..1aa11a1122..',
    '.11a1122112232',
    '.112211221223.',
    '12211221122323',
    '2233.233.23323',
    '2.3...3..32333',
    '.3...3....3233',
    '..........3323',
    '..........233.',
    '...........3..']),
  long: P(9, 3, [R.hairF, R.red, ['#ffe9a8']], [
    '.....x112..x12.',
    '...1x1122x.1123',
    '..1xx112212a.33',
    '.11x1122112a23.',
    '.1122112211.233',
    '11221122112.233',
    '2233.233.23..23',
    '2.3...3..32.233',
    '.3...3....32333',
    '.3.......232.23',
    '.3.......3232.3',
    '..........323..',
    '.........3233..',
    '..........33...'])
};

function paint(buf, part, dx = 0, dy = 0, keep) {
  const [a, b = a, c = a] = part.ramps;
  part.rows.forEach((row, j) => [...row].forEach((ch, i) => {
    if (ch === '.') return;
    const x = part.x + dx + i, y = part.y + dy + j;
    if (x < 0 || y < 0 || x >= PW || y >= PH || (keep && !keep(x, y))) return;
    const color = ch === '#' ? INK : ch >= '1' && ch <= '4' ? a[Math.min(ch - 1, a.length - 1)] : ch >= 'x' ? c[ch.charCodeAt(0) - 120] : b[ch.charCodeAt(0) - 97];
    if (!color) throw new Error('沒有這個色：' + ch + ' @ ' + part.rows[0]);
    buf[y * PW + x] = color;
  }));
}

/** look：{ body:'m'|'f', gear:{helm,armor,gloves,boots,weapon} }；沒給的部位露出底層。回傳 {w,h,data} */
export function pxHero(look = {}) {
  const G = look.gear || {}, f = look.body === 'f', buf = new Array(PW * PH).fill(null);
  const piece = slot => G[slot] && PIECES[slot][typeof G[slot] === 'string' ? G[slot] : G[slot].id];
  const put = (list, dx, dy, keep) => list.forEach(p => paint(buf, p, dx, dy, keep));
  const boots = piece('boots'), gloves = piece('gloves'), helm = piece('helm');
  (piece('weapon') || []).filter(p => p.under).forEach(p => paint(buf, p));
  paint(buf, armR);
  paint(buf, legs);
  [AT.footF, AT.footR].forEach(([x, y]) => boots ? put(boots, x, y) : paint(buf, shoe, x, y));
  paint(buf, torso);
  const hand = ([x, y]) => gloves ? put(gloves, x, y) : paint(buf, fist, x, y);
  hand(AT.handR);
  put(piece('armor') || []);
  paint(buf, armF);
  if (!helm?.[0].full) paint(buf, face(f));
  const hair = HAIR[look.style || (f ? 'long' : 'short')];
  /* 戴盔：帽沿以上的頭髮收掉；全罩只留垂到肩後的髮尾 */
  paint(buf, hair, 0, 0, !helm ? null : helm[0].full ? (x, y) => f && y > 14 && x > 19 : (x, y) => y > 10);
  if (helm) put(helm);
  put((piece('weapon') || []).filter(p => !p.under));
  hand(AT.handF);

  const data = new Uint8ClampedArray(PW * PH * 4), at = (x, y) => x >= 0 && y >= 0 && x < PW && y < PH ? buf[y * PW + x] : null;
  for (let y = 0; y < PH; y++) for (let x = 0; x < PW; x++) {
    let c = at(x, y);
    if (!c) {
      const lit = !at(x - 1, y) && !at(x, y - 1) && (at(x + 1, y) || at(x, y + 1));
      if (lit && lit !== INK) c = DARK.get(lit) || INK;
      else if (at(x - 1, y) || at(x + 1, y) || at(x, y - 1) || at(x, y + 1)) c = INK;
    }
    if (c) data.set([...[1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)), 255], (y * PW + x) * 4);
  }
  return { w: PW, h: PH, data };
}
