// 女版格子主角（布衣、泡泡蛙兩套）：自己的站姿與剪影，和男版共用畫布與描邊。
// 同一件裝備只有一張圖，品質高低不換圖。
import { canvas, RIM, DEEP, L, SKIN, EYE, LINEN, MUSTARD, LEATHER, PANTS, SASH, IRON, BONE, TRIM, clothGloves, clothBoots } from './hero-px-m.js';

const HAIR = { p: '#f0d696', q: '#c9a05a', r: '#94693e', s: '#63412e', t: '#3a2220' };
const BOW = { u: '#b02c34', v: '#741624' };
/* 泡泡蛙的青綠偏濁，暗部往藍走 */
const FROG = { 5: '#a8cdb0', 6: '#6f9c84', 7: '#476e64', 8: '#2d4a4c', 9: '#1a2a32' };
/* 靴子壓暗一階，全身才不是同一種青綠 */
const DFROG = { 5: '#7fa08a', 6: '#4c7264', 7: '#345250', 8: '#22383e', 9: '#141e28' };
[[HAIR.p, HAIR.s], [HAIR.q, HAIR.s], [HAIR.r, HAIR.t], [HAIR.s, HAIR.t], [HAIR.t, HAIR.t], [BOW.u, BOW.v], [FROG[5], FROG[8]], [FROG[6], FROG[8]], [FROG[7], FROG[9]]].forEach(([a, b]) => RIM.set(a, b));
DEEP.add(HAIR.t).add(FROG[9]).add(DFROG[9]);
RIM.set(DFROG[5], DFROG[8]).set(DFROG[6], DFROG[8]);

/* 馬尾：根部在頭後收緊露出蝴蝶結，只有三格寬，尾端收成一格 */
const tail = (x, y) => L(x, y, [HAIR, BOW], [
  'uv...',
  'vvrs.',
  '.sqrs',
  '..rqs',
  '..rqs',
  '...qs',
  '..rqs',
  '..rqs',
  '..qrs',
  '.rqs.',
  '.rqs.',
  '.rs..',
  '.rs..',
  '.s...']);

const head = L(10, 3, [SKIN, EYE, HAIR], [
  '......sqs.....',
  '....sqppqss...',
  '...sqpsqppqs..',
  '..sqpsqppsqqt.',
  '..qpsqppsrsqt.',
  '.sqpqqpsrsrstt',
  '.qpsqpsrsqsstt',
  '.qsrAqsrAsBstt',
  '.qtBCsCsCCCstt',
  '.rt.KCCCKKKCtt',
  '.rt.IBAAIOBCtt',
  '.st.BAAAABCDtt',
  '..t..BAABDt.t.',
  '..t..CCDD.....']);
const face = L(10, 9, [SKIN, EYE, HAIR], [
  '.sqsAsqAs.....',
  '.qtBCsCsCCC...',
  '.rt.KCCCKKKC..',
  '.rt.IBAAIOBC..',
  '.sr.BAAAABCD..',
  '..r..BAABDt...',
  '..s..CCDD.....']);

/* ── 布衣：同一套料子，上衣收腰、下身是開衩短裙和長靴 ── */
const cloth = {
  farArm: L(9, 18, [LINEN, SKIN], [
    '...34',
    '..344',
    '..34.',
    '.344.',
    '.BC..',
    '.BC..']),
  legs: L(11, 27, [PANTS], [
    '..jfh.fhh..',
    '..jf..fhh..',
    '.jfh..fhh..',
    '.jh...fhh..',
    'jfh...hhh..']),
  torso: L(12, 16, [LINEN, MUSTARD, LEATHER, SASH, SKIN, TRIM], [
    '....CD....',
    '..11BC2d..',
    '.MN1AB4RR.',
    '.MGNR4dbR.',
    '..MRR4dRR.',
    '..GQabdR..',
    '..abGGdd..',
    '..uuvwwwd.',
    '.MNNuvRRRd.',
    'MMNQwvRRRdd',
    'MNNR.wRRQRRd',
    '11223.22334']),
  nearArm: L(19, 17, [LINEN, SKIN, MUSTARD], [
    '12...',
    '1123.',
    '.1123',
    '..224',
    '..NQR',
    '..BC.',
    '.BC..']),
  hand: { far: [9, 24], near: [19, 24] }, bootX: [9, 17],
  /* 手套和靴子跟男版同一張圖；鞋底整列壓到最暗階，描邊才不會在下面多一點 */
  gloves: clothGloves,
  boots: clothBoots.map(([pal, rows]) => [pal, [...rows.slice(0, -1), rows.at(-1).replace(/c/g, 'd')]])
};

