/* 圖片導覽的拍照機：開真的遊戲（假 Firebase＋全開存檔），走到每個畫面，裁下重點、量出要圈的位置。
   為什麼：畫面一改，舊圖就會騙人；重跑這支就全部換新，不用手動截圖。
   用法：node tools/tour/shoot.cjs [頁id…]（先在專案根目錄起 python3 -m http.server 8765，或設 TH_BASE）
   輸出：img/tour/<id>.webp 與 data/tour-rings.js（圈圈位置，百分比）。 */
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const { openGame } = require('../browser-test/fixtures/full-open.js');
const ROOT = path.join(__dirname, '../..'), OUT = path.join(ROOT, 'img/tour'), RINGS = path.join(ROOT, 'data/tour-rings.js');
const W = 1100, H = 760;

/** 每一頁：go＝走到畫面；box＝裁哪裡（選擇器或函式，會補成 16:10）；ring＝圈哪裡 */
const SHOTS = require('./shots.cjs');

const rectOf = (p, sels) => p.evaluate(list => {
  const rs = list.map(s => { const e = [...document.querySelectorAll(s)].find(x => x.getClientRects().length); if (!e) throw new Error('找不到 ' + s); return e.getBoundingClientRect(); });
  const x = Math.min(...rs.map(r => r.left)), y = Math.min(...rs.map(r => r.top)); return { x, y, w: Math.max(...rs.map(r => r.right)) - x, h: Math.max(...rs.map(r => r.bottom)) - y };
}, [].concat(sels));
/** 裁切框補成 16:10、四邊留白、不超出畫面：每一頁大小一樣，翻頁時才不會跳 */
function frame(b, minW = 440) {
  let w = Math.max(b.w + 32, minW), h = b.h + 32; if (w / h > 1.6) h = w / 1.6; else w = h * 1.6;
  if (w > W) { w = W; h = w / 1.6; } if (h > H) { h = H; w = h * 1.6; }
  return { x: Math.max(0, Math.min(W - w, b.x + b.w / 2 - w / 2)), y: Math.max(0, Math.min(H - h, b.y + b.h / 2 - h / 2)), width: w, height: h };
}
/** 圈圈往外留 7px 才不會壓到字；不超出圖 */
const pad = (r, c) => { const x = Math.max(c.x + 3, r.x - 7), y = Math.max(c.y + 3, r.y - 7); return { x, y, w: Math.min(c.x + c.width - 3, r.x + r.w + 7) - x, h: Math.min(c.y + c.height - 3, r.y + r.h + 7) - y }; };
(async () => {
  const want = process.argv.slice(2), list = SHOTS.filter(s => !want.length || want.includes(s.id));
  fs.mkdirSync(OUT, { recursive: true });
  const rings = fs.existsSync(RINGS) ? Object.assign({}, (await import('file://' + RINGS + '?' + Date.now())).RINGS) : {};
  const b = await chromium.launch(); let bad = 0;
  await Promise.all(list.map(async s => {
    const ctx = await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1.5 });
    try {
      const p = await openGame({ newPage: () => ctx.newPage() }, { unread: false, events: false, flags: { __BOARD_ROT__: true }, ...(s.save || {}) });
      await p.waitForFunction(() => window.__NWG, null, { timeout: 15000 }); await p.waitForTimeout(1000);
      for (let i = 0; i < 6; i++) { const x = await p.$('#nw-qcatch [data-x], #nw-pickgreen [data-x], #nw-gift [data-ok], #hd-help [data-hd-ok]'); if (!x) break; await x.click(); await p.waitForTimeout(300); }
      await s.go(p); await p.addStyleTag({ content: '#toast{display:none!important}' }); await p.waitForTimeout(500);   // 剛好跳出來的小提示會擋住重點
      const c = frame(await rectOf(p, s.box), s.minW), r = pad(await rectOf(p, s.ring), c), pc = (v, t) => +(v / t * 100).toFixed(1);
      rings[s.id] = [pc(r.x - c.x, c.width), pc(r.y - c.y, c.height), pc(r.w, c.width), pc(r.h, c.height)];
      const png = (await p.screenshot({ clip: c })).toString('base64');
      const webp = await p.evaluate(async d => { const i = new Image(); i.src = 'data:image/png;base64,' + d; await i.decode(); const v = document.createElement('canvas'), k = Math.min(1, 1000 / i.width); v.width = i.width * k; v.height = i.height * k; v.getContext('2d').drawImage(i, 0, 0, v.width, v.height); return v.toDataURL('image/webp', .82).split(',')[1]; }, png);
      fs.writeFileSync(path.join(OUT, s.id + '.webp'), Buffer.from(webp, 'base64')); console.log('拍好', s.id, Math.round(webp.length * .75 / 1024) + 'KB', rings[s.id].join(','));
    } catch (e) { bad++; console.log('失敗', s.id, e.message.split('\n')[0]); }
    await ctx.close();
  }));
  await b.close();
  fs.writeFileSync(RINGS, `/* 圖片導覽要圈的位置（左、上、寬、高，百分比）。由 tools/tour/shoot.cjs 產生，不要手改。 */\nexport const RINGS = ${JSON.stringify(Object.fromEntries(Object.entries(rings).sort()), null, 1).replace(/\n\s+(?=[\d\-]|\])/g, ' ')};\n`);
  process.exit(bad ? 1 : 0);
})();
