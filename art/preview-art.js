// 新世界預告（冒險者手札）的像素素材：圖示、木框／羊皮紙／絲帶、夜空營地背景。全部用 core.js 的點陣工具畫，轉成 dataURL 給 CSS 與 <img> 用。
// 不用漸層與模糊：明暗用 3～4 階色塊、天空用 Bayer 抖色；營火的光是一圈圈越外越稀的點。
import { mk, put, rect, line, disc, ell, outline, rng, sky, dth, sdisc, spark, tri } from './core.js';

const K = '#1a1209';
const PAL = { k: K, w: '#fff6d8', y: '#ffd24a', Y: '#c8901c', o: '#f0851a', r: '#d8483c', R: '#8a2a2a', g: '#5cc060', G: '#2f7a3a', b: '#5aa0e8', B: '#28508a',
  p: '#a078e8', P: '#5a3aa0', n: '#a8703a', N: '#5a3a1c', s: '#dfe6f2', S: '#7a869c', t: '#f1e3b8', e: '#b8955a', h: '#f0c090', H: '#c8905a', a: '#4a2a0a' };
const cache = {};
export const toUrl = s => {
  const c = document.createElement('canvas'); c.width = s.w; c.height = s.h; const g = c.getContext('2d');
  for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) { const v = s.d[y * s.w + x]; if (v) { g.fillStyle = v; g.fillRect(x, y, 1, 1); } }
  return c.toDataURL();
};
/** 字串點陣（'.'＝空）→ 小圖，外圍自動描黑邊 */
function fromRows(rows, border = true) {
  const w = Math.max(...rows.map(r => r.length)), s = mk(w + 2, rows.length + 2);
  rows.forEach((r, y) => { for (let x = 0; x < r.length; x++) if (r[x] !== '.') put(s, x + 1, y + 1, PAL[r[x]]); });
  return border ? outline(s, K) : s;
}
function draw(fn) { const s = mk(12, 12); fn(s); return outline(s, K); }

