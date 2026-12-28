// 男版格子主角（布衣、炎牙狼兩套）：每一格的位置和顏色都是手擺的，外框依受光方向換色。
// 與 hero-px.js 同尺寸（34×38），面向左、四分之三側。其他部位的男版還沒重擺，會走舊路徑。
import { INK } from './hero-px-gear.js';

export const W = 34, H = 38;
/* 每套色票的字母固定：大寫＝膚色與眼，小寫＝髮，數字＝主衣料，其餘依部件 */
export const SKIN = { A: '#f6d3a8', B: '#dda074', C: '#ac6a4c', D: '#70382c', E: '#3e1c1e' };
export const TRIM = { G: '#e8c468' };
export const EYE = { K: '#1e1620', I: '#34563c', O: '#ece4d4' };
const HAIR = { p: '#e0bc84', q: '#b08454', r: '#7c5436', s: '#50302a', t: '#2c181c' };
export const LINEN = { 1: '#d8ceb0', 2: '#a08e72', 3: '#6a5448', 4: '#3a242a' };
export const MUSTARD = { M: '#cc9e46', N: '#966a2c', Q: '#62401e', R: '#3a1e18' };
export const LEATHER = { a: '#a26a3c', b: '#6e4228', c: '#43221e', d: '#291214' };
export const PANTS = { j: '#a08a6a', e: '#7c6650', f: '#554238', g: '#37262c', h: '#22131a' };
export const SASH = { u: '#b8382a', v: '#7e1c1e', w: '#470e14' };
// 暗階偏藍、反光偏褐，整片鐵才不會是同一種灰
export const IRON = { 0: '#63524e', 5: '#eceef2', 6: '#9c9ca8', 7: '#6a6878', 8: '#434058', 9: '#27233a' };
// 腿和靴用壓暗的鐵，上下半身才分得開
const DIRON = { 0: '#4a3a3a', 5: '#d4d8e0', 6: '#73737f', 7: '#4e4c5e', 8: '#322f46', 9: '#201c30' };
const RUST = { x: '#bc4c24', y: '#84290f', z: '#4c160e', Z: '#2c0c0e' };
export const BONE = { m: '#d8c8a4', n: '#988466', o: '#5c4a3e' };

/* 外框：受光側（上、左）不用黑，改用同材質的中暗色 */
export const RIM = new Map([
  [SKIN.A, SKIN.D], [SKIN.B, SKIN.D], [SKIN.C, SKIN.D], [HAIR.p, HAIR.s], [HAIR.q, HAIR.s], [HAIR.r, HAIR.s], [HAIR.s, HAIR.t], [HAIR.t, HAIR.t],
  [LINEN[1], LINEN[3]], [LINEN[2], LINEN[4]], [MUSTARD.M, MUSTARD.Q], [MUSTARD.N, MUSTARD.R], [IRON[0], IRON[9]], [IRON[5], IRON[8]], [IRON[6], IRON[8]], [IRON[7], IRON[9]],
  [RUST.x, RUST.z], [RUST.y, RUST.Z], [BONE.m, BONE.o], [LEATHER.a, LEATHER.c]
]);

export const DEEP = new Set([INK, HAIR.t, PANTS.h, LINEN[4], MUSTARD.R, LEATHER.d, SKIN.E, IRON[9], DIRON[9], RUST.Z, SASH.w]);

export const L = (x, y, pal, rows, bare) => ({ x, y, pal: Object.assign({ '#': INK }, ...pal), rows, bare });

/* 頭：近側眼一格白一格深，遠側眼只有一格；瀏海把眉毛整個蓋住 */
const head = L(10, 2, [SKIN, EYE, HAIR], [
  '.......ss.....',
  '....sssqs..s..',
  '...sqppsqqs...',
  '..sqpsqpsqqs..',
  '.sqpsqppsrsqs.',
  '.qpsqppsrrsqrt',
  'sqpsqpqsrssqtt',
  '..qsqAqsrsBttt',
  '.ttsBCsCssCttt',
  '.t.KCCCKKKCst.',
  '.t.IBAAIOBCt..',
  '...BAAAABCDt..',
  '....BAAABDt...',
  '.....CCDD.....']);
const clothHat = L(10, 1, [LEATHER, { m: '#8a9a8a', n: '#526458' }], [
  '..........mm..',
  '.........mnn..',
  '....aaaabmn...',
  '..aaaabbbbcc..',
  '.aaabbbbbbccd.',
  '.cccccaaccccd.',
  'aabbbbbbbbbccd',
  'cccddddddddd..']);

