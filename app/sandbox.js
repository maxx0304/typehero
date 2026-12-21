/* 測試版帳號（docs/TEACHER-SANDBOX.md）：只有網址帶 ?sandbox=1 時，app/main.js 才動態載入這檔並交給 boot() 啟動。
   做的事：橫幅 → 確認是已登入的老師（admin app＋mg_admins/{uid}）→ 讀老師設定 → 以「測試版帳號」直接進新世界 → 🧪 面板與 console 輔助。
   不寫任何資料：svc/fb.js 在測試模式把所有寫入擋掉；存檔只在記憶體版 localStorage（config/sandbox.js）。 */
import { SANDBOX_NAME, SANDBOX_ID, SANDBOX_FLAGS, ALL_STAGES, memoryStorageOk } from '../config/sandbox.js';
import { fb } from '../svc/fb.js';
import { blocked } from '../svc/sandbox-gate.js';
import * as P from '../svc/paths.js';
import { adminAuth, adminDb, onAuthStateChanged } from '../oldworld/fb.js';
import { paintWho } from '../oldworld/profile.js';
import { ME, S } from '../oldworld/state.js';
import { show, toast, escHtml } from '../oldworld/ui.js';
import { buildSandboxNw } from './sandbox-seed.js';
import { installGive, applyGive } from './sandbox-helpers.js';
import { MAT_INFO } from '../data/mats.js';

const el = (/** @type {string} */ html) => { const d = document.createElement('div'); d.innerHTML = html; const n = /** @type {HTMLElement} */ (d.firstElementChild); document.body.appendChild(n); return n; };

function banner() {
  el(`<div id="sb-banner" role="status" style="position:fixed;top:0;left:50%;transform:translateX(-50%);z-index:9999;pointer-events:none;background:#FFEBD3;color:#7a2e00;border:2px solid #e08a3c;border-top:0;border-radius:0 0 10px 10px;padding:3px 14px;font:700 13px/1.5 system-ui,sans-serif;white-space:nowrap">🧪 ${SANDBOX_NAME}・測試模式：資料不會存、不會進排行${memoryStorageOk ? '' : '（本機存檔沒隔離）'}</div>`);
}

/** 第一次的登入狀態（admin app，跟教師頁同一份）；8 秒沒回當沒登入 */
function firstUser() {
  return new Promise(res => {
    let done = false; const fin = (/** @type {any} */ u) => { if (!done) { done = true; res(u); } };
    setTimeout(() => fin(null), 8000);
    onAuthStateChanged(adminAuth, u => fin(u));
  });
}
async function isTeacher() {
  const u = /** @type {any} */ (await firstUser());
  if (!u || u.isAnonymous) return false;
  try { return (await fb.get(adminDb, P.adminDoc(u.uid))).exists(); } catch (e) { console.warn('讀 mg_admins 失敗', e); return false; }
}
function denied() {
  show('screen-login', false);
  el(`<div id="sb-denied" style="position:fixed;inset:0;z-index:9990;display:grid;place-items:center;background:#FBF1DE;color:#1e293b;font:16px/1.7 system-ui,sans-serif;padding:16px">
    <div style="max-width:460px;background:#FFF8EC;border:3px solid #e08a3c;border-radius:12px;padding:22px 24px">
      <div style="font-size:1.3em;font-weight:900;margin-bottom:6px">🧪 ${SANDBOX_NAME}</div>
      <p>這是老師的測試入口，要先在<b>教師管理頁</b>用老師帳號登入，再按「🧪 ${SANDBOX_NAME}」進來。</p>
      <p style="margin-top:12px"><a href="teacher.html">到教師管理頁</a>　｜　<a href="index.html">回遊戲首頁</a></p></div></div>`);
}

const nwOf = () => S.NWG && S.NWG.nw;
/** 改完存檔：回村莊讓畫面重畫（存檔只寫記憶體，下一次存檔時一起寫） */
function refresh() { const hub = /** @type {HTMLElement|null} */ (document.querySelector('[data-act="hub"]')); if (hub) hub.click(); else if (S.NWG && S.NWG.isOpen()) toast('改好了，回村莊就會看到', 2400); }