const ICONS = {
  flag: () => fromRows(['n.........', 'nrrrrrrrr.', 'nrrrwwrrR.', 'nrrwwwwrR.', 'nrrrwwrRR.', 'nrrrrrRR..', 'nrrrRR....', 'n.........', 'n.........', 'n.........']),
  hammer: () => fromRows(['.ssssss...', 'sswwsssS..', 'sswsssSS..', 'SSSSSSS...', '...nnn....', '...nNn....', '...nNn....', '...nNn....', '...nNn....', '...NN.....']),
  scroll: () => fromRows(['.eeeeeeee.', 'etttttttte', '.tttttttt.', '.tnnnnnnt.', '.tttttttt.', '.tnnnnntt.', '.tttttttt.', '.tnnnnnnt.', 'etttttttte', '.eeeeeeee.']),
  house: () => fromRows(['....rr....', '...rrrR...', '..rrrrrR..', '.rrrrrrrR.', 'rrrrrrrrrR', '.tttttttt.', '.ttbbttnt.', '.ttbbttnt.', '.tttttnnt.', '.eeeeeeee.']),
  notice: () => fromRows(['nnnnnnnnnn', 'nwwwwtttyn', 'nwrrwtttyn', 'nwwwwtttyn', 'nttttwwwwn', 'nttttwrrwn', 'nttttwwwwn', 'nnnnnnnnnn', '..n....n..', '..n....n..']),
  bag: () => fromRows(['...nnnn...', '....yy....', '..nnyynn..', '.nnnnnnnN.', 'nnnnYYnnnN', 'nnnnYYnnnN', 'nnnnnnnnnN', 'nnnnnnnnnN', '.nnnnnnNN.', '..NNNNNN..']),
  medal: () => fromRows(['.rr....bb.', '..rr..bb..', '...rrbb...', '...yyyy...', '..yyyyyy..', '.yyyywyyY.', '.yyywyyyY.', '.yyyyyyYY.', '..yyYYYY..', '...YYYY...']),
  sword: () => draw(s => { line(s, 4, 7, 10, 1, '#dfe6f2'); line(s, 5, 7, 10, 2, '#7a869c'); line(s, 2, 5, 6, 9, '#ffd24a'); line(s, 3, 6, 6, 9, '#c8901c'); line(s, 3, 8, 1, 10, '#a8703a'); put(s, 1, 10, '#ffd24a'); }),
  slime: () => fromRows(['..........', '...gggg...', '..gwgggg..', '.gwgggggg.', '.ggkgggkg.', '.ggkgggkg.', 'gggggggggG', 'gggkkkkggG', 'GGGGGGGGGG']),
  map: () => draw(s => { rect(s, 1, 2, 4, 8, '#5cc060'); rect(s, 5, 2, 3, 8, '#5aa0e8'); rect(s, 8, 2, 3, 8, '#f1e3b8'); rect(s, 1, 2, 10, 1, '#b8955a'); rect(s, 1, 9, 10, 1, '#b8955a'); [[9, 5], [10, 4], [10, 6], [8, 4], [8, 6]].forEach(([x, y]) => put(s, x, y, '#d8483c')); put(s, 3, 5, '#2f7a3a'); put(s, 3, 6, '#2f7a3a'); }),
  star: () => fromRows(['....yy....', '....yy....', '...yyyy...', 'yyyyyyyyyy', '.yyywyyyy.', '..yywyyY..', '..yyyyyY..', '.yyyYYyyY.', '.yyY..Yyy.', '.yY....Yy.']),
  ballot: () => fromRows(['....tt....', '...ttt....', '..tttt....', 'nnnnnnnnnn', 'nNNNNNNNNn', 'nNkkkkkkNn', 'nNNNNNNNNn', 'nnnnnnnnnn', 'nNNNNNNNNn', 'nnnnnnnnnn']),
  flame: () => fromRows(['.....o....', '....oo....', '...ooo.o..', '..oooooo..', '..ooyyoo..', '.oooyyooo.', '.ooyyyyoo.', '.ooyyyyoo.', '..oyyyyo..', '...oooo...']),
  leaf: () => fromRows(['......gggg', '....ggGggg', '...gggGgg.', '..ggggGgg.', '..gggGggg.', '.ggggGgg..', '.ggGGgg...', 'nGgg......', 'n.........']),
  tree: () => fromRows(['....gg....', '...gggg...', '..ggGggg..', '...gggg...', '.gggGgggg.', 'ggGggggGgg', '..gggGgg..', '....nn....', '....nn....', '....NN....']),
  drop: () => fromRows(['....bb....', '....bb....', '...bbbb...', '...bbbb...', '..bbwbbb..', '.bbwbbbbb.', '.bbwbbbbB.', '.bbbbbbBB.', '..bbbbBB..', '...BBBB...']),
  snow: () => draw(s => { const c = '#dff0ff'; line(s, 5, 1, 5, 10, c); line(s, 1, 5, 10, 5, c); line(s, 2, 2, 9, 9, c); line(s, 9, 2, 2, 9, c); rect(s, 4, 4, 3, 3, '#8ec0f0'); }),
  cloud: () => fromRows(['...www....', '..wwwwww..', '.wwwwwwwww', 'wwwwwwwwww', 'wwwwwwwwwS', '.SSSSSSSS.']),
  sun: () => draw(s => { sdisc(s, 6, 6, 3, '#ffd24a'); [[6, 1], [6, 10], [1, 6], [10, 6], [2, 2], [9, 2], [2, 9], [9, 9]].forEach(([x, y]) => put(s, x, y, '#f0a020')); }),
  moon: () => draw(s => { disc(s, 6, 6, 4, '#fff2c0'); disc(s, 8, 5, 3, null); put(s, 4, 6, '#e0d09a'); put(s, 5, 8, '#e0d09a'); }),
  volcano: () => fromRows(['....rr....', '...ro.r...', '....oo....', '...nnnn...', '..nnnnnn..', '..nNnnnN..', '.nnnnnnnnn', '.nNnnnnNnn', 'nnnnnnnnnn', 'NNNNNNNNNN']),
  gem: () => fromRows(['..bbbbbb..', '.bwbbbbbb.', 'bbwbbbbbbB', 'bbbbbbbbBB', '.bbbbbbBB.', '..bbbbBB..', '...bbBB...', '....BB....']),
  palette: () => draw(s => { ell(s, 6, 6, 5, 4, '#a8703a'); rect(s, 3, 4, 2, 2, '#d8483c'); rect(s, 6, 3, 2, 2, '#ffd24a'); rect(s, 8, 6, 2, 2, '#5aa0e8'); rect(s, 4, 7, 2, 2, '#5cc060'); put(s, 7, 8, K); put(s, 8, 8, K); }),
  speech: () => fromRows(['.wwwwwwww.', 'wwwwwwwwww', 'wwkwwkwwkw', 'wwwwwwwwww', '.wwwwwwww.', '..wwww....', '..ww......', '..w.......']),
  dice: () => fromRows(['.wwwwwwww.', 'wwwwwwwwwS', 'wkkwwwwkkS', 'wkkwwwwkkS', 'wwwwkkwwwS', 'wwwwkkwwwS', 'wkkwwwwkkS', 'wkkwwwwkkS', 'wwwwwwwwwS', '.SSSSSSSS.']),
  coin: () => draw(s => { sdisc(s, 6, 6, 4, '#ffd24a'); rect(s, 5, 4, 2, 5, '#c8901c'); }),
  puzzle: () => draw(s => { rect(s, 2, 3, 7, 7, '#a078e8'); rect(s, 2, 9, 7, 1, '#5a3aa0'); rect(s, 9, 3, 1, 7, '#5a3aa0'); disc(s, 5, 2, 1, '#a078e8'); disc(s, 10, 6, 1, '#a078e8'); put(s, 4, 5, '#d8c4ff'); put(s, 5, 5, '#d8c4ff'); }),
  clock: () => draw(s => { sdisc(s, 6, 6, 4, '#f1e3b8'); line(s, 6, 6, 6, 3, K); line(s, 6, 6, 8, 7, K); }),
  trophy: () => fromRows(['yyyyyyyyyy', 'y.ywyyyY.y', 'y.yyyyyY.y', '.yyyyyyYy.', '..yyyyYy..', '....yY....', '....yY....', '...yyYY...', '..YYYYYY..']),
  people: () => draw(s => { disc(s, 4, 3, 2, '#f0c090'); rect(s, 2, 6, 5, 5, '#5aa0e8'); disc(s, 9, 4, 2, '#f0c090'); rect(s, 7, 7, 4, 4, '#5cc060'); }),
  bulb: () => draw(s => { sdisc(s, 6, 5, 3, '#ffd24a'); rect(s, 5, 8, 3, 2, '#7a869c'); rect(s, 5, 10, 3, 1, '#5a3a1c'); }),
  shield: () => fromRows(['nnnnnnnnnn', 'nbbbbBBBBn', 'nbbbbBBBBn', 'nbbbwBBBBn', '.nbbbBBBn.', '..nbbBBn..', '...nbBn...', '....nn....']),
  thumb: () => fromRows(['...hh.....', '..hhhh....', '..hhhh....', '..hhhhhhh.', 'hhhhhhhhhh', 'hhhhhhhhhH', 'hhhhhhhhHH', '.hhhhhhHH.']),
  check: () => draw(s => { line(s, 2, 6, 4, 8, '#f4fff6'); line(s, 4, 8, 9, 3, '#f4fff6'); line(s, 3, 6, 4, 7, '#f4fff6'); line(s, 5, 8, 9, 4, '#f4fff6'); })
};
const ARROW = ['a.....', 'aa....', 'aaa...', 'aaaa..', 'aaaaa.', 'aaaaaa', 'aaaaa.', 'aaaa..', 'aaa...', 'aa....', 'a.....'];
const BYMOJI = { '🆕': 'flag', '🛠': 'hammer', '⚒': 'hammer', '🌋': 'volcano', '🏘': 'house', '📜': 'scroll', '🎒': 'bag', '🏅': 'medal', '⚔': 'sword', '🗡': 'sword', '👾': 'slime',
  '🗺': 'map', '🧩': 'puzzle', '🗳': 'ballot', '🔥': 'flame', '🧱': 'gem', '🎨': 'palette', '💬': 'speech', '⭐': 'star', '✨': 'star', '🎲': 'dice', '🪙': 'coin', '🛒': 'coin',
  '🌱': 'leaf', '🌿': 'leaf', '🌲': 'tree', '🌊': 'drop', '💧': 'drop', '❄': 'snow', '☁': 'cloud', '☀': 'sun', '🌑': 'moon', '🌙': 'moon', '⏳': 'clock', '⏱': 'clock',
  '🏆': 'trophy', '👥': 'people', '💡': 'bulb', '🛡': 'shield', '👍': 'thumb' };

