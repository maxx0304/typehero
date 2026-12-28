// 格子版主角的裝備層。一件＝幾張字串小圖＋落點；不用多邊形、不打光，明暗直接寫在字元裡。
// 字元：# 外框色；1234＝第一色階（亮→暗）；abc＝第二色階；xyz＝第三色階；. 透明。
export const INK = '#1c1220';
export const R = {
  skin: ['#e4ac7c', '#c48058', '#8a4c3c', '#522a2a'], linen: ['#d8cca8', '#a08c6c', '#665446', '#382a2c'],
  leather: ['#a86830', '#723e1c', '#482414', '#2a140e'], pants: ['#6e4830', '#4a2e22', '#2e1c1c', '#1e1216'],
  cord: ['#c8a05c', '#8c6c3c', '#54402a'], mustard: ['#d89a28', '#9c6414', '#62390c', '#3a2008'],
  red: ['#d0301e', '#8c1214', '#500a14'], iron: ['#93a3c6', '#525f8a', '#303858', '#1a1e34'], ivory: ['#e0d4ac', '#a08860', '#604c3c'],
  rust: ['#c8440e', '#8c2408', '#581408', '#320a08'], teal: ['#4cbc9c', '#187872', '#0c4a52', '#082830'],
  steel: ['#c4d0e0', '#748498', '#424c66'], gold: ['#edcd5d', '#aa7b23', '#714b16'], tan: ['#c08c4c', '#86582c', '#523018'],
  plume: ['#4d8d83', '#235456', '#133239'], orb: ['#d8b6ed', '#8b54b5', '#5b3183', '#381e4f'], wood: ['#8d6139', '#633d23', '#3e2518'],
  eye: ['#f6f0ea', '#3a6090', '#1c1220'], hairM: ['#a87850', '#76492f', '#4e2f27', '#311d22'], hairF: ['#f6d684', '#d09c46', '#9c6a30', '#654028']
};
/* 相近材質共用色階：八方旅人一個人物只有二、三十色 */
R.wood = R.hairM = R.tan = R.leather;
R.cord = R.mustard;
R.plume = [R.teal[1], R.teal[2], R.teal[3]];
R.gold = [R.mustard[0], R.mustard[1], R.mustard[2]];

/* 一張圖：at＝左上角落點；ramps＝[1234 用的, abc 用的, xyz 用的] */
const P = (x, y, ramps, rows, extra) => ({ x, y, ramps, rows, ...extra });

/* ── 布衣一套：皮獵帽、赭黃背心、紅垂布 ── */
const clothHelm = [P(7, 3, [R.leather, R.plume, R.gold], [
  '..............aa.',
  '.............abbb',
  '......1112..abc.b',
  '....1111222bc....',
  '...111122223.....',
  '...4444xy4444....',
  '..11112222222333.',
  '1112222222223333.',
  '..444.....4444...'])];
const clothArmor = [P(11, 16, [R.mustard, R.red, R.leather], [
  '..ab..ab....',
  '.11abab2xy..',
  '.11#abb#xy3.',
  '.11#1by1#33.',
  '.11#1xy1#33.',
  '.11#xy31#33.',
  '..xyyyyyyzz.',
  '..yyyyyyzzz.',
  '..12abc#233.',
  '.112abc#2333',
  '.112abc#2333',
  '.11.abc..233',
  '.....bc.....'])];
const clothGlove = [P(0, 0, [R.leather, R.cord], [
  'abbc.',
  '1123.',
  '12#23',
  '.333.'])];
const clothBoot = [P(0, -1, [R.pants, R.cord], [
  'aaaab.',
  '.abbc.',
  '.1223.',
  '.1223.',
  '112233',
  '444444'])];
const staff = [P(4, 8, [R.orb, R.wood, R.gold], [
  '.11..',
  '1112.',
  '11223',
  '.233.',
  '.xxy.',
  ...Array(4).fill('..ab.'),
  '..xy.',
  ...Array(18).fill('..ab.'),
  '..xy.'])];

