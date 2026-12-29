/* 為什麼有這個檔：測試與截圖要用「所有學生可進的系統都開、各部位各品質都有裝備」的同一份存檔，
   不要每支測試自己造半開的存檔（老師 2026-12-22：「測試存檔要全開，要不然你怎麼測試」）。
   用法與欄位見同資料夾 README.md。存檔走真的 normalizeNw 整理，所以欄位不合法會被丟掉（fixture-full.test.js 會驗）。
   fullOpenSave／emptySave／lateGameSave 是 async（要讀 data/*.js 的 ESM 表）；seedPage 在頁面載入前注入；openGame 把登入到進村莊一次做完。 */
const fs = require('fs'), path = require('path'), { pathToFileURL } = require('url');
const ROOT = path.join(__dirname, '../../..'), MOCK = path.join(__dirname, '../mock') + '/';
const imp = rel => import(pathToFileURL(path.join(ROOT, rel)).href);
const CLASS = '五年級3班', SEAT = 5, ID = CLASS + '_' + SEAT + '號';
const COLORS = ['gray', 'green', 'blue', 'purple', 'orange', 'gold'];
const NOTICE_ID = /export const NOTICES = \[\s*\{ id: '([^']+)'/.exec(fs.readFileSync(path.join(ROOT, 'data/notices.js'), 'utf8'))[1];

/* 各部位每種品質用哪一件（沒有那個品質的版本就硬指定顏色：存檔認得六色，只是遊戲裡還拿不到，畫面照樣要能顯示） */
const BASE = {
  weapon: { gray: 'w_dagger', green: 'w_staff', blue: 'flame_dagger', purple: 'w_bow', orange: 'flame_dagger', gold: 'w_crossbow' },
  helm: { gray: 'cloth_hat', green: 'coo_hat', blue: 'shroom_cap', purple: 'coo_hat', orange: 'shroom_cap', gold: 'coo_hat' },
  armor: { gray: 'cloth_vest', green: 'frog_vest', blue: 'wolf_mail', purple: 'frog_vest', orange: 'wolf_mail', gold: 'frog_vest' },
  gloves: { gray: 'cloth_gloves', green: 'coo_gloves', blue: 'coo_gloves', purple: 'coo_gloves', orange: 'cloth_gloves', gold: 'coo_gloves' },
  boots: { gray: 'cloth_shoes', green: 'frog_boots', blue: 'frog_boots', purple: 'frog_boots', orange: 'cloth_shoes', gold: 'frog_boots' }
};
/* 現在真的會掉的裝備（data/gear-loot.js LOOT_GEAR，灰以外的品質各取一件） */
const LOOT = {
  weapon: { green: 'coo_dagger', blue: 'frog_bow', purple: 'shroom_staff', orange: 'frog_crossbow', gold: 'wolf_bow' },
  helm: { green: 'frog_g_hat', blue: 'coo_f_hat', purple: 'shroom_f_hat', orange: 'wolf_f_hat', gold: 'coo_f_hat' },
  armor: { green: 'coo_g_vest', blue: 'shroom_g_vest', purple: 'coo_f_vest', orange: 'shroom_f_vest', gold: 'coo_f_vest' },
  gloves: { green: 'shroom_g_gloves', blue: 'frog_g_gloves', purple: 'coo_f_gloves', orange: 'wolf_f_gloves', gold: 'wolf_f_gloves' },
  boots: { green: 'coo_g_boots', blue: 'shroom_g_boots', purple: 'coo_f_boots', orange: 'wolf_f_boots', gold: 'coo_f_boots' }
};
/* 各部位的詞條偏好（前綴 P、後綴 S）：orange 武器一定有冰凍＋燒傷，防具含減傷類（堅固、厚甲） */
const PREF = {
  weapon: { P: ['atk', 'crit', 'atk_pct', 'first'], S: ['freeze', 'burn', 'leech', 'dodge'] },
  helm: { P: ['def', 'hp', 'def_pct', 'barrier'], S: ['exp', 'recover', 'coin', 'recoup'] },
  armor: { P: ['def', 'def_pct', 'hp', 'hp_pct'], S: ['cleanse', 'counter', 'guard', 'avoid_hit'] },
  gloves: { P: ['atk', 'crit', 'def', 'hp'], S: ['burn', 'freeze', 'shield', 'guard'] },
  boots: { P: ['def', 'def_pct', 'hp', 'hp_pct'], S: ['dodge', 'avoid_hit', 'cleanse', 'coin'] }
};
const SLOTS = { gray: 0, green: 1, blue: 2, purple: 3, orange: 4, gold: 4 };   // 同 core/gear/affix-roll.js SLOTS_BY_COLOR（normalizeNw 會把沒滿的補滿，所以空槽只有灰色）
const TIER = { gray: 0, green: 0, blue: 1, purple: 2, orange: 3, gold: 3 };