/* ── 布衣：米色襯衫、赭黃背心、紅腰巾、棕長褲 ── */
const cloth = {
  legs: [L(9, 24, [PANTS], [
    '....jjfhhfhh..',
    '....jefhhfhh..',
    '....efg#jghh..',
    '...jje#..fhh..',
    '...hhh...jhh..',
    '..jfh....jhh..',
    '..efh....fhh..',
    '..hhh....hhh..'])],
  torso: [L(11, 15, [LINEN, MUSTARD, LEATHER, SASH, SKIN, TRIM], [
    '.....CD.....',
    '..MN1BC2aQ..',
    '.MMNR1BabcR.',
    '.MGNR4abcRRR',
    '.MNQR4bcdRRR',
    '..GQabcd4RR.',
    '..Nabcd4RRR.',
    '..abcd4RRRR.',
    '..abbdGGdbd.',
    '..uuvwwwwwdd',
    '..MNuvRRabdd',
    '..NQvw.RRdd.',
    '......w.....'])],
  nearArm: [L(19, 16, [LINEN, SKIN, MUSTARD], [
    '.11..',
    '1123.',
    '11224',
    '.1224',
    '.2334',
    '.MNQ.',
    '.BBD.',
    '.ABC.'])],
  farArm: [L(8, 17, [LINEN, SKIN], [
    '....23',
    '...234',
    '...23.',
    '..234.',
    '..BC4.',
    '..BC..'])],
  farArmBow: [L(7, 17, [LINEN, SKIN], [
    '......23',
    '....1234',
    '..12344.',
    '.BC44...',
    'ABC.....'])],
  boots: [9, 18], hand: [[9, 23], [19, 24]], bootY: [31, 31],
};
export const clothGloves = {
  far: [[LEATHER], ['aabd', 'adbd', '.dd.']],
  bow: [[LEATHER], ['aabc', 'dddb', 'abbc', '.dd.']],
  near: [[LEATHER], ['daabd', 'dabbd', 'dadad', '.ddd.']]
};
export const BOOT_L = [LEATHER, PANTS, { T: '#c8905a' }, TRIM];
export const clothBoots = [
  [BOOT_L, ['..TTb.', '..ddd.', '..aGc.', 'TTbbc.', 'ccddd.']],
  [BOOT_L, ['TTb..', 'ddd..', 'aGc..', 'Tbbc.', 'cddd.']]];

/* ── 炎牙狼：開面狼首盔、短紅鬃、鐵胸甲、凸肩甲 ── */
const wolfHelm = [L(8, 0, [IRON, BONE, RUST], [
  '......88....89...',
  '......678..9768..',
  '......76889667...',
  '.....66779866089.',
  '....556879977089.',
  '...56678866779908',
  '..5667yx96778866.',
  '.8866778967789yy.',
  '..99m9m998899900x',
  '...........897xyz',
  '...........08xyz.',
  '...........79yxz.',
  '............9yz..',
  '............zz...'])];
/* 盔下只露臉和鬢角 */
const wolfFace = L(10, 9, [SKIN, EYE, HAIR], [
  '.sssssss......',
  '.tsBCsCsss....',
  '.t.KBAAKKBC...',
  '.t.IBAAIOBC...',
  '...BAAAABCD...',
  '....BAAABD....',
  '.....CCDD.....']);
const wolf = {
  farArmBow: [L(7, 17, [RUST, IRON], [
    '......xy',
    '....xyzz',
    '..678yz.',
    '.6789...',
    '789.....'])],
  boots: [6, 19], hand: [[7, 22], [20, 23]], bootY: [31, 30],
  farArm: [L(8, 17, [RUST, IRON], [
    '....xy',
    '...xyz',
    '..xyzZ',
    '.678Z.',
    '6789..',
    '789...'])],
  legs: [L(7, 24, [PANTS, DIRON], [
    '......effggghh....',
    '.....eefgfhghh....',
    '...eeefg#hhhhh....',
    '..678h....#hhh9...',
    '..567......#ghh9..',
    '..608.......#889..',
    '.678.........899..',
    '.899..............'])],
  torso: [L(11, 15, [IRON, RUST, LEATHER, BONE, SKIN], [
    '.....CD.....',
    '..xy7CD7yz..',
    '.y567897690.',
    '.x56679967089',
    '.y079908960Z',
    '..66899860Z.',
    '..yxyzZyzzZ.',
    '..zyZZZzZZZ.',
    '..abm5mabbd.',
    '..6789Z9789.',
    '..089z.879Z.',
    '..89.Z..89..'])],
  nearArm: [L(18, 15, [IRON, RUST], [
    '..556..',
    '.566780',
    '.679968',
    '.079889',
    '.9xy09.',
    '..xyzZ.',
    '...678.',
    '...089.'])],
};
const wolfGloves = {
  far: [[IRON], ['567.', '6798', '.99.']],
  bow: [[IRON], ['5567', '9996', '6778', '.99.']],
  near: [[IRON], ['..567.', '.56708', '.60989', '..89..']]
};
const wolfBoots = [
  [[DIRON, RUST], ['..567.', '..y99.', '.6708.', '56789.', '.9999.']],
  [[DIRON, RUST], ['789..', 'z99..', '789..', '7889.', '.999.']]];
