// 炎牙狼樣品（格子圖，同 mon-px.js 做法）：低頭壓肩的四足側身、火鬃火尾、獠牙。還沒進遊戲。
// 一個字＝一格，'.' 透明。畫面上放大 2 倍。
export const MONPX_WOLF = { pal: { K: '#000000', I: '#64201a', H: '#f6a050', L: '#dc7838', B: '#bc5828', m: '#9c4022', D: '#7e2c1c', b: '#a84c28', G: '#ff8c30', f: '#6c2618', g: '#481610', t: '#fff6dc', Y: '#f4dcb0', u: '#dcb684', y: '#bc9068', x: '#9c1818', R: '#d8281c', p: '#ea4a1c', O: '#f8681c', a: '#fd8820', o: '#ffa824', q: '#ffd848', w: '#fff6b8', N: '#2a161c', n: '#7c5058', W: '#ffffff', v: '#d4ccbc', E: '#ffdc50' },
  rows: [
    '...........................................................KK...................',
    '.........................................................KKRRK..................',
    '.......................................................KKRRRRK..................',
    '......................................................KRRppRRK..................',
    '..............................................K......KRppOOpRRKKKKK.............',
    '.............................................KRK....KRpOOOOOpRRRRRRK............',
    '............................................KRRRK..KRpOOOOOOOpppRRRK......K.....',
    '..........................................KKIRpRRKKppOOOOOOOOOOOppK......KRK....',
    '...........................KK...........KKDDIpOppppOOOOOOOOOOOOOIK.......KRK..K.',
    '..........................KffK........KKmDDDIpOOOOOOOOOOOOOOOOOOK.........K.KKRK',
    '........................KKfffK......KKLmmDDDIOOOOOOOOOOOaaaaaOppK..........KRRRK',
    '.......................KfffffK.....KLLLmgDDIpOOOOOOOOaaaooaaaaOOK........KKRppRK',
    '......................KffgfffK...KKLLLggDDDIpOOOOOaaaooooaOOOOOK........KRRpOOpK',
    '.....................KffggfffK..KLLLgggDDDIpOOOOaaooooooaOOOOppRK......KRRpOOOpK',
    '....................KfffggfffK.KLLLgggDDDDIOOOOaooqqqqoaaaOOpppRK.....KRRpOOOOOK',
    '...................KfIIIIIIIIIKLLLgggDDDDIOOOaaoqqqqqaaOOOOOOOOK......KRpOOaaOOK',
    '..................KIIBBBBBBBBImmmgggDDDDIpOOaoqqqqqqaOOOOOppIIK.......KRpOaoaOpK',
    '.................KIBBBBBBBBBBBDDDDDDDDDIpOOaoqqqwqoaaOOOOpxRRK........KRpOqqOOpK',
    '................KBBBBLLLLLLLLLDDDDDDDDIpOaaoqqqwqaaOOOOOOxKKK.........KRpOqqOpRK',
    '...............KBBBLLLHHHHHHLLLLBBBBBIpOaoqqqwwaaOOOOOOpxK.............KRpOOpRK.',
    '..............KBBBLLHHHHHHLLLLLBBBBBBBIOaoqqqaOOOOOOOOxxxK.............KLRppRDK.',
    '.............KBBBLLHHHHLLLLLLBBBBBBBBBDIaaaOOOOOOOOxxxIIGBK............KLLmmmDK.',
    '............KBBBLLLLLLLLDDDBBBBBBmBBBBmIOOOOOOOOxxxxxxHIHBBK..K........KLLmDDDK.',
    '............KBBBLLLLLDDDDDmBBBBBBBmmBmmIOOOOOxxxxxxGGGLLLLBIKKBK......KLLmBDDDDK',
    '...........KBBBLLLDDDDDmBBBBBBBBBBBBmBBIIIxxxxxxGGGHHHLLLLLLBBBBK.....KLmmDmmIK.',
    '..........KBBBLLDDDKKKKKKBBBBBBBBBBBmBDDDDIxxGGGHHHLLLLLLLLLLLBBBKKK.KLmmDDmDIK.',
    '........KKBBLLLLLmKEEEEEKBBBBBBBBBBBmDmmmIGGGHHHBLLLLLLLLLLLLLLLBBBBKImmDDDDIDDK',
    '.....KKKBBLLLLLLLLLKKEEKBBBBBBmBBBBmmDmmIGHHHBBBBBBLBLLLLLLLLLLLLLBBBBIDDDDKKDK.',
    '...KKBBBLLLLLLLLLLBBBKKBBBBBBBBmmBBBBDmIIIBBBBBBBBBBBBBLBLLLLLLLLLBBBBmIDDK..K..',
    '..KKKKBLLLLLLLLLLBBBBBBBBBBBBBBBBBmBDDIDDDIBBBBBBBBBBBBBBBBLLLLLLBBBBBmDIK......',
    '.KnnNNKLLLLLLLLLBBBBBBBBBBBBBBBBBmmBmmIDDIBBBBBBmBBBBBBBBBBBBBBBBBBBBBmDDK......',
    'KKNNNNKLLLLLLLBBBBBBBBBBBBBBBBBBmmmDmmIDIBBBBBBBBmmBBBBBBBBBBBBBBBBBBBBDDK......',
    'KKNKNKBBBBBBBBBBBBBBBBBBBBBBBBBmmBDDmIIIBDBBBBBBBBBBBBBmBBBBBLLLLLmLBBmmDIK.....',
    'KYKKKYtttttYYYYYBBBBBBBBBBBBBmmmBDDDDDDDImDBBmBBBBBBBBBBmBBBLLLLLLLmmBBDDDbK....',
    '.KYYYYYYYYYtttttYYYYYBBBBBBmmmmmDmmmIDDIBmDDBBmmBBmmmmBBBBBLLLmLLLLLBBBmmbK.....',
    '.KYYYYYYYYYYYYYYYYYYYYYBBmmmmmDDDmmIIDILBBDDBBBmmmmmmmmmmBBLLLLmmLLLBBmmDIK.....',
    '..KKYYYYYYYYYYYYYYYYYYYYYmmmDDDDDmIIIILLBBmmmmmmmmmmDYYmmBBLLLLLLBBLBBmDDDbK....',
    '....KKKIKWWvKIIIKvvKYYYYYYYDDDDDDIDDDILBBmmDDDDmDYYYYYYDDBBBLLLLLLBBBBmDDbK.....',
    '.......KKWWvKuuuKvvKIYYYYYYYYDDyIIDDILLBmmDDDDYYYYYYYYYbDmBBBLLBBLBBBBmDDK......',
    '........KWWvKuuuuKvKuIIYYYYYYyyuuIDILLLmmDDDDYYYYYYYYYIIIDDmBBLBBBBBBBBDDK......',
    '.........KWvKKuuuKvKuuuuuYYyyYYuuIIBLLBmDDDDuuuuuuKKIIfffIIDbmmBBBBBBBBmDK......',
    '.........KWvK.KKKKKuuuuuuyyYYYuuyyIBLLmmDDDuuuuKKK..KfffgggIIDbDBBBBBBBmDK......',
    '.........KWvK.....KKKKKIIuYYYuuuyyIBLLmDDDIKKKK......KffggggIKKDbBBBBBBmDDK.....',
    '..........KvK..........KuuYYYuuyyyIBLLmDDIK..........KfgggggK..KKKBBBBBmDDK.....',
    '..........KK...........KuuIYuuyyyyIBLLmDDK...........KgggggK......KBBBmmDDK.....',
    '.......................KuIyuuuyyyKIBLLmDDK...........KgggggK.......KBmmDDDK.....',
    '........................KIyuIyyyK.KLLLmDDK..........KgggggK........KmmDDDbK.....',
    '.........................KyIIyyyK.KLLLmDDK.........KfggggK........KmmDDDbK......',
    '.........................KIfIyyK..KLLBmDDK........KffgggK........KmmDDDbK.......',
    '.......................KKfffIyIK.KBBBBmDDK......KKfffgggK.......KBmDDDbK........',
    '......................KffffggIgIKBBBBBmDDK.....KffffggggK.....KKBBmDDbK.........',
    '.....................KgggggggggIBBBBBBmDDK....KgggggggggK....KBBBmmDDK..........',
    '.....................KgggIggggIBBBBBBmmDDK....KgggIgggggK...KmmmmmDDDK..........',
    '.....................KgggKggggImmmmImmDDDK....KgggKggggK....KDDDIDDDbK..........',
    '......................KKK.KKKKKDDtDKDtDDK......KKK.KKKK.....KDtbKbtbK...........',
    '...............................KKKK.KKKK.....................KKK.KKK............',
  ] };

/* 格子 → RGBA，四周留 1 格 */
export function wolfImage() {
  const { pal, rows } = MONPX_WOLF, w = rows[0].length + 2, h = rows.length + 2, data = new Uint8ClampedArray(w * h * 4);
  rows.forEach((r, y) => [...r].forEach((c, x) => {
    if (c === '.') return;
    const v = parseInt(pal[c].slice(1), 16);
    data.set([v >> 16, v >> 8 & 255, v & 255, 255], ((y + 1) * w + x + 1) * 4);
  }));
  return { w, h, data };
}