const sprite = name => cache['s:' + name] || (cache['s:' + name] = ICONS[name]());
export const icoUrl = name => cache['u:' + name] || (cache['u:' + name] = toUrl(sprite(name)));
/** 圖示 <img>（12×12，一格 2px；small＝1 倍給標籤用） */
export const ico = (name, small) => ICONS[name] ? `<img class="nwp-ico${small ? ' sm' : ''}" src="${icoUrl(name)}" alt="" draggable="false">` : '';
/** 把文字裡的 emoji 換成像素圖示，沒對應圖的直接拿掉（▶◀ 保留，是翻頁用的字） */
export const emo = html => String(html).replace(/\p{Extended_Pictographic}\uFE0F?/gu, m => { const c = m.replace('\uFE0F', ''); return c === '▶' || c === '◀' ? c : ico(BYMOJI[c]); });
export const arrowUrl = left => cache['a' + left] || (cache['a' + left] = (() => {
  const s = fromRows(ARROW, false); if (left) for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w / 2; x++) { const a = y * s.w + x, b = y * s.w + (s.w - 1 - x); [s.d[a], s.d[b]] = [s.d[b], s.d[a]]; }
  return toUrl(s);
})());

/** 方框九宮格：rings＝由外到內每一圈的顏色；四角挖掉一格成階梯角 */
function box(n, rings, center, deco) {
  const s = mk(n, n);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const d = Math.min(x, y, n - 1 - x, n - 1 - y), c = d < rings.length ? rings[d] : center;
    if (d === 0 && (x === 0 || x === n - 1) && (y === 0 || y === n - 1)) continue;
    put(s, x, y, c);
  }
  if (deco) deco(s, n);
  return s;
}
const FR = {
  /* 木框：黑外框、金邊、4 階木紋、角落鉚釘（slice 8） */
  wood: () => box(24, [K, '#c8901c', '#ffd24a', '#7a4a22', '#a8703a', '#8a5a2c', '#7a4a22', K], '#e8d4a2', (s, n) => {
    const r = rng(7);
    for (let i = 8; i < n - 8; i++) for (let d = 3; d <= 6; d++) if (r() < .18) { const c = r() < .5 ? '#6a3e1a' : '#b8804a'; put(s, i, d, c); put(s, i, n - 1 - d, c); put(s, d, i, c); put(s, n - 1 - d, i, c); }
    for (let d = 3; d <= 6; d++) { put(s, 12, d, '#5a3a1c'); put(s, 12, n - 1 - d, '#5a3a1c'); put(s, d, 12, '#5a3a1c'); put(s, n - 1 - d, 12, '#5a3a1c'); }
    const rv = [['#fff2b0', '#ffd24a'], ['#e0a828', '#8a5a1a']];
    [[3, 3], [n - 5, 3], [3, n - 5], [n - 5, n - 5]].forEach(([x, y]) => { for (let b = 0; b < 2; b++) for (let a = 0; a < 2; a++) put(s, x + a, y + b, rv[b][a]); });
  }),
  card: () => box(12, [K, '#8a6a3a', '#fff6d8', '#f4e6bd'], '#f1e3b8'),
  notice: () => box(12, [K, '#c8901c', '#ffe08a', '#f6d878'], '#f8e6a8'),
  tabOff: () => box(10, [K, '#5a3a1c', '#a8703a'], '#8a5a2c'),
  tabOn: () => box(10, [K, '#c8901c', '#fff0a0'], '#ffd24a'),
  inset: () => box(12, [K, '#5a4a7a', '#2a2448', '#1c1838'], '#1c1838'),
  field: () => box(10, [K, '#8a6a3a', '#d8c28a'], '#fbf1d8'),
  tabGo: () => box(10, [K, '#1c5a30', '#a8e8a0'], '#4cae5c'),
  tabOff2: () => box(10, [K, '#6a5a3a', '#c8b88a'], '#a89870')
};
export const frameUrl = name => cache['f:' + name] || (cache['f:' + name] = toUrl(FR[name]()));