/* 弓：臂身一亮一暗、弦一格寬，都不吃自動描邊，弦和身體之間才留得出空隙 */
const bowString = L(7, 12, [{ s: '#5e4c3e' }], Array(17).fill('s'), true);
const WOOD = { i: '#d09a60', j: '#9a6436', k: '#62391f', l: '#3c2016' };
const bow = L(1, 10, [BONE, WOOD, RUST], [
  '.....xx.',
  '.....ik.',
  '....ik..',
  '...jk...',
  '..ik....',
  '..ij....',
  '..ik....',
  '..ijk...',
  '..jik...',
  '...yz...',
  '...ij...',
  '...yz...',
  '..ijk...',
  '..jik...',
  '..ik....',
  '..ij....',
  '..ik....',
  '...jk...',
  '....ik..',
  '.....ik.',
  '.....xx.'], true);

const SETS = { cloth: { ids: ['cloth_hat', 'cloth_vest', 'cloth_gloves', 'cloth_shoes'], body: cloth, gloves: clothGloves, boots: clothBoots }, wolf: { ids: ['wolf_f_hat', 'wolf_mail', 'wolf_f_gloves', 'wolf_f_boots'], body: wolf, gloves: wolfGloves, boots: wolfBoots } };
const setOf = (id, slot, dflt = 'cloth') => !id ? dflt : Object.keys(SETS).find(k => SETS[k].ids[slot] === (id.id || id));

/** 這套裝備組合能不能用男版新畫法（目前只有布衣、炎牙狼與弓） */
export function canPxMale(G = {}) {
  return ['helm', 'armor', 'gloves', 'boots'].every((k, i) => setOf(G[k], i)) && (!G.weapon || (G.weapon.id || G.weapon) === 'wolf_bow');
}

/** 畫布：paint 蓋上一層格子圖，finish 描邊後回傳 {w,h,data} */
export function canvas() {
  const buf = new Array(W * H).fill(null), bare = new Array(W * H).fill(false);
  const paint = p => p.rows.forEach((row, j) => [...row].forEach((ch, i) => {
    if (ch === '.') return;
    const x = p.x + i, y = p.y + j;
    if (x < 0 || y < 0 || x >= W || y >= H) return;
    const c = p.pal[ch];
    if (!c) throw new Error(`沒有這個色：${ch} @ ${p.rows[0]}`);
    buf[y * W + x] = c; bare[y * W + x] = !!p.bare;
  }));
  return { paint, finish: () => finish(buf, bare) };
}

export function pxMale(G = {}) {
  const { paint, finish } = canvas();
  const armor = SETS[setOf(G.armor, 1)].body, gloves = SETS[setOf(G.gloves, 2)].gloves, boots = SETS[setOf(G.boots, 3)].boots;
  const helm = G.helm ? setOf(G.helm, 0) : null;
  if (G.weapon) paint(bowString);
  const at2 = ([pal, rows], x, y) => paint(L(x, y, pal, rows));
  const handAt = G.weapon ? [[4, 21], armor.hand[1]] : armor.hand;
  (G.weapon ? armor.farArmBow : armor.farArm || armor.farArmBow).forEach(paint);
  armor.legs.forEach(paint);
  boots.forEach((b, i) => at2(b, armor.boots[i], armor.bootY[i]));
  armor.torso.forEach(paint);
  if (helm === 'wolf') { paint(wolfFace); wolfHelm.forEach(paint); }
  else { paint(head); if (helm) paint(clothHat); }
  armor.nearArm.forEach(paint);
  at2(gloves.near, ...handAt[1]);
  if (G.weapon) paint(bow);
  if (G.weapon) at2(gloves.bow, 3, 20); else at2(gloves.far, ...handAt[0]);
  return finish();
}

function finish(buf, bare) {
  const at = (x, y) => x >= 0 && y >= 0 && x < W && y < H && !bare[y * W + x] ? buf[y * W + x] : null;
  const data = new Uint8ClampedArray(W * H * 4);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    let c = buf[y * W + x];
    if (!c) {
      const l = at(x - 1, y), u = at(x, y - 1), r = at(x + 1, y), d = at(x, y + 1);
      /* 邊上那一格已經是最暗階就讓它自己當外框，不然背光側會變兩格厚 */
      if (l || u) c = [l, r, u, d].every(v => !v || DEEP.has(v)) ? null : INK;
      else if (r || d) c = RIM.get(d || r) || INK;
    }
    if (c) data.set([...[1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)), 255], (y * W + x) * 4);
  }
  return { w: W, h: H, data };
}