async function build(o) {
  const { AFFIX } = await imp('data/affixes.js'), { ITEM_DEFS } = await imp('data/shop.js'), { WORD_ROWS } = await imp('data/words.js'), { REGIONS, ZONE_STAR_MAX } = await imp('data/regions.js'), { MAT_INFO } = await imp('data/mats.js'), { MAIN_QUEST_ROWS, TESTER_MISSION_ROWS } = await imp('data/quests.js'), { MONSTERS } = await imp('data/monsters.js');
  const af = (slot, c, i) => {   // 確定性詞條：P／S 各一半（4＝2P2S、3＝2P1S、2＝1P1S、1＝1P），v 取該階區間中間值
    const n = SLOTS[c], nP = Math.ceil(n / 2), nS = n - nP, pick = (g, cnt) => { const L = PREF[slot][g], out = []; for (let j = 0; out.length < cnt && j < L.length * 2; j++) { const k = L[(i + j) % L.length]; if (!out.includes(k)) out.push(k); } return out; };
    return [...pick('P', nP), ...pick('S', nS)].map(k => {
      const a = AFFIX[k], t = Math.max(0, Math.min(3, TIER[c] - (i % 3 === 2 ? 1 : 0))), [lo, hi] = a.t[t], f = 10 ** a.dec, v = Math.round(((lo + hi) / 2) * f) / f;
      return { k, v };
    });
  };
  const gear = [], t0 = 1700000000000;
  const add = (slot, c, p, extra = {}) => { const i = gear.length, it = { id: `fx_${slot}_${c}_${i}`, k: BASE[slot][c], c, p, t: t0 + i, ...extra }; if (SLOTS[c]) it.af = af(slot, c, i); gear.push(it); return it.id; };
  const eq = { weapon: null, helm: null, armor: null, gloves: null, boots: null };
  /* 初心武器（灰、不可有詞條）與各品質武器；強化 +0～+10 都有 */
  gear.push({ id: 'g0', k: 'w_' + (o.starter || 'dagger'), c: 'gray', p: 0, t: 1, s: 1 });
  const P = [0, 3, 5, 7, 10, 2, 6, 8, 4, 9, 1];
  COLORS.forEach((c, n) => { const id = add('weapon', c, P[n]); if (c === 'orange') eq.weapon = id; });
  add('weapon', 'purple', 6, { k: 'flame_dagger' }); add('weapon', 'blue', 0, { k: 'flame_dagger' }); add('weapon', 'gold', 8, { k: 'flame_dagger' });
  /* 四個防具部位：每品質各一件，強化跨 0～10；已穿的選有詞條、有強化的 */
  const wear = { helm: 'purple', armor: 'orange', gloves: 'blue', boots: 'purple' };
  ['helm', 'armor', 'gloves', 'boots'].forEach((s, si) => COLORS.forEach((c, n) => { const id = add(s, c, P[(n + si * 2) % P.length]); if (wear[s] === c) eq[s] = id; }));
  /* 重複件（可分解）：每部位 3 件灰、1 件綠，+0 */
  ['weapon', 'helm', 'armor', 'gloves', 'boots'].forEach(s => { for (let j = 0; j < 3; j++) add(s, 'gray', 0); add(s, 'green', 0); });
  ['weapon', 'helm', 'armor', 'gloves', 'boots'].forEach((s, si) => COLORS.slice(1).forEach((c, n) => add(s, c, P[(n + si * 3 + 1) % P.length], { k: LOOT[s][c] })));
  if (o.maxGear) gear.forEach(g => { if (!g.s) g.p = 10; });
  const mats = {}, bp = [], items = {}, zone = {};
  Object.keys(MAT_INFO).forEach(k => { if (k.startsWith('bp_')) bp.push(k); else mats[k] = 99; });   // 圖紙是 nw.bp 陣列，材料與強化石（ust_）是 nw.mats
  Object.keys(ITEM_DEFS).forEach(k => { items[k] = 30; });   // 回復藥、保護石、改名卡…
  Object.entries(REGIONS).forEach(([k, r]) => { if (!r.wip) zone[k] = ZONE_STAR_MAX; });
  const dex = {}; Object.keys(MONSTERS).forEach(k => { dex[k] = 60; });
  const nw = {
    v: 1, savedAt: 5, look: { style: 1, hair: 2, skin: 1 }, starter: o.starter || 'dagger', swaps: 3, hunts: 120,
    hr: o.hr, hrExp: 0, stars: 20, coins: o.coins, mats, bp, zone, dex, items, words: WORD_ROWS.filter(w => !w.price && w.wip !== '3q').map(w => w.id), tm: Object.fromEntries(TESTER_MISSION_ROWS.map(m => [m.id, 1])), nameSet: 1, nameNote: 1, starterPack: 1, giftedEarly: true, questV: 1,
    quest: { done: MAIN_QUEST_ROWS.filter(q => !q.side4).map(q => q.id) },   // 主線全完成：含 1-7，困難模式解鎖；第 4 章（段 '3q'）留著沒做
    gearV: 1, gear, eq, forge: { made: 20, ups: 40, top: 5, gift: 0 },
    intro: { hub: 1, notice: 1, forge: 1, storage: 1, shop: 1 }, tut: { dodge: 1, defend: 1, attack: 1 }, seenNotice: NOTICE_ID, seenNews: 0, seenEv: {},
    ev: {}, mail: {}, unlV: 0
  };
  return nw;
}

