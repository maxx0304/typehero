// 盔甲版型：既有裝備的盔甲在身上要看得出是哪一件（不只換顏色）。look.armorKind＝'frog'｜'wolf'｜'octo'｜'lava'，沒給就是一般背心。
// back=true 畫戰鬥背面；正面背面共用座標中心 cx 與肩線 y。
const solid = c => [c, c, c, c, c, c];

/* 裝備 key → 版型。整合時 gearLook 要帶 armorKind: armorKindOf(armor.k) */
export const armorKindOf = key => ({ frog_vest: 'frog', wolf_mail: 'wolf', octo_vest: 'octo', lava_mail: 'lava' })[key] || null;

/* 短披肩＋扣子＋縫線：一般衣服的設計重點（裝了版型盔甲就讓給盔甲） */
export function mantle(s, C, cx, y, w, back) {
  if (C.L.armorKind) return;
  const m = C.cape || C.mantle;
  if (back) {
    // 背後只做一個重點：短披風＋中間的菱形徽章
    s.poly([[cx - w, y], [cx - 4, y - 3], [cx + 4, y - 3], [cx + w, y], [cx + w + 2, y + 15], [cx + 5, y + 14], [cx + 2, y + 20], [cx - 3, y + 15], [cx - w - 1, y + 17]], { m, bevel: 3, id: 'mantle' });
    s.poly([[cx - 2, y + 1], [cx - 4, y + 16], [cx - 6, y + 3]], { m, id: 'mantle', bias: -.22, flat: 1 });
    s.poly([[cx + 4, y + 1], [cx + 8, y + 14], [cx + 3, y + 8]], { m, id: 'mantle', bias: -.22, flat: 1 });
    s.poly([[cx, y + 4], [cx + 3.5, y + 8], [cx, y + 12], [cx - 3.5, y + 8]], { m: C.trim, id: 'crest', bevel: 2 }); s.dot(cx - 1, y + 7, '#ffffff', 0);
  } else {
    [-1, 1].forEach(k => {
      s.poly([[cx + k * 3, y - 3], [cx + k * w, y - 1], [cx + k * (w + 2), y + 6], [cx + k * 6, y + 7], [cx + k * 1, y + 1]], { m, bevel: 3, id: 'mantle' + k });
      s.tube([[cx + k * (w + 2), y + 5.5, .8], [cx + k * 6, y + 6.5, .9], [cx + k * 1.5, y + 1.5, .8]], { m: C.trim, id: 'mt' + k, straight: true });
    });
    s.ell(cx, y, 2.6, 2.6, { m: 'gold', spec: 1, id: 'clasp' }); s.dot(cx - 1, y - 1, '#ffffff', 0);
  }
}

