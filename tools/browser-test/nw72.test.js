/* 組隊全隊照房主的難度（編號 nw72）：兩個分頁當房主與隊友，房主困難／隊友一般與反過來、等待室改難度、沒解鎖的人、舊房間。
   中繼站與開分頁的做法同 nw46。 */
const { chromium } = require('playwright'); const fs = require('fs');
const path = require('path'); const M = path.join(__dirname, 'mock') + '/'; const OUT = process.argv[2] || require('os').tmpdir();
const css = require('./tw.js')(OUT);
const NOTICE_ID = /export const NOTICES = \[\s*\{ id: '([^']+)'/.exec(fs.readFileSync(path.join(__dirname, '../../data/notices.js'), 'utf8'))[1];
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
const say = s => console.log('\n── 情境：' + s);
const CLS = '五年級3班', idOf = seat => `${CLS}_${seat}號`;
const FSM = 'https://www.gstatic.com/firebasejs/11.0.1/firebase-firestore.js';
const sleep = ms => new Promise(r => setTimeout(r, ms));

const NW = { title: '新手獵人', titleParts: ['w1', 'w2'], hr: 9, unl: { rooms: 2 }, zone: { grass: 1 }, quest: { done: ['1-0', '1-0a', '1-1', '1-1u', '1-2', '1-2u', '1-3', '1-4', '1-5', '1-6', '1-7', '2-1'] } };

/* 中繼站：把某個分頁的 mg_rooms 寫入，延遲 delay 毫秒後套到其他分頁（也套到同一個學生的另一個分頁） */
function makeHub() {
  const hub = { pages: [], delay: 0, log: [], mute: new Set(), drop: new Set(), store: new Map() };   // store：目前房間資料的全貌，晚開的分頁開好後補上
  /* 同一個分頁的套用要排隊：兩個同時進行時，先做完的會把 __FROM_HUB 關掉，後做的就被當成本機寫入又轉回去（回音） */
  const apply = (p, k, v) => (p.q = (p.q || Promise.resolve()).then(() => applyNow(p, k, v)));
  const applyNow = (p, k, v) => p.evaluate(async a => {
    /* __HUB_KEY：只讓「這一筆」的第一次寫入不回傳。snapshot 的 callback 是在 setDoc 裡同步叫的，callback 裡自己的寫入（例如被擠出的人刪自己）要照常傳出去 */
    const m = window.__FSM || (window.__FSM = await import(a.FSM)); const ref = m.doc({ db: null }, a.k);
    window.__HUB_KEY = a.k;
    try { if (a.v === null) await m.deleteDoc(ref); else await m.setDoc(ref, JSON.parse(a.v)); } finally { window.__HUB_KEY = null; }
  }, { FSM, k, v }).catch(() => {});   // 分頁已關閉就算了（模擬斷線）
  hub.apply = apply;
  hub.send = (from, k, v) => {
    if (from && hub.drop.has(from.seat)) return;   // 模擬這台電腦斷網：它之後的寫入都送不出去
    hub.log.push({ from: from && from.seat, k, del: v === null }); if (v === null) hub.store.delete(k); else hub.store.set(k, v);
    hub.pages.forEach(p => { if (p === from || p.closed || hub.mute.has(p.seat)) return; setTimeout(() => apply(p, k, v), hub.delay); });
  };
  hub.put = (k, data) => { hub.store.set(k, JSON.stringify(data)); hub.pages.forEach(p => apply(p, k, JSON.stringify(data))); };   // 假隊友／測試直接寫
  return hub;
}

