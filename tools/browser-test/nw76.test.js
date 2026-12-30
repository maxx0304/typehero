/* 裝備數字（編號 nw76）：鐵匠鋪「強化前 → 強化後」跟真的強化後一致；圖鑑的防具是新公式的範圍。 */
const { chromium } = require('playwright'); const path = require('path');
const { openGame } = require('./fixtures/full-open.js');
const OUT = process.argv[2] || require('os').tmpdir(), BASE = process.env.TH_BASE || 'http://localhost:8765';
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };

(async () => {
  const b = await chromium.launch();
  const p = await openGame(b, { events: false, unread: false });
  await p.click('.vb[data-bld="forge"]'); await p.waitForTimeout(900);
  if (!(await p.$('[data-up-item]'))) { await p.getByText('強化', { exact: false }).first().click(); await p.waitForTimeout(500); }
  const rows = await p.evaluate(async () => {
    const { itemText } = await import('./core/gear/items.js'), out = [];
    for (const id of [...document.querySelectorAll('[data-up-item]')].map(x => x.dataset.upItem)) {
      document.querySelector(`[data-up-item="${id}"]`).click(); await new Promise(r => setTimeout(r, 30));
      const it = window.__NWG.nw.gear.find(g => g.id === id); if (it.p >= 10) continue;
      const shown = document.querySelector('[data-pl]').nextElementSibling.innerText.replace('▲', '').trim();
      out.push({ k: it.k, c: it.c, p: it.p, shown, ok: shown === `${itemText(it)} → ${itemText({ ...it, p: it.p + 1 }).replace(/^[^\d+]*/, '')}` });
    }
    return out;
  });
  const bad = rows.filter(r => !r.ok);
  ok(rows.length > 20 && !bad.length && !rows.some(r => /紅線早/.test(r.shown)), `強化預覽：${rows.length} 件都跟強化後一致 ${JSON.stringify(bad.slice(0, 3))}`);
  console.log(rows.filter((_, i) => i % 6 === 0).map(r => `  ${r.k} ${r.c} +${r.p}：${r.shown}`).join('\n'));
  await p.screenshot({ path: path.join(OUT, 'forge.png') });
  ok(p.errs.length === 0, '鐵匠鋪：主控台沒有錯誤 ' + p.errs.slice(0, 2).join('|'));

  const w = await b.newPage({ viewport: { width: 1100, height: 900 } }), errs = []; w.on('pageerror', e => errs.push(e.message)); w.on('console', m => { if (m.type() === 'error' && /Error/.test(m.text())) errs.push(m.text().slice(0, 200)); });
  const t = [];
  for (const sec of ['weapon', 'gear']) {
    await w.goto('about:blank'); await w.goto(BASE + '/wiki.html#' + sec); await w.waitForSelector('.wk-sec.on .wk-tile');
    t.push(...await w.evaluate(async () => {
      const out = [];
      for (const x of document.querySelectorAll('.wk-sec.on .wk-tile:not(.wk-lock)')) {
        x.click(); await new Promise(r => setTimeout(r, 15));
        const q = [...document.querySelectorAll('.wk-card')].filter(c => c.offsetParent).pop(); if (q) out.push(q.innerText.replace(/\s+/g, ' '));
      }
      return out;
    }));
    await w.screenshot({ path: path.join(OUT, `wiki-${sec}.png`) });
  }
  const arm = t.filter(q => /防禦/.test(q));
  ok(arm.length > 3 && arm.every(q => !/受傷少|紅線早/.test(q) && !/防禦 0\./.test(q)) && t.filter(q => q.includes('～')).length > 20 && !t.some(q => /undefined|NaN/.test(q)), `圖鑑：${t.length} 張卡，防具是新公式的範圍`);
  console.log('  ' + t.filter((_, i) => i % 9 === 0).map(q => q.slice(0, 170)).join('\n  '));
  ok(!errs.length, '圖鑑：沒有程式錯誤 ' + errs.slice(0, 2).join('|'));
  await b.close(); if (fails) { console.log('FAIL ' + fails); process.exit(1); }
})();
