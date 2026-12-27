// HD-2D 村民站姿（48×64）與對話半身像（96×96）：每人待機 2 格、說話 2 格。樣品，還沒接進遊戲。
// 個性靠剪影分：村長拄杖長袍、小朋友矮小雙馬尾拿風車、鐵匠寬厚扛鎚、老闆圓滾滾背大包、老師細高拿書和指揮棒。
import { sprite, light } from './core.js';
import { shift } from './hero-kit.js';
import { head, headBack, npcColors, NPC_IDS } from './npc-head.js';

export { NPC_IDS };
export const STAND_W = 48, STAND_H = 64, BUST_W = 96, BUST_H = 96;

const flat = c => [c, c, c, c, c, c];
const limb = (s, pts, m, id, o = {}) => s.tube(pts, { m, id, straight: true, ...o });
const poly = (s, pts, m, id, o = {}) => s.poly(pts, { m, id, bevel: 4, ...o });
const boot = (s, x, m, id) => s.ell(x, 59.6, 4, 2.4, { m, id });

/* up＝上半身往下沉幾格（呼吸）；talk＝嘴張開且手勢抬起 */
const BODY = {
  elder(s, C, u, up, talk) {
    const { armor, trim, skin, hair } = C;
    headBack(u, C, 24, 23, 1);
    boot(s, 19, 'leather', 'bl'); boot(s, 29, 'leather', 'br');
    poly(u, [[17, 31], [31, 31], [35, 40], [37, 58 - up], [11, 58 - up], [13, 40]], armor, 'robe', { bevel: 6 });
    limb(u, [[24, 36, 1.6], [24, 57 - up, 2]], trim, 'sash'); limb(u, [[11.5, 56 - up, 1.2], [36.5, 56 - up, 1.2]], trim, 'hem');
    limb(u, [[14, 45, 1.3], [34, 45, 1.3]], 'gold', 'belt');
    /* 右手拄杖，杖頭是一顆寶石 */
    limb(s, [[40, 26 + up, 1.3], [40, 60, 1.3]], 'wood', 'cane');
    s.ell(40, 24 + up, 3.4, 3.4, { m: 'purple', spec: 1, glow: .4, id: 'orb' }); limb(u, [[37, 26, .8], [40, 29, 1.6], [43, 26, .8]], 'gold', 'claw');
    limb(u, [[31, 34, 3.4], [37, 40, 3], [40, 39, 2.6]], armor, 'ar'); u.ell(40, 39, 2.4, 2.4, { m: skin, id: 'hr' });
    const hand = talk ? [8, 35] : [13, 44];
    limb(u, [[17, 34, 3.4], [talk ? 12 : 13, 40, 3], [...hand, 2.6]], armor, 'al'); u.ell(...hand, 2.4, 2.4, { m: skin, id: 'hl' });
    head(u, C, 24, 23, 1, { talk });
  },
  kid(s, C, u, up, talk) {
    const { armor, trim, skin, pants } = C;
    headBack(u, C, 23, 32, 1);
    limb(s, [[20, 50, 2.6], [19, 58, 2]], skin, 'll'); limb(s, [[27, 50, 2.6], [28, 58, 2]], skin, 'rl'); boot(s, 18, 'red', 'bl'); boot(s, 29, 'red', 'br');
    poly(u, [[19, 47], [28, 47], [30, 53], [24, 52], [23, 50], [17, 53]], pants, 'shorts', { bevel: 2 });
    poly(u, [[18, 41], [29, 41], [31, 50], [16, 50]], armor, 'shirt', { bevel: 3 });
    limb(u, [[17, 49, 1], [30, 49, 1]], trim, 'hem'); u.ell(23.5, 45.5, 2.2, 2.2, { m: trim, id: 'star' });
    /* 風車舉在左邊：右邊是大馬尾，放那裡會整支被蓋住 */
    const h = [10, talk ? 41 : 44];
    limb(u, [[9, h[1] + 4, .8], [7, h[1] - 14, .8]], 'wood', 'stick');
    const [px, py] = [8, h[1] - 16];
    ['red', 'gold', 'blue', 'green'].forEach((m, i) => { const a = i * Math.PI / 2 + (talk ? .8 : .1), c = Math.cos(a), n = Math.sin(a); poly(u, [[px, py], [px + c * 6.5, py + n * 6.5], [px + c * 3.4 - n * 4, py + n * 3.4 + c * 4]], m, 'pw' + i, { bevel: 1 }); });
    u.ell(px, py, 1.4, 1.4, { m: flat('#fff6e0'), glow: 1, id: 'pin' });
    limb(u, [[18, 43, 2.4], [12, h[1] + 3, 2], [...h, 1.8]], armor, 'al'); u.ell(...h, 2, 2, { m: skin, id: 'hl' });
    limb(u, [[29, 43, 2.4], [33, 47, 2], [34, 50, 1.6]], armor, 'ar'); u.ell(34, 50.5, 2, 2, { m: skin, id: 'hr' });
    head(u, C, 23, 32, 1, { talk });
  },
  smith(s, C, u, up, talk) {
    const { armor, trim, skin, pants } = C;
    limb(s, [[18, 46, 4.6], [16, 57, 3.8]], pants, 'll'); limb(s, [[30, 46, 4.6], [32, 57, 3.8]], pants, 'rl');
    boot(s, 15, 'dark', 'bl'); boot(s, 33, 'dark', 'br');
    /* 扛在肩上的大鎚 */
    limb(u, [[33, 45, 1.6], [42, 20, 1.6]], 'wood', 'haft');
    poly(u, [[35, 10], [46, 14], [44, 23], [33, 19]], 'steel', 'hammer', { bevel: 3, spec: .9 });
    poly(u, [[13, 31], [35, 31], [38, 38], [33, 50], [15, 50], [10, 38]], armor, 'torso', { bevel: 6 });
    poly(u, [[18, 35], [30, 35], [31, 42], [33, 55], [15, 55], [17, 42]], 'leather', 'apron', { bevel: 2 });
    limb(u, [[19, 35, .8], [17, 31, .8]], 'leather', 'sl'); limb(u, [[29, 35, .8], [31, 31, .8]], 'leather', 'sr');
    limb(u, [[15, 46, 1.2], [33, 46, 1.2]], 'dark', 'belt'); u.ell(24, 46, 2, 2, { m: trim, id: 'bk', spec: .8 });
    u.ell(21, 50, 2.2, 2.6, { m: 'dark', id: 'pocket' });
    /* 右臂握鎚柄，左臂粗壯自然垂（說話時比大拇指） */
    limb(u, [[34, 34, 5], [41, 41, 4.4]], skin, 'ar'); limb(u, [[41, 41, 4.2], [35, 42, 3.4]], skin, 'ar2'); u.ell(35, 41.5, 3.8, 3.6, { m: 'leather', id: 'gr' });
    limb(u, [[14, 34, 5], [8, 42, 4.4]], skin, 'al');
    const h = talk ? [9, 35] : [9, 51];
    limb(u, [[8, 42, 4.2], [...h, 3.2]], skin, 'al2'); u.ell(...h, 4, 4, { m: 'leather', id: 'gl' });
    if (talk) limb(u, [[h[0], h[1] - 3, 1.5], [h[0], h[1] - 7, 1.3]], 'leather', 'thumb');
    [[13, 33], [35, 33]].forEach(([x, y], i) => u.ell(x, y, 4.6, 3.6, { m: armor, id: 'sh' + i }));
    head(u, C, 24, 21, 1, { talk });
  },
  shop(s, C, u, up, talk) {
    const { armor, trim, skin, pants } = C;
    limb(s, [[20, 52, 3.4], [19, 58, 3]], pants, 'll'); limb(s, [[28, 52, 3.4], [29, 58, 3]], pants, 'rl'); boot(s, 18, 'leather', 'bl'); boot(s, 30, 'leather', 'br');
    /* 背上的大布包從兩側露出來 */
    u.ell(36, 33, 10, 11, { m: 'bone', id: 'sack', bias: -.14 }); limb(u, [[33, 23, 1.6], [37, 20, 2.6], [41, 22, 1]], 'bone', 'knot'); limb(u, [[40, 28, .8], [42, 40, .8]], 'leather', 'rope');
    headBack(u, C, 23, 23, 1);
    u.ell(23.5, 44, 14.5, 13.5, { m: armor, id: 'belly' });
    poly(u, [[16, 39], [31, 39], [33, 54], [23.5, 57], [14, 54]], 'bone', 'apron', { bevel: 3 });
    limb(u, [[10, 41, 1.3], [23.5, 43, 1.4], [37, 41, 1.3]], 'leather', 'belt', { straight: false });
    u.ell(30, 47, 4, 4.4, { m: 'leather', id: 'pouch' }); u.ell(30, 47, 2, 2, { m: 'gold', id: 'coin', spec: 1 });
    const h = talk ? [7, 34] : [13, 47];
    limb(u, [[13, 36, 4], [talk ? 8 : 9, 42, 3.4], [...h, 2.6]], armor, 'al'); u.ell(...h, 2.8, 2.8, { m: skin, id: 'hl' });
    if (talk) { u.ell(7, 28, 3.2, 3.2, { m: 'gold', id: 'c2', spec: 1, glow: .4 }); u.dot(6, 26, '#ffffff'); }
    limb(u, [[34, 36, 4], [38, 43, 3.4], [33, 47, 2.6]], armor, 'ar'); u.ell(33, 47, 2.8, 2.8, { m: skin, id: 'hr' });
    head(u, C, 23, 23, 1, { talk });
  },
  teacher(s, C, u, up, talk) {
    const { armor, trim, skin, pants } = C;
    headBack(u, C, 24, 20, 1);
    limb(s, [[21, 48, 2.6], [21, 58, 2]], pants, 'll'); limb(s, [[27, 48, 2.6], [27.5, 58, 2]], pants, 'rl'); boot(s, 20, 'dark', 'bl'); boot(s, 29, 'dark', 'br');
    /* 收腰長外套：細高的輪廓 */
    poly(u, [[18, 28], [30, 28], [31, 38], [29, 41], [33, 53], [15, 53], [19, 41], [17, 38]], armor, 'coat', { bevel: 4 });
    poly(u, [[21, 28], [27, 28], [24, 39]], trim, 'collar', { bevel: 1 }); limb(u, [[24, 31, 1], [24, 38, 1.3]], 'red', 'tie');
    limb(u, [[19, 41, .9], [29, 41, .9]], 'gold', 'belt'); limb(u, [[24, 42, .5], [24, 52, .5]], armor, 'open', { bias: -.3 });
    /* 左手抱書，右手拿指揮棒；說話時棒子舉起來 */
    const h = talk ? [37, 30] : [34, 43];
    limb(u, [[h[0], h[1], .7], [talk ? 45 : 41, talk ? 17 : 53, .7]], 'wood', 'pointer');
    u.ell(talk ? 45 : 41, talk ? 17 : 53, 1.4, 1.4, { m: 'gold', id: 'tip', glow: .4 });
    limb(u, [[29, 31, 3], [talk ? 34 : 33, 37, 2.4], [...h, 2]], armor, 'ar'); u.ell(...h, 2.2, 2.2, { m: skin, id: 'hr' });
    limb(u, [[19, 31, 3], [14, 39, 2.4], [20, 42, 2]], armor, 'al');
    poly(u, [[14, 34], [23, 33], [24, 45], [15, 46]], 'red', 'book', { bevel: 1.5 }); poly(u, [[22, 34], [24, 34], [25, 45], [23, 45]], 'bone', 'pages', { bevel: .8 });
    s.dot(18, 38 + up, '#ffe07a'); s.dot(19, 38 + up, '#ffe07a');
    u.ell(20, 43, 2.2, 2, { m: skin, id: 'hl' });
    head(u, C, 24, 20, 1, { talk });
  }
};

