// 格子版主角的共用件：色票、畫布與描邊、頭盔、手套、靴子、四種武器。
// 頭盔、手套、靴子、武器男女同一張圖（只差落點）；品質高低不換圖。
import { INK } from './hero-px-gear.js';

/* 身體的座標以 34×38 為基準，畫布四周留白給法杖、弩和匕首尖 */
const OX = 7, OY = 3;
export const W = 46, H = 42;

export const SKIN = { A: '#fad5a8', B: '#e8a777', C: '#bd7655', D: '#804235', E: '#462123' };
export const EYE = { K: '#1e1620', I: '#34563c', O: '#ece4d4' };
export const HAIR = { p: '#e7c185', q: '#be8f5b', r: '#8c6140', s: '#5c3932', t: '#321c20' };
export const FHAIR = { p: '#f4d994', q: '#d4a85d', r: '#a47647', s: '#714c37', t: '#422826' };
export const LINEN = { 1: '#ebdeb7', 2: '#d8bf99', 3: '#b09180', 4: '#61424b' };
export const MUSTARD = { M: '#ffc542', N: '#efa94c', Q: '#ac7745', R: '#5f372f' };
export const LEATHER = { a: '#faae65', b: '#c9845a', c: '#7c493d', d: '#402124' };
/* 長褲偏藍灰，才和皮靴、背心分得開 */
export const PANTS = { j: '#b9c4dc', e: '#a5afcd', f: '#8186a8', g: '#585a7c', h: '#333049' };
export const SASH = { u: '#d86a4c', v: '#aa4638', w: '#682826' };
/* 暗階偏藍、反光偏褐，整片鐵才不會是同一種灰 */
export const IRON = { 0: '#a78f89', 5: '#f1f3f8', 6: '#c7c7d8', 7: '#a9a6bc', 8: '#777294', 9: '#443f5f' };
export const DIRON = { 0: '#7f6968', 5: '#e0e5ef', 6: '#b2b2c2', 7: '#8986a0', 8: '#5a5676', 9: '#36314c' };
export const RUST = { x: '#ff8644', y: '#e75d34', z: '#7a2f24', Z: '#43181d' };
export const BONE = { m: '#eedaab', n: '#d5ba91', o: '#9d8473' };
export const TRIM = { G: '#f5cd62' };
/* 泡泡蛙的青綠偏濁，暗部往藍走 */
export const FROG = { 5: '#b4e5bf', 6: '#94d1b0', 7: '#7ab0a2', 8: '#598184', 9: '#344955' };
export const DFROG = { 5: '#a4d1b3', 6: '#7fb4a0', 7: '#658f8c', 8: '#45636c', 9: '#253340' };
/* 咕咕的草綠偏黃、跳跳菇的紅偏紫，才不會和蛙青、狼橘撞色 */
export const COO = { 5: '#e4fa9a', 6: '#b6e268', 7: '#88bc4a', 8: '#598a40', 9: '#30512f' };
export const BEAK = { p: '#ffd65e', q: '#f7992f', r: '#b4562a' };
export const SHROOM = { 5: '#ff9482', 6: '#ee5a54', 7: '#c43644', 8: '#8c2438', 9: '#50152a' };
const WOOD = { i: '#ffbe70', j: '#ea9e5f', k: '#a46944', l: '#633b2d' };
export const BOW = { U: '#ff5d61', V: '#bc3c49' };

/* 外框：受光側（上、左）不用黑，改用同材質的中暗色 */
const RIM = new Map();
for (const [a, b] of [
  [SKIN.A, '#70382c'], [SKIN.B, '#70382c'], [SKIN.C, '#70382c'], [HAIR.p, '#50302a'], [HAIR.q, '#50302a'], [HAIR.r, '#50302a'], [HAIR.s, '#2c181c'], [HAIR.t, '#2c181c'],
  [FHAIR.p, '#63412e'], [FHAIR.q, '#63412e'], [FHAIR.r, '#3a2220'], [FHAIR.s, '#3a2220'], [FHAIR.t, '#3a2220'],
  [LINEN[1], '#6a5448'], [LINEN[2], '#3a242a'], [MUSTARD.M, '#66421e'], [MUSTARD.N, '#3a1e18'], [IRON[0], '#27233a'], [IRON[5], '#434058'], [IRON[6], '#434058'], [IRON[7], '#27233a'],
  [DIRON[5], '#322f46'], [DIRON[6], '#322f46'], [RUST.x, '#4c160e'], [RUST.y, '#2c0c0e'], [BONE.m, '#5c4a3e'], [LEATHER.a, '#4a261e'],
  [BOW.U, '#741624'], [COO[5], '#35562c'], [COO[6], '#35562c'], [COO[7], '#1f3a22'], [BEAK.p, '#7a3c1c'], [SHROOM[5], '#681a2c'], [SHROOM[6], '#681a2c'], [FROG[5], '#2d4a4c'], [FROG[6], '#2d4a4c'], [FROG[7], '#1a2a32'], [DFROG[5], '#22383e'], [DFROG[6], '#22383e']
]) RIM.set(a, b);
const DEEP = new Set([INK, HAIR.t, FHAIR.t, PANTS.h, LINEN[4], MUSTARD.R, LEATHER.d, SKIN.E, IRON[9], DIRON[9], RUST.Z, SASH.w, FROG[9], DFROG[9], COO[9], SHROOM[9]]);

