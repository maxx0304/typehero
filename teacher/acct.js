// 教師頁的學生密碼管理（docs/SPEC-ACCOUNT.md §8）：開放班級與收緊開關、按班發設定碼、重設、學年清空、學生表的「密碼」欄。
// 為什麼獨立一檔：旗標關著時兩個分頁要跟原本一模一樣，所有判斷收在這裡；老師看不到任何人的密碼與答案。
import { db, fb } from './fb.js';
import * as P from '../svc/paths.js';
import * as FLAGS from '../config/flags.js';
import * as A from '../svc/account.js';
import { clsShort } from './nw.js';
import { $, esc, fmtT, log, ask, modal, toast, errText } from './util.js';

/* 舊快取的 svc/paths.js 沒有帳號的集合名（快取規則 R6）：當成沒開，不要讓分頁壞在呼叫不存在的函式 */
export const acctOn = () => typeof P.accountsCol === 'function' && FLAGS.flag('__NW_ACCOUNT__', !!FLAGS.ACCOUNT_ON);
const seatId = (cls, seat) => `${cls}_${seat}號`;
const stateText = a => (!a ? '未設' : a.rt ? `重設過（${fmtT(a.rt.toMillis ? a.rt.toMillis() : a.rt)}）` : '已設');

async function reset(id, label) {
  if (!await ask('重設密碼？', `<p><b>${esc(label)}</b> 現在的密碼和問題會作廢，換一個新的設定碼。遊戲進度不會動。</p><p class="dim">新的設定碼要交給他本人。在他重新設好以前，這個座號沒有保護。</p>`, '重設')) return '';
  const code = await A.resetAccount(db, id, b => log('重設密碼', id, label, b));
  await modal({ title: '新的設定碼', html: `<p>${esc(label)}</p><p style="font-size:32px;font-weight:900;letter-spacing:.2em" data-newcode>${esc(code)}</p><p class="dim">之後也可以在「設定」的班級清單裡再看到。</p>` });
  return code;
}

/** 學生分頁用。旗標關著回 null。 */
export async function acctStudents() {
  if (!acctOn()) return null;
  let data = { accounts: {}, codes: {} };
  const load = async () => { try { data = await A.listAccounts(db); } catch (e) { toast('讀不到密碼資料：' + errText(e), true); } };
  await load();
  const of = s => data.accounts[s.id];
  return {
    col: ['pw', '密碼'], quick: ['nopw', '還沒設密碼'],
    has: s => !!of(s),
    sortVal: s => (of(s) ? 1 : 0),
    cell: s => `<td data-pw>${esc(stateText(of(s)))}</td>`,
    kv: s => `<b>密碼</b><span data-pwstate>${esc(stateText(of(s)))}</span>`,
    btn: s => (of(s) ? '<button class="px-btn" data-act="pwreset">🔑 重設密碼</button>' : ''),
    async reset(s) { if (await reset(s.id, `${clsShort(s.className)}・${s.seat}號${s.name ? ' ' + s.name : ''}`)) await load(); }
  };
}

/* 列印裁條：只有班級座號與設定碼，不放姓名（紙條掉在地上也對不到人） */
function printSlips(cls, rows) {
  const w = window.open('', '_blank');
  if (!w) { toast('瀏覽器擋住了新視窗，請允許彈出視窗再按一次', true); return; }
  w.document.write(`<!doctype html><meta charset="utf-8"><title>設定碼</title><style>body{font-family:sans-serif;margin:12px}div{display:inline-block;width:46%;border:1px dashed #000;padding:10px;margin:0;page-break-inside:avoid}b{font:900 26px monospace;letter-spacing:.2em}</style>${rows.map(r => `<div>${esc(clsShort(cls))} ${r.seat} 號<br>設定碼 <b>${esc(r.code)}</b><br><small>只能用一次，不要給別人看。</small></div>`).join('')}`);
  w.document.close(); w.focus(); w.print();
}

