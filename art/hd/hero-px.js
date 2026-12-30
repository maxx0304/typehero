// 格子版主角（戰鬥側身，面向左）：34×39，角色高約 35 格，畫面上放大 2 倍。
// 底層身體＋頭髮，再疊頭盔、盔甲、手套、靴子、武器。每一格的顏色都是手擺的，只有最外一圈描邊是自動的。
import { INK, R, PIECES } from './hero-px-gear.js';
import { W, H, setsOf } from './hero-px-kit.js';
import { pxMale } from './hero-px-m.js';
import { pxFemale } from './hero-px-f.js';
import { lift } from './lift.js';

export const PW = W, PH = H;
/* 還沒重畫的套裝沿用 34×38 的舊畫法，置中墊進同一塊畫布 */
const OW = 34, OH = 38;
const DARK = new Map(Object.values(R).flatMap(ramp => ramp.map(c => [c, ramp[ramp.length - 1]])));
const P = (x, y, ramps, rows) => ({ x, y, ramps, rows });
/* 站姿：腿距、前後腳落點、兩手高低。依武器（沒拿武器看男女）各有一點不同 */
export const STANCE = {
  m: { legs: 'wide', arm: 'mid', handF: [5, 21], handR: [21, 24] },
  f: { legs: 'narrow', arm: 'high', handF: [7, 20], handR: [20, 23] },
  staff: { legs: 'mid', arm: 'mid', handF: [5, 21], handR: [21, 23] },
  bow: { legs: 'wide', arm: 'low', handF: [3, 21], handR: [21, 24] },
  dagger: { legs: 'mid', arm: 'high', handF: [5, 19], handR: [21, 24] }
};
/* 腿的格子圖和前後靴的落點要一起換 */
const LEGS = {
  wide: { rows: ['...112233334....', '..1122#.#3344...', '..112#...#334...', '.112#.....#334..', '.13#.......#34..'], feet: [[9, 31], [20, 30]] },
  mid: { rows: ['...112233334....', '...122##3344....', '..112#..#3344...', '..112#...#334...', '..13#.....#34...'], feet: [[10, 31], [19, 30]] },
  narrow: { rows: ['....1133334.....', '....123#334.....', '...112#.#344....', '...13#...#34....', '...13#...#34....'], feet: [[11, 31], [18, 30]] }
};
/* 前臂三種高度：落點跟著前手走 */
const ARM = {
  high: { at: [3, -1], rows: ['.#1123', '#1123#', 'aab##.', 'ab#...'] },
  mid: { at: [2, -3], rows: ['...#112', '..#1123', '.#1123#', 'aab##..', 'ab#....'] },
  low: { at: [2, -3], rows: ['......#112', '....##1123', '..#11123#.', 'aab###....', 'ab#.......'] }
};
const shoe = P(0, 0, [R.leather, R.cord], [
  '.ab.',
  '.12.',
  '.123',
  '1123',
  '4444']);
const torso = P(11, 16, [R.linen, R.leather, [R.mustard[0], R.mustard[1], R.skin[2]]], [
  '..11zz33....',
  '.1112zz23444',
  '.12#21z4#44.',
  '.12#2114#44.',
  '.11#2114#44.',
  '.11#1124#44.',
  '..aaaxaabbc.',
  '..bbbybbbcc.',
  '..1112#3444.',
  '.11122#13444',
  '.33344#34444']);