export const L = (x, y, pal, rows, bare) => ({ x, y, pal: Object.assign({ '#': INK }, ...pal), rows, bare });

/** 畫布：paint 蓋上一層格子圖，finish 描邊後回傳 {w,h,data} */
export function canvas() {
  const buf = new Array(W * H).fill(null), bare = new Array(W * H).fill(false);
  const paint = p => Array.isArray(p) ? p.forEach(paint) : p.rows.forEach((row, j) => [...row].forEach((ch, i) => {
    if (ch === '.') return;
    const x = p.x + i + OX, y = p.y + j + OY;
    if (x < 0 || y < 0 || x >= W || y >= H) return;
    const c = p.pal[ch];
    if (!c) throw new Error(`沒有這個色：${ch} @ ${p.rows[0]}`);
    buf[y * W + x] = c; bare[y * W + x] = !!p.bare;
  }));
  return { paint, finish: () => finish(buf, bare) };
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

/* ── 頭盔：各有一個一眼認得的剪影。x, y 是男版落點，女版頭低一格 ── */
export const HELMS = {
  /* 布帽：往後飛的長紅羽 */
  cloth: { x: 10, y: 0, pal: [LEATHER, BOW], rows: [
    '...............UU.',
    '.............UUUV.',
    '...........UUVV...',
    '....aaaabUUV......',
    '..aaaabbbUVc......',
    '.aaabbbbbbccd.....',
    '.cccccaaccccd.....',
    'aabbbbbbbbbccd....',
    'cccddddddddd......'] },
  /* 炎牙狼：兩隻尖耳、往後燒的紅鬃、前伸的吻部 */
  wolf: { x: 8, y: 0, pal: [IRON, BONE, RUST], rows: [
    '......8......8......',
    '......88....889.....',
    '......678..9768.x...',
    '......76889667.xxx..',
    '.....66779866089xxy.',
    '....556879977089xxyy',
    '...56678866779908xyz',
    '..5667yx96778866xxyz',
    '.8866778967789yy.yz.',
    '..99m9m998899900xyz.',
    '...........897xyz...',
    '...........08xyz....',
    '...........79yxz....',
    '............9yz.....',
    '............zz......'] },
  /* 泡泡蛙：頭頂兩顆凸出的大蛙眼 */
  frog: { x: 9, y: -1, pal: [FROG, TRIM, { K: '#161420' }], rows: [
    '..887.....887....',
    '.85GG8...85GG8...',
    '.8GKG8...8GKG8...',
    '.86GG68866GG679..',
    '..66557778667799.',
    '.66555678776799..',
    '.6555667G7668999.',
    '.88888889766999..',
    '988......877999..',
    '..........99799..',
    '..........99999..',
    '...........999...',
    '............9....'] },
  /* 咕咕：往後翹的三根橘紅尾羽、蓋到額頭前面的橘嘴、兩側白絨毛 */
  coo: { x: 6, y: 0, pal: [COO, BEAK, BONE, { K: '#161420', t: '#ff7e46', s: '#bc442c' }], rows: [
    '..........tt...tt..',
    '...........tt.tts..',
    '.........tt.ttts...',
    '.......55tttttss...',
    '.....556666tss77...',
    '....555666666677...',
    '...55mm66666667778.',
    '..55mKKm6666666778.',
    '.pppqmm66666666788.',
    'pqqqqqr88888mmm788.',
    'r..........9mmnm78.',
    '............mnnm89.',
    '............nnno9..',
    '.............o.o...'] },
  /* 跳跳菇：寬傘蓋＋白點，底下一圈米色菌褶 */
  shroom: { x: 6, y: -1, pal: [SHROOM, BONE], rows: [
    '........55666.........',
    '.....555mmm66667......',
    '...555666mm666677.....',
    '..55mm6666666mmm77....',
    '.55mmmm66666mmmmm77...',
    '.556mm666mm666mmm778..',
    '556666666mmm666667788.',
    '5666mm666666666mm7788.',
    '7777777777777777778889',
    '.mnmnmnnnnnnnnnononoo.',
    '...ooooooooooooooooo..'] }
};

/* ── 手套：袖口三到四格寬、兩格高，左右分開不連成一條線；整隻一個主色。落點＝手的左上角往左一格、往上兩格 ── */
export const GLOVES = {
  none: { pal: [SKIN], rows: ['......', '.ABB..', '.ABBC.', '.ABCD.', '..DD..'] },
  cloth: { pal: [LEATHER, SASH], rows: ['.uuv..', '.vvw..', '.abbc.', '.abcd.', '..dd..'] },
  wolf: { pal: [RUST, BONE], rows: ['.xxy..', '.yyz..', '.mmmn.', '.mnno.', '..oo..'] },
  frog: { pal: [FROG, TRIM], rows: ['.GG6..', '.567..', '.5567.', '.5678.', '..99..'] },
  coo: { pal: [COO, BONE], rows: ['.mmn..', '.mno..', '.5667.', '.5678.', '..99..'] },
  shroom: { pal: [SHROOM, BONE], rows: ['.mmn..', '.nno..', '.6m67.', '.6678.', '..99..'] }
};

/* ── 靴子：高筒，靴口一圈換色。[前腳, 後腳] ── */
export const BOOTS = {
  none: { pal: [PANTS, LEATHER], rows: [['..fgh.', '..fgh.', '..aab.', '.abcd.', 'ddddd.'], ['fgh...', 'fgh...', 'aab...', 'abcd..', 'dddd..']] },
  cloth: { pal: [LINEN, LEATHER, { T: '#ffb56b' }], rows: [['..1123', '..3344', '..abd.', '..dcd.', '.Tabd.', 'Tabcd.', 'ddddd.'], ['1123..', '3344..', 'abd...', 'dcd...', 'abd...', 'Tbcd..', 'dddd..']] },
  wolf: { pal: [RUST, DIRON, BONE], rows: [['.xxxxy', '.xxyyz', '..yzz.', '..678.', '.6789.', 'm6789.', '99999.'], ['xxxxy.', 'xxyyz.', 'yzz...', '678...', '789...', 'm889..', '9999..']] },
  frog: { pal: [DFROG, TRIM, { Q: '#e0a745' }], rows: [['..GGGQ', '..GQQ.', '..569.', '..679.', '.5679.', '55679.', '99999.'], ['GGGQ..', 'GQQ...', '569...', '679...', '6789..', '67899.', '999999']] },
  coo: { pal: [COO, BONE, BEAK], rows: [['..mmmn', '..mnno', '..567.', '..678.', '.5678.', 'ppqqr.', 'rrrrr.'], ['mmmn..', 'mnno..', '567...', '678...', '6789..', 'ppqr..', 'rrrr..']] },
  shroom: { pal: [SHROOM, BONE], rows: [['..5m67', '..6678', '..mmn.', '..mno.', '.mmno.', '5m67o.', '99999.'], ['5m67..', '6678..', 'mmn...', 'mno...', 'mmno..', '6m789.', '99999.']] }
};

/* 武器的主題色：剪影只看種類，身與刃的顏色看掉落魔物。'+=-'＝亮點與刃，'123'＝弓臂與杖身；鐵匠基本款是鋼和原木 */
const THEME = {
  w: ['#eef1f5', '#b1b2c0', '#797689', WOOD.i, WOOD.j, WOOD.k],
  coo: ['#d7fc97', '#86cd53', '#497742', '#abe36b', '#70b253', '#497742'],
  shroom: ['#ffc6ab', '#ff5e4e', '#852927', '#ff8f74', '#e04840', '#852927'],
  frog: ['#ccfff6', '#3fd3dc', '#34778b', '#87eae5', '#3babbe', '#34778b'],
  wolf: ['#ffec6a', '#ff871e', '#b73b18', '#ffb22b', '#f95c23', '#a23017']
};
const themeOf = id => { const t = id.split('_')[0], c = THEME[t === 'flame' ? 'wolf' : t] || THEME.w; return Object.fromEntries([...'+=-123'].map((k, i) => [k, c[i]])); };
export const weaponKind = id => id && (/crossbow/.test(id) ? 'crossbow' : /bow/.test(id) ? 'bow' : /staff/.test(id) ? 'staff' : /dagger/.test(id) ? 'dagger' : null);

/* 加粗：每列最左邊那一格往外再長一格 */
const fat = rows => rows.map(r => { const s = '.' + r, i = s.search(/[^.]/); return i < 1 || 'sGab'.includes(s[i]) ? s : s.slice(0, i - 1) + s[i] + s.slice(i); });
/* 魔物的記號：蛙＝泡泡圈、狼＝彎獠牙加火、咕咕＝羽毛、跳跳菇＝小傘；鐵匠款不加。位置看武器種類 */
const MOTIF = {
  frog: ['.++.', '+..=', '+..=', '.==.'],
  wolf: ['+...', '+=..', 'mm=-', '.nm.'],
  coo: ['+...', '.+=.', '.m=-', '..m-'],
  shroom: ['.==.', '=m==', '-==-', '.mn.']
};
const SPOTS = { bow: [[0, 0], [0, 17]], dagger: [[3, -2]], staff: [[-1, 5], [5, 1]], crossbow: [[0, -1], [0, 10]] };

/* dx, dy 相對遠側手；弓的弦墊在身體後面，其他畫在手的下面 */
const WEAPONS = {
  bow: { dx: -4, dy: -11, pal: [WOOD, BONE], bare: true, rows: fat([
    '.....++.', '.....=+.', '....13..', '...13...', '..13....', '..12....', '..12....', '..123...', '..123...', '...=-...', '...+=...', '...=-...', '..123...', '..123...', '..12....', '..12....', '..13....', '...13...', '....13..', '.....=+.', '.....++.']),
    under: { dx: 4, dy: -9, rows: Array(17).fill('s'), pal: [{ s: '#5e4c3e' }] } },
  staff: { dx: -2, dy: -20, pal: [WOOD, TRIM], rows: [
    '..G++G..', '.G++++G.', 'G+++==+G', 'G++====G', '.G====G.', '..G--G..', '...12...', ...Array(5).fill('...13...'), ...Array(3).fill('..+==-..'), ...Array(3).fill('...13...'), '..GGGG..', ...Array(8).fill('...13...'), ...Array(3).fill('..+==-..'), '...GG...'] },
  dagger: { dx: -7, dy: -7, pal: [IRON, TRIM, LEATHER], rows: fat([
    '++........', '+=+.......', '.+==-.....', '..+==-....', '...+==-...', '....+==-G.', '.....=-GG.', '.....G+=ab', '....GG..ab']) },
  crossbow: { dx: -9, dy: -5, pal: [WOOD, IRON, { s: '#c8bca0' }], rows: fat([
    '..+=..........', '.+=s..........', '+=..s.........', '+=...s........', '=-....s.......', '+ii++iiii++ij.', '=jj==jjjj==jjk', '=-....s..kk.kk', '+=...s....k.kk', '+=..s.........', '.+=s..........', '..+=..........']) }
};

export function weapon(id) {
  const w = WEAPONS[weaponKind(id)];
  if (!w) return null;
  const at = (part, hx, hy) => L(hx + part.dx, hy + part.dy, [...part.pal, themeOf(id)], part.rows, w.bare);
  const t = id.split('_')[0], m = MOTIF[t === 'flame' ? 'wolf' : t];
  const marks = (hx, hy) => m ? SPOTS[weaponKind(id)].map(([x, y]) => L(hx + w.dx + x, hy + w.dy + y, [BONE, themeOf(id)], m, w.bare)) : [];
  return { under: (hx, hy) => w.under && at(w.under, hx, hy), over: (hx, hy) => [at(w, hx, hy), ...marks(hx, hy)] };
}

const IDS = { cloth: ['cloth_hat', 'cloth_vest', 'cloth_gloves', 'cloth_shoes'], wolf: ['wolf_f_hat', 'wolf_mail', 'wolf_f_gloves', 'wolf_f_boots'], frog: ['frog_g_hat', 'frog_vest', 'frog_g_gloves', 'frog_boots'],
  coo: ['coo_hat', 'coo_g_vest', 'coo_gloves', 'coo_g_boots'], shroom: ['shroom_cap', 'shroom_g_vest', 'shroom_g_gloves', 'shroom_g_boots'] };
/* 圖鑑鍵和存檔鍵有幾件名字不一樣，兩種都認 */
const ALIAS = { coo_g_hat: 'coo_hat', coo_g_gloves: 'coo_gloves', shroom_g_hat: 'shroom_cap', frog_g_vest: 'frog_vest', frog_g_boots: 'frog_boots', wolf_f_vest: 'wolf_mail' };
const idOf = v => { const id = v && (v.id || v); return ALIAS[id] || id; };
/* 回傳每個部位用哪一套；有任何一件還沒重畫就回 null（整身走舊畫法） */
export function setsOf(G = {}) {
  const [helm, armor, gloves, boots] = ['helm', 'armor', 'gloves', 'boots'].map((k, i) => !G[k] ? (i ? 'none' : '') : Object.keys(IDS).find(s => IDS[s][i] === idOf(G[k])));
  if (helm === undefined || !armor || !gloves || !boots || (G.weapon && !weaponKind(idOf(G.weapon)))) return null;
  return { helm: helm || null, armor, gloves, boots, weapon: idOf(G.weapon) || null };
}

/* 換衣服只換顏色和軀幹：腿、手臂、靴子的格子沿用同一組站姿，才不會一換衣服人就跳 */
const tint = (p, pal) => !pal ? p : Array.isArray(p) ? p.map(q => tint(q, pal)) : { ...p, pal: { ...p.pal, ...pal } };
const ramp = (keys, cols) => Object.fromEntries([...keys].map((k, i) => [k, cols[i]]));
const sleeve = c => ramp('1234MNQ', [c[0], c[1], c[2], c[3], c[1], c[2], c[3]]);
const trousers = c => ramp('jefgh', c);
export const ARMOR_PAL = {
  frog: { arm: sleeve([FROG[5], FROG[6], FROG[7], FROG[8]]), leg: trousers([FROG[6], FROG[7], DFROG[7], DFROG[8], DFROG[9]]) },
  wolf: { arm: sleeve([IRON[5], IRON[6], IRON[7], IRON[8]]), leg: trousers([DIRON[5], DIRON[6], DIRON[7], DIRON[8], DIRON[9]]) },
  coo: { arm: sleeve([COO[5], COO[6], COO[7], COO[8]]), leg: trousers([COO[6], COO[7], COO[8], COO[9], '#22381f']) },
  shroom: { arm: sleeve([SHROOM[5], SHROOM[6], SHROOM[7], SHROOM[8]]), leg: trousers(['#f4e6c0', '#dec8a0', '#b69e80', '#7e685a', '#4e3c3a']) },
  none: { arm: sleeve([LINEN[1], LINEN[2], LINEN[3], LINEN[4]]) }
};

/* 什麼都沒穿的底層：布衣同一組格子換成素麻色、拿掉肩片，第一次穿上布衣才看得出變化 */
const PLAIN = { M: LINEN[1], N: LINEN[2], Q: LINEN[3], R: LINEN[4], G: LINEN[1], a: LINEN[2], b: LINEN[3], c: LINEN[3], d: LINEN[4], u: LINEN[3], v: LINEN[4], w: LINEN[4] };
export const plainArmor = a => ({ torso: tint(a.torso, PLAIN), shoulder: null });

/** 靴子的格子圖和落點；只看靴子和身體，和盔甲無關 */
export const bootLayers = (body, set) => BOOTS[set].rows.map((rows, i) => L(body.stance.bootX[i], body.bootBottom(body.stance, i) - rows.length + 1, BOOTS[set].pal, rows));

/** body：身體檔給的零件（head、face、stance、armor 表、helmDy、bootBottom、behind） */
export function dress(body, G) {
  const s = setsOf(G), a = body.armor[s.armor], st = body.stance, pal = ARMOR_PAL[s.armor] || {}, { paint, finish } = canvas(), w = s.weapon && weapon(s.weapon);
  const far = w ? body.weaponHand(st) : st.hand.far, near = st.hand.near;
  const glove = (hx, hy) => paint(L(hx - 1, hy - 2, GLOVES[s.gloves].pal, GLOVES[s.gloves].rows));
  body.behind?.(paint, s);
  if (w?.under(...far)) paint(w.under(...far));
  paint(tint((w && st.farArmBow) || st.farArm, pal.arm));
  paint(tint(st.legs, pal.leg));
  bootLayers(body, s.boots).forEach(paint);
  paint(a.torso);
  if (['wolf', 'frog', 'coo'].includes(s.helm)) paint(body.face); else paint(body.head);
  if (s.helm) { const h = HELMS[s.helm]; paint(L(h.x, h.y + body.helmDy, h.pal, h.rows)); }
  paint(tint(st.nearArm, pal.arm));
  if (a.shoulder) paint(a.shoulder);
  glove(...near);
  if (w) paint(w.over(...far));
  glove(...far);
  return finish();
}
