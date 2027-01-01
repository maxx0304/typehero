/* 教師頁「通知已修好」：預覽取消不寄、改文字後寄一次（固定編號 bugfix_<回報id>）、重整後顯示已寄、不能重寄；待審與不採用沒有按鈕 */
const { chromium } = require('playwright'); const fs = require('fs');
const path = require('path'); const M = path.join(__dirname, 'mock') + '/'; const OUT = process.argv[2] || require('os').tmpdir();
const css = require('./tw.js')(OUT);
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
const NOW = Date.now(), H = 3600000;
const C3 = '五年級3班', ID5 = C3 + '_5號';
const route = p => p.route('**/*', r => {
  const u = r.request().url();
  if (u.startsWith('http://localhost')) return r.continue();
  if (u.includes('cdn.tailwindcss.com')) return r.fulfill({ contentType: 'application/javascript', body: `const s=document.createElement('style');s.textContent=${JSON.stringify(css)};document.head.appendChild(s);` });
  const m = u.includes('firebase-app') ? 'app.js' : u.includes('firebase-auth') ? 'auth.js' : u.includes('firebase-firestore') ? 'fs.js' : null;
  if (m) return r.fulfill({ contentType: 'application/javascript', body: fs.readFileSync(M + m, 'utf8') });
  return r.abort();
});
async function teacher(browser, seed, o = {}) {
  const p = await browser.newPage({ viewport: o.mobile ? { width: 390, height: 800 } : { width: 1280, height: 900 } });
  const errs = []; p.errs = errs;
  p.on('pageerror', e => errs.push('pageerror: ' + e.message));
  p.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|Missing or insufficient|permission/.test(m.text())) errs.push('console: ' + m.text()); });
  await p.addInitScript(a => { window.__FS = a.s; window.__RULES = true; localStorage.clear(); window.__ADMIN_PRESIGNED = { uid: 'T1', email: 'teacher@example.test' }; }, { s: seed });
  await route(p);
  await p.goto((process.env.TH_BASE || 'http://localhost:8765') + '/teacher.html');
  await p.waitForSelector('#app:not(.hidden)', { timeout: 8000 }); await ready(p);
  return p;
}
const ready = p => p.waitForFunction(() => { const m = document.querySelector('#main'); return m && m.textContent && !m.textContent.includes('讀取中…') && m.children.length > 0; }, null, { timeout: 8000 }).then(() => p.waitForTimeout(150));
const tab = async (p, id) => { await p.click(`#nav [data-tab="${id}"]`); await p.waitForTimeout(120); await ready(p); };
const FS = (p, k) => p.evaluate(k => window.__FS[k], k);
const clickModal = (p, id) => p.evaluate(id => { const ms = document.querySelectorAll('[data-modal]'); ms[ms.length - 1].querySelector(`[data-btn="${id}"]`).click(); }, id);
const modalText = p => p.evaluate(() => { const ms = document.querySelectorAll('[data-modal]'); return ms.length ? ms[ms.length - 1].textContent.replace(/\s+/g, ' ') : ''; });
const waitModal = p => p.waitForSelector('[data-modal]', { timeout: 4000 });
const flag = (id, o) => [`mg_nw_flags/${id}`, Object.assign({ type: 'bug', status: 'approved', sev: 1, docId: ID5, cls: C3, seat: 5, name: '小明', did: '按了商店的按鈕好多好多下', what: '畫面整個黑掉不能玩', t: NOW - H }, o)];
const seed = Object.fromEntries([['mg_admins/T1', { ok: true }], flag('q1'), flag('q2', { status: 'pending' }), flag('q3', { status: 'dup' }), flag('q4', { status: 'rejected' }),
  ['mg_scores/' + ID5, { className: C3, seat: 5, name: '小明', nwCls: C3, nw: {} }]]);
