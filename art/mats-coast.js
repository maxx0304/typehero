// 珊瑚海岸 10 種魔物素材圖（16×16）。為什麼獨立一檔：mats.js 已經放了前幾區的材料，mats-extra.js 是暫代圖的地方；
// 海岸這批是正式圖，分開放，之後換暫代圖不會動到它。顏色從定稿魔物 art/hd/mon/*.js 的 pal 取，掉的東西才像牠身上的。
import { mk, put, line, poly, ell, outline, OL } from './core.js';

/* 剪影要很準的圖用字串排格子，看得出形狀；一個字一格，'.' 透明，最外圈留給黑框 */
const art = (pal, rows) => () => {
  const s = mk(16, 16);
  rows.forEach((r, y) => [...r].forEach((ch, x) => { if (ch !== '.') put(s, x, y, pal[ch]); }));
  return outline(s, OL);
};

const MT_COAST = {};

/* 螃蟹硬殼：拱起的寬背殼，兩側各一根長尖刺、沿著拱邊一道弧溝，下面露出骨白的斷口（不放成對的紋路，會看成臉） */
MT_COAST.crab_shell = art({ a: '#719ad2', b: '#5f88c5', c: '#4369a7', d: '#305390', e: '#203c77', w: '#dac6b3', m: '#bda393' }, [
  '................',
  '................',
  '......aaaa......',
  '....aaaaaabb....',
  '...awwaaabbbc...',
  '..aawaddddbbcc..',
  '..aaddbbbbddbc..',
  '.aaadaabbbbbdcc.',
  '.aaadabbbbbbbdc.',
  '...aaabbbbbbbcd.',
  '..aabbbbbbbccd..',
  '...bbccccccdd...',
  '...wwmwwmmwmm...',
  '................',
  '................',
  '................',
]);

/* 大鉗尖：一粗一細兩根往內勾的尖指（深紅尖端、內側米白鋸齒），下面收成窄窄的斷口，才不會看成怪物的嘴 */
MT_COAST.crab_gear = art({ a: '#d0784e', b: '#cd5849', c: '#a73433', d: '#68130f', w: '#dac6b3' }, [
  '................',
  '.....dd.........',
  '...ddcb......d..',
  '..abbb.......cd.',
  '.aabb........cd.',
  '.abbb........bc.',
  '.abbbw......wbc.',
  '.abbbb.......bc.',
  '.abbbbbw....wcc.',
  '.aabbbbbb..bbcc.',
  '..aabbbbbbbbcc..',
  '...abbbbbbccc...',
  '.....abbccd.....',
  '.....abbccd.....',
  '.....wwwddd.....',
  '................',
]);

/* 泥巴球：一大坨往下塌、跟底下泥灘連在一起的濕泥，邊緣流出圓圓的泥舌（球和泥灘分開會像石頭擺在座上） */
MT_COAST.mudskipper_mud = art({ a: '#9a7f68', b: '#7a6250', c: '#5a463a', d: '#3e2f28', w: '#dcecf5', h: '#8fb9d3' }, [
  '................',
  '................',
  '......aaa....b..',
  '.b...aaaabb.....',
  '....aawwabbb....',
  '....awwhabbbc...',
  '...aaahabbbbc...',
  '...aabbbbbbbcc..',
  '..aaabbbcbbbcc..',
  '..aabbbbbccbbcc.',
  '.aaahabbbbbcbbc.',
  '.aahabbccbbbbcc.',
  '.babbbcdcbbbccd.',
  '..ccc.dd.cccdd..',
  '................',
  '................',
]);

/* 暗紫背鰭：扇形往後掠——前面的鰭條最高、越往後越斜越矮，根部窄、尖端刺出鰭膜（左右不對稱才不會看成貝殼或珊瑚） */
MT_COAST.mudskipper_fin = () => {
  const s = mk(16, 16), tips = [[2, 1], [7, 1], [11, 3], [14, 6], [14, 11]];
  const edge = [tips[0], [4, 5], tips[1], [8, 5], tips[2], [10, 7], tips[3], [11, 10], tips[4]];
  poly(s, [[2, 12], ...edge, [7, 14], [3, 14]], '#885b79');
  poly(s, [[2, 12], tips[0], [4, 5], tips[1], [8, 5], [4, 12]], '#9e6e8c');
  poly(s, [[5, 13], [11, 10], tips[4], [7, 14]], '#6b495b');
  tips.forEach(([x, y], i) => { line(s, 3 + (i > 2), 12 + (i > 1), x, y, i < 3 ? '#d5b4c9' : '#b98aa8'); put(s, x, y, '#3f2f2b'); });
  line(s, 2, 13, 4, 14, '#9e6e8c'); line(s, 5, 14, 7, 14, '#3f2f2b');
  return outline(s, OL);
};

/* 海鷗羽毛：長而挺直、黑灰尖端，一條淺色羽軸貫穿整片、下面露出一截，羽片中段有缺口 */
MT_COAST.gull_feather = art({ a: '#dcdbdb', b: '#ffffff', d: '#acabab', h: '#908e8f', j: '#5f6f7b', k: '#3e484f', q: '#c2af92', s: '#c2af92' }, [
  '................',
  '..........kkk...',
  '........jkskk...',
  '.......jjskkk...',
  '......jjjskkk...',
  '......jjskkkk...',
  '.....bbasjjj....',
  '....bbasaddd....',
  '....basadddd....',
  '.....s.hdd......',
  '...bbsahdddd....',
  '...bsaahddd.....',
  '....sahdd.......',
  '....q...........',
  '..qq............',
  '................',
]);

