// HD-2D 村民站姿（48×64）與對話半身像（96×96）：每人待機 2 格、說話 2 格。樣品，還沒接進遊戲。
// 個性靠剪影分：村長老戰士拄大劍、小朋友是見習生、鐵匠寬厚扛鎚、老闆長背心袍帶帳本、老師高瘦抱書。
import { sprite, light, rampOf } from './core.js';
import { shift } from './hero-kit.js';
import { villagerFrame } from './hero-villager.js';
import { head, headBack, npcColors, NPC_IDS, NPC_LOOK } from './npc-head.js';

export { NPC_IDS };
export const STAND_W = 48, STAND_H = 64, BUST_W = 96, BUST_H = 96;

const limb = (s, pts, m, id, o = {}) => s.tube(pts, { m, id, straight: true, ...o });
const poly = (s, pts, m, id, o = {}) => s.poly(pts, { m, id, bevel: 4, ...o });

/* 半身像：肩膀以下只畫衣服特徵，臉佔畫面中央讓表情看得清楚 */
const flatC = c => [c, c, c, c, c, c];
const BUST = {
  elder(s, C) {
    const { armor, trim } = C, cape = rampOf(NPC_LOOK.elder.cape);
    poly(s, [[18, 66], [78, 66], [94, 82], [96, 96], [0, 96], [2, 82]], cape, 'capeB', { bevel: 8, bias: -.2 });
    poly(s, [[30, 67], [66, 67], [82, 80], [86, 96], [12, 96], [16, 80]], armor, 'coat', { bevel: 8 });
    poly(s, [[36, 66], [60, 66], [48, 84]], trim, 'collar', { bevel: 2, bias: -.1 });
    limb(s, [[24, 76, 3], [66, 96, 3]], 'leather', 'strap');
    /* 右肩一整塊舊鐵肩甲 */
    s.ell(22, 82, 17, 13, { m: 'steel', spec: .9, id: 'pauld' }); s.ell(21, 92, 16, 6, { m: 'steel', id: 'pauld2', bias: -.18 }); s.ell(21, 97, 14, 6, { m: 'steel', id: 'pauld3', bias: -.3 });
    s.tube([[6, 86, 1.2], [22, 93, 1.4], [38, 86, 1.2]], { m: 'gold', id: 'pauldT' });
    [[13, 80], [31, 80]].forEach(([x, y]) => s.ell(x, y, 1.8, 1.8, { m: 'gold', spec: 1, id: 'rv' + x }));
    limb(s, [[15, 77, .7], [23, 81, .7]], 'steel', 'nick', { bias: -.4 });
  },
  kid(s, C) {
    const { armor, trim } = C;
    limb(s, [[64, 76, 3], [88, 52, 3]], 'leather', 'wgrip'); limb(s, [[60, 72, 2.4], [70, 82, 2.4]], 'wood', 'wguard');
    limb(s, [[48, 60, 7], [48, 72, 7]], C.skin, 'neck', { bias: -.14 });
    poly(s, [[33, 71], [63, 71], [78, 81], [82, 96], [14, 96], [18, 81]], armor, 'shirt', { bevel: 8 });
    [-1, 1].forEach(k => poly(s, [[48 + k * 15, 71], [48 + k * 7, 72], [48 + k * 10, 96], [48 + k * 29, 96], [48 + k * 27, 80]], 'leather', 'vest' + k, { bevel: 3, bias: k > 0 ? -.12 : 0 }));
    limb(s, [[40, 71, 2.4], [48, 77, 2.6], [56, 71, 2.4]], trim, 'collar', { straight: false });
    limb(s, [[26, 76, 2.6], [70, 96, 2.6]], 'leather', 'strap', { bias: .2 }); s.ell(44, 84, 3.4, 3.4, { m: 'steel', spec: 1, id: 'ring' });
  },
  smith(s, C) {
    const { armor, trim, skin } = C;
    limb(s, [[76, 96, 3], [84, 52, 3]], 'wood', 'haft'); poly(s, [[72, 36], [95, 42], [92, 60], [69, 53]], 'steel', 'hammer', { bevel: 5, spec: .9 });
    limb(s, [[48, 56, 14], [48, 72, 14]], skin, 'neck', { bias: -.16 });
    poly(s, [[24, 68], [72, 68], [94, 80], [96, 96], [0, 96], [2, 80]], armor, 'torso', { bevel: 12 });
    poly(s, [[31, 79], [65, 79], [70, 96], [26, 96]], 'leather', 'apron', { bevel: 3 });
    [-1, 1].forEach(k => { limb(s, [[48 + k * 14, 80, 2.8], [48 + k * 22, 69, 2.8]], 'leather', 'st' + k); s.ell(48 + k * 13, 83, 2.4, 2.4, { m: trim, id: 'rv' + k, spec: 1 }); limb(s, [[48 + k * 29, 79, 8], [48 + k * 39, 87, 10], [48 + k * 41, 100, 9]], skin, 'sh' + k, { straight: false }); limb(s, [[48 + k * 30, 89, 2.4], [48 + k * 47, 84, 2.4]], 'leather', 'band' + k); });
  },
  shop(s, C) {
    const { armor, trim } = C, vest = rampOf('#6a2e3a');
    limb(s, [[64, 70, 8], [90, 60, 8]], 'bone', 'roll', { bias: -.14 }); [74, 83].forEach(x => limb(s, [[x - 3, 58, 1.4], [x + 3, 74, 1.4]], 'leather', 'tie' + x));
    poly(s, [[30, 70], [66, 70], [84, 80], [90, 96], [6, 96], [12, 80]], armor, 'coat', { bevel: 10 });
    [-1, 1].forEach(k => { poly(s, [[48 + k * 18, 70], [48 + k * 6, 71], [48 + k * 11, 96], [48 + k * 40, 96], [48 + k * 36, 80]], vest, 'vest' + k, { bevel: 4, bias: k > 0 ? -.12 : 0 }); limb(s, [[48 + k * 6, 71, 1.4], [48 + k * 11, 96, 1.4]], trim, 'edge' + k); });
    limb(s, [[37, 70, 2.4], [48, 77, 2.8], [59, 70, 2.4]], trim, 'collar', { straight: false });
    s.ell(48, 88, 3.4, 3.4, { m: 'gold', id: 'coin', spec: 1 }); limb(s, [[48, 77, .7], [48, 85, .7]], 'gold', 'chain');
  },
  teacher(s, C) {
    const { armor, trim, skin } = C;
    limb(s, [[48, 58, 6.5], [48, 74, 6.5]], skin, 'neck', { bias: -.16 });
    poly(s, [[32, 70], [64, 70], [80, 80], [86, 96], [10, 96], [16, 80]], armor, 'coat', { bevel: 9 });
    poly(s, [[39, 69], [57, 69], [48, 90]], trim, 'shirt', { bevel: 2 });
    [-1, 1].forEach(k => { poly(s, [[48 + k * 8, 62], [48 + k * 14, 70], [48 + k * 9, 74], [48 + k * 5, 70]], armor, 'stand' + k, { bevel: 2, bias: .2 }); poly(s, [[48 + k * 11, 68], [48 + k * 18, 75], [48 + k * 12, 84], [48 + k * 2, 92], [48 + k * 7, 76]], armor, 'lapel' + k, { bevel: 2, bias: .14 }); });
    s.ell(48, 92, 2.6, 2.6, { m: 'gold', spec: 1, id: 'clasp' });
  }
};
const BUST_HEAD = { elder: [48, 41], kid: [48, 46], smith: [48, 42], shop: [46, 46], teacher: [48, 43] };