/* 半身像：肩膀以下只畫衣服特徵，臉佔畫面中央讓表情看得清楚 */
const BUST = {
  elder(s, C, { talk }) {
    const { armor, trim } = C;
    poly(s, [[30, 66], [66, 66], [86, 80], [92, 96], [4, 96], [10, 80]], armor, 'robe', { bevel: 10 });
    [-1, 1].forEach(k => limb(s, [[48 + k * 16, 68, 3], [48 + k * 24, 96, 4.5]], trim, 'lapel' + k));
    s.ell(78, 88, 5, 5, { m: 'gold', id: 'pin', spec: 1 }); s.ell(78, 88, 2.4, 2.4, { m: 'purple', glow: .5, id: 'gem' });
  },
  kid(s, C) {
    const { armor, trim } = C;
    limb(s, [[48, 60, 7], [48, 72, 7]], C.skin, 'neck', { bias: -.14 });
    poly(s, [[34, 70], [62, 70], [76, 80], [80, 96], [16, 96], [20, 80]], armor, 'shirt', { bevel: 8 });
    limb(s, [[37, 71, 2.4], [48, 76, 2.6], [59, 71, 2.4]], trim, 'collar', { straight: false });
    poly(s, [[48, 80], [51, 86], [58, 87], [53, 91], [54, 96], [42, 96], [43, 91], [38, 87], [45, 86]], trim, 'star', { bevel: 2 });
  },
  smith(s, C) {
    const { armor, trim, skin } = C;
    limb(s, [[48, 56, 14], [48, 72, 14]], skin, 'neck', { bias: -.16 });
    poly(s, [[24, 68], [72, 68], [94, 80], [96, 96], [0, 96], [2, 80]], armor, 'torso', { bevel: 12 });
    poly(s, [[32, 80], [64, 80], [68, 96], [28, 96]], 'leather', 'apron', { bevel: 3 });
    [-1, 1].forEach(k => { limb(s, [[48 + k * 14, 81, 2.4], [48 + k * 22, 70, 2.4]], 'leather', 'st' + k); s.ell(48 + k * 13, 83, 2.4, 2.4, { m: trim, id: 'rv' + k, spec: 1 }); limb(s, [[48 + k * 29, 79, 8], [48 + k * 39, 87, 10], [48 + k * 41, 100, 9]], skin, 'sh' + k, { straight: false }); s.ell(48 + k * 26, 75, 11, 6.5, { m: 'leather', id: 'pad' + k }); s.ell(48 + k * 28, 74, 2, 2, { m: trim, id: 'pr' + k, spec: 1 }); });
  },
  shop(s, C) {
    const { armor, trim } = C;
    s.ell(78, 67, 16, 20, { m: 'bone', id: 'sack', bias: -.14 }); limb(s, [[73, 51, 3], [79, 45, 5], [87, 48, 2]], 'bone', 'knot');
    poly(s, [[30, 70], [66, 70], [84, 80], [90, 96], [6, 96], [12, 80]], armor, 'coat', { bevel: 10 });
    poly(s, [[32, 80], [64, 80], [68, 96], [28, 96]], 'bone', 'apron', { bevel: 3 });
    [-1, 1].forEach(k => limb(s, [[48 + k * 14, 81, 2], [48 + k * 17, 71, 2]], 'bone', 'st' + k));
    s.ell(48, 89, 5, 5, { m: 'gold', id: 'coin', spec: 1 }); s.ell(48, 89, 2.4, 2.4, { m: 'gold', id: 'coin2', bias: -.25 });
    limb(s, [[34, 68, 2.6], [48, 74, 3], [62, 68, 2.6]], trim, 'scarf', { straight: false });
  },
  teacher(s, C) {
    const { armor, trim, skin } = C;
    limb(s, [[48, 58, 7], [48, 74, 7]], skin, 'neck', { bias: -.16 });
    poly(s, [[32, 70], [64, 70], [80, 80], [86, 96], [10, 96], [16, 80]], armor, 'coat', { bevel: 9 });
    poly(s, [[39, 70], [57, 70], [48, 92]], trim, 'shirt', { bevel: 2 });
    poly(s, [[46, 75], [50, 75], [52, 87], [48, 92], [44, 87]], 'red', 'tie', { bevel: 2 });
    [-1, 1].forEach(k => poly(s, [[48 + k * 10, 68], [48 + k * 16, 74], [48 + k * 12, 84], [48 + k * 4, 90], [48 + k * 7, 76]], armor, 'lapel' + k, { bevel: 2, bias: .14 }));
  }
};
const BUST_HEAD = { elder: [48, 40], kid: [48, 46], smith: [48, 42], shop: [45, 48], teacher: [48, 46] };

