// 女版格子主角的身體：頭臉、馬尾和三套盔甲。共用件在 hero-px-kit.js。
import { L, SKIN, EYE, FHAIR as HAIR, LINEN, MUSTARD, LEATHER, PANTS, SASH, IRON, DIRON, RUST, BONE, TRIM, FROG, BOW, COO, BEAK, SHROOM, dress, plainArmor } from './hero-px-kit.js';

/* 馬尾：根部在頭後收緊露出蝴蝶結，只有三格寬，尾端收成一格 */
const tail = (x, y) => L(x, y, [HAIR, BOW], [
  'UV...',
  'VVrs.',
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

const cloth = {
  farArm: L(9, 18, [LINEN, SKIN], [
    '...34',
    '..344',
    '..34.',
    '.344.',
    '.BC..',
    '.BC..']),
  farArmBow: L(6, 18, [LINEN, SKIN], [
    '......34',
    '....2344',
    '..2344..',
    '.BC4....',
    'ABC.....']),
  legs: L(11, 27, [PANTS], [
    '..jfh.fhh..',
    '..jf..fhh..',
    '.jfh..fhh..',
    '.jh...fhh..',
    'jfh...hhh..']),
  torso: L(12, 16, [LINEN, MUSTARD, LEATHER, SASH, SKIN, TRIM], [
    '....CD....',
    '..11BC2d..',
    '.MN1AB4RRd',
    '.MGNR4dbR.',
    '..MRR4dRR.',
    '..dQabdd..',
    '..abGGdd..',
    '..dcuvcdd.',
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
  hand: { far: [9, 24], near: [19, 24] },
  bootX: [9, 17],
  shoulder: L(18, 16, [MUSTARD], [
    'MMNQ..',
    'MNNQQ.',
    '.NQQRR',
    '...RR.']),
};

const frog = {
  torso: L(12, 16, [FROG, BONE, LEATHER, SKIN, TRIM, { A: SKIN.A, B: SKIN.B, C: SKIN.C, D: SKIN.D }], [
    '....CD....',
    '..56BC99..',
    '.566mn999.',
    '.5799o999.',
    '..67mn99..',
    '..99on99..',
    '..abGGdd..',
    '.67acdc999.',
    '556789.7899',
    '5678..d7899',
    '9999..99999']),
  shoulder: L(18, 14, [FROG, TRIM], [
    '.....57',
    '...5577',
    '.55667.',
    '5566789',
    '6GGG789',
    '.99999.']),
};
const wolf = {
  torso: L(12, 16, [IRON, RUST, LEATHER, BONE, SKIN], [
    '....CD....',
    '..xyBC7z..',
    '.y567878z.',
    '.x567967Z.',
    '..67899Z..',
    '..yxyzzZ..',
    '..abm5bd..',
    '.xxyabyzZ..',
    '5678yz.6789',
    '567Z..Z6789',
    'mnmn..mnmnm']),
  shoulder: L(18, 13, [IRON, BONE, RUST], [
    '......m',
    '..m..mn',
    '..mn.n.',
    '.555667',
    '5667789',
    '6788999',
    '.xyyzz.']),
};

const coo = {
  torso: L(12, 16, [COO, BONE, BEAK, LEATHER, SKIN], [
    '....CD....',
    '..mmCDmn..',
    '.mmmnmmno.',
    '.5nmnmnn9.',
    '..67mn89..',
    '..675678..',
    '..abpqbc..',
    '.66787899..',
    '556767.7899',
    '5676..d7899',
    'm9m9..m9m9m']),
  shoulder: L(18, 14, [COO, BONE], [
    '......5',
    '....556',
    '..55667',
    '5566789',
    'm78m89.',
    'm.n.n..'])
};
const shroom = {
  torso: L(12, 16, [SHROOM, BONE, LEATHER, SKIN], [
    '....CD....',
    '..56CD67..',
    '.56mmmn89.',
    '.6mmmmmn9.',
    '..mmnmmn..',
    '..7mmmn8..',
    '..abmnbc..',
    '.5666678...',
    '55mm667.7899',
    '5mm67..d6mm9',
    '.nnnn..nnnnn']),
  shoulder: L(18, 14, [SHROOM, BONE], [
    '..5666.',
    '.5mm667',
    '5mm66m8',
    '5666mm8',
    '6666788',
    '.nnnnn.'])
};

export const BODY = {
  head, face, stance: cloth, armor: { none: plainArmor(cloth), cloth, frog, wolf, coo, shroom }, helmDy: 1,
  bootBottom: () => 35,
  /* 拿武器時遠側手往前伸，武器才不會擋臉 */
  weaponHand: () => [4, 22],
  behind: (paint, s) => paint(tail(22, s.helm && s.helm !== 'cloth' ? 9 : 5))
};

export const pxFemale = G => dress(BODY, G);