/* 胸背的部分：畫在手臂之前 */
export function armorOver(s, C, cx, y, w, back) {
  const k = C.L.armorKind, A = C.armor; if (!k) return;
  if (k === 'frog') {
    // 蛙背心：正面淺色肚皮＋橫紋，背面蛙皮斑點
    if (!back) { s.poly([[cx - 5, y + 2], [cx + 5, y + 2], [cx + 6, y + 9], [cx + 2, y + 13], [cx - 2, y + 13], [cx - 6, y + 9]], { m: 'bone', id: 'belly', bevel: 4 }); [6, 9].forEach(b => s.tube([[cx - 4, y + b, .5], [cx + 4, y + b, .5]], { m: 'bone', id: 'belly', bias: -.3, straight: true })); }
    else [[-4, 4, 2.4], [4, 7, 2.8], [-2, 11, 1.8], [5, 2, 1.6]].forEach(([a, b, r]) => s.ell(cx + a, y + b, r, r * .8, { m: 'leaf', id: 'spot' + a }));
  }
  if (k === 'wolf') {
    // 狼皮甲：胸前毛領一圈尖毛
    const fur = back ? [[-7, 4], [-4, 6], [0, 10], [4, 6], [7, 4]] : [[-7, 3], [-4, 5], [0, 3], [4, 5], [7, 3]];
    s.tube([[cx - w, y, 2.6], [cx - 4, y - 1, 3], [cx + 4, y - 1, 3], [cx + w, y, 2.6]], { m: 'bone', id: 'fur' });
    fur.forEach(([a, b]) => s.tube([[cx + a, y, 2.6], [cx + a * 1.1, y + b * .7 + 2, 1.5], [cx + a * 1.2, y + b + 2.5, .4]], { m: 'bone', id: 'fur', bias: -.08 }));
  }
  if (k === 'octo') {
    // 章魚背心：垂下來捲起的觸手下襬與吸盤、胸口珍珠
    [-7, 0, 7].forEach((a, n) => { const d = a < 0 ? -1 : 1; s.tube([[cx + a, y + 12, 2.8], [cx + a * 1.35, y + 19, 2.2], [cx + a * 1.5 + d * 2, y + 22, 1.4], [cx + a * 1.5 + d * 4, y + 20, .5]], { m: A, id: 'ten' + n, bias: .1 }); [15, 19].forEach(b => s.dot(Math.round(cx + a * (1 + (b - 12) * .05)), y + b, '#d8c8ff', 0)); });
    if (!back) s.ell(cx, y + 6, 3, 3, { m: 'pink', id: 'pearl', spec: 1 });
    else s.ell(cx, y + 6, 6, 5, { m: 'purple', id: 'mantle', bias: -.1 });
  }
  if (k === 'lava') {
    // 熔岩甲：黑石胸板＋發亮裂紋與核心
    const glow = { m: solid('#ffb02a'), glow: 1, straight: true };
    s.poly([[cx - w + 2, y + 1], [cx + w - 2, y + 1], [cx + 7, y + 11], [cx - 7, y + 11]], { m: 'stone', bias: -.2, bevel: 4, id: 'plate' });
    s.tube([[cx - 6, y + 2, .6], [cx - 2, y + 5, .7], [cx, y + 10, .6]], { ...glow, id: 'plate' }); s.tube([[cx + 7, y + 3, .6], [cx + 2, y + 6, .7]], { ...glow, id: 'plate' });
    s.ell(cx, y + 6, 2.4, 2.4, { m: 'lava', glow: .9, id: 'core' });
  }
}

/* 肩甲：畫在手臂之後，才不會被袖子蓋掉（輪廓差別主要靠這裡） */
export function armorPads(s, C, cx, y, w) {
  const k = C.L.armorKind, A = C.armor; if (!k) return;
  const pair = f => [-1, 1].forEach(f), x = i => cx + i * (w + 1);
  if (k === 'frog') pair(i => {
    s.ell(x(i), y + 1, 4.8, 4, { m: A, id: 'fp' + i }); s.ell(x(i) + i, y - 2.5, 3, 3, { m: A, id: 'fp' + i, bias: .14 });
    s.ell(x(i) + i, y - 3, 1.9, 1.9, { m: 'gold', id: 'fe' + i }); s.dots([[Math.round(x(i) + i - .5), y - 4], [Math.round(x(i) + i - .5), y - 3]], '#1b1b41', 0);
  });
  if (k === 'wolf') pair(i => {
    s.ell(x(i), y + 1, 4.6, 3.6, { m: A, id: 'wp' + i });
    s.tube([[x(i) - i, y - 1, 2], [x(i) + i * 3, y - 3, 1.5], [x(i) + i * 3.5, y - 8, .4]], { m: 'white', id: 'fang' + i });
    [[-3, 3], [0, 4], [3, 3]].forEach(([a, b]) => s.tube([[x(i) + a, y + 2, 1.4], [x(i) + a * 1.2, y + b + 2, .4]], { m: 'bone', id: 'wf' + i }));
  });
  if (k === 'octo') pair(i => { s.ell(x(i), y, 5.2, 4.4, { m: A, id: 'op' + i }); s.dots([[x(i) - 1, y], [x(i) + 2, y - 2], [x(i) + 1, y + 2]].map(p => p.map(Math.round)), '#d8c8ff', 0); });
  if (k === 'lava') pair(i => {
    const X = x(i);
    s.poly([[X - i * 4, y - 2], [X + i * 2, y - 7], [X + i * 5, y], [X + i * 3, y + 5], [X - i * 3, y + 3]], { m: 'stone', bias: -.15, bevel: 3, id: 'lp' + i });
    s.tube([[X - i, y - 2, .5], [X + i, y + 1, .6], [X + i * 3, y, .5]], { m: solid('#ffb02a'), glow: 1, straight: true, id: 'lp' + i });
  });
}