/** 站姿一格：mode＝idle|talk，f＝0|1 */
export function npcStand(id, mode = 'idle', f = 0) {
  const s = sprite(STAND_W, STAND_H), C = npcColors(id), up = mode === 'idle' && f ? 1 : 0, talk = mode === 'talk' && f === 0;
  // 說話第二格嘴閉、身體沉 1 格，兩格交替就是邊講邊點頭
  const dip = up || (mode === 'talk' && f ? 1 : 0);
  BODY[id](s, C, shift(s, 0, dip), dip, talk);
  return light(s);
}

/** 半身像一格 */
export function npcBust(id, mode = 'idle', f = 0) {
  const s = sprite(BUST_W, BUST_H), C = npcColors(id), [hx, hy] = BUST_HEAD[id];
  const talk = mode === 'talk' && f === 0, dip = mode === 'talk' && f ? 1 : 0;
  /* 小朋友的雙馬尾很寬，頭縮一點才不會頂到框 */
  const u = shift(s, 0, dip), k = id === 'kid' ? 2.1 : 2.3;
  headBack(u, C, hx, hy, k);
  BUST[id](s, C, { talk });
  head(u, C, hx, hy, k, { talk, blink: mode === 'idle' && f === 1 });
  return light(s);
}

export const NPC_FRAMES = [['idle', 0], ['idle', 1], ['talk', 0], ['talk', 1]];
export const STAND_SHEET = Object.fromEntries(NPC_IDS.flatMap(id => NPC_FRAMES.map(([m, f]) => [`${id}-${m}${f}`, () => npcStand(id, m, f)])));
export const BUST_SHEET = Object.fromEntries(NPC_IDS.flatMap(id => NPC_FRAMES.map(([m, f]) => [`${id}-${m}${f}`, () => npcBust(id, m, f)])));