/* 羊皮紙底紋：淺米色＋纖維點＋污斑，32×32 可平鋪 */
export const paperUrl = () => cache.paper || (cache.paper = (() => {
  const s = mk(32, 32), r = rng(11); rect(s, 0, 0, 32, 32, '#ecd9a6');
  for (let i = 0; i < 70; i++) put(s, r() * 32, r() * 32, r() < .5 ? '#e2cd94' : '#f4e6bd');
  for (let i = 0; i < 9; i++) { const x = r() * 30, y = r() * 30; put(s, x, y, '#d8bf82'); put(s, x + 1, y, '#d8bf82'); put(s, x, y + 1, '#d8bf82'); }
  for (let i = 0; i < 5; i++) line(s, r() * 32, r() * 32, r() * 32, r() * 32, '#e6d29c');
  return toUrl(s);
})());
/* 夜空展示台底紋：深藍抖色格＋小星，16×16 */
export const stageUrl = () => cache.stage || (cache.stage = (() => {
  const s = mk(16, 16), r = rng(5);
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) put(s, x, y, dth(x, y) < (y / 16) * .8 ? '#2a2448' : '#1c1838');
  for (let i = 0; i < 4; i++) put(s, r() * 16, r() * 10, '#8a82c0');
  return toUrl(s);
})());
/* 絲帶：左右尾巴＋中間（48×16，兩端各 16 格不拉伸） */
export const ribbonUrl = () => cache.ribbon || (cache.ribbon = (() => {
  const s = mk(48, 16), tail = (x0, dir) => {
    for (let y = 5; y < 15; y++) for (let i = 0; i < 9; i++) put(s, x0 + dir * i, y, y < 7 ? '#a83a30' : '#8a2a2a');
    for (let dx = 0; dx < 5; dx++) for (let dy = -(4 - dx); dy <= 4 - dx; dy++) put(s, x0 + dir * dx, 10 + dy, null);
  };
  tail(1, 1); tail(46, -1);
  rect(s, 7, 2, 34, 11, '#d8483c'); rect(s, 7, 2, 34, 1, '#f08070'); rect(s, 7, 11, 34, 2, '#a83a30'); rect(s, 7, 4, 34, 1, '#ffd24a'); rect(s, 7, 10, 34, 1, '#ffd24a');
  rect(s, 7, 12, 3, 3, '#5a1a14'); rect(s, 38, 12, 3, 3, '#5a1a14');
  outline(s, K); return toUrl(s);
})());