/** 站姿一格：mode＝idle|talk，f＝0|1。造型跟走路圖同一套（hero-villager.js），裁成 48×64。 */
export function npcStand(id, mode = 'idle', f = 0) {
  /* 說話第二格嘴閉、身體沉 1 格，兩格交替就是邊講邊點頭 */
  const talk = mode === 'talk' && f === 0, dip = f ? 1 : 0;
  return light(villagerFrame(id, 'down', 1, true, { h: STAND_H, dy: -2, dip, talk }));
}

/** 半身像一格 */
export function npcBust(id, mode = 'idle', f = 0) {
  const s = sprite(BUST_W, BUST_H), C = npcColors(id), [hx, hy] = BUST_HEAD[id];
  const talk = mode === 'talk' && f === 0, dip = mode === 'talk' && f ? 1 : 0;
  /* 見習生頭小一圈 */
  const u = shift(s, 0, dip), k = id === 'kid' ? 2.15 : 2.3;
  headBack(u, C, hx, hy, k);
  BUST[id](s, C, { talk });
  head(u, C, hx, hy, k, { talk, blink: mode === 'idle' && f === 1 });
  return light(s);
}

export const NPC_FRAMES = [['idle', 0], ['idle', 1], ['talk', 0], ['talk', 1]];
export const STAND_SHEET = Object.fromEntries(NPC_IDS.flatMap(id => NPC_FRAMES.map(([m, f]) => [`${id}-${m}${f}`, () => npcStand(id, m, f)])));
export const BUST_SHEET = Object.fromEntries(NPC_IDS.flatMap(id => NPC_FRAMES.map(([m, f]) => [`${id}-${m}${f}`, () => npcBust(id, m, f)])));
