// 格子版主角的裝備層。一件＝幾張字串小圖＋落點；不用多邊形、不打光，明暗直接寫在字元裡。
// 字元：# 外框色；1234＝第一色階（亮→暗）；abc＝第二色階；xyz＝第三色階；. 透明。
export const INK = '#181318';
/* 色階取自八方旅人人物的走向：中間調偏濁、暗部偏紅偏冷、最暗一階接近外框 */
export const R = {
  skin: ['#e6b07e', '#bc7a50', '#80422e', '#421e1c'], linen: ['#c4b898', '#8e7c62', '#57423a', '#2e181c'],
  leather: ['#8e5c34', '#643a24', '#3e1e1a', '#26100f'], pants: ['#5e4a3a', '#412e29', '#2b191c', '#1d0f15'],
  mustard: ['#b88a36', '#865a22', '#543019', '#301414'], red: ['#ac3026', '#76181a', '#430b12'],
  iron: ['#86838e', '#57535f', '#36323e', '#1f1b27'], ivory: ['#b6aa90', '#827260', '#514340'],
  rust: ['#9c3a1e', '#70200f', '#44100d', '#290a0c'], teal: ['#6a9884', '#3e6a60', '#264444', '#16262d'],
  steel: ['#aaaeb4', '#69707a', '#3d404d'], orb: ['#c8a8dc', '#8050a4', '#53306c', '#321b42'],
  hairM: ['#90704e', '#644730', '#422a24', '#26151a'], hairF: ['#d6ba7a', '#a07c4a', '#6a4a30', '#3e2622'],
  eyeM: ['#cabeb2', '#5a3420', '#181318'], eyeF: ['#cabeb2', '#2e5640', '#181318']
};
R.cord = R.mustard;
R.gold = R.mustard.slice(0, 3);
R.wood = R.leather;
R.plume = R.teal.slice(1);

/* 一張圖：at＝左上角落點（武器是相對前手）；ramps＝[1234 用的, abc 用的, xyz 用的] */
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
  '.11abab3xy..',
  '.12#abb#xy44',
  '.12#1by1#44.',
  '.11#1xy2#44.',
  '.12#xy12#44.',
  '..xyyyyyyzz.',
  '..yyyyyzzzz.',
  '..12abc2444.',
  '.112abc#2444',
  '.344abc#3444',
  '.....bc.....'])];
const clothGlove = [P(0, 0, [R.leather, R.cord], [
  'abbc',
  '1123',
  '12#3',
  '.33.'])];
const clothBoot = [P(0, -1, [R.leather, R.cord], [
  '.ab.',
  '.abc',
  '.23.',
  '.123',
  '1123',
  '4444'])];
const staff = [P(-1, -13, [R.orb, R.wood, R.gold], [
  '.11..',
  '1112.',
  '11223',
  '.233.',
  '.xxy.',
  ...Array(4).fill('..ab.'),
  '..xy.',
  ...Array(16).fill('..ab.'),
  '..xy.'])];

/* ── 炎牙狼：短吻暗鐵盔、火紅短鬃、鏽紅皮甲。臉要露出來 ── */
const wolfHelm = [P(8, 3, [R.iron, R.ivory, R.rust], [
  '.......x.x....',
  '.....x.xx.xx..',
  '.....xxxxxxxy.',
  '....111112yyz.',
  '..11111122222.',
  '.1111111222223',
  '#11x11x1222233',
  '##22233334#334',
  '.a.a.......b34',
  '...........a23',
  '...........ab3',
  '..........ab3.',
  '.........ab...'])];
const wolfArmor = [P(10, 15, [R.rust, R.iron, R.ivory], [
  'x............',
  'xy...........',
  '.yz3344444...',
  '.abb3344334ab',
  'abbc#abbc#abc',
  'abbc#abbc#abc',
  '.bc.#1bc2#bc.',
  '...#112244#..',
  '...44xyz4444.',
  '...bb123.abc.',
  '..abb123.abcc',
  '..bbc234..cc.',
  '......4......'])];
const wolfGlove = [P(0, 0, [R.iron, R.ivory, R.rust], [
  'xyyz',
  '1123',
  '1#23',
  'a.a.'])];
const wolfBoot = [P(0, -2, [R.iron, R.ivory, R.rust], [
  '.a..',
  '.ab.',
  'xxyz',
  '.12.',
  '.123',
  'a123',
  '4444'])];
/* 弓身在拳頭前面，弦墊在身體後面：弓和手臂之間要看得到空隙 */
const bow = [
  P(0, -5, [R.ivory], ['....2.', '...23.', '..23..', '.23...', '.23...'], {}),
  P(0, 0, [R.leather], ['12....', '12....', '12....'], {}),
  P(0, 3, [R.ivory], ['.23...', '.23...', '..23..', '..23..', '...23.', '....2.'], {}),
  P(5, -4, [R.ivory], Array(12).fill('3'), { under: true })];

/* ── 泡泡蛙：露臉的開面盔、短背鰭、皮帶和鐵片直條 ── */
const frogHelm = [P(8, 3, [R.teal, R.steel, R.gold], [
  '.......a.a.....',
  '......111a1....',
  '....11121311a..',
  '...1112121333..',
  '..111212123334.',
  '.11121212223444',
  '.aabbbbbbxy3444',
  '..........bxy34',
  '..........b1334',
  '..........b1344',
  '..........bb344',
  '...........b44.',
  '............44.'])];
const frogArmor = [P(10, 16, [R.teal, R.ivory, R.leather], [
  '...1......3..',
  '.111.abbc.334',
  '.12#1xaax#34#',
  '.12#1axy1#44.',
  '.11#2x1y3#44.',
  '...#2x1y3#44.',
  '...yyyaayzzz.',
  '...12x1y3x44.',
  '..112x1y3x444',
  '.1112x1y3x444',
  '.344yzz4yz444'])];
const frogGlove = [P(0, 0, [R.teal, R.steel], [
  'aabc',
  '1122',
  'a#a3',
  '.33.'])];
const frogBoot = [P(0, -2, [R.teal, R.steel, R.gold], [
  'a...',
  '.aab',
  '.12.',
  'xyyz',
  '.123',
  'ab23',
  'cccc'])];
const dagger = [P(-3, -6, [R.steel, R.wood, R.gold], [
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