/* 夜空營地：星空、月亮、遠山與古城剪影、松林、營火與帳篷。W×H 是點陣格數（呼叫端用整數倍放大） */
export function sceneSprite(W, H) {
  const s = mk(W, H), r = rng(23), gy = Math.round(H * .8);
  sky(s, ['#0a0d2a', '#141a4a', '#25276a', '#45386f', '#7a4a6a'], 0, gy);
  for (let i = 0, n = Math.round(W * H / 140); i < n; i++) { const x = r() * W, y = r() * H * .6; put(s, x, y, r() < .3 ? '#9fc0ff' : '#fff6d8'); if (r() < .1) spark(s, x, y, '#fff6d8', '#8a96d8'); }
  const mx = Math.round(W * .8), my = Math.round(H * .17);
  for (let a = 0; a < 360; a += 12) { put(s, mx + 11 * Math.cos(a * Math.PI / 180), my + 11 * Math.sin(a * Math.PI / 180), '#3a3a7a'); if (a % 24 === 0) put(s, mx + 9 * Math.cos(a * Math.PI / 180), my + 9 * Math.sin(a * Math.PI / 180), '#5a5a9a'); }
  disc(s, mx, my, 7, '#e8dca0'); disc(s, mx - 1, my - 1, 6, '#fff2c0'); put(s, mx + 2, my + 2, '#e0d09a'); put(s, mx - 2, my + 1, '#e0d09a'); put(s, mx + 1, my - 3, '#e0d09a');
  const ridge = (base, amp, f, ph, c, edge, snow) => { for (let x = 0; x < W; x++) { const h = Math.round(base + amp * (Math.sin(x * f + ph) * .6 + Math.sin(x * f * 2.3 + ph * 2) * .4)); for (let y = h; y < gy + 2; y++) put(s, x, y, c); put(s, x, h, edge); if (snow && h < base - amp * .55) { put(s, x, h + 1, '#c8d0f0'); put(s, x, h, '#f0f4ff'); } } };
  ridge(H * .5, H * .12, .045, 1, '#2a2a5e', '#4a4a8a', true);
  const cx = Math.round(W * .22), cy = Math.round(H * .43);
  rect(s, cx, cy, 14, 12, '#1c1a40'); rect(s, cx + 2, cy - 6, 4, 6, '#1c1a40'); rect(s, cx + 9, cy - 9, 4, 9, '#1c1a40'); tri(s, cx + 4, cy - 10, cy - 6, 3, '#1c1a40'); tri(s, cx + 11, cy - 13, cy - 9, 3, '#1c1a40');
  put(s, cx + 4, cy - 3, '#ffd24a'); put(s, cx + 11, cy - 5, '#ffd24a'); put(s, cx + 7, cy + 4, '#f0a020');
  ridge(H * .62, H * .08, .07, 4, '#171538', '#2a2a5a');
  ridge(H * .72, H * .05, .09, 2, '#0f0e26', '#1c1a40');
  for (let x = 3; x < W; x += 5 + Math.floor(r() * 5)) { const t = Math.round(H * .72 + 3 + r() * 5), h = 6 + Math.floor(r() * 5); tri(s, x, t - h, t, 3, '#0a1a1a'); put(s, x - 1, t - h + 3, '#143028'); }
  for (let y = gy; y < H; y++) for (let x = 0; x < W; x++) put(s, x, y, dth(x, y) < .5 ? '#10261a' : '#0c1c14');
  for (let i = 0; i < W * (H - gy) / 14; i++) put(s, r() * W, gy + r() * (H - gy), r() < .5 ? '#1c3a24' : '#163020');
  const fx = Math.round(W * .1), fy = H - 6;   // 營火：地上有暖色點圈，越外越稀
  for (let y = fy - 14; y < H; y++) for (let x = fx - 24; x < fx + 24; x++) { const d = Math.hypot((x - fx) / 1.6, y - fy); if (d < 14 && d > 3 && y >= gy - 2 && dth(x, y) < (1 - d / 14) * .65) put(s, x, y, d < 7 ? '#4a3a1c' : '#2c2a18'); }
  const tx = fx + 20; tri(s, tx, fy - 14, fy + 3, 10, '#3a5a8a'); tri(s, tx, fy - 14, fy + 3, 4, '#274068'); rect(s, tx - 1, fy - 4, 3, 7, '#0e1a30'); line(s, tx, fy - 14, tx, fy + 3, K);
  rect(s, fx - 5, fy + 1, 11, 2, '#5a3a1c'); line(s, fx - 4, fy + 3, fx + 4, fy, '#a8703a'); line(s, fx + 4, fy + 3, fx - 4, fy, '#7a4a22'); rect(s, fx - 5, fy + 3, 11, 1, K);
  [[0, -2, '#f0851a'], [-1, -3, '#f0851a'], [1, -3, '#f0851a'], [0, -4, '#f0851a'], [0, -5, '#ffd24a'], [-1, -2, '#ffd24a'], [1, -2, '#ffd24a'], [0, -3, '#fff2b0'], [0, -6, '#f0851a']].forEach(([a, b, c]) => put(s, fx + a, fy + b, c));
  [[-4, -9], [3, -11], [-2, -14], [5, -8]].forEach(([a, b]) => put(s, fx + a, fy + b, '#ffd24a'));
  return s;
}
export function drawScene(cv, W, H) {
  cv.width = W; cv.height = H; const g = cv.getContext('2d'), s = sceneSprite(W, H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const v = s.d[y * W + x]; if (v) { g.fillStyle = v; g.fillRect(x, y, 1, 1); } }
}