/** 全開存檔（含 nw 欄位的整份 nw 物件）。opts：hr（預設 25）、coins、starter、maxGear、nw（淺合併覆蓋）。回傳前已走過真的 normalizeNw。 */
async function fullOpenSave(opts = {}) {
  const o = Object.assign({ hr: 25, coins: 500000 }, opts), nw = await build(o);
  const { normalizeNw } = await imp('core/save/normalize.js');
  return normalizeNw(Object.assign(nw, o.nw || {}));
}
/** 新手存檔：剛選完初心武器，什麼都還沒開（等級 1、1 件裝備、沒有材料）。 */
async function emptySave(opts = {}) {
  const { normalizeNw } = await imp('core/save/normalize.js');
  return normalizeNw(Object.assign({ v: 1, savedAt: 5, look: { style: 1, hair: 2, skin: 1 }, starter: 'dagger', quest: { done: ['1-0', '1-0a'] }, items: { potion: 3 }, intro: { hub: 1, notice: 1 }, nameSet: 1, nameNote: 1, starterPack: 1, giftedEarly: true, seenNotice: NOTICE_ID }, opts.nw || {}));
}
/** 後期存檔：等級 50、字元一千萬、所有裝備都 +10。 */
async function lateGameSave(opts = {}) { return fullOpenSave(Object.assign({ hr: 50, coins: 10000000, maxGear: true }, opts)); }

const HOUR = 3600000, DAY = 86400000;
/** 伺服器端種子：存檔文件＋未讀信 2 封＋公告 2 則＋進行中的運動會與排名活動。可用 extra 再加。 */
function seedDocs(nw, opts = {}) {
  const now = Date.now(), d = {};
  d['mg_scores/' + ID] = { className: CLASS, seat: SEAT, name: '小明', bestLevel: 10, bestScore: 20, scoreVer: 2, plays: 9, tutorialDone: true, talentIntroDone: true, punctDone: true, tier: 'B', balanceVer: 3, nw };
  if (opts.unread !== false) {
    const mail = (title, items) => ({ aud: ['all'], title, body: '測試信件', items, from: '老師', sendAt: now - 1000, expireAt: 0, t: now - 1000, src: 'manual' });
    d['mg_mail/fx1'] = mail('測試信：字元補給', [{ type: 'coins', n: 100 }]); d['mg_mail/fx2'] = mail('測試信：藥水', [{ type: 'potion', n: 3 }]);
    d['mg_news/fx_n1'] = { title: '電腦課要換位子', body: '下週一起，\n請照新座位表坐。', pin: false, t: now - 3 * HOUR };
    d['mg_news/fx_p1'] = { title: '打字比賽報名', body: '到老師那裡報名', pin: true, t: now - 2 * DAY };
  }
  if (opts.events !== false) {
    d['mg_events/fx_sports'] = { type: 'sports', title: '全校運動會', desc: '打贏魔物累積場數！', startAt: now - HOUR, endAt: now + 10 * DAY, cls: [], mk: '', minStar: 1,
      stages: [{ n: 5, items: [{ type: 'gearbox', key: 'green' }] }, { n: 10, items: [{ type: 'gearbox', key: 'blue' }] }, { n: 15, items: [{ type: 'gearbox', key: 'purple' }] }, { n: 30, items: [{ type: 'gearbox', key: 'orange' }] }] };
    d['mg_events/fx_rank'] = { type: 'ranking', metric: 'kills', title: '擊殺王', desc: '', startAt: now - HOUR, endAt: now + 3 * DAY, cls: [] };
  }
  return Object.assign(d, opts.seed || {});
}