async function open(browser, hub, seat, o = {}) {
  const p = await browser.newPage({ viewport: { width: 900, height: 700 } });
  p.seat = seat; p.closed = false; p.on('close', () => { p.closed = true; });
  const errs = []; p.errs = errs; p.on('dialog', d => d.accept());
  p.on('pageerror', e => errs.push('pageerror: ' + e.message));
  p.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errs.push('console: ' + m.text()); });
  const { sha256Hex } = await import('../../nw-access.js');
  const hash = await sha256Hex('Test-Pass_9!x');
  const seed = { ['mg_scores/' + idOf(seat)]: { className: CLS, seat, name: '同學' + seat, bestLevel: 10, bestScore: 20, scoreVer: 2, plays: 9, tutorialDone: true, talentIntroDone: true, tier: 'B', balanceVer: 3, punctDone: true,
    nw: Object.assign({ v: 1, questV: 1, savedAt: 5, look: { style: 1, hair: 2, skin: 1 }, starter: 'dagger', hunts: 5, quest: { done: ['1-0', '1-0a'] }, zone: { grass: 5 }, dex: { coo: 1, frog: 1, shroom: 1 }, tm: { m_dodge: 1, m_defend: 1, m_attack: 1 }, intro: { hub: 1, notice: 1 }, seenNotice: NOTICE_ID, nameSet: 1, nameNote: 1 }, NW, o.nw || {}) } };
  await p.exposeFunction('__hubSend', (k, v) => hub.send(p, k, v));
  await p.addInitScript(a => {
    /* __FS 換成 Proxy：mg_rooms/ 的寫入與刪除轉給中繼站；__HUB_KEY 是別人傳來的那一筆，不再轉回去 */
    window.__FS = new Proxy(a.s, {
      set(t, k, v) { t[k] = v; if (typeof k === 'string' && k.startsWith('mg_rooms/')) { if (window.__HUB_KEY === k) window.__HUB_KEY = null; else window.__hubSend(k, JSON.stringify(v)); } return true; },
      deleteProperty(t, k) { const had = k in t; delete t[k]; if (had && typeof k === 'string' && k.startsWith('mg_rooms/')) { if (window.__HUB_KEY === k) window.__HUB_KEY = null; else window.__hubSend(k, null); } return true; }
    });
    window.__NW_SIDE__ = false; window.__RULES = true; window.__NW_LVGATE__ = false; localStorage.clear(); localStorage.setItem('mg_nw_fast', '1');
    window.__NW_CODE_HASH__ = a.hash; localStorage.setItem('mg_nw_code', a.hash); window.__NW_NOGIFT__ = true; window.__NW_NOINTRO__ = true;
    window.confetti = () => {}; window.html2canvas = async () => document.createElement('canvas');
    window.__NW_STAGES__ = ['1', '2b', '3a', '3q']; window.__NW_ELITE__ = false; window.__BOARD_ROT__ = true;
    window.__NW_ATTACKS__ = [];
    if (a.noParty) window.__NW_STAGES__ = ['1', '2b'];   // 這一台還不能組隊（M 情境：舊版快取網頁、酒館沒開）
    if (a.skew) { const _d = Date.now.bind(Date); Date.now = () => _d() + a.skew; }   // 這台電腦的時鐘不準（K 情境）
  }, { s: seed, hash, skew: o.skew || 0, noParty: !!o.noParty });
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
  hub.pages.push(p); if (process.env.TH_DEBUG) console.log('  [開好分頁]', seat);
  return p;
}
const toBoard = async p => {
  if (await p.$('#nwbd-board')) await p.click('[data-act="hub"]');
  await p.waitForSelector('.vb[data-bld="board"]'); await p.click('.vb[data-bld="board"]'); await p.waitForSelector('#nwbd-board'); await p.waitForTimeout(150);
};
/* 房主開房：點第一張沒鎖的委託 → 開房間 */
const hostOpen = async p => { if (process.env.TH_DEBUG) console.log('  [房主開房]'); await toBoard(p); let card = null, best = 99; for (const c of await p.$$('.qs[data-q]:not(.lock)')) { const t = await c.textContent(), st = (t.match(/★/g) || []).length; if (/咕咕|青蛙|蘑菇|泡泡蛙|跳跳菇/.test(t) && st < best) { best = st; card = c; } } if (!card) console.log('  （找不到新手魔物的委託，用第一張）'); await (card || await p.$('.qs[data-q]:not(.lock)')).click(); await p.waitForTimeout(200); await p.click('[data-go]'); await p.waitForTimeout(700); };
const rowOf = async (p, who) => { for (const r of await p.$$('.nwbd-room')) if ((await r.textContent()).includes(who)) return r; return null; };
const openRooms = async p => { await toBoard(p); await p.click('[data-tab="rooms"]'); await p.waitForTimeout(500); };
const joinHost = async (p, hostName) => { await openRooms(p); const r = await rowOf(p, hostName); if (!r) return false; const jb = await r.$('[data-join]'); if (!jb) { console.log('  沒有加入鈕，房間列：', (await r.textContent()).replace(/\s+/g, ' ')); return false; } await jb.evaluate(e => e.click()); return true; };
const inRoom = p => p.evaluate(() => !!document.querySelector('[data-slots]')).catch(() => false);
const memKeys = (p, hostSeat) => p.evaluate(h => Object.keys(window.__FS).filter(k => k.startsWith('mg_rooms/' + h + '/members/')), idOf(hostSeat));
const cnt = async p => { const t = await p.evaluate(() => { const e = document.querySelector('[data-cnt]'); return e ? e.textContent : null; }); if (t === null) console.log('  （分頁', p.seat, '不在等待室；畫面：', (await p.evaluate(() => document.body.innerText.slice(0, 120).replace(/\s+/g, ' '))), '）'); return t === null ? '?' : t; };
const mon = p => p.evaluate(() => window.__NWB ? { max: window.__NWB.S.mon.max, hp: window.__NWB.S.mon.hp, over: window.__NWB.S.over } : null);
const runs = p => p.evaluate(() => Object.keys(window.__FS).filter(k => k.startsWith('mg_nw_runs/')));
const inBattle = p => p.evaluate(() => !!window.__NWB && document.getElementById('nw-root').classList.contains('hidden'));
const closeAll = async hub => { for (const p of hub.pages) if (!p.closed) await p.close().catch(() => {}); hub.pages.length = 0; };
const noErr = (p, m) => ok(!p.errs.length, `${m}：沒有錯誤 ${p.errs.join('|')}`);
const startFight = async host => { await host.click('[data-pstart]'); };
const dmgNow = (p, n) => p.evaluate(x => { window.__NWB.S.dmgType += x; }, n);