(async () => {
  const b = await chromium.launch(), T = await teacher(b, seed);
  const mails = () => T.evaluate(() => Object.keys(window.__FS).filter(k => k.startsWith('mg_mail/')));
  await tab(T, 'bugs'); await T.click('[data-zone="pending"]'); ok(!await T.$('[data-fixed]'), '待審核沒有按鈕');
  await T.click('[data-zone="rejected"]'); ok(!await T.$('[data-fixed]'), '不採用沒有按鈕');
  await T.click('[data-zone="dup"]'); ok(!!await T.$('[data-fixed="q3"]'), '重複有按鈕');
  await T.click('[data-zone="approved"]');
  await T.click('[data-fixed="q1"]'); await waitModal(T); await clickModal(T, 'ok'); await T.waitForTimeout(300);
  ok(/謝謝你回報！你說的問題修好了/.test(await modalText(T)), '寄出前看得到預覽與預設文字');
  await clickModal(T, 'no'); await T.waitForTimeout(300); await clickModal(T, 'no'); await T.waitForTimeout(300);   // 回去改 → 取消
  ok((await mails()).length === 0, '取消：沒有寄');
  await T.click('[data-fixed="q1"]'); await waitModal(T); await T.fill('[data-fixtext]', '修好囉，謝謝你！'); await clickModal(T, 'ok'); await T.waitForTimeout(300);
  await clickModal(T, 'ok'); await T.waitForTimeout(800);
  const m = await FS(T, 'mg_mail/bugfix_q1');
  ok(m && m.aud.join() === 'id:' + ID5 && m.items.length === 0 && m.body.startsWith('你回報的：按了商店') && m.body.endsWith('修好囉，謝謝你！') && [...m.body].length <= 200, '寄出：給本人、引用回報、改過的字、沒有獎勵 ' + JSON.stringify(m));
  ok((await mails()).length === 1, '只寄一封');
  ok(!!(await FS(T, 'mg_nw_flags/q1')).fixedAt && (await T.evaluate(() => Object.entries(window.__FS).some(([k, v]) => k.startsWith('mg_admin_log/') && v.act === '通知已修好'))), '記下已寄、寫操作紀錄');
  ok(await T.$eval('[data-fixed="q1"]', e => e.disabled && /已寄/.test(e.textContent)), '按鈕變「已寄」，不能重按');
  await tab(T, 'mail'); await tab(T, 'bugs'); await T.click('[data-zone="approved"]');
  ok(await T.$eval('[data-fixed="q1"]', e => e.disabled), '換分頁再回來還是已寄');
  await T.evaluate(() => { window.__FS['mg_mail/bugfix_q3'] = { aud: ['id:x'], body: '舊的', t: 1 }; });
  await T.click('[data-zone="dup"]'); await T.click('[data-fixed="q3"]'); await T.waitForTimeout(1500);
  ok((await FS(T, 'mg_mail/bugfix_q3')).body === '舊的' && (await mails()).length === 2 && await T.$eval('[data-fixed="q3"]', e => e.disabled && /已寄/.test(e.textContent)), '信已經在（卡片還沒記號）：不覆蓋、不重寄、按鈕變已寄');
  /* 不另外寄：預設照舊寄；勾了不寄；之後按「通知已修好」信箱剛好一封。有獎勵時不能勾 */
  const D = await teacher(b, Object.fromEntries([['mg_admins/T1', { ok: true }], flag('q1'), flag('d1', { status: 'pending' }), flag('d2', { status: 'pending' }), flag('d3', { status: 'pending' }),
    ['mg_scores/' + ID5, { className: C3, seat: 5, name: '小明', nwCls: C3, nw: {} }]]));
  const dMails = () => D.evaluate(() => Object.keys(window.__FS).filter(k => k.startsWith('mg_mail/')).sort().join());
  const dup = async (id, skip) => { await D.click('[data-zone="pending"]'); await D.click(`[data-dup="${id}"]`); await waitModal(D); if (skip) await D.check('[data-nomail]'); else ok(!await D.isChecked('[data-nomail]'), '重複：預設不勾'); await clickModal(D, 'ok'); await D.waitForTimeout(900); };
  await tab(D, 'bugs');
  await dup('d1', false); ok(await dMails() === 'mg_mail/bug_d1', '預設照舊寄感謝信');
  await dup('d2', true); ok(await dMails() === 'mg_mail/bug_d1' && (await FS(D, 'mg_nw_flags/d2')).noMail === true && (await FS(D, 'mg_nw_flags/d2')).status === 'dup', '勾「不另外寄」：有標記、沒有信');
  await D.click('[data-zone="dup"]'); await D.click('[data-fixed="d2"]'); await waitModal(D); await clickModal(D, 'ok'); await D.waitForTimeout(300); await clickModal(D, 'ok'); await D.waitForTimeout(800);
  ok(await dMails() === 'mg_mail/bug_d1,mg_mail/bugfix_d2', '再按「通知已修好」：這則剛好一封');
  await D.click('[data-zone="pending"]'); await D.click('[data-confirm="d3"]'); await waitModal(D); ok(await D.$eval('[data-nomail]', e => e.disabled), '有獎勵時不能勾');
  ok(await D.inputValue('[data-reply]') === '收到你的回報，確認是 bug，已經發獎勵了。', '有獎勵：預設回覆說發了獎勵');
  await clickModal(D, 'no'); await D.waitForTimeout(300);
  /* 超過獎勵上限：只寄感謝，預設回覆不能說發了獎勵 */
  await D.evaluate(id => { window.__FS['mg_bugboard/' + id] = { reports: Array.from({ length: 30 }, (_, i) => ({ id: 'old' + i, st: 'approved', sev: 1, reply: '', t: 1 })) }; }, ID5);
  await D.click('[data-confirm="d3"]'); await waitModal(D);
  ok(await D.inputValue('[data-reply]') === '收到你的回報，確認是 bug，謝謝你！' && !await D.$eval('[data-nomail]', e => e.disabled), '沒有獎勵：預設回覆不提獎勵');
  ok(!D.errs.length, '沒有 JS 錯誤 ' + D.errs.join('|'));
  ok(!T.errs.length, '沒有 JS 錯誤 ' + T.errs.join('|'));
  await b.close(); console.log(fails ? fails + ' 項失敗' : '全部通過'); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