/** 快進打贏 n 場：草原 ★1 的假戰果，跟瀏覽器測試的 finishHunt 一樣 */
function win(n = 1) {
  if (!nwOf()) return '還沒進新世界';
  n = Math.max(1, Math.min(200, Math.floor(+n) || 1));
  for (let i = 0; i < n; i++) S.NWG.finishHunt({ rk: 'grass', mk: 'coo', star: 1, result: 'win', secs: 60, accuracy: 0.95, answered: 20, dodgeOk: 0, dodgeAll: 0, defOk: 0, defAll: 0, maxCombo: 5, flags: {}, tier: 'B', weapon: 'dagger', valid: true, lvAcc: true, live: 60, fEff: 1, t0: Date.now() });
  refresh(); return `打贏 ${n} 場（共 ${nwOf().hunts} 場）`;
}

const FLAG_ROWS = [
  { k: 'stages', t: '所有區域', on: () => !!SANDBOX_FLAGS.__NW_STAGES__, set: (/** @type {boolean} */ v) => { SANDBOX_FLAGS.__NW_STAGES__ = v ? ALL_STAGES.slice() : undefined; SANDBOX_FLAGS.__NW_LVGATE__ = v ? false : undefined; } },
  { k: 'diff', t: '困難', on: () => SANDBOX_FLAGS.__NW_DIFFICULTY__ !== false, set: (/** @type {boolean} */ v) => { SANDBOX_FLAGS.__NW_DIFFICULTY__ = v; } },
  { k: 'enh', t: '強化 +10', on: () => SANDBOX_FLAGS.__NW_ENH__ !== false, set: (/** @type {boolean} */ v) => { SANDBOX_FLAGS.__NW_ENH__ = v; } }
];
const GIVES = /** @type {Record<string, () => string|null>} */ ({
  coins: () => applyGive(nwOf(), 'coins', '', 10000),
  exp: () => applyGive(nwOf(), 'exp', '', 1000),
  mats: () => { const nw = nwOf(); Object.keys(MAT_INFO).filter(id => !id.startsWith('bp_') && !id.startsWith('ust_')).forEach(id => applyGive(nw, 'mat', id, 20)); return '每種材料 +20'; },
  ust: () => { const nw = nwOf(); Object.keys(MAT_INFO).filter(id => id.startsWith('ust_')).forEach(id => applyGive(nw, 'mat', id, 20)); return '每種通用材料 +20'; },
  stone: () => applyGive(nwOf(), 'item', 'protectStone', 5)
});

