/* 海龜縮殼組隊（編號 nw75，docs/SPEC-COAST-V2.md §2.3）：兩個分頁一起敲，進度加總、打錯不清掉隊友的、兩邊都敲得開。
   中繼站與開分頁的做法同 nw46、nw72（假 Firestore 每個分頁各一份，房間文件由中繼站轉送）。 */
const { chromium } = require('playwright'); const fs = require('fs');
const path = require('path'); const M = path.join(__dirname, 'mock') + '/'; const OUT = process.argv[2] || require('os').tmpdir();
const css = require('./tw.js')(OUT);
const NOTICE_ID = /export const NOTICES = \[\s*\{ id: '([^']+)'/.exec(fs.readFileSync(path.join(__dirname, '../../data/notices.js'), 'utf8'))[1];
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
const CLS = '五年級3班', idOf = seat => `${CLS}_${seat}號`;
const FSM = 'https://www.gstatic.com/firebasejs/11.0.1/firebase-firestore.js';
const ROOM = `mg_rooms/${idOf(9)}`, MATE = `${ROOM}/members/${idOf(11)}`;
const GEAR = [['w', 'flame_dagger', 'weapon'], ['h', 'shroom_cap', 'helm'], ['a', 'wolf_mail', 'armor'], ['g', 'cloth_gloves', 'gloves'], ['b', 'cloth_shoes', 'boots']];   // 戰力不夠進不了別人的房間
const NW = { gearV: 1, gear: GEAR.map(([id, k]) => ({ id, k, c: 'orange', p: 10, t: 1 })), eq: Object.fromEntries(GEAR.map(([id, , s]) => [s, id])), title: '新手獵人', titleParts: ['w1', 'w2'], hr: 20, unl: { rooms: 2 }, zone: { grass: 5, forest: 5 }, quest: { done: ['1-0', '1-0a', '1-1', '1-1u', '1-2', '1-2u', '1-3', '1-4', '1-5', '1-6', '1-7', '2-1'] } };

function makeHub() {
  const hub = { pages: [], store: new Map() };
  /* 同一個分頁的套用要排隊，不然先做完的會把 __HUB_KEY 清掉、後做的被當成本機寫入又轉回去 */
  hub.apply = (p, k, v) => (p.q = (p.q || Promise.resolve()).then(() => p.evaluate(async a => {
    const m = window.__FSM || (window.__FSM = await import(a.FSM)); const ref = m.doc({ db: null }, a.k);
    window.__HUB_KEY = a.k;
    try { if (a.v === null) await m.deleteDoc(ref); else await m.setDoc(ref, JSON.parse(a.v)); } finally { window.__HUB_KEY = null; }
  }, { FSM, k, v }).catch(() => {})));
  hub.send = (from, k, v) => {
    if (v === null) hub.store.delete(k); else hub.store.set(k, v);
    hub.pages.forEach(p => { if (p !== from) hub.apply(p, k, v); });
  };
  return hub;
}

async function open(browser, hub, seat) {
  const p = await browser.newPage({ viewport: { width: 900, height: 700 } });
  p.errs = []; p.on('dialog', d => d.accept());
  p.on('pageerror', e => p.errs.push('pageerror: ' + e.message));
  p.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) p.errs.push('console: ' + m.text()); });
  const { sha256Hex } = await import('../../nw-access.js');
  const hash = await sha256Hex('Test-Pass_9!x');
  const seed = { ['mg_scores/' + idOf(seat)]: { className: CLS, seat, name: '同學' + seat, bestLevel: 10, bestScore: 20, scoreVer: 2, plays: 9, tutorialDone: true, talentIntroDone: true, tier: 'B', balanceVer: 3, punctDone: true,
    nw: Object.assign({ v: 1, questV: 1, savedAt: 5, look: { style: 1, hair: 2, skin: 1 }, starter: 'dagger', hunts: 5, dex: { coo: 1, frog: 1, shroom: 1, wolf: 1 }, tm: { m_dodge: 1, m_defend: 1, m_attack: 1 }, intro: { hub: 1, notice: 1, hardDiff: 1 }, seenNotice: NOTICE_ID, nameSet: 1, nameNote: 1 }, NW) } };
  await p.exposeFunction('__hubSend', (k, v) => hub.send(p, k, v));
  await p.addInitScript(a => {
    window.__FS = new Proxy(a.s, {
      set(t, k, v) { t[k] = v; if (typeof k === 'string' && k.startsWith('mg_rooms/')) { if (window.__HUB_KEY === k) window.__HUB_KEY = null; else window.__hubSend(k, JSON.stringify(v)); } return true; },
      deleteProperty(t, k) { const had = k in t; delete t[k]; if (had && typeof k === 'string' && k.startsWith('mg_rooms/')) { if (window.__HUB_KEY === k) window.__HUB_KEY = null; else window.__hubSend(k, null); } return true; }
    });
    window.__NW_SIDE__ = false; window.__RULES = true; window.__NW_LVGATE__ = false; localStorage.clear(); localStorage.setItem('mg_nw_fast', '1');
    window.__NW_CODE_HASH__ = a.hash; localStorage.setItem('mg_nw_code', a.hash); window.__NW_NOGIFT__ = true; window.__NW_NOINTRO__ = true;
    window.confetti = () => {}; window.html2canvas = async () => document.createElement('canvas');
    window.__NW_STAGES__ = ['1', '2b', '3a', '3q', '3b']; window.__NW_ELITE__ = false; window.__BOARD_ROT__ = false;
  }, { s: seed, hash });
  await p.route('**/*', r => {
    const u = r.request().url();
    if (u.startsWith('http://localhost')) return r.continue();
    if (u.includes('cdn.tailwindcss.com')) return r.fulfill({ contentType: 'application/javascript', body: `const s=document.createElement('style');s.textContent=${JSON.stringify(css)};document.head.appendChild(s);` });
    const m = u.includes('firebase-app') ? 'app.js' : u.includes('firebase-auth') ? 'auth.js' : u.includes('firebase-firestore') ? 'fs.js' : null;
    if (m) return r.fulfill({ contentType: 'application/javascript', body: fs.readFileSync(M + m, 'utf8') });
    return r.abort();
  });
  await p.goto((process.env.TH_BASE || 'http://localhost:8765') + '/index.html'); await p.waitForFunction(() => window.__NWG, null, { timeout: 15000 }); await p.waitForTimeout(400);
  await p.selectOption('#in-grade', '五年級'); await p.selectOption('#in-class', '3班'); await p.fill('#in-seat', String(seat)); await p.waitForTimeout(700);
  await p.click('#btn-enter'); await p.waitForTimeout(900);
  await p.click('#nw-door'); await p.waitForFunction(() => window.__NWV, null, { timeout: 12000 }); await p.waitForTimeout(400);
  for (const [k, v] of hub.store) await hub.apply(p, k, v);
  hub.pages.push(p);
  return p;
}
const toBoard = async p => {
  await p.waitForSelector('.vb[data-bld="board"]'); await p.click('.vb[data-bld="board"]'); await p.waitForSelector('#nwbd-board'); await p.waitForTimeout(150);
};
const rowOf = async (p, who) => { for (const r of await p.$$('.nwbd-room')) if ((await r.textContent()).includes(who)) return r; return null; };
const bar = p => p.evaluate(() => (document.getElementById('nwb-shell') || {}).textContent || '');
const qText = p => p.$$eval('#nwb-q .zy-han', els => els.map(e => e.textContent).join(''));
async function answer(p, wrong) {
  await p.bringToFront(); const t = await qText(p);
  await p.fill('#nwb-in', wrong ? t.slice(0, -1) + '貓' : t); await p.waitForTimeout(700); await p.press('#nwb-in', 'Enter'); await p.waitForTimeout(150);
}

