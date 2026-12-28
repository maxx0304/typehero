// 村民的走路圖（48×66）與站姿：跟主角同一副骨架，輪廓各自不同。造型與配色跟半身像（npc-a.js）同一套。
// 方向是「走過江湖的村子」：皮革、金屬、舊裝備，不用糖果色與星星風車。
import { rampOf } from './core.js';
import { npcColors, NPC_LOOK } from './npc-head.js';
import { figure, tunic, INK } from './hero-walk-rig.js';
import { headOf } from './hero-walk-l.js';

export const VILLAGERS = ['chief', 'kid', 'smith', 'shop', 'teacher'];
const ID = { chief: 'elder', elder: 'elder', kid: 'kid', smith: 'smith', shop: 'shop', teacher: 'teacher' };
/* 借主角的臉與髮型畫法時需要的最小配色物件 */
const face = (C, style, body = 'm') => ({ skin: C.skin, hair: C.hair, trim: C.trim, L: { style, body, helm: 'none', armor: C.L.armor, trim: C.L.trim } });
const base = C => ({ skin: C.skin, pants: C.pants, boots: rampOf('#5a3a2a'), sleeve: C.armor, cuff: 'leather', hand: rampOf('#8a5a3a'), headY: 22, sw: 9.5, waist: 8, hemY: 50, hemW: 10, legY: 47 });
const openMouth = (s, x, y) => { s.dots([[x - 1, y], [x, y], [x + 1, y], [x, y + 1]], '#5a1c24', 0); };