const intro = { hub: 1, notice: 1, hardDiff: 1 };
const LOCKED = { quest: { done: ['1-0', '1-0a', '1-1', '1-1u', '1-2', '1-2u', '1-3', '1-4', '1-5', '1-6', '2-1'] } };
const pickBoard = async (p, d) => { await toBoard(p); await p.click(`.hd-bar [data-diff="${d}"]`); await p.waitForTimeout(250); };
const boardSel = p => p.evaluate(() => { const b = document.querySelector('.hd-bar [data-diff].gold'); return b ? b.dataset.diff : null; });
const label = p => p.evaluate(() => { const e = document.querySelector('[data-rdiff-show]'); return e ? e.textContent : (document.querySelector('[data-rdiff].gold') || {}).textContent || ''; });
const res = p => p.evaluate(() => { const h = window.__LAST_HUNT; return h ? { diff: h.res.diff, result: h.res.result, party: h.res.party, hx: h.res.ht } : null; });
const nwOf = (p, seat) => p.evaluate(id => { const n = window.__FS['mg_scores/' + id].nw; return { hardWins: (n.stat || {}).hardWins || 0 }; }, idOf(seat));
const roomDoc = p => p.evaluate(() => window.__FS['mg_rooms/五年級3班_9號']);
const killAndWait = async (H, G) => { const m = await mon(G); await dmgNow(G, m.max * 2); await G.waitForTimeout(5500); await H.waitForTimeout(1500); };
const pair = async (b, hub, hostNw = {}, guestNw = {}) => [await open(b, hub, 9, { nw: Object.assign({ intro }, hostNw) }), await open(b, hub, 11, { nw: Object.assign({ intro }, guestNw) })];