(async () => {
  const b = await chromium.launch(), hub = makeHub();
  const H = await open(b, hub, 9), G = await open(b, hub, 11);
  await toBoard(H); await H.click('.qs[data-q="coast:turtle:1"]'); await H.waitForTimeout(200); await H.click('[data-go]'); await H.waitForTimeout(900);
  await toBoard(G); await G.click('[data-tab="rooms"]'); await G.waitForTimeout(600);
  const row = await rowOf(G, '同學9'), jb = row && await row.$('[data-join]');
  if (!jb) { console.log('FAIL 加不進房間：', row ? await row.textContent() : await G.evaluate(() => document.body.innerText.slice(0, 600)), await H.evaluate(() => document.body.innerText.slice(0, 200))); process.exit(1); }
  await jb.evaluate(e => e.click()); await G.waitForTimeout(1500);
  await H.click('[data-pstart]');
  for (const p of [H, G]) { await p.waitForFunction(() => window.__NWB, null, { timeout: 15000 }); await p.evaluate(() => { const S = window.__NWB.S; S.nextCast = 1e9; S.mon.max *= 4; S.mon.hp *= 4; }); }   // 血量加大：這支只測敲殼，不能在敲開前就先打死
  ok(await H.evaluate(() => window.__NWB.S.coast.shell.need) === 5, '兩人組隊要敲 5 下');
  await H.evaluate(() => { const S = window.__NWB.S; S.dmgType += Math.ceil(S.mon.max * .52); });
  await H.waitForTimeout(5000);
  ok((await bar(H)).includes('敲殼 0／5') && (await bar(G)).includes('敲殼 0／5'), `兩邊一起縮殼（${await bar(H)}｜${await bar(G)}）`);
  await answer(H); await answer(H); await answer(H);
  await answer(G);
  await G.waitForTimeout(4500);
  ok((await bar(H)).includes('敲殼 4／5') && (await bar(G)).includes('敲殼 4／5'), `進度加總（${await bar(H)}｜${await bar(G)}）`);
  await answer(G, true); await G.waitForTimeout(300);
  ok((await bar(G)).includes('敲殼 4／5'), '打錯不清掉進度');
  const sh = await G.evaluate(k => (window.__FS[k] || {}).sh, MATE);
  ok(!!sh && sh.c === 1 && sh.a === 1, `隊員回報帶 sh：${JSON.stringify(sh)}`);
  await G.bringToFront(); await G.screenshot({ path: path.join(OUT, 'shell-party.png') });
  await answer(G); await G.waitForTimeout(400);
  ok((await bar(G)).includes('殼破了'), '自己敲開');
  await H.waitForTimeout(4500);
  ok((await bar(H)).includes('殼破了'), '隊友那邊也敲開');
  ok(!H.errs.length && !G.errs.length, '兩邊主控台沒有錯誤 ' + H.errs.concat(G.errs).join('|'));
  await b.close(); console.log(fails ? `\n${fails} 項失敗` : '\n全部通過'); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