const armR = P(-1, -6, [R.linen, R.skin], [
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
/* 臉是四分之三側：遠側眼一格寬，近側眼白只一格，瀏海陰影壓到眼上緣 */
const face = (f, eye) => P(11, 9, [R.skin, eye], [
  '22222223',
  '33333333',
  '3cc33cc3',
  '1c111ca2',
  '1b111ba2',
  '11111122',
  f ? '..11122.' : '.2111223',
  f ? '...233..' : '..2333..']);
/* 戴盔時從盔後露出來的馬尾 */
const TAIL = P(20, 7, [R.hairF, R.red], [
  '.aa...',
  '1112..',
  '.11223',
  '..1123',
  '..1223',
  '..1123',
  '..1223',
  '.11233',
  '.1223.',
  '.123..',
  '.23...']);
const HAIR = {
  short: P(9, 3, [R.hairM, [R.hairM[0]]], [
    '.....a..1.....',
    '...1a.1a13....',
    '..1aa11a1133..',
    '.11a1122113343',
    '.112211231334.',
    '12211221133434',
    '2233.233.34434',
    '2.3...3..43444',
    '.3...4....4344',
    '..........4434',
    '..........344.',
    '...........4..']),
  long: P(9, 3, [R.hairF, R.red, [R.hairF[0]]], [
    '.....x113..x13.',
    '...1x1122x.1134',
    '..1xx112213a.44',
    '.11x1122113a34.',
    '.1122112211.344',
    '11221122113.344',
    '2233.234.34..34',
    '2.3...3..43.344',
    '.3...3....43444',
    '.3.......343.34',
    '.3.......4343.4',
    '..........434..',
    '.........4344..',
    '..........44...'])
};

function paint(buf, part, dx = 0, dy = 0, keep) {
  const [a, b = a, c = a] = part.ramps;
  part.rows.forEach((row, j) => [...row].forEach((ch, i) => {
    if (ch === '.') return;
    const x = part.x + dx + i, y = part.y + dy + j;
    if (x < 0 || y < 0 || x >= OW || y >= OH || (keep && !keep(x, y))) return;
    const color = ch === '#' ? INK : ch >= '1' && ch <= '4' ? a[Math.min(ch - 1, a.length - 1)] : ch >= 'x' ? c[ch.charCodeAt(0) - 120] : b[ch.charCodeAt(0) - 97];
    if (!color) throw new Error('沒有這個色：' + ch + ' @ ' + part.rows[0]);
    buf[y * OW + x] = color;
  }));
}

/** look：{ body:'m'|'f', gear:{helm,armor,gloves,boots,weapon} }；沒給的部位露出底層。回傳 {w,h,data} */
export const pxHero = look => lift(rawHero(look));
function rawHero(look = {}) {
  if (setsOf(look.gear)) return (look.body === 'f' ? pxFemale : pxMale)(look.gear || {});
  const G = look.gear || {}, f = look.body === 'f', buf = new Array(OW * OH).fill(null);
  const piece = slot => G[slot] && PIECES[slot][typeof G[slot] === 'string' ? G[slot] : G[slot].id];
  const put = (list, dx, dy, keep) => list.forEach(p => paint(buf, p, dx, dy, keep));
  const boots = piece('boots'), gloves = piece('gloves'), helm = piece('helm'), weapon = piece('weapon') || [];
  const kind = G.weapon ? (G.weapon.includes?.('staff') ? 'staff' : G.weapon.includes?.('bow') ? 'bow' : 'dagger') : null;
  const st = STANCE[kind || (f ? 'f' : 'm')], legs = LEGS[st.legs], arm = ARM[st.arm], [hx, hy] = st.handF;
  weapon.filter(p => p.under).forEach(p => paint(buf, p, hx, hy));
  paint(buf, armR, ...st.handR);
  paint(buf, P(9, 27, [R.pants], legs.rows));
  legs.feet.forEach(([x, y]) => boots ? put(boots, x, y) : paint(buf, shoe, x, y));
  paint(buf, torso);
  const hand = ([x, y]) => gloves ? put(gloves, x, y) : paint(buf, fist, x, y);
  hand(st.handR);
  put(piece('armor') || []);
  paint(buf, P(hx + arm.at[0], hy + arm.at[1], [R.linen, R.skin], arm.rows));
  if (!helm?.[0].full) paint(buf, face(f, f ? R.eyeF : R.eyeM));
  const long = (look.style || (f ? 'long' : 'short')) === 'long';
  /* 戴盔：帽沿以上和後腦的頭髮收掉，只留臉旁的鬢髮；長髮另外從盔後垂下 */
  paint(buf, HAIR[long ? 'long' : 'short'], 0, 0, helm ? (x, y) => y > 10 && x < 20 : null);
  if (helm && long) paint(buf, TAIL);
  if (helm) put(helm);
  put(weapon.filter(p => !p.under), hx, hy);
  hand(st.handF);

  const data = new Uint8ClampedArray(PW * PH * 4), at = (x, y) => x >= 0 && y >= 0 && x < OW && y < OH ? buf[y * OW + x] : null;
  for (let y = 0; y < OH; y++) for (let x = 0; x < OW; x++) {
    let c = at(x, y);
    if (!c) {
      const lit = !at(x - 1, y) && !at(x, y - 1) && (at(x + 1, y) || at(x, y + 1));
      if (lit && lit !== INK) c = DARK.get(lit) || INK;
      else if (at(x - 1, y) || at(x + 1, y) || at(x, y - 1) || at(x, y + 1)) c = INK;
    }
    if (c) data.set([...[1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)), 255], ((y + 3) * PW + x + 7) * 4);
  }
  return { w: PW, h: PH, data };
}