/* ── 泡泡蛙：露臉盔（頂上兩顆蛙眼）、青綠胸甲、皮條裙甲 ── */
const frogHelm = L(9, 1, [FROG, TRIM, { K: '#161420' }], [
  '...887...887...',
  '..85GK8.85GK8..',
  '..866778666779.',
  '..66557778667799',
  '.6655567877679.',
  '.6555667G766899',
  '.88888889766999',
  '988......877999',
  '..........99799',
  '..........99999',
  '...........999.',
  '............9..']);
const frog = {
  farArm: L(8, 18, [FROG, SKIN], [
    '.....67.',
    '...BC789',
    '..BC89..',
    '..67....']),
  legs: L(8, 26, [PANTS], [
    '.....effhhhhh....',
    '.....efh#fhhhh...',
    '....efh#...fhhh..',
    '...efh......fhh..',
    '...eh.......fhh..']),
  torso: L(12, 16, [FROG, BONE, LEATHER, SKIN, TRIM, { A: SKIN.A, B: SKIN.B, C: SKIN.C, D: SKIN.D }], [
    '....CD....',
    '..56BC99..',
    '.566mn999.',
    '.5679o899.',
    '..67mn99..',
    '..99on99..',
    '..abGGdd..',
    '.67acdc799',
    '567b.ad.99',
    '78.bd.dd99',
    '...d...d..']),
  nearArm: L(19, 16, [FROG, SKIN], [
    '.56...',
    '56677.',
    '.67999',
    '..999.',
    '...BC.',
    '..BC..']),
  hand: { far: [7, 21], near: [20, 22] }, bootX: [6, 20],
  gloves: { far: [[FROG], ['5667', '9797', '6789', '.99.']], near: [[FROG], ['567.', '6798', '.99.']] },
  boots: [[[DFROG, BONE], ['..567.', '..mn9.', '.6789.', '56789.', '99999.']], [[DFROG, BONE], ['567..', 'mn9..', '678..', '6789.', '9999.']]]
};
const dagger = L(1, 16, [{ 5: IRON[5], 6: IRON[6], 7: IRON[7] }, TRIM, LEATHER], [
  '5......',
  '65.....',
  '.657...',
  '..657..',
  '..G657.',
  '...GG..',
  '....ab.',
  '.....G.']);

const SETS = { cloth: { ids: ['cloth_hat', 'cloth_vest', 'cloth_gloves', 'cloth_shoes'], ...cloth }, frog: { ids: ['frog_g_hat', 'frog_vest', 'frog_g_gloves', 'frog_boots'], ...frog } };
const setOf = (id, slot) => !id ? 'cloth' : Object.keys(SETS).find(k => SETS[k].ids[slot] === (id.id || id));
/* 布帽和男版同一頂，位置跟著女版的頭 */
const clothHat = L(10, 2, [LEATHER, { m: '#8a9a8a', n: '#526458' }], [
  '..........mm..',
  '.........mnn..',
  '....aaaabmn...',
  '..aaaabbbbcc..',
  '.aaabbbbbbccd.',
  '.cccccaaccccd.',
  'aabbbbbbbbbccd',
  'cccddddddddd..']);

/** 這套裝備組合能不能用女版新畫法（目前只有布衣、泡泡蛙與匕首） */
export function canPxFemale(G = {}) {
  return ['helm', 'armor', 'gloves', 'boots'].every((k, i) => setOf(G[k], i)) && (!G.weapon || (G.weapon.id || G.weapon) === 'frog_dagger');
}

export function pxFemale(G = {}) {
  const { paint, finish } = canvas();
  const armor = SETS[setOf(G.armor, 1)], gloves = SETS[setOf(G.gloves, 2)], boots = SETS[setOf(G.boots, 3)].boots;
  const helm = G.helm ? setOf(G.helm, 0) : null;
  /* 落點看盔甲（手腳在哪），圖看手套和靴子本身 */
  const at = ([pal, rows], x, y) => paint(L(x, y, pal, rows));
  paint(tail(22, helm === 'frog' ? 9 : 5));
  paint(armor.farArm);
  paint(armor.legs);
  /* 靴子的左右落點跟著腿（盔甲）走 */
  boots.forEach((b, i) => at(b, armor.bootX[i], 36 - b[1].length));
  paint(armor.torso);
  if (helm === 'frog') { paint(face); paint(frogHelm); }
  else { paint(head); if (helm) paint(clothHat); }
  paint(armor.nearArm);
  at(gloves.gloves.near, ...armor.hand.near);
  const [fx, fy] = armor.hand.far;
  if (G.weapon) paint({ ...dagger, x: fx - 4, y: fy - 4 });
  at(gloves.gloves.far, fx, fy);
  return finish();
}