/** 設定分頁最上面的「學生密碼」區塊。 */
export async function mountAcctSettings(el, scores, sizes) {
  if (!acctOn()) return;
  const host = document.createElement('div');
  host.setAttribute('data-acct', '');
  const h2 = el.querySelector('h2');
  (h2 && h2.nextElementSibling ? h2.nextElementSibling : el.lastElementChild).after(host);
  let cfg = {};
  try { const s = await fb.get(db, P.settingsDoc()); cfg = s.exists() ? s.data() : {}; }
  catch (e) { host.innerHTML = `<div class="note bad">讀不到密碼設定：${esc(errText(e))}</div>`; return; }
  const fromCfg = (cfg.grades || []).flatMap(g => (cfg.classes || []).map(c => g + c));
  const open = Array.isArray(cfg.acctClasses) ? cfg.acctClasses : [];
  const list = [...new Set([...fromCfg, ...scores.map(s => s.className), ...open.filter(c => c !== '*')].filter(Boolean))].sort((a, b) => clsShort(a) < clsShort(b) ? -1 : 1);
  host.innerHTML = `<h3>🔑 學生密碼</h3><div class="px-panel in">
    <p style="margin:0 0 6px">打勾的班級，登入時要密碼。老師看不到任何人的密碼和問題答案。</p>
    <p style="margin:0 0 6px"><b>順序</b>：開放時先勾班級、發設定碼，試過沒問題再打開「收緊」。要停用時先<b>關掉收緊</b>，再取消班級。</p>
    <label class="chk"><input type="checkbox" data-acct-all ${open.includes('*') ? 'checked' : ''}> 全校</label>
    <div class="tscroll" style="max-height:40vh"><table class="tbl"><thead><tr><th>開放</th><th>班級</th><th>設定碼與密碼狀態</th></tr></thead><tbody>${list.map(c => `<tr>
      <td><input type="checkbox" data-acct-cls="${esc(c)}" ${open.includes(c) ? 'checked' : ''} aria-label="開放 ${esc(clsShort(c))}"></td><td>${esc(clsShort(c))}（${esc(c)}）</td>
      <td><button class="px-btn sm" data-acct-open="${esc(c)}">這班的清單</button> <button class="px-btn sm danger" data-acct-clear="${esc(c)}">清空這班（換學年）</button></td></tr>`).join('') || '<tr><td colspan="3" class="dim">還沒有班級資料</td></tr>'}</tbody></table></div>
    <label class="chk" style="margin-top:8px"><input type="checkbox" data-acct-enforce ${cfg.acctEnforce ? 'checked' : ''}> 收緊：有密碼的座號，只有本人能改存檔（要先把新的安全規則貼到主控台）</label>
    <div class="row" style="margin-top:8px"><button class="px-btn gold" data-acct-save>儲存密碼設定</button></div></div>`;

  let enforced = !!cfg.acctEnforce, saved = open.slice();
  $('[data-acct-save]', host).addEventListener('click', async () => {
    const all = $('[data-acct-all]', host).checked;
    const acctClasses = all ? ['*'] : [...host.querySelectorAll('[data-acct-cls]')].filter(i => i.checked).map(i => i.dataset.acctCls);
    const acctEnforce = $('[data-acct-enforce]', host).checked;
    /* 收緊還開著就把班級拿掉，那班設過密碼的人會以匿名身分被規則擋住、存不了檔 */
    const dropped = !acctClasses.includes('*') && saved.some(c => !acctClasses.includes(c));
    if (dropped && (acctEnforce || enforced)) { toast('請先只關掉「收緊」按儲存，再取消班級', true); return; }
    if (acctEnforce && !enforced && !await ask('打開收緊？', '<p>打開後，有密碼的座號只有本人能改存檔。</p><p class="warn">新的安全規則要已經貼到 Firebase 主控台才有作用。</p>', '打開')) return;
    try { await fb.set(db, P.settingsDoc(), { acctClasses, acctEnforce }, { merge: true }); }
    catch (e) { toast('儲存失敗：' + errText(e), true); return; }
    enforced = acctEnforce; saved = acctClasses;
    await log('改密碼設定', P.settingsDoc(), `開放：${acctClasses.map(c => c === '*' ? '全校' : clsShort(c)).join('、') || '沒有'}；收緊：${acctEnforce ? '開' : '關'}`);
    toast('已儲存');
  });

  host.addEventListener('click', async e => {
    const o = e.target.closest('[data-acct-open]'), x = e.target.closest('[data-acct-clear]');
    try {
      if (o) await classModal(o.dataset.acctOpen, scores, sizes);
      if (x) await clearClass(x.dataset.acctClear);
    } catch (er) { toast('失敗：' + errText(er), true); }
  });
}