const CFG = {
  /* 老戰士：微駝、灰髮後梳、短尖鬍、臉上一道舊疤、單邊鐵肩甲、舊披風，拄著帶鞘大劍 */
  elder(C) {
    const cape = rampOf(NPC_LOOK.elder.cape), cfg = { ...base(C), headY: 23, sw: 11, waist: 9, hemY: 52, hemW: 11.5, legY: 48, hunch: 2, free: 'l' };
    /* 手掌按在劍首上，劍身才露得出來 */
    cfg.pose = (h, { dir, side, sy }) => { if (side) h.near = [17, sy + 7]; else h[dir === 'up' ? 'l' : 'r'] = dir === 'up' ? [10, sy + 3] : [39, sy + 3]; };
    cfg.behind = (p, { dir, y, side, k }) => {
      if (dir === 'down') p.poly([[13, 34 + y], [35, 34 + y], [39, 57], [33, 54], [28, 58], [20, 54], [14, 58], [9, 55]], cape, 'capeB', -.22);
      if (side) p.soft([[23, 33 + y], [31, 35 + y], [38 + (k ? 3 : 0), 56], [32, 53], [28, 57], [23, 52]], cape, 'capeB', -.1);
    };
    cfg.torso = (p, v) => {
      const { y, dir, side, sy } = v, { w } = tunic(p, v, cfg, C.armor, C.trim), by = 45 + y;
      p.limb([[24 - w, by, 1.5], [24 + w, by, 1.5]], 'leather', 'belt');
      if (dir === 'down') { p.limb([[16, sy - 1 + y, 1.4], [30, by - 1, 1.4]], 'leather', 'strap'); p.ell(24, by, 2.4, 2.1, 'gold', 'bk', { spec: 1 }); p.poly([[19, sy - 3 + y], [29, sy - 3 + y], [24, sy + 3 + y]], C.trim, 'collar', -.1); }
      if (dir === 'up') { p.soft([[13, sy - 2 + y], [35, sy - 2 + y], [38, 54], [32, 51], [27, 56], [21, 51], [16, 55], [10, 53]], cape, 'cape', 0, 4); [[19, 22], [29, 30]].forEach(([a, b]) => p.poly([[a, sy + 2 + y], [b + 2, 50], [b - 3, 50]], cape, 'cape', -.24)); p.limb([[14, sy - 1 + y, 1], [34, sy - 1 + y, 1]], C.trim, 'capeT'); }
      /* 右肩（畫面左）一整塊舊鐵肩甲 */
      const px = side ? 23 : dir === 'up' ? 34 : 14;
      p.ell(px, sy + 1 + y, 6, 4.8, 'steel', 'pauld', { spec: .9 }); p.ell(px, sy + 3.5 + y, 5.4, 2.4, 'steel', 'pauld2', { bias: -.2 });
      p.limb([[px - 5, sy + 2 + y, .7], [px, sy + 4 + y, .7], [px + 5, sy + 2 + y, .7]], 'gold', 'pauldT'); v.s.dots([[px - 2, sy - 2 + y], [px - 1, sy - 2 + y]], '#ffffff', 0);
    };
    cfg.head = (p, v) => {
      const { s, dir, hx, talk } = v, cy = cfg.headY + v.y, m = C.hair;
      headOf(p, v, face(C, 'short'), cfg.headY, { eyes: 'narrow', mouth: false, slant: 1, thick: true });
      /* 後梳的髮尾在腦後綁一束 */
      if (dir === 'up') { p.ell(hx, cy + 7, 3, 2.2, 'leather', 'tie'); p.curve([[hx, cy + 8, 3], [hx + 1, cy + 14, 2.2], [hx - 1, cy + 18, .5]], m, 'tail'); }
      if (dir === 'left') p.curve([[hx + 9, cy + 1, 2.6], [hx + 13, cy + 7, 2.4], [hx + 12, cy + 13, .4]], m, 'tail', -.1);
      if (dir === 'down') {
        p.soft([[hx - 9, cy + 3], [hx - 5, cy + 6], [hx, cy + 5], [hx + 5, cy + 6], [hx + 9, cy + 3], [hx + 7, cy + 10], [hx + 2, cy + 14], [hx, cy + 16], [hx - 2, cy + 14], [hx - 7, cy + 10]], m, 'beard', 0, 2.5);
        p.limb([[hx - 5, cy + 6, .7], [hx, cy + 5, .9], [hx + 5, cy + 6, .7]], m, 'mus', .24);
        talk ? openMouth(s, hx, cy + 7) : s.dots([[hx - 1, cy + 7], [hx, cy + 7], [hx + 1, cy + 7]], INK, 0);
        s.dots([[hx + 7, cy - 3], [hx + 6, cy - 2], [hx + 6, cy + 4], [hx + 7, cy + 5]], '#a8584c', 0);
      } else if (dir === 'left') {
        p.soft([[hx - 9, cy + 5], [hx - 2, cy + 5], [hx + 3, cy + 2], [hx + 1, cy + 10], [hx - 5, cy + 14], [hx - 9, cy + 16], [hx - 8, cy + 10]], m, 'beard', 0, 2.5);
        s.dots([[hx - 8, cy + 7], [hx - 7, cy + 7]], INK, 0);
        s.dots([[hx - 5, cy - 3], [hx - 6, cy - 2], [hx - 6, cy + 4], [hx - 5, cy + 5]], '#a8584c', 0);
      }
    };
    cfg.front = (p, v) => {
      const { dir, y, side, hands } = v, h = side ? hands.near : hands[dir === 'up' ? 'l' : 'r'], x = side ? h[0] - 2 : h[0] + (dir === 'up' ? -1 : 1), top = h[1] + y + 1;
      /* 帶鞘大劍拄地：劍首（手按著）→握把→護手→鞘→鞘尖 */
      p.ell(x, top, 2.4, 2.2, 'gold', 'pommel', { spec: 1 }); p.limb([[x, top + 2, 1.3], [x, top + 6, 1.3]], 'leather', 'grip');
      p.limb([[x - 5, top + 6, 1.3], [x, top + 7.5, 2], [x + 5, top + 6, 1.3]], 'gold', 'guard');
      p.poly([[x - 3.4, top + 9], [x + 3.4, top + 9], [x + 2.6, 59], [x, 63], [x - 2.6, 59]], rampOf('#5a3630'), 'sheath');
      p.limb([[x - 3, top + 11, .8], [x + 3, top + 11, .8]], 'steel', 'band'); p.limb([[x - 2.2, 57.5, .8], [x + 2.2, 57.5, .8]], 'steel', 'chape');
      p.ell(h[0], h[1] + y - .5, 3, 2.4, cfg.hand, 'hold'); s2(v, h[0], h[1] + y - 1);
    };
    return cfg;
  },
  /* 見習生：個子小、亂短髮綁頭帶、舊皮背心、大一號的手套、背一把練習木劍 */
  kid(C) {
    const band = rampOf('#8a2e2a'), cfg = { ...base(C), headY: 30, sw: 8, waist: 6.5, hemY: 54, hemW: 8.5, legY: 52, free: 'r' };
    const sword = (p, v) => {
      const { y, side } = v, a = side ? [39, 30] : [44, 26], b = side ? [22, 55] : [10, 57];
      p.limb([[a[0], a[1] + y, 1.4], [a[0] - (a[0] - b[0]) * .22, a[1] + (b[1] - a[1]) * .22 + y, 1.4]], 'leather', 'wgrip');
      p.limb([[a[0] - (a[0] - b[0]) * .22, a[1] + (b[1] - a[1]) * .22 + y, 2.2], [...b, 1.8]], 'wood', 'wblade', .12);
      const gx = a[0] - (a[0] - b[0]) * .22, gy = a[1] + (b[1] - a[1]) * .22 + y; p.limb([[gx - 3, gy - 2, 1], [gx + 3, gy + 2, 1]], 'wood', 'wguard', -.2);
    };
    cfg.behind = (p, v) => { if (v.dir !== 'up') sword(p, v); };
    cfg.torso = (p, v) => {
      const { y, dir, side, sy } = v, { w } = tunic(p, v, { ...cfg, hemY: 53 }, C.armor, C.trim);
      if (dir === 'down') { [-1, 1].forEach(k => p.poly([[24 + k * cfg.sw, sy - 1 + y], [24 + k * 2.5, sy - 1 + y], [24 + k * 2, 50 + y], [24 + k * cfg.waist, 50 + y]], 'leather', 'vest' + k, k > 0 ? -.14 : 0)); p.limb([[18, sy + y, 1], [29, 48 + y, 1]], 'leather', 'strap', .22); p.ell(23, sy + 5 + y, 1.3, 1.3, 'steel', 'ring'); }
      if (dir === 'up') p.soft([[17, sy - 1 + y], [31, sy - 1 + y], [30, 50 + y], [18, 50 + y]], 'leather', 'vest', 0, 2.5);
      p.limb([[24 - w, 48 + y, 1.2], [24 + w, 48 + y, 1.2]], 'dark', 'belt'); if (dir === 'down') p.ell(24, 48 + y, 1.6, 1.5, 'gold', 'bk');
      if (dir === 'up') sword(p, v);
      if (side) p.ell(28, 49 + y, 2.6, 3, 'leather', 'pouch');
    };
    cfg.head = (p, v) => {
      const { s, dir, hx, talk } = v, cy = cfg.headY + v.y, m = C.hair;
      headOf(p, v, face(C, 'short'), cfg.headY, { mouth: !talk, slant: 1, thick: true });
      [[[-8, -10], [-7, -14], [-2, -12]], [[-2, -12], [3, -14.5], [6, -11]], [[6, -10], [12, -11], [11, -6]]].forEach((t, i) => p.poly(t.map(([a, b]) => [hx + a, cy + b]), m, 'tuft' + i, i === 1 ? .1 : 0));
      p.limb([[hx - 12, cy - 5, 1.3], [hx, cy - 6.5, 1.3], [hx + 12, cy - 5, 1.3]], band, 'band');
      const bx = dir === 'left' ? hx + 11 : dir === 'up' ? hx : hx - 11.5, bd = dir === 'down' ? -1 : 1;
      p.curve([[bx, cy - 5, 1.4], [bx + bd * 4, cy - 1, 1.2], [bx + bd * 5, cy + 5, .4]], band, 'bandT'); p.curve([[bx, cy - 4, 1.2], [bx + bd, cy + 1, 1], [bx + bd * 2, cy + 6, .3]], band, 'bandT2', -.2);
      if (talk && dir === 'down') openMouth(s, hx, cy + 7);
    };
    return cfg;
  },
  /* 鐵匠：肩寬、裸臂、剃短的頭綁布巾、濃鬍、厚皮圍裙插著鉗子、大鎚斜背在身後 */
  smith(C) {
    const cloth = rampOf('#6a3a2a'), cfg = { ...base(C), sleeve: C.skin, hand: rampOf('#5a3a2a'), boots: rampOf('#3a2c2c'), headY: 21, sw: 14, waist: 10, hemY: 49, hemW: 10, legY: 46, free: 'r' };
    const hammer = (p, v) => {
      const { y, side, dir } = v, f = dir === 'up' ? -1 : 1, top = side ? [34, 26] : [24 + f * 15, 22], bot = side ? [25, 52] : [24 - f * 8, 52];
      p.limb([[...bot, 1.5], [top[0], top[1] + y, 1.5]], 'wood', 'haft');
      p.soft([[top[0] - 6, top[1] - 7 + y], [top[0] + 6, top[1] - 4 + y], [top[0] + 4.5, top[1] + 4 + y], [top[0] - 7.5, top[1] + 1 + y]], 'steel', 'hammer', -.04, 3);
      p.limb([[top[0] - 5, top[1] - 5 + y, .6], [top[0] + 4, top[1] - 3 + y, .6]], 'steel', 'hammer', .35);
    };
    cfg.behind = (p, v) => { if (v.dir !== 'up') hammer(p, v); };
    cfg.torso = (p, v) => {
      const { y, dir, side, sy } = v, { w, wy } = tunic(p, v, cfg, C.armor, C.armor);
      p.limb([[24 - w, wy + 2 + y, 1.6], [24 + w, wy + 2 + y, 1.6]], 'dark', 'belt');
      if (dir === 'down') {
        p.soft([[17, sy + 1 + y], [31, sy + 1 + y], [32, sy + 9 + y], [34, 55 + y], [14, 55 + y], [16, sy + 9 + y]], 'leather', 'apron', 0, 2);
        [-1, 1].forEach(a => p.limb([[24 + a * 6, sy + 2 + y, 1.1], [24 + a * 9, sy - 3 + y, 1.1]], 'leather', 'sl' + a, .18));
        [-1, 1].forEach(a => v.s.dot(24 + a * 5, sy + 3 + y, '#e8eef4', 0));
        p.ell(24, wy + 2 + y, 2.6, 2.2, C.trim, 'bk', { spec: .9 }); p.soft([[18, 46 + y], [30, 46 + y], [29, 52 + y], [19, 52 + y]], 'leather', 'pocket', -.16, 1.5);
        [[21, 0], [27, 1]].forEach(([x, a]) => p.limb([[x, 47 + y, .8], [x + a, 41 + y, .8]], 'steel', 'tool' + a));
      }
      if (side) p.soft([[17, sy + 2 + y], [23, sy + 1 + y], [22, 55 + y], [14, 54 + y]], 'leather', 'apron', 0, 2);
      if (dir === 'up') { [-1, 1].forEach(a => p.limb([[24 + a * 9, sy - 3 + y, 1.2], [24 - a * 7, wy + y, 1.2]], 'leather', 'x' + a)); hammer(p, v); }
      (side ? [[24, 5]] : [[24 - cfg.sw + 2, 5.2], [24 + cfg.sw - 2, 5.2]]).forEach(([x, r], i) => p.ell(x, sy + y, r, 4, C.skin, 'sh' + i, { bias: .1 }));
      if (!side || dir !== 'up') p.limb([[side ? 20 : 24 - cfg.sw - 2, sy + 4 + y, .9], [side ? 28 : 24 - cfg.sw + 3, sy + 5 + y, .9]], 'leather', 'armband');
    };
    cfg.head = (p, v) => {
      const { s, dir, hx, talk } = v, cy = cfg.headY + v.y, m = C.hair;
      headOf(p, v, face(C, 'short'), cfg.headY, { eyes: 'narrow', mouth: false, slant: 1, thick: true });
      if (dir === 'down') {
        p.soft([[hx - 11, cy + 1], [hx - 8, cy + 6], [hx - 3, cy + 5], [hx + 3, cy + 5], [hx + 8, cy + 6], [hx + 11, cy + 1], [hx + 10, cy + 10], [hx + 5, cy + 14], [hx - 5, cy + 14], [hx - 10, cy + 10]], m, 'beard', 0, 3);
        talk ? openMouth(s, hx, cy + 7) : s.dots([[hx - 2, cy + 7], [hx - 1, cy + 7], [hx, cy + 7], [hx + 1, cy + 7]], INK, 0);
      } else if (dir === 'left') { p.soft([[hx - 9, cy + 5], [hx - 3, cy + 6], [hx + 3, cy + 1], [hx + 3, cy + 10], [hx - 3, cy + 14], [hx - 9, cy + 12]], m, 'beard', 0, 2.5); s.dots([[hx - 8, cy + 7], [hx - 7, cy + 7]], INK, 0); }
      /* 包頭巾：蓋住頭頂，剪影是平的，不是尖刺 */
      p.soft([[hx - 12.5, cy - 4], [hx - 11, cy - 11], [hx - 4, cy - 14], [hx + 5, cy - 14], [hx + 11, cy - 11], [hx + 12.5, cy - 4], [hx, cy - 6.5]], cloth, 'wrap', 0, 3.5);
      p.limb([[hx - 12, cy - 5, 1.1], [hx, cy - 7, 1.1], [hx + 12, cy - 5, 1.1]], cloth, 'wrapB', -.25);
      const kx = dir === 'left' ? hx + 12 : dir === 'up' ? hx : hx - 12;
      p.curve([[kx, cy - 5, 2], [kx + (dir === 'down' ? -3 : 3), cy - 1, 1.6], [kx + (dir === 'down' ? -3 : 2), cy + 4, .4]], cloth, 'knot');
    };
    return cfg;
  },
  /* 商店老闆：精明。及踝長背心袍、扁帽、單片眼鏡、細鬍、一邊眉毛挑高、拿帳本、腰上掛錢袋 */
  shop(C) {
    const vest = rampOf('#6a2e3a'), cfg = { ...base(C), headY: 22, sw: 10.5, waist: 10, hemY: 56, hemW: 12.5, legY: 49, hand: C.skin, cuff: C.trim, free: 'r' };
    const roll = (p, x, y) => { p.limb([[x - 9, y, 3.6], [x + 9, y - 3, 3.6]], 'bone', 'roll', -.14); [-4, 4].forEach(a => p.limb([[x + a, y - 4.5 - a / 6, .8], [x + a + 1, y + 3.5 - a / 6, .8]], 'leather', 'tie' + a)); };
    cfg.behind = (p, { dir, y, side }) => { if (dir === 'down') roll(p, 25, 33 + y); if (side) p.ell(32, 37 + y, 4.5, 6, 'bone', 'roll', { bias: -.16 }); };
    cfg.torso = (p, v) => {
      const { y, dir, side, sy } = v, { w } = tunic(p, v, cfg, C.armor, C.trim), by = 44 + y;
      if (dir === 'down') {
        [-1, 1].forEach(k => { p.poly([[24 + k * cfg.sw, sy - 1 + y], [24 + k * 3, sy - 2 + y], [24 + k * 4.5, 55 + y], [24 + k * cfg.hemW, 55 + y]], vest, 'vest' + k, k > 0 ? -.15 : 0); p.limb([[24 + k * 3, sy - 2 + y, .8], [24 + k * 4.5, 55 + y, .8]], C.trim, 'edge' + k); });
      }
      if (dir === 'up') { p.soft([[14, sy - 1 + y], [34, sy - 1 + y], [34, 45 + y], [36, 55 + y], [12, 55 + y], [14, 45 + y]], vest, 'vest', 0, 4); p.limb([[24, 47 + y, .7], [24, 55 + y, .7]], vest, 'slit', -.4); roll(p, 24, 37 + y); }
      if (side) { p.soft([[24, sy - 1 + y], [30, sy + y], [33, 55 + y], [24, 55 + y]], vest, 'vest', 0, 2.5); p.limb([[24, sy + y, .8], [24, 55 + y, .8]], C.trim, 'edge'); }
      p.limb([[24 - w, by, 1.5], [24 + w, by, 1.5]], 'leather', 'belt');
      const bag = (x, r, id) => { p.ell(x, by + 4, r, r + .6, 'leather', id); p.limb([[x - 1.5, by + 1, .6], [x + 1.5, by + 1, .6]], C.trim, id + 'n'); v.s.dot(Math.round(x - 1), by + 3, '#ffe9b8', 0); };
      if (dir === 'down') { bag(30.5, 3.4, 'bag'); p.ell(24, by, 2, 1.8, 'gold', 'bk', { spec: 1 }); }
      if (side) bag(21, 3, 'bag');
    };
    cfg.head = (p, v) => {
      const { s, dir, hx, talk } = v, cy = cfg.headY + v.y, m = C.hair, cap = C.armor;
      headOf(p, v, face(C, 'short'), cfg.headY, { eyes: 'narrow', mouth: false, slant: 0 });
      if (dir === 'down') {
        /* 右邊眉毛挑高：先用膚色蓋掉原本那道 */
        s.dots([[hx + 3, cy - 1], [hx + 4, cy - 1], [hx + 5, cy - 1], [hx + 6, cy - 1], [hx + 7, cy - 1]], C.skin[1], 0);
        s.dots([[hx + 3, cy - 2], [hx + 4, cy - 2], [hx + 5, cy - 3], [hx + 6, cy - 3], [hx + 7, cy - 3]], m[4], 0);
        for (let a = 0; a < 6.283; a += .3) s.dot(Math.round(hx + 5 + Math.cos(a) * 3.4), Math.round(cy + 2 + Math.sin(a) * 3.2), '#e0b850', 0);
        s.dots([[hx + 8, cy + 4], [hx + 9, cy + 6], [hx + 9, cy + 8]], '#e0b850', 0);
        s.dots([[hx - 4, cy + 7], [hx - 3, cy + 6], [hx - 2, cy + 6], [hx - 1, cy + 6], [hx + 1, cy + 6], [hx + 2, cy + 6], [hx + 3, cy + 6], [hx + 4, cy + 7]], m[4], 0);
        talk ? openMouth(s, hx, cy + 8) : s.dots([[hx - 1, cy + 8], [hx, cy + 8], [hx + 1, cy + 7]], C.skin[5], 0);
        p.poly([[hx - 2, cy + 10], [hx + 2, cy + 10], [hx, cy + 13]], m, 'goatee');
      } else if (dir === 'left') {
        s.dots([[hx - 9, cy + 7], [hx - 8, cy + 6], [hx - 7, cy + 6], [hx - 6, cy + 6]], m[4], 0); s.dots([[hx - 8, cy + 8], [hx - 7, cy + 8]], C.skin[5], 0);
        p.poly([[hx - 8, cy + 10], [hx - 4, cy + 10], [hx - 8, cy + 13]], m, 'goatee');
      }
      p.soft([[hx - 13, cy - 5], [hx - 12, cy - 10], [hx - 6, cy - 14], [hx + 6, cy - 14.5], [hx + 13, cy - 11], [hx + 13, cy - 5], [hx, cy - 7]], cap, 'cap', 0, 3);
      p.limb([[hx - 12.5, cy - 5.5, 1.3], [hx, cy - 7.5, 1.3], [hx + 12.5, cy - 5.5, 1.3]], C.trim, 'capB');
      if (dir !== 'up') p.ell(hx + (dir === 'left' ? -6 : -4), cy - 9, 2, 2, 'gold', 'badge', { spec: 1 });
    };
    cfg.front = (p, v) => {
      const { dir, y, side, hands } = v, h = side ? hands.near : hands[dir === 'up' ? 'r' : 'l'];
      if (dir === 'up') return;
      const x = h[0] + (side ? 0 : 2), t = h[1] + y - 6;
      p.soft([[x - 5, t], [x + 3, t - 1], [x + 4, t + 10], [x - 4, t + 11]], 'leather', 'book', .06, 1.5); p.limb([[x + 3, t, .9], [x + 3.8, t + 9.5, .9]], 'bone', 'pages'); p.limb([[x - 4.5, t + 1.5, .6], [x + 2.5, t + .5, .6]], C.trim, 'corner');
      p.ell(h[0] - 1, h[1] + y + 2, 2.4, 2.3, C.skin, 'hold');
    };
    return cfg;
  },
  /* 老師：俐落。高個、低束長馬尾、窄框眼鏡、立領長外套收腰、抱書拿指揮棒 */
  teacher(C) {
    const cfg = { ...base(C), boots: rampOf('#2e2630'), hand: C.skin, cuff: C.trim, headY: 19, sw: 9, waist: 5.5, hemY: 55, hemW: 10, legY: 48, free: 'r' };
    cfg.behind = (p, { dir, y }) => { if (dir === 'down') p.curve([[31, 24 + y, 3.4], [36, 34 + y, 3.6], [35, 44 + y, .6]], C.hair, 'pony', -.12); };
    cfg.torso = (p, v) => {
      const { y, dir, side, sy } = v, { w } = tunic(p, v, cfg, C.armor, C.trim);
      p.limb([[24 - w, 41 + y, 1.3], [24 + w, 41 + y, 1.3]], 'leather', 'belt');
      if (dir === 'down') { p.poly([[20, sy - 2 + y], [28, sy - 2 + y], [24, sy + 8 + y]], C.trim, 'shirt'); [-1, 1].forEach(k => p.poly([[24 + k * 3, sy - 4 + y], [24 + k * 8, sy - 1 + y], [24 + k * 5, sy + 6 + y], [24 + k, sy + 8 + y]], C.armor, 'lapel' + k, .18)); p.ell(24, 41 + y, 1.6, 1.5, 'gold', 'bk', { spec: 1 }); p.limb([[24, 43 + y, .6], [24, 54 + y, .6]], C.armor, 'open', -.45); [46, 50].forEach(yy => v.s.dot(21, yy + y, '#ffe9b8', 0)); }
      if (dir === 'up') { p.limb([[24, 43 + y, .6], [24, 54 + y, .6]], C.armor, 'vent', -.4); p.limb([[19, sy - 2 + y, 1.6], [29, sy - 2 + y, 1.6]], C.armor, 'collar', .2); }
    };
    cfg.head = (p, v) => {
      const { s, dir, hx, talk } = v, cy = cfg.headY + v.y, m = C.hair;
      headOf(p, v, face(C, 'short', 'f'), cfg.headY, { mouth: !talk, slant: 0 });
      if (dir === 'left') { p.curve([[hx + 9, cy + 2, 3.4], [hx + 14, cy + 11, 3.6], [hx + 12, cy + 23, .6]], m, 'pony'); p.ell(hx + 10.5, cy + 4, 2.2, 2.2, 'leather', 'tie'); }
      if (dir === 'up') { p.curve([[hx, cy + 3, 4.6], [hx + 1.5, cy + 13, 4], [hx - 1, cy + 25, .6]], m, 'pony', .06); p.curve([[hx - 1, cy + 6, 1], [hx, cy + 14, 1.1], [hx - 1, cy + 19, .4]], m, 'pony', .3); p.ell(hx, cy + 4, 3.4, 2.2, 'leather', 'tie'); }
      /* 窄長方框眼鏡 */
      const rect = (x0, x1) => { const G = '#cfd8e4'; for (let x = x0; x <= x1; x++) s.dot(x, cy + 4, G, 0); s.dots([[x0, cy + 3], [x0, cy + 2], [x1, cy + 3], [x1, cy + 2]], G, 0); };
      if (dir === 'down') { rect(hx - 8, hx - 3); rect(hx + 3, hx + 8); s.dots([[hx - 2, cy + 2], [hx - 1, cy + 2], [hx, cy + 2], [hx + 1, cy + 2], [hx + 2, cy + 2]], '#8a94a8', 0); if (talk) openMouth(s, hx, cy + 7); }
      if (dir === 'left') { rect(hx - 9, hx - 4); s.dots([[hx - 3, cy + 2], [hx - 2, cy + 2], [hx - 1, cy + 2], [hx, cy + 2]], '#8a94a8', 0); }
    };
    cfg.front = (p, v) => {
      const { dir, y, side, hands, talk } = v;
      const book = (x, t) => { p.soft([[x - 4.5, t], [x + 3.5, t - 1], [x + 4.5, t + 11], [x - 3.5, t + 12]], rampOf('#6a2e30'), 'book', 0, 1.5); p.limb([[x + 3.5, t, .9], [x + 4.3, t + 10.5, .9]], 'bone', 'pages'); p.limb([[x - 3, t + 3, .6], [x + 2.5, t + 2.5, .6]], 'gold', 'mark'); };
      const h = side ? hands.near : hands[dir === 'up' ? 'l' : 'r'], d = side ? -1 : dir === 'up' ? -1 : 1, end = talk ? [h[0] + 4, h[1] - 14 + y] : [h[0] + d * (side ? 8 : 5), h[1] + 12 + y];
      p.limb([[h[0], h[1] + 2 + y, .8], [...end, .7]], 'wood', 'pointer'); p.ell(...end, 1.4, 1.4, 'gold', 'tip', { glow: .4 });
      if (dir === 'down') book(hands.l[0] + 2, hands.l[1] - 7 + y);
      if (side) book(hands.near[0] + 1, hands.near[1] - 6 + y);
    };
    return cfg;
  }
};

/* 握住東西的手指節暗線 */
function s2({ s }, x, y) { s.dots([[x - 2, y], [x - 1, y], [x, y], [x + 1, y]].map(q => q.map(Math.round)), INK, 0); }

/* 一格的零件圖（還沒打光）；dir 只收 down/up/left，翻面由呼叫端做。opt 見 figure() */
export function villagerFrame(kind, dir, step, stand, opt) {
  const id = ID[kind];
  if (!id) throw new Error('沒有這個村民：' + kind);
  return figure(CFG[id](npcColors(id)), dir, step, stand, opt);
}