function panel() {
  const btn = 'style="background:#FFF8EC;color:#1e293b;border:2px solid #c9a46a;border-radius:6px;padding:2px 8px;margin:2px;font:700 12px system-ui,sans-serif;cursor:pointer"';
  const box = el(`<div id="sb-panel" style="position:fixed;left:8px;bottom:8px;z-index:9998;font:12px/1.5 system-ui,sans-serif;color:#1e293b">
    <button data-sb="toggle" ${btn} aria-expanded="false">🧪 測試</button>
    <div data-sb-body class="hidden" style="margin-top:4px;width:240px;background:#FFEBD3;border:2px solid #e08a3c;border-radius:10px;padding:8px">
      <div style="font-weight:900;margin-bottom:4px">🧪 ${escHtml(SANDBOX_NAME)}</div>
      <div><button data-sb="reset" ${btn}>重設存檔</button></div>
      <div data-sb-flags></div>
      <div>給：<button data-sb-give="coins" ${btn}>字元</button><button data-sb-give="exp" ${btn}>經驗</button><button data-sb-give="mats" ${btn}>材料</button><button data-sb-give="ust" ${btn}>通用材料</button><button data-sb-give="stone" ${btn}>保護石</button></div>
      <div>HR <input data-sb-hr type="number" min="1" max="50" value="50" style="width:52px;background:#FFF8EC;color:#1e293b;border:1px solid #c9a46a"> <button data-sb="hr" ${btn}>設定</button></div>
      <div>打贏 <input data-sb-n type="number" min="1" max="200" value="10" style="width:52px;background:#FFF8EC;color:#1e293b;border:1px solid #c9a46a"> 場 <button data-sb="win" ${btn}>快進</button></div>
      <div style="margin-top:4px;color:#7a2e00">更多：F12 console 輸入 giveHelp()</div></div></div>`);
  const body = /** @type {HTMLElement} */ (box.querySelector('[data-sb-body]'));
  const paintFlags = () => { /** @type {HTMLElement} */ (box.querySelector('[data-sb-flags]')).innerHTML = FLAG_ROWS.map(f => `<label style="margin-right:6px;white-space:nowrap"><input type="checkbox" data-sb-flag="${f.k}"${f.on() ? ' checked' : ''}> ${f.t}</label>`).join(''); };
  paintFlags();
  box.addEventListener('change', e => {
    const t = /** @type {HTMLInputElement} */ (e.target), f = FLAG_ROWS.find(x => x.k === t.dataset.sbFlag);
    if (f) { f.set(t.checked); paintFlags(); refresh(); toast(`${f.t}：${t.checked ? '開' : '關'}`, 1800); }
  });
  box.addEventListener('click', e => {
    const b = /** @type {HTMLElement|null} */ (/** @type {HTMLElement} */ (e.target).closest('[data-sb],[data-sb-give]')); if (!b) return;
    const act = b.dataset.sb, g = b.dataset.sbGive;
    if (act === 'toggle') { const open = body.classList.toggle('hidden') === false; b.setAttribute('aria-expanded', String(open)); return; }
    if (act === 'reset') { location.reload(); return; }
    if (!nwOf()) { toast('還沒進新世界', 2000); return; }
    let msg = null;
    if (g && GIVES[g]) msg = GIVES[g]();
    else if (act === 'hr') msg = applyGive(nwOf(), 'hr', '', +(/** @type {HTMLInputElement} */ (box.querySelector('[data-sb-hr]')).value));
    else if (act === 'win') { toast(win(+(/** @type {HTMLInputElement} */ (box.querySelector('[data-sb-n]')).value)), 2400); return; }
    if (msg) { refresh(); toast('✅ ' + msg, 2000); }
  });
}

/** @param {(d: any) => void} applyConfig oldworld/boot.js 傳進來（不 import boot.js，免得加進循環依賴） */
export async function startSandbox(applyConfig) {
  banner();
  if (!(await isTeacher())) { denied(); return; }
  S.ONLINE = true;
  fb.onSnap(adminDb, P.settingsDoc(), snap => applyConfig(snap.exists() ? snap.data() : {}), err => console.warn('讀老師設定失敗', err));
  /* 預設存檔放進記憶體版 localStorage；雲端那份（mg_scores/sandbox）讀取被擋，所以 load() 一定用這份 */
  try { localStorage.setItem(P.LS.nwSave(SANDBOX_ID), JSON.stringify(buildSandboxNw(SANDBOX_NAME))); } catch (e) { console.warn(e); }
  Object.assign(ME, { className: '', seat: '', name: SANDBOX_NAME, typed: SANDBOX_NAME, docId: SANDBOX_ID, practice: true });
  S.MY_HIST = { name: SANDBOX_NAME, tier: 'B', plays: 9, tutorialDone: true, talentIntroDone: true, punctDone: true, bestLevel: 10, bestScore: 20, scoreVer: 2 };
  show('screen-login', false); paintWho();
  installGive(window, nwOf, refresh);
  /** @type {any} */ (window).sandbox = { win, blocked, reset: () => location.reload(), name: SANDBOX_NAME };
  panel();
  await S.NWG.enter();
}