/* ── 炎牙狼：狼吻鐵盔、火紅硬鬃、鏽紅皮甲 ── */
const wolfHelm = [P(5, 2, [R.iron, R.ivory, R.rust], [
  '..........x..x....',
  '.......x..xx.xy.x.',
  '.......xx.xxxxyxy.',
  '........xxxxxyyyyz',
  '......1111xx222yzz',
  '....21111122222zz.',
  '..2111112222222233',
  '##1111222x22233333',
  '##22222333xxy23334',
  '33333344...b223334',
  '.########..a22#344',
  '.a.a.a......ab2#33',
  '.a..........ab344.',
  '..........ab......'])];
const wolfArmor = [P(10, 15, [R.rust, R.iron, R.ivory], [
  'x............',
  'xy...........',
  '.yz3344433...',
  '.abb3344333ab',
  'abbc#abbc#abc',
  'abbc#abbc#abc',
  '.bc.#1bc2#bc.',
  '...#112233#..',
  '...44xyz4444.',
  '...bb123.abc.',
  '..abb123.abcc',
  '..abb123.abcc',
  '..bbc123..cc.',
  '......2......'])];
const wolfGlove = [P(0, 0, [R.iron, R.ivory, R.rust], [
  'xyyz.',
  '11223',
  '1#223',
  '2233.',
  'a.a..'])];
const wolfBoot = [P(0, -1, [R.iron, R.ivory, R.rust], [
  '.ab...',
  'xxyxyz',
  '.1223.',
  '.1223.',
  'a12233',
  '444444'])];
const bow = [
  P(4, 17, [R.ivory], ['....1.', '...12.', '..12..', '.12...', '.12...'], {}),
  P(4, 22, [R.leather], ['12....', '12....', '12....'], {}),
  P(4, 25, [R.ivory], ['.12...', '.12...', '..12..', '..12..', '...12.', '....1.'], {}),
  P(9, 18, [R.ivory], Array(13).fill('2'), { under: true })];

/* ── 泡泡蛙：全罩鐵面＋背鰭（跟裝備圖示同造型同色） ── */
const frogHelm = [P(8, 2, [R.teal, R.steel, R.gold], [
  '.........a......',
  '......a.1a1..a..',
  '......1a21a.a2..',
  '....1.12a1a2a2a.',
  '....112312a12a3.',
  '..11222312232a3.',
  '.1223222322#2334',
  'aaaaaaaaaxy22334',
  'bbbbbbbbcxy22334',
  '44444444bxy22334',
  'abbbbbbbcxx22334',
  'abbbbbccyy223334',
  '.abbbccc..23344.',
  '..abccc....334..'], { full: true })];
const frogArmor = [P(10, 16, [R.teal, R.ivory, R.gold], [
  '...1......2..',
  '.111.abbc.223',
  '.11#1xaax#23#',
  '.11#11ax1#33.',
  '.11#1abb1#33.',
  '...#1abb1#33.',
  '...444xy4444.',
  '...11#xy#334.',
  '..111abb1233.',
  '.1111abb12333',
  '.xxxyabbxyyy.',
  '..bbbabbbbcc.',
  '......bb.....'])];
const frogGlove = [P(0, 0, [R.tan, R.teal], [
  'abbc.',
  '1122.',
  '1#2#3',
  '.333.'])];
const frogBoot = [P(0, -2, [R.teal, R.steel, R.gold], [
  'ab....',
  'aab12.',
  '.1223.',
  'xyyyz3',
  '.1223.',
  'aa2334',
  'cccccc'])];
const dagger = [P(2, 15, [R.steel, R.wood, R.gold], [
  '1......',
  '12.....',
  '.12....',
  '..12...',
  '...123.',
  '..x.23.',
  '...xy..',
  '....ab.'])];

export const PIECES = {
  helm: { cloth_hat: clothHelm, wolf_f_hat: wolfHelm, frog_g_hat: frogHelm },
  armor: { cloth_vest: clothArmor, wolf_mail: wolfArmor, frog_vest: frogArmor },
  gloves: { cloth_gloves: clothGlove, wolf_f_gloves: wolfGlove, frog_g_gloves: frogGlove },
  boots: { cloth_shoes: clothBoot, wolf_f_boots: wolfBoot, frog_boots: frogBoot },
  weapon: { w_staff: staff, wolf_bow: bow, frog_dagger: dagger }
};
