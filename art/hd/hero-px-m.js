// 男版格子主角的身體：頭臉和三套盔甲（手、腿、軀幹、肩）。共用件在 hero-px-kit.js。
// 面向左、四分之三側；座標以 34×38 為基準。
import { L, SKIN, EYE, HAIR, LINEN, MUSTARD, LEATHER, PANTS, SASH, IRON, DIRON, RUST, BONE, TRIM, FROG, DFROG, COO, BEAK, SHROOM, dress, plainArmor } from './hero-px-kit.js';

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
/* 盔下只露臉和鬢角 */
const wolfFace = L(10, 9, [SKIN, EYE, HAIR], [
  '.sssssss......',
  '.tsBCsCsss....',
  '.t.KBAAKKBC...',
  '.t.IBAAIOBC...',
  '...BAAAABCD...',
  '....BAAABD....',
  '.....CCDD.....']);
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
    '..MN1BC2aR..',
    '.MMNR1BabdR.',
    '.MGNR4abdRRR',
    '.MNQR4bddRRR',
    '..GQabdd4RR.',
    '..Qabdd4RRR.',
    '..dddd4RRRR.',
    '..abbdGGdbd.',
    '..ddcuvvcddd',
    '..MNQdRRabdd',
    '..NQvw.RRdd.',
    '......w.....'])],
  nearArm: [L(19, 16, [LINEN, SKIN, MUSTARD], [
    '.11..',
    '1123.',
    '11334',
    '.1344',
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
  bootX: [9, 18], hand: { far: [9, 23], near: [19, 24] }, bootY: [31, 31],
  shoulder: L(19, 15, [MUSTARD], [
    'MMNQ..',
    'MNNQQ.',
    '.NQQRR',
    '...RR.']),
};
const wolf = {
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
  shoulder: L(19, 13, [IRON, BONE, RUST], [
    '......m',
    '..m..mn',
    '..mn.n.',
    '.555667',
    '5667789',
    '6788999',
    '.xyyzz.']),
};
const frog = {
  torso: L(11, 15, [FROG, BONE, LEATHER, TRIM, SKIN], [
    '.....CD.....',
    '..56BCBC99..',
    '.5667mn7899.',
    '.5667no9999.',
    '.6779mn9999.',
    '..77mn8999..',
    '..79on9999..',
    '..99no9999..',
    '..abbGGabc..',
    '..567acd999.',
    '..678.acd99.',
    '..99...ac99.']),
  shoulder: L(19, 14, [FROG, TRIM], [
    '.....57',
    '...5577',
    '.55667.',
    '5566789',
    '6GGG789',
    '.99999.']),
};

const coo = {
  torso: L(11, 15, [COO, BONE, BEAK, LEATHER, SKIN], [
    '.....CD.....',
    '..mmnCDmmn..',
    '.mmmmnmmmno.',
    '.5nmnmmnon9.',
    '.5667mn6899.',
    '..56566778..',
    '..67676889..',
    '..78787899..',
    '..abbpqabc..',
    '..567678999.',
    '..676..7899.',
    '..89....89..']),
  shoulder: L(19, 13, [COO, BONE], [
    '......5',
    '....556',
    '..55667',
    '.556778',
    '.667789',
    'm78m89.',
    'm.n.n..'])
};
const shroom = {
  torso: L(11, 15, [SHROOM, BONE, LEATHER, SKIN], [
    '.....CD.....',
    '..566CD667..',
    '.566m66m789.',
    '.566mmmn889.',
    '.67mmmmmn89.',
    '..8mmmmmn9..',
    '..7mnmmno9..',
    '..8mmmmno9..',
    '..abbmnabc..',
    '..566678899.',
    '..6mm..mm89.',
    '..99....99..']),
  shoulder: L(19, 13, [SHROOM, BONE], [
    '..5666.',
    '.5mm667',
    '5mm66m8',
    '5666mm8',
    '6666788',
    '.nnnnn.'])
};

export const BODY = {
  head, face: wolfFace, stance: cloth, armor: { none: plainArmor(cloth), cloth, frog, wolf, coo, shroom }, helmDy: 0,
  bootBottom: (a, i) => a.bootY[i] + 4,
  /* 拿武器時遠側手往前伸 */
  weaponHand: () => [4, 21]
};

export const pxMale = G => dress(BODY, G);
