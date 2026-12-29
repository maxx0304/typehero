/* 審圖用的對照板（每次都是同樣四排，好比較）。用法：
     node tools/art/mon/board.mjs <輸出.png> <怪物…> [--ref 參考圖1,參考圖2…] [--bg coast|grass|forest]
     node tools/art/mon/board.mjs <輸出.png> <怪物…> --ref … --blind   只出一張不標名字的混圖，答案印在畫面外（給沒畫過的人盲測）
   第 1 排 放進戰場跟主角同框（遊戲比例）｜第 2 排 跟四隻定案圖、參考圖同倍率並排｜第 3 排 原尺寸、全黑剪影、縮到 24 格寬的剪影｜第 4 排 放大 8 倍看臉。
   參考圖檔名結尾 @2 表示站上存成 2 倍，會先除回來。需要 NODE_PATH=$(npm root -g)（Playwright）。 */
import { createRequire } from 'node:module'; import { readFileSync } from 'node:fs'; import { spawn } from 'node:child_process';
import { load } from './load.mjs';
const { chromium } = createRequire(import.meta.url)('playwright'), a = process.argv.slice(2);
const opt = k => { const i = a.indexOf(k); return i < 0 ? '' : a.splice(i, 2)[1]; }, blind = a.includes('--blind') && !!a.splice(a.indexOf('--blind'), 1);
const refs = opt('--ref').split(',').filter(Boolean), bg = opt('--bg') || 'coast', out = a.shift();
const pack = async n => { const m = await load(n); return { name: m.name, w: m.w, h: m.h, data: [...m.data] }; };
const mine = await Promise.all(a.map(pack)), ok = await Promise.all(['frog', 'shroom', 'coo', 'wolf'].map(pack));
const R = refs.map(f => ({ name: f.split('/').pop(), k: +(f.match(/@(\d+)\./) || [, 1])[1], url: 'data:image/webp;base64,' + readFileSync(f).toString('base64') }));
const port = 8900 + process.pid % 90, srv = spawn('python3', ['-m', 'http.server', String(port)], { stdio: 'ignore' }); await new Promise(r => setTimeout(r, 900));
const b = await chromium.launch();
try {
  const p = await b.newPage({ viewport: { width: 1500, height: 400 } }); await p.goto(`http://localhost:${port}/tools/mockups/tour.html`);
  const key = await p.evaluate(async ({ mine, ok, R, bg, blind }) => {
    const { pxHero } = await import('/art/hd/hero-px.js'), { blit } = await import('/art/core.js'), B = await import('/art/bg.js');
    const make = { grass: B.bgGrassW, forest: B.bgForestW, coast: async w => (await import('/art/bg-coast.js')).bgCoastW(w) }[bg];
    document.head.querySelectorAll('style,link').forEach(e => e.remove());
    document.body.innerHTML = ''; document.body.style.cssText = 'margin:0;padding:10px;background:#5c687a;color:#fff;font:700 14px sans-serif;width:1480px';
    const cv = m => { const c = document.createElement('canvas'); c.width = m.w; c.height = m.h; c.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(m.data), m.w, m.h), 0, 0); return c; };
    const im = async r => { const i = new Image(); i.src = r.url; await i.decode(); const c = document.createElement('canvas'); c.width = Math.round(i.width / r.k); c.height = Math.round(i.height / r.k); const g = c.getContext('2d'); g.imageSmoothingEnabled = false; g.drawImage(i, 0, 0, c.width, c.height); return c; };
    const row = () => { const d = document.createElement('div'); d.style.cssText = 'display:flex;flex-wrap:wrap;align-items:flex-end;gap:14px;margin-bottom:14px'; document.body.append(d); return d; };
    const add = (d, c, z, t) => { const w = document.createElement('div'), s = document.createElement('canvas'); s.width = c.width; s.height = c.height; s.getContext('2d').drawImage(c, 0, 0); s.style.cssText = `display:block;image-rendering:pixelated;width:${c.width * z}px`; w.append(s, t || ''); d.append(w); };
    const H = cv(pxHero({ body: 'm' })), M = mine.map(m => [m.name, cv(m)]), O = ok.map(m => [m.name, cv(m)]), F = []; for (const r of R) F.push([r.name, await im(r)]);
    if (blind) { const all = [...M.map(x => [...x, '★']), ...F].sort(() => Math.random() - .5), d = row(); all.forEach(([, c], i) => add(d, c, 3, String(i + 1))); return all.map(([n, , s], i) => `${i + 1}=${s || ''}${n}`).join('  '); }
    const r1 = row(); for (const [n, m] of M) { const s = blit(await make(176), 1, false), g = s.getContext('2d'); g.drawImage(H, 22, 86 - H.height); g.drawImage(m, Math.min(104, 172 - m.width), 86 - m.height); add(r1, s, 4, n); }
    const r2 = row(); for (const [n, c] of [...M, ['主角', H], ...O, ...F]) add(r2, c, 3, n);
    const r3 = row(), sil = c => { const s = document.createElement('canvas'); s.width = c.width; s.height = c.height; const g = s.getContext('2d'); g.drawImage(c, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = '#000'; g.fillRect(0, 0, s.width, s.height); return s; };
    for (const [, c] of [...M, ...O]) { const t = document.createElement('canvas'); t.width = 24; t.height = Math.round(c.height * 24 / c.width); t.getContext('2d').drawImage(sil(c), 0, 0, t.width, t.height); add(r3, c, 1); add(r3, sil(c), 2); add(r3, t, 4); }
    const r4 = row(); for (const [n, c] of M) add(r4, c, 8, n); return '';
  }, { mine, ok, R, bg, blind });
  await p.screenshot({ path: out, fullPage: true }); console.log(out, key ? '\n答案（★＝我們的，不要給審圖的人看）：' + key : '');
} finally { await b.close(); srv.kill(); }