/* 橘鉤嘴：側面，左邊是白毛的切口，上喙往下勾過下喙 */
MT_COAST.gull_beak = art({ a: '#f4d81d', b: '#fcb61b', c: '#c98a47', m: '#a86331', r: '#a73433', w: '#dcdbdb', d: '#acabab' }, [
  '................',
  '................',
  '................',
  '.ww.............',
  '.wwaaaaa........',
  '.wwaabbaaaaa....',
  '.wwbbbbmmbbbaa..',
  '.wwbbbbbbbbbbba.',
  '.wdmmmmmmmmmbbc.',
  '.wdcccccccc.mcc.',
  '.ddccccrrm...cm.',
  '..dmmmmmm....mm.',
  '.............m..',
  '................',
  '................',
  '................',
]);

/* 紅棕龜甲：中間一片完整的六角，四周是半片甲板，下緣露出淺色甲邊 */
MT_COAST.turtle_shell = () => {
  const s = mk(16, 16);
  poly(s, [[5, 1], [10, 1], [14, 5], [14, 10], [10, 14], [5, 14], [1, 10], [1, 5]], '#822d28');
  poly(s, [[5, 1], [10, 1], [11, 2], [5, 4], [2, 10], [1, 10], [1, 5]], '#a8483e');
  poly(s, [[11, 12], [13, 6], [14, 6], [14, 10], [10, 14], [6, 14], [6, 12]], '#68130f');
  const hex = [[5, 4], [10, 4], [12, 7], [10, 11], [5, 11], [3, 7]];
  [[5, 1], [10, 1], [14, 7], [10, 13], [5, 13], [1, 7]].forEach(([x, y], i) => line(s, hex[i][0], hex[i][1], x, y, '#3f1208'));
  poly(s, hex, '#a8483e'); poly(s, [[5, 4], [10, 4], [7, 7], [4, 7]], '#c35a40');
  hex.forEach(([x, y], i) => line(s, x, y, ...hex[(i + 1) % 6], '#3f1208'));
  const ring = [[6, 6], [9, 6], [10, 7], [9, 9], [6, 9], [5, 7]];
  ring.forEach(([x, y], i) => line(s, x, y, ...ring[(i + 1) % 6], '#c29664'));
  put(s, 5, 5, '#d7bc95'); put(s, 6, 5, '#d7bc95');
  line(s, 2, 10, 5, 13, '#c29664'); line(s, 6, 13, 9, 13, '#ac7c52'); line(s, 10, 13, 13, 10, '#a26e49');
  return outline(s, OL);
};

/* 綠海藻：三條波浪海帶，下面用一圈繩結收成一束。偏黃的橄欖綠，跟螳螂蝦殼的藍綠分開 */
MT_COAST.turtle_weed = art({ a: '#c2cf52', b: '#93a63a', c: '#667a28', d: '#3f5019', t: '#c29664', u: '#886a52' }, [
  '................',
  '.......ab.......',
  '......ab....ab..',
  '..ab..abc...abc.',
  '..abc..abc.abc..',
  '...abc..abcabc..',
  '...abc..abcab...',
  '..abc..abc.abc..',
  '..abc..abc..abc.',
  '...abc.abc.abc..',
  '....abcabcabc...',
  '.....abbbccd....',
  '......ttttu.....',
  '.....bcabccd....',
  '....cd..cd.cd...',
  '................',
]);

/* 墨綠硬殼：四片圓邊甲片一片壓一片、整條往一邊彎，越往下越窄；跟蟹殼的扁刺、龜甲的六角分開 */
MT_COAST.mantis_shell = art({ a: '#57b39f', b: '#449a86', c: '#338270', d: '#277260', e: '#0d4a3a' }, [
  '................',
  '.......aaaaaa...',
  '.....aaaabbbcc..',
  '....aabbbbbbccd.',
  '....ebbbbbccdde.',
  '.....eeccccee...',
  '...aaaaeeeaad...',
  '..abbbbbbbccdd..',
  '..eecccccccdee..',
  '..aaaeeeeeaac...',
  '.abbbbbbccdd....',
  '.eeccccccdee....',
  '..aaeeeeac......',
  '..abbbbcd.......',
  '...eeeee........',
  '................',
]);

/* 橘紅錘：右上一顆 9×9 的橢圓硬錘（左上亮弧、下半一道深色橫紋），往左下接三節越來越細的青綠手臂，末端平斷口；橘紅只在錘頭 */
MT_COAST.mantis_fist = () => {
  const s = mk(16, 16);
  // u 沿手臂往左下，v 是橫向（負的一側受光）
  for (let y = 1; y <= 14; y++) for (let x = 1; x <= 14; x++) {
    const u = y - x, v = x + y - 15;
    const seg = u >= -1 && u <= 3 ? [-2, 2] : u >= 4 && u <= 7 ? [-2, 1] : u >= 8 && u <= 11 ? [-1, 1] : null;
    if (!seg || v < seg[0] || v > seg[1]) continue;
    put(s, x, y, u === 4 || u === 8 ? '#0d4a3a' : v < 0 ? '#57b39f' : v > 0 ? '#277260' : '#449a86');
  }
  ell(s, 10, 5, 4, 4, '#b44835'); ell(s, 9, 4, 3, 3, '#c35a40'); ell(s, 9, 4, 2, 2, '#ce8650');
  [[7, 5], [7, 4], [7, 3], [8, 2], [9, 2], [10, 2]].forEach(([x, y]) => put(s, x, y, '#dac6b3'));
  line(s, 7, 7, 13, 7, '#68130f'); line(s, 8, 8, 12, 8, '#9c3225'); line(s, 9, 9, 11, 9, '#9c3225');
  return outline(s, OL);
};

export { MT_COAST };