/** 在頁面載入前注入：假資料庫、存檔、關掉教學／禮物彈窗、換成預編 CSS 與假 Firebase。opts：seed、unread、events、stages（覆寫 __NW_STAGES__，預設不設＝照正式 OPEN_STAGES）、intro、flags（額外 window.__ 旗標）。 */
async function seedPage(page, nw, opts = {}) {
  const { sha256Hex } = await imp('nw-access.js'), hash = await sha256Hex('Test-Pass_9!x'), css = require('../tw.js')(opts.out || require('os').tmpdir());
  await page.addInitScript(a => {
    if (a.stages) window.__NW_STAGES__ = a.stages;
    window.__BOARD_ROT__ = false; window.__FS = a.s; window.__RULES = true; localStorage.clear(); localStorage.setItem('mg_nw_fast', '1');
    window.__NW_CODE_HASH__ = a.hash; localStorage.setItem('mg_nw_code', a.hash); window.__NW_NOGIFT__ = true; if (!a.intro) window.__NW_NOINTRO__ = true;
    Object.assign(window, a.flags || {}); window.confetti = () => {}; window.html2canvas = async () => document.createElement('canvas');
  }, { s: seedDocs(nw, opts), hash, stages: opts.stages, intro: opts.intro, flags: opts.flags });
  await page.route('**/*', r => {
    const u = r.request().url();
    if (u.startsWith('http://localhost') || u.startsWith('http://127.0.0.1')) return r.continue();
    if (u.includes('cdn.tailwindcss.com')) return r.fulfill({ contentType: 'application/javascript', body: `const s=document.createElement('style');s.textContent=${JSON.stringify(css)};document.head.appendChild(s);` });
    const m = u.includes('firebase-app') ? 'app.js' : u.includes('firebase-auth') ? 'auth.js' : u.includes('firebase-firestore') ? 'fs.js' : null;
    if (m) return r.fulfill({ contentType: 'application/javascript', body: fs.readFileSync(MOCK + m, 'utf8') });
    return r.abort();
  });
}
/** 登入到進村莊（lobby:true 停在大廳、不進新世界）。page.errs 收 pageerror 與 console error。opts.preset：'full'（預設）｜'empty'｜'late'。 */
async function openGame(browser, opts = {}) {
  const p = await browser.newPage({ viewport: opts.viewport || { width: 1200, height: 900 } });
  p.errs = []; p.on('dialog', d => d.accept());
  p.on('pageerror', e => p.errs.push('pageerror: ' + e.message));
  p.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) p.errs.push('console: ' + m.text()); });
  const nw = await ({ full: fullOpenSave, empty: emptySave, late: lateGameSave }[opts.preset || 'full'])(opts); if (opts.stages && !opts.stages.includes('3q')) { delete nw.hard; delete nw.loop; }   // 段沒開的存檔本來沒有這兩個鍵
  await seedPage(p, nw, opts);
  await p.goto((process.env.TH_BASE || 'http://localhost:8765') + '/index.html'); await p.waitForTimeout(1300);
  await p.selectOption('#in-grade', '五年級'); await p.selectOption('#in-class', '3班'); await p.fill('#in-seat', String(SEAT)); await p.waitForTimeout(900);
  await p.click('#btn-enter'); await p.waitForTimeout(1000);
  if (!opts.lobby) { await p.click('#nw-door'); await p.waitForTimeout(1200); }
  return p;
}
module.exports = { fullOpenSave, emptySave, lateGameSave, seedPage, seedDocs, openGame, ID, CLASS, NOTICE_ID };
