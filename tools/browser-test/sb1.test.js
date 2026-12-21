/* 測試版帳號（docs/TEACHER-SANDBOX.md）：教師頁按鈕 → 新分頁進測試模式（不用座號、有橫幅與 🧪 面板）、
   打贏後假 Firebase 沒有任何寫入、學生資料沒被讀、真的 localStorage 沒被寫、重新整理存檔消失；非老師進不去。 */
const { chromium } = require('playwright'); const fs = require('fs');
const path = require('path'); const M = path.join(__dirname, 'mock') + '/'; const OUT = process.argv[2] || require('os').tmpdir();
const css = require('./tw.js')(OUT);
const BASE = process.env.TH_BASE || 'http://localhost:8765';
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
const seed = {
  'mg_admins/T1': { email: 'teacher@example.test' },
  'mg_config/settings': { nwMode: 'closed', balanceVer: 9 },   // 老師把新世界關了：測試版帳號照樣進得去
  'mg_scores/五年級3班_5號': { className: '五年級3班', seat: 5, name: '小明', bestLevel: 10, plays: 9 }
};
async function ctxOf(b, teacher) {
  const ctx = await b.newContext({ viewport: { width: 1200, height: 860 } });
  await ctx.addInitScript(a => { window.__FS = a.s; window.__RULES = true; if (a.t) window.__ADMIN_PRESIGNED = { uid: 'T1', email: 'teacher@example.test' }; window.confetti = () => {}; window.html2canvas = async () => document.createElement('canvas'); }, { s: seed, t: teacher });
  await ctx.route('**/*', r => {
    const u = r.request().url();
    if (u.startsWith('http://localhost') || u.startsWith('data:') || u.startsWith('blob:')) return r.continue();
    if (u.includes('cdn.tailwindcss.com')) return r.fulfill({ contentType: 'application/javascript', body: `const s=document.createElement('style');s.textContent=${JSON.stringify(css)};document.head.appendChild(s);` });
    const m = u.includes('firebase-app') ? 'app.js' : u.includes('firebase-auth') ? 'auth.js' : u.includes('firebase-firestore') ? 'fs.js' : null;
    if (m) return r.fulfill({ contentType: 'application/javascript', body: fs.readFileSync(M + m, 'utf8') });
    return r.abort();
  });
  return ctx;
}
const watch = (p, errs) => { p.on('dialog', d => d.accept()); p.on('pageerror', e => errs.push('pageerror: ' + e.message)); p.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errs.push('console: ' + m.text()); }); };
(async () => {
  const b = await chromium.launch(); const errs = [];
  const ctx = await ctxOf(b, true);
  const t = await ctx.newPage(); watch(t, errs);
  await t.goto(BASE + '/teacher.html'); await t.waitForSelector('#sandbox-open', { state: 'visible', timeout: 15000 });
  ok((await t.textContent('#sandbox-open')).includes('測試版帳號'), '教師頁右上有「🧪 測試版帳號」');
  await t.screenshot({ path: OUT + '/sandbox-teacher.png', clip: { x: 0, y: 0, width: 1200, height: 160 } });
  const [p] = await Promise.all([ctx.waitForEvent('page'), t.click('#sandbox-open')]); watch(p, errs);
  await p.waitForSelector('#nw-root:not(.hidden)', { timeout: 25000 }); await p.waitForTimeout(1500);
  ok(p.url().includes('index.html?sandbox=1'), '開新分頁 index.html?sandbox=1');
  const ban = await p.textContent('#sb-banner');
  ok(ban.includes('測試版帳號') && ban.includes('資料不會存') && ban.includes('不會進排行') && !ban.includes('沒隔離'), `橫幅：${ban.trim()}`);
  ok(!(await p.isVisible('#screen-login')), '不用輸入班級座號（登入畫面沒出現）');
  const st = await p.evaluate(() => ({ name: window.__NWG.nw.name0, coins: window.__NWG.nw.coins, hr: window.__NWG.nw.hr, hunts: window.__NWG.nw.hunts }));
  ok(st.name === '測試版帳號' && st.coins >= 999999 && st.hr === 50, `預設存檔：${JSON.stringify(st)}`);
  ok((await p.textContent('#nw-root')).includes('測試版帳號'), '村莊顯示角色名「測試版帳號」');
  /* 打贏一場（假戰果）＋等存檔的 800ms 延遲 */
  const r = await p.evaluate(() => window.sandbox.win(1)); await p.waitForTimeout(2000);
  ok(/打贏 1 場/.test(r), r);
  const io = await p.evaluate(() => ({ w: (window.__WRITES || []).map(x => x.path || x.op), rd: (window.__READS || []).map(x => x.path), bl: window.sandbox.blocked().map(x => x.path) }));
  ok(io.w.length === 0, `假 Firebase 沒有收到任何寫入（${io.w.length} 筆：${io.w.slice(0, 5).join(',')}）`);
  ok(io.bl.includes('mg_scores/sandbox'), `存檔寫入被擋下來（blocked ${io.bl.length} 筆，含 mg_scores/sandbox）`);
  ok(!io.rd.some(x => /^mg_(scores|nw_runs|nw_board|bugboard|mail|nw_flags)/.test(x || '')), `沒讀學生資料（讀過：${[...new Set(io.rd)].join(',')}）`);
  /* 🧪 面板 */
  await p.click('#sb-panel [data-sb="toggle"]'); await p.waitForTimeout(200);
  const c0 = await p.evaluate(() => window.__NWG.nw.coins);
  await p.click('#sb-panel [data-sb-give="coins"]'); await p.waitForTimeout(400);
  ok(await p.evaluate(() => window.__NWG.nw.coins) === c0 + 10000, '面板「字元」+10000');
  ok((await p.$$('#sb-panel [data-sb-flag]')).length === 3 && await p.isVisible('#sb-panel [data-sb="reset"]'), '面板有三個旗標與重設');
  await p.screenshot({ path: OUT + '/sandbox-mode.png' });
  /* 重新整理：還是測試模式，但存檔回到預設 */
  await p.reload(); await p.waitForSelector('#nw-root:not(.hidden)', { timeout: 25000 }); await p.waitForTimeout(800);
  const st2 = await p.evaluate(() => ({ coins: window.__NWG.nw.coins, hunts: window.__NWG.nw.hunts }));
  ok(st2.coins === st.coins && st2.hunts === 99, `重新整理後存檔回到預設（${JSON.stringify(st2)}）`);
  /* 同一個瀏覽器的一般分頁：真的 localStorage 沒有測試存檔 */
  const n = await ctx.newPage(); await n.goto(BASE + '/index.html'); await n.waitForTimeout(800);
  const keys = await n.evaluate(() => Object.keys(localStorage).filter(k => k.startsWith('mg_')));
  ok(!keys.some(k => k.includes('sandbox')), `一般分頁的 localStorage 沒有測試存檔（${keys.join(',') || '空'}）`);
  await ctx.close();
  /* 沒登入老師直接打網址：進不去 */
  const c2 = await ctxOf(b, false); const q = await c2.newPage(); watch(q, errs);
  await q.goto(BASE + '/index.html?sandbox=1'); await q.waitForSelector('#sb-denied', { timeout: 15000 });
  ok(await q.isVisible('#sb-denied') && !(await q.isVisible('#nw-root')), '沒登入老師：顯示說明、進不了新世界');
  await c2.close();
  ok(errs.length === 0, '沒有 JS 錯誤' + (errs.length ? '：' + errs.slice(0, 3).join(' | ') : ''));
  await b.close();
  console.log(fails ? `FAIL ${fails}` : 'FAIL 0'); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