(async () => {
  const b = await chromium.launch();
  {
    say('房間上鎖：4 個數字');
    const hub = makeHub(); const [H, G] = await pair(b, hub);
    await hostOpen(H); await H.waitForTimeout(500);
    await H.click('[data-recruit-toggle]'); await H.waitForTimeout(400);
    await H.click('[data-lock]'); await H.waitForTimeout(600);
    const pin = (await H.textContent('[data-pin]')).trim(), d = await roomDoc(H);
    ok(/^\d{4}$/.test(pin) && d.pin === pin && d.rc === false && !(await H.$('[data-recruit-toggle]')), `上鎖：房主看得到數字、徵召關掉（${pin}）`);
    if (process.argv[3] === 'shot') await H.screenshot({ path: path.join(OUT, 'nw72-lock-host.png') });
    await openRooms(G); const row = await rowOf(G, '同學9');
    ok(!!row && !!(await row.$('[data-locked]')), '列表有 🔒'); if (process.argv[3] === 'shot') await G.screenshot({ path: path.join(OUT, 'nw72-lock-list.png') });
    await G.click('[data-quick]'); await G.waitForTimeout(700);
    ok(!(await inRoom(G)) && !(await G.$('#nw-roompin')), '快速加入會跳過');
    await joinHost(G, '同學9'); await G.waitForSelector('#nw-roompin');
    await G.keyboard.type(pin === '1111' ? '2222' : '1111'); await G.keyboard.press('Enter'); await G.waitForFunction(() => /數字不對/.test((document.querySelector('[data-pinmsg]') || {}).textContent || ''));
    ok(!(await inRoom(G)), '打錯進不去，有講原因'); if (process.argv[3] === 'shot') await G.screenshot({ path: path.join(OUT, 'nw72-lock-ask.png') });
    await G.keyboard.press('Escape'); await G.waitForTimeout(300); ok(!(await G.$('#nw-roompin')), 'Esc 關掉視窗');
    await joinHost(G, '同學9'); await G.waitForSelector('#nw-roompin'); await G.keyboard.type(pin); await G.keyboard.press('Enter'); await G.waitForTimeout(1200);
    ok(await inRoom(G), '打對就進去'); await H.waitForTimeout(4500); ok((await roomDoc(H)).pin === pin, '心跳不會把鎖洗掉');
    await G.click('[data-act="leaveroom"]'); await H.click('[data-lock]'); await H.waitForTimeout(600);
    ok(!!(await H.$('[data-recruit-toggle]')) && (await roomDoc(H)).pin === '', '打開後徵召回來');
    await joinHost(G, '同學9'); await G.waitForTimeout(1200); ok(await inRoom(G), '打開後直接進得去');
    noErr(H, '房主'); noErr(G, '隊友'); await closeAll(hub);
  }
  if (process.env.TH_ONLY === 'lock') { await b.close(); process.exit(fails ? 1 : 0); }
  const max = {}; let card = null;
  for (const [room, own] of [['hard', 'normal'], ['normal', 'hard']]) {
    say(`房主選 ${room}、隊友自己的委託板選 ${own}`);
    const hub = makeHub(); const [H, G] = await pair(b, hub);
    await pickBoard(G, own); await pickBoard(H, room);
    await hostOpen(H); await H.waitForTimeout(600);
    ok((await roomDoc(H)).diff === room, `房間文件寫了房主的難度（${(await roomDoc(H)).diff}）`);
    ok(await joinHost(G, '同學9'), '隊友看得到房間'); await G.waitForTimeout(1200);
    const word = room === 'hard' ? '🔥 困難' : '一般';
    ok((await label(H)) === word && (await label(G)) === word, `兩邊等待室都標「${word}」（${await label(H)}／${await label(G)}）`);
    ok(await G.evaluate(() => !document.querySelector('[data-rdiff]')), '隊友沒有可以按的難度鈕');
    if (process.argv[3] === 'shot' && room === 'hard') { await G.screenshot({ path: path.join(OUT, `nw72-guest-${room}.png`) }); }
    const d0 = await roomDoc(H); card = { mk: d0.mk, rk: d0.rk, star: d0.star, lv: d0.lv };
    await startFight(H); await H.waitForTimeout(4800);
    const [mh, mg] = [await mon(H), await mon(G)];
    ok(mh && mg && mh.max === mg.max, `兩邊魔物最大血量相同（${mh && mh.max}／${mg && mg.max}）`);
    max[room] = mg.max;
    await killAndWait(H, G);
    const [rh, rg] = [await res(H), await res(G)];
    ok(rh && rg && rh.diff === room && rg.diff === room && rg.result === 'win', `結算兩邊都是房主的難度（${rh && rh.diff}／${rg && rg.diff}）`);
    const n = await nwOf(G, 11);
    ok(n.hardWins === (room === 'hard' ? 1 : 0), `隊友的困難勝場照房主（hardWins ${n.hardWins}）`);   // 第 4 章／循環看同一個 res.diff；這裡是秒殺、打字時間不到有效場，不會記進第 4 章
    ok((await boardSel(G)) === own, `打完後隊友委託板的難度沒被改（${await boardSel(G)}）`);
    ok((await boardSel(H)) === room, `房主委託板的難度維持 ${room}`);
    noErr(H, '房主'); noErr(G, '隊友'); await closeAll(hub);
  }
  ok(Math.abs(max.hard / max.normal - 1.5) < 0.02, `困難房的魔物血是一般房的 1.5 倍（${max.hard}／${max.normal}）`);

  {
    say('房主在等待室改難度，改完馬上出發');
    const hub = makeHub(); const [H, G] = await pair(b, hub);
    await hostOpen(H); await joinHost(G, '同學9'); await G.waitForTimeout(1200);
    ok((await label(G)) === '一般', '一開始是一般');
    await H.click('[data-rdiff="hard"]'); await G.waitForTimeout(800);
    ok((await label(G)) === '🔥 困難', `房主改了，隊友看得到（${await label(G)}）`);
    await H.click('[data-rdiff="normal"]'); await G.waitForTimeout(800);
    ok((await label(G)) === '一般', '改回一般，隊友跟著變');
    await H.click('[data-rdiff="hard"]'); await startFight(H); await H.waitForTimeout(4800);
    const [mh, mg] = [await mon(H), await mon(G)];
    ok(mh && mg && mh.max === mg.max && mg.max === max.hard, `改完立刻出發：兩邊都是困難血量（${mh && mh.max}／${mg && mg.max}）`);
    noErr(H, '房主'); noErr(G, '隊友'); await closeAll(hub);
  }

  {
    say('沒解鎖困難的隊友');
    const hub = makeHub(); const [H, G] = await pair(b, hub, {}, LOCKED);
    await pickBoard(H, 'hard'); await hostOpen(H); await H.waitForTimeout(600);
    await joinHost(G, '同學9'); await G.waitForTimeout(1500);
    ok(!(await inRoom(G)), '困難房：加入被擋');
    ok(/困難房間/.test(await G.evaluate(() => document.body.innerText)), '有講原因');
    ok((await memKeys(H, 9)).length === 1, '房間名單沒有他');
    await H.click('[data-rdiff="normal"]'); await H.waitForTimeout(500);
    await joinHost(G, '同學9'); await G.waitForTimeout(1500);
    ok(await inRoom(G), '房主改一般之後進得去');
    await H.click('[data-rdiff="hard"]'); await G.waitForTimeout(1500);
    ok(!(await inRoom(G)) && !!(await G.$('#nwbd-board')), '房主改成困難：他自己回到委託板');
    await H.waitForTimeout(800);
    ok((await memKeys(H, 9)).length === 1 && (await cnt(H)) === '1', '房主那邊的名單也拿掉他');
    noErr(H, '房主'); noErr(G, '隊友'); await closeAll(hub);
  }

  {
    say('舊版網頁開的房（沒有難度欄位）');
    const hub = makeHub(); const G = await open(b, hub, 11, { nw: { intro } });
    await pickBoard(G, 'hard');
    const t = Date.now(), base = { host: '同學9', cls: CLS, mk: 'coo', rk: 'grass', star: 1, state: 'open', lv: 1, n: 1, title: '', tn: 0, elite: null, t }; Object.assign(base, card);
    const mem = { name: '同學9', cls: CLS, chibi: { style: 1, hair: 2, skin: 1 }, ready: true, dmg: 0, j: 1, t };
    hub.put(`mg_rooms/${idOf(9)}`, base); hub.put(`mg_rooms/${idOf(9)}/members/${idOf(9)}`, mem);
    ok(await joinHost(G, '同學9'), '看得到舊房間'); await G.waitForTimeout(1200);
    ok((await inRoom(G)) && !(await label(G)), '舊房間不標難度');
    hub.put(`mg_rooms/${idOf(9)}`, Object.assign({}, base, { state: 'fighting', go: Date.now() + 1500, t: Date.now() })); await G.waitForTimeout(3800);
    const m = await mon(G);
    ok(m && m.max === max.hard, `照現在的方式：用隊友自己選的困難（${m && m.max}）`);
    noErr(G, '隊友'); await closeAll(hub);
  }

  await b.close();
  console.log(fails ? `\n${fails} 項失敗` : '\n全部通過'); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