async function classModal(cls, scores, sizes) {
  let data = await A.listAccounts(db);
  const known = Math.max(0, +sizes[cls] || 0, ...scores.filter(s => s.className === cls).map(s => s.seat));
  const rows = n => Array.from({ length: n }, (_, i) => ({ seat: i + 1, id: seatId(cls, i + 1) }));
  await modal({ title: `${clsShort(cls)} 的密碼清單`, wide: true, buttons: [{ id: 'close', label: '關閉' }], html: '', onOpen: box => {
    let n = known || 30;
    const draw = () => {
      box.innerHTML = `<div class="row"><label>這班到幾號 <input class="inp" type="number" min="1" max="60" data-acct-n value="${n}" style="width:80px"></label>
        <button class="px-btn gold sm" data-acct-make>產生設定碼（只補還沒有的）</button><button class="px-btn sm" data-acct-print>列印裁條</button></div>
        <div class="tscroll" style="max-height:50vh"><table class="tbl"><thead><tr><th>座號</th><th>密碼</th><th>設定碼</th><th></th></tr></thead><tbody>${rows(n).map(r => {
          const a = data.accounts[r.id], c = data.codes[r.id];
          return `<tr data-seat="${r.seat}"><td>${r.seat}</td><td>${esc(stateText(a))}</td><td data-code>${a ? '<span class="dim">用過了</span>' : c ? esc(c.code) : '<span class="dim">—</span>'}</td><td>${a ? `<button class="px-btn sm" data-acct-reset="${r.seat}">重設</button>` : ''}</td></tr>`;
        }).join('')}</tbody></table></div>`;
    };
    draw();
    box.addEventListener('change', e => { if (e.target.matches('[data-acct-n]')) { n = Math.min(60, Math.max(1, parseInt(e.target.value, 10) || 1)); draw(); } });
    box.addEventListener('click', async e => {
      const b = e.target.closest('button'); if (!b) return;
      b.disabled = true;
      try {
        if (b.matches('[data-acct-make]')) {
          const made = await A.makeCodes(db, rows(n).map(r => r.id));
          await log('產生設定碼', cls, `${made.length} 個`);
          toast(`產生了 ${made.length} 個設定碼`);
        } else if (b.matches('[data-acct-print]')) {
          printSlips(cls, rows(n).filter(r => !data.accounts[r.id] && data.codes[r.id]).map(r => ({ seat: r.seat, code: data.codes[r.id].code })));
        } else if (b.dataset.acctReset) {
          await reset(seatId(cls, b.dataset.acctReset), `${clsShort(cls)}・${b.dataset.acctReset}號`);
        }
        data = await A.listAccounts(db); draw();
      } catch (er) { toast('失敗：' + errText(er), true); b.disabled = false; }
    });
  } });
}

async function clearClass(cls) {
  const data = await A.listAccounts(db);
  const ids = [...new Set([...Object.keys(data.accounts), ...Object.keys(data.codes)])].filter(id => id.startsWith(cls + '_'));
  if (!ids.length) { toast('這班沒有密碼資料'); return; }
  if (!await ask('清空這班的密碼？', `<p>會刪掉 <b>${esc(clsShort(cls))}</b> ${ids.length} 個座號的密碼與設定碼。遊戲進度不會刪。</p><p class="warn">只在換學年、換班時用。</p>`, '清空', '取消', true)) return;
  await A.clearClassAccounts(db, ids);
  await log('清空班級密碼', cls, `${ids.length} 個座號`);
  toast('清空好了');
}
